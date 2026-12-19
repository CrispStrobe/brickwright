// SPDX-License-Identifier: BSD-3-Clause
#define _POSIX_C_SOURCE 200809L
#include "host.h"
#include "values.h"

#include <SDL.h>
#include <errno.h>
#include <fcntl.h>
#include <float.h>
#include <inttypes.h>
#include <math.h>
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/file.h>
#include <sys/stat.h>
#include <unistd.h>

enum { WIDTH = 160, HEIGHT = 120, AUDIO_RATE = ARCADE_AUDIO_RATE, FRAME_PERIOD_MS = 20 };
enum { CONDITION_POLL_MS = 50, MAX_DIALOG_DEPTH = 8, MAX_DIALOG_WAITERS = 16 };

static const uint32_t palette[] = {
    0x000000, 0xffffff, 0xff2121, 0xff93c4, 0xff8135, 0xfff609, 0x249ca3, 0x78dc52,
    0x003fad, 0x87f2ff, 0x8e2ec4, 0xa4839f, 0x5c406c, 0xe5cdc4, 0x91463d, 0x000000
};

enum { SUBPIXELS = 256, HALF_PIXEL = 128 };
enum { MAX_SPRITES = ARCADE_NAMED_SPRITES + ARCADE_SPAWNED_SPRITES, MAX_LAYERS = 4, POSITION_LIMIT = 8388600, TILEMAP_Z = -1, WALL_STEP = 4 };
_Static_assert(MAX_SPRITES <= UINT8_MAX, "Overlap bucket indices and counts must fit in a byte");

struct sprite_slots {
    uint64_t words[(MAX_SPRITES + 63) / 64];
};

static bool slot_present(const struct sprite_slots *slots, unsigned slot) {
    return (slots->words[slot / 64] & (UINT64_C(1) << (slot % 64))) != 0;
}

static void add_slot(struct sprite_slots *slots, unsigned slot) {
    slots->words[slot / 64] |= UINT64_C(1) << (slot % 64);
}

enum { MAX_SPEED = 500, MAX_TIME_STEP = 100, MIN_STEP = 2 * SUBPIXELS, MAX_STEP = 4 * SUBPIXELS };

struct image_animation {
    const struct arcade_image *const *frames;
    struct arcade_list *list;
    uint64_t elapsed, last_frame, order;
    unsigned count, interval;
    bool loop;
};

struct path_point { double x, y; };

struct movement_animation {
    const struct arcade_path_node *path;
    struct path_point origin, start, last, control;
    uint64_t elapsed, order;
    double interval;
    unsigned count, index;
    enum { PATH_IDLE, PATH_ADVANCE, PATH_FINISH_NODE, PATH_RESET_Y, PATH_FINISH_FRAME } phase;
    bool loop, initialized;
};

static uint64_t animation_order;
static uint64_t modern_animation_registration[MAX_DIALOG_DEPTH + 1];

static void register_modern_animation(unsigned depth) {
    if (!modern_animation_registration[depth]) modern_animation_registration[depth] = ++animation_order;
}
enum { MAX_CONTACT_AXIS = ARCADE_MAX_SPRITE_IMAGE / 4 + 1 };
struct tile_contact { int32_t column, row; };

struct tile_contact_chain {
    struct arcade_fiber *handler, *move_fiber;
    void (*startup_resume)(void);
    bool suspended, in_use, waiting_for_dialog, inside_callback;
    struct tile_contact_chain *parent, *child;
    uint64_t handlers;
    struct arcade_sprite_ref sprite;
    struct tile_contact current, contacts[MAX_CONTACT_AXIS * MAX_CONTACT_AXIS];
    unsigned next, count;
};
static struct tile_contact_chain *available_tile_chain(void);
static struct tile_contact_chain root_tile_chain;
static struct tile_contact_chain other_tile_chains[MAX_DIALOG_DEPTH + MAX_DIALOG_WAITERS];
static struct tile_contact_chain *tile_chain = &root_tile_chain;

enum { ARCADE_TEXT_LIMIT = 128, ARCADE_TEXT_IMAGE_LIMIT = 512 };
struct arcade_sprite_speech {
    char16_t text[ARCADE_TEXT_LIMIT + 1];
    size_t starts[ARCADE_TEXT_LIMIT + 1], ends[ARCADE_TEXT_LIMIT + 1];
    int width, height, font_width, font_height;
    unsigned lines, foreground, background, page_line;
    enum { SPEECH_STATIC, SPEECH_PRINTING, SPEECH_PAUSING, SPEECH_IDLE } animation;
    uint64_t started_at;
    int64_t pause_left;
    int32_t tick_period, pause_length;
};

struct arcade_legacy_speech {
    struct arcade_sprite_ref bubble;
    char16_t text[ARCADE_TEXT_LIMIT + 1];
    size_t length;
    int font_width, font_height, foreground, background, owner_ink_top, max_offset;
    double offset, speed, hold;
    bool timed;
    int64_t end;
};

struct arcade_text_sprite {
    char16_t value[ARCADE_TEXT_LIMIT + 1];
    unsigned char *pixels;
    const struct arcade_image *icon;
    int bg, fg, max_height, border_width, border_color, padding, outline_width, outline_color;
};

static struct arcade_sprite {
    int width, height;
    int ink_left, ink_top, ink_right, ink_bottom;
    // Sprite centers use the pinned Arcade Fx8 coordinate resolution.
    int64_t x_fp, y_fp;
    int32_t vx_fp, vy_fp, ax_fp, ay_fp, fx_fp, fy_fp;
    struct arcade_sprite_control {
        int32_t x, y;
        bool registered, had_input;
    } controls[ARCADE_PLAYERS];
    const unsigned char *pixels;
    unsigned char *effect_image;
    struct arcade_text_sprite *text;
    struct arcade_sprite_speech *speech;
    struct arcade_legacy_speech *legacy_speech;
    uint64_t speech_deadline;
    uint64_t generation;
    int32_t kind, z, action;
    int32_t lifespan_ms;
    bool has_lifespan, has_action;
    unsigned flags, obstacles, dialog_depth;
    bool alive, detached, clipping, destroying, destroyed;
    // A scene can animate a sprite belonging to a covered scene.
    struct image_animation animations[MAX_DIALOG_DEPTH + 1];
    struct movement_animation movements[MAX_DIALOG_DEPTH + 1];
} sprites[MAX_SPRITES];
// Only sprites still attached to a scene appear here, in creation order.
static unsigned creation_order[MAX_SPRITES], draw_count;
static uint64_t sprite_generation;
static const struct arcade_sprite_ref *const *global_sprite_bindings;
static size_t global_sprite_binding_count;
static bool sprite_is_retained(unsigned slot, bool closing_dialog);
static bool callback_keeps_sprite(struct arcade_sprite_ref ref);
static bool list_keeps_sprite(struct arcade_sprite_ref ref);
enum { MAX_OVERLAP_HANDLERS = 16, MAX_PHYSICS_STEPS = MAX_TIME_STEP * MAX_SPEED / 2000 };
enum { MAX_OVERLAP_EVENTS = MAX_OVERLAP_HANDLERS * MAX_SPRITES * (MAX_SPRITES - 1) / 2 };
static struct overlap_handler {
    void (*callback)(unsigned, unsigned);
    int32_t first_kind, second_kind;
} overlap_handlers[MAX_OVERLAP_HANDLERS];
static struct overlap_event {
    uint64_t first_generation, second_generation;
    uint8_t handler, first, second;
} *overlap_queue;
static uint16_t observed_overlaps[MAX_SPRITES][MAX_SPRITES];
static unsigned overlap_count, overlap_queue_count, overlap_queue_capacity;
static unsigned waiting_overlap_scripts;
static bool overlap_script_busy(unsigned first, unsigned second);
static bool overlap_script_keeps_slot(unsigned slot);
static struct sprite_slots borrowed_overlap_slots;
static struct sprite_slots active_wall_hits;

enum { MAX_LIFECYCLE_HANDLERS = 16 };
struct lifecycle_handler {
    int32_t kind;
    void (*callback)(unsigned);
};
static struct lifecycle_handlers {
    struct lifecycle_handler created[MAX_LIFECYCLE_HANDLERS], destroyed[MAX_LIFECYCLE_HANDLERS];
    unsigned created_count, destroyed_count;
} sprite_events[MAX_DIALOG_DEPTH + 1];
enum { MAX_KIND_MEMBERSHIPS = MAX_SPRITES * 2 };
struct kind_membership { unsigned slot; int32_t kind; };
static struct scene_kinds {
    struct kind_membership entries[MAX_KIND_MEMBERSHIPS];
    unsigned count;
    int32_t *seen;
    size_t seen_count, seen_capacity;
    uint64_t generation;
} sprite_kinds[MAX_DIALOG_DEPTH + 1];

// Each substep places at most 5 × 5 distinct keys per sprite. Cells are at
// least 8 pixels across, or the area divides into four cells on a small map.
enum { MAX_OVERLAP_BUCKETS = MAX_SPRITES * MAX_PHYSICS_STEPS * 25 };
static struct {
    int width, height, columns, rows;
    unsigned count, capacity;
    // The lookup table points to the insertion-ordered bucket array.
    unsigned *lookup, lookup_capacity;
    struct overlap_bucket {
        int key;
        struct sprite_slots members;
        uint8_t count, slots[MAX_SPRITES];
    } *buckets;
} overlap_grid;
struct arcade_layer {
    int width, height;
    const unsigned char *pixels;
    int32_t distance;
    enum arcade_alignment alignment;
};

struct arcade_scene_background {
    int color;
    struct arcade_image backdrop;
    struct arcade_layer layers[MAX_LAYERS];
    unsigned layer_count;
};
static struct arcade_scene_background root_background = {.color = 15};
struct arcade_camera {
    int64_t x, y, draw_x, draw_y, rendered_x, rendered_y;
    int64_t followed_x, followed_y;
    int follow;
    uint64_t shake_start;
    int32_t shake_amplitude, shake_duration;
};
static struct arcade_camera camera = {.follow = -1};
static struct arcade_camera *current_camera(void);
static unsigned current_dialog_depth(void);
static void keep_camera_target_before_reuse(unsigned slot);
static struct arcade_tilemap *tilemap;
static struct arcade_tilemap legacy_tilemap;
static bool legacy_map_enabled;
static const struct arcade_image *legacy_map_image;
static struct legacy_tile_definition {
    const struct arcade_image *original;
    bool wall;
    int solid_size, cached_size;
    unsigned char pixels[32 * 32];
    struct arcade_image cached_image;
} legacy_tiles[16];
static uint64_t tilemap_generation;
enum { MAX_LOCATION_HANDLERS = 16 };
_Static_assert(ARCADE_MAX_TILE_OVERLAP_HANDLERS <= 64, "Tile contacts use one 64-bit callback mask");
static struct wall_handler {
    int32_t kind, color;
    arcade_location_callback callback;
} wall_handlers[MAX_LOCATION_HANDLERS];
static unsigned wall_handler_count;
static struct tile_overlap_handler {
    int32_t kind;
    const struct arcade_image *tile;
    arcade_location_callback callback;
} tile_overlap_handlers[ARCADE_MAX_TILE_OVERLAP_HANDLERS];
static unsigned tile_overlap_count;
static int current_tile_size = 16;
static SDL_AudioDeviceID audio;
static bool probe_input;
static SDL_Texture *canvas, *ending_background;
static unsigned char last_frame[WIDTH * HEIGHT * 3];
static unsigned tone_count, last_samples, last_crossings, last_peak;
static int last_hz;
static uint64_t frame_millis, clock_millis, scene_millis;
static uint32_t random_state;

enum { HUD_Z = 100, MAX_SCORE_HANDLERS = 16, MAX_SCORE_CALLBACK_DEPTH = 32 };
enum arcade_life_state { ARCADE_LIFE_UNSET, ARCADE_LIFE_ACTIVE, ARCADE_LIFE_EXPIRED };
enum arcade_life_visibility { ARCADE_LIFE_DEFAULT, ARCADE_LIFE_HIDDEN, ARCADE_LIFE_SHOWN };
struct arcade_player_hud {
    int32_t score, life;
    enum arcade_life_state life_state;
    enum arcade_life_visibility life_visibility;
    bool score_set, score_hidden, marker_set, marker_visible;
    void (*life_zero)(void);
};
static struct arcade_hud {
    uint64_t generation;
    int64_t deadline;
    struct arcade_player_hud players[ARCADE_PLAYERS];
    bool multiplayer, timer_active, game_over;
    bool visible[3], visibility_set[2];
    int32_t colors[3];
    const struct arcade_image *heart;
    void (*countdown_end)(void);
    struct score_handler {
        unsigned player;
        int32_t threshold;
        void (*callback)(void);
    } score_handlers[MAX_SCORE_HANDLERS];
    unsigned score_count, score_depth;
} hud = {.colors = {3, 1, 3}};

static void fail(const char *action) {
    fprintf(stderr, "%s: %s\n", action, SDL_GetError());
    exit(EXIT_FAILURE);
}

int32_t game_screen_dimension(bool horizontal) {
    return horizontal ? WIDTH : HEIGHT;
}

void game_z(unsigned slot, int32_t z) {
    sprites[slot].z = z;
}

void game_flag(unsigned slot, enum arcade_sprite_flag flag, bool enabled) {
    if (enabled) sprites[slot].flags |= (unsigned)flag;
    else sprites[slot].flags &= ~(unsigned)flag;
}

static int64_t floor_divide(int64_t value, int divisor) {
    return value / divisor - (value < 0 && value % divisor != 0);
}

static void init_hud(void) {
    if (!hud.generation) hud.generation = ++sprite_generation;
}

static int32_t wrap_int32(int64_t value) {
    const uint32_t bits = (uint32_t)value;
    return (int32_t)(bits <= INT32_MAX ? bits : (int64_t)bits - INT64_C(4294967296));
}

static struct arcade_player_hud *player_hud(unsigned player) {
    init_hud();
    if (player > 1) hud.multiplayer = true;
    return &hud.players[player - 1];
}

int32_t game_player_score(unsigned player) {
    struct arcade_player_hud *status = player_hud(player);
    status->score_set = true;
    return status->score;
}

bool game_player_has_score(unsigned player) {
    return player_hud(player)->score_set;
}

int32_t game_player_life(unsigned player) {
    struct arcade_player_hud *status = player_hud(player);
    if (status->life_state == ARCADE_LIFE_UNSET) {
        status->life = 3;
        status->life_state = ARCADE_LIFE_ACTIVE;
    }
    return status->life_state == ARCADE_LIFE_ACTIVE ? status->life : 0;
}

bool game_player_has_life(unsigned player) {
    return player_hud(player)->life_state == ARCADE_LIFE_ACTIVE;
}

void game_player_show(unsigned player, bool marker, bool visible) {
    struct arcade_player_hud *status = player_hud(player);
    if (marker) {
        status->marker_set = true;
        status->marker_visible = visible;
    } else {
        status->score_hidden = !visible;
    }
}

static bool life_is_visible(const struct arcade_player_hud *status) {
    if (status->life_visibility == ARCADE_LIFE_DEFAULT) return status->life_state != ARCADE_LIFE_UNSET;
    return status->life_visibility == ARCADE_LIFE_SHOWN;
}

bool game_player_life_visible(unsigned player) {
    return life_is_visible(player_hud(player));
}

void game_player_show_life(unsigned player, bool visible) {
    player_hud(player)->life_visibility = visible ? ARCADE_LIFE_SHOWN : ARCADE_LIFE_HIDDEN;
}

int32_t game_info_value(enum arcade_info_field field) {
    return field == ARCADE_INFO_SCORE ? game_player_score(1) : game_player_life(1);
}

bool game_info_has(enum arcade_info_field field) {
    return field == ARCADE_INFO_SCORE ? game_player_has_score(1) : game_player_has_life(1);
}

void game_set_player_score(unsigned player, int32_t amount, bool relative) {
    struct arcade_player_hud *status = player_hud(player);
    if (!hud.visibility_set[ARCADE_INFO_SCORE]) hud.visible[ARCADE_INFO_SCORE] = true;
    const int32_t before = status->score;
    status->score_set = true;
    status->score = relative ? wrap_int32((int64_t)before + amount) : amount;
    if (hud.score_depth++ == MAX_SCORE_CALLBACK_DEPTH) {
        SDL_SetError("Arcade score callbacks exceeded the nesting limit");
        fail("Dispatch Arcade score event");
    }
    for (unsigned index = 0; index < hud.score_count && !hud.game_over; index++) {
        const struct score_handler *entry = &hud.score_handlers[index];
        const int32_t target = entry->threshold;
        if (entry->player == player &&
                ((before < target && status->score >= target) || (before > target && status->score <= target))) {
            entry->callback();
        }
    }
    hud.score_depth--;
}

void game_set_player_life(unsigned player, int32_t amount, bool relative) {
    struct arcade_player_hud *status = player_hud(player);
    if (!hud.visibility_set[ARCADE_INFO_LIFE]) hud.visible[ARCADE_INFO_LIFE] = true;
    status->life = relative ? wrap_int32((int64_t)game_player_life(player) + amount) : amount;
    status->life_state = ARCADE_LIFE_ACTIVE;
}

void game_info_set(enum arcade_info_field field, int32_t amount, bool relative) {
    if (field == ARCADE_INFO_SCORE) game_set_player_score(1, amount, relative);
    else game_set_player_life(1, amount, relative);
}

void game_player_on_score(unsigned player, int32_t threshold, void (*callback)(void)) {
    player_hud(player);
    for (unsigned index = 0; index < hud.score_count; index++) {
        if (hud.score_handlers[index].player == player && hud.score_handlers[index].threshold == threshold) {
            hud.score_handlers[index].callback = callback;
            return;
        }
    }
    if (hud.score_count == MAX_SCORE_HANDLERS) {
        SDL_SetError("Too many Arcade score thresholds");
        fail("Register Arcade score event");
    }
    hud.score_handlers[hud.score_count++] = (struct score_handler){player, threshold, callback};
}

void game_info_on_score(int32_t threshold, void (*callback)(void)) {
    game_player_on_score(1, threshold, callback);
}

void game_player_on_life_zero(unsigned player, void (*callback)(void)) {
    player_hud(player)->life_zero = callback;
}

void game_info_on_end(bool countdown, void (*callback)(void)) {
    if (countdown) {
        init_hud();
        hud.countdown_end = callback;
    } else game_player_on_life_zero(1, callback);
}

void game_info_show(enum arcade_info_field field, bool visible) {
    init_hud();
    hud.visible[field] = visible;
    if (field != ARCADE_INFO_COUNTDOWN) hud.visibility_set[field] = true;
}

void game_info_color(enum arcade_info_color target, int32_t ink) {
    init_hud();
    hud.colors[target] = ink < 0 ? 0 : ink > 15 ? 15 : ink;
}

int32_t game_info_get_color(enum arcade_info_color target) {
    init_hud();
    const int32_t defaults[] = {3, 1, 3};
    return hud.colors[target] ? hud.colors[target] : defaults[target];
}

void game_info_heart(const struct arcade_image *heart) {
    init_hud();
    hud.heart = heart;
}

int64_t game_info_countdown_ms(void) {
    init_hud();
    return hud.timer_active && hud.deadline ? hud.deadline - (int64_t)clock_millis : 0;
}

void game_info_timer(int64_t milliseconds, bool relative) {
    init_hud();
    const int64_t duration = (relative ? game_info_countdown_ms() : 0) + milliseconds;
    if (duration < INT32_MIN || duration > INT32_MAX) {
        SDL_SetError("Arcade countdown must fit in signed 32-bit milliseconds");
        fail("Set Arcade countdown");
    }
    hud.deadline = (int64_t)clock_millis + duration;
    hud.timer_active = true;
    hud.visible[ARCADE_INFO_COUNTDOWN] = true;
}

void game_info_stop_timer(void) {
    init_hud();
    hud.timer_active = false;
    hud.visible[ARCADE_INFO_COUNTDOWN] = false;
}

int32_t game_info_countdown(enum arcade_rounding rounding, const char *source, int line) {
    const int64_t millis = game_info_countdown_ms();
    switch (rounding) {
    case ARCADE_TRUNC:
        return arcade_checked_number(millis / 1000, source, line);
    case ARCADE_FLOOR:
        return arcade_checked_number(floor_divide(millis, 1000), source, line);
    case ARCADE_CEIL:
        return arcade_checked_number(-floor_divide(-millis, 1000), source, line);
    case ARCADE_ROUND:
        return arcade_checked_number(floor_divide(millis + 500, 1000), source, line);
    default:
        if (millis % 1000) {
            fprintf(stderr, "%s:%d: Round a fractional Arcade countdown with Math.floor, Math.ceil or Math.round.\n",
                source, line);
            exit(EXIT_FAILURE);
        }
        return arcade_checked_number(millis / 1000, source, line);
    }
}


static int64_t smaller64(int64_t a, int64_t b) {
    return a < b ? a : b;
}

static int64_t larger64(int64_t a, int64_t b) {
    return a > b ? a : b;
}

static void set_camera_offset(struct arcade_camera *state, int64_t x, int64_t y) {
    if (state == &camera && tilemap) {
        x = smaller64(larger64(x, 0), larger64(tilemap->width * tilemap->size - WIDTH, 0));
        y = smaller64(larger64(y, 0), larger64(tilemap->height * tilemap->size - HEIGHT, 0));
    }
    state->x = x;
    state->y = y;
}

static void update_camera_follow(struct arcade_camera *state) {
    if (state->follow < 0) return;
    const struct arcade_sprite *sprite = &sprites[state->follow];
    const int half_width = sprite->width / 2;
    state->followed_x = sprite->x_fp;
    state->followed_y = sprite->y_fp;
    // Pinned Arcade uses half the followed sprite's width on both axes.
    set_camera_offset(state, floor_divide(sprite->x_fp - sprite->width * HALF_PIXEL, SUBPIXELS) + half_width - WIDTH / 2,
        floor_divide(sprite->y_fp - sprite->height * HALF_PIXEL, SUBPIXELS) + half_width - HEIGHT / 2);
}

static double random_from_state(uint32_t *state) {
    uint32_t next = (*state += UINT32_C(0x6d2b79f5));
    next = (next ^ (next >> 15)) * (next | 1u);
    next ^= next + (next ^ (next >> 7)) * (next | 61u);
    return (next ^ (next >> 14)) / 4294967296.0;
}

static double arcade_random(void) {
    // Match the differential replay's Mulberry32 stream when the seed is 1.
    return random_from_state(&random_state);
}

int32_t game_randint(int32_t first, int32_t second) {
    if (first == second) return first;
    const int64_t minimum = smaller64(first, second), maximum = larger64(first, second);
    return (int32_t)(minimum + (int64_t)(arcade_random() * (maximum - minimum + 1)));
}

bool game_percent_chance(double percentage) {
    if (percentage >= 100) return true;
    if (percentage <= 0) return false;
    return game_randint(0, 99) < percentage;
}

static void update_camera(struct arcade_camera *state) {
    update_camera_follow(state);
    state->draw_x = state->x;
    state->draw_y = state->y;
    if (!state->shake_duration) return;
    const uint64_t elapsed = clock_millis - state->shake_start;
    if (elapsed >= (uint64_t)state->shake_duration) {
        state->shake_duration = 0;
        return;
    }
    const double progress = (double)elapsed / state->shake_duration;
    const double amplitude = state->shake_amplitude * (progress >= 0.75 ? 1 - progress : 1);
    state->draw_x += (int32_t)(arcade_random() * amplitude);
    state->draw_y += (int32_t)(arcade_random() * amplitude);
}

int64_t game_camera_property(enum arcade_camera_property property) {
    struct arcade_camera *state = current_camera();
    if (property == ARCADE_CAMERA_DRAW_LEFT) return state->draw_x;
    if (property == ARCADE_CAMERA_DRAW_TOP) return state->draw_y;
    if (state->follow >= 0) {
        const struct arcade_sprite *followed = &sprites[state->follow];
        if (followed->x_fp != state->followed_x || followed->y_fp != state->followed_y) update_camera(state);
    }
    switch (property) {
    case ARCADE_CAMERA_X: return state->x + WIDTH / 2;
    case ARCADE_CAMERA_Y: return state->y + HEIGHT / 2;
    case ARCADE_CAMERA_LEFT: return state->x;
    case ARCADE_CAMERA_RIGHT: return state->x + WIDTH;
    case ARCADE_CAMERA_TOP: return state->y;
    case ARCADE_CAMERA_BOTTOM: return state->y + HEIGHT;
    default: return 0;
    }
}

void game_camera_shake(int32_t amplitude, int32_t duration) {
    struct arcade_camera *state = current_camera();
    state->shake_start = clock_millis;
    state->shake_amplitude = amplitude;
    state->shake_duration = amplitude > 0 && duration > 0 ? duration : 0;
}

void game_camera_at(int32_t x, int32_t y) {
    struct arcade_camera *state = current_camera();
    state->follow = -1;
    set_camera_offset(state, (int64_t)x - WIDTH / 2, (int64_t)y - HEIGHT / 2);
}

void game_camera_precise(double x, double y) {
    if (!isfinite(x) || !isfinite(y) || fabs(x) > INT32_MAX || fabs(y) > INT32_MAX) {
        SDL_SetError("Arcade camera target is outside the guarded coordinate range");
        fail("Center Arcade camera");
    }
    game_camera_at((int32_t)floor(x), (int32_t)floor(y));
}

int32_t game_tilemap_data_scale(const struct arcade_tilemap *map) {
    // All admitted TileMapData definitions use power-of-two sizes from 4 to 32.
    return map->size == 4 ? 2 : map->size == 8 ? 3 : map->size == 16 ? 4 : 5;
}

static void ensure_tilemap_generation(void) {
    if (!tilemap_generation) tilemap_generation = ++sprite_generation;
}

static void end_legacy_tilemap(void) {
    if (!legacy_map_enabled) return;
    legacy_map_enabled = false;
    legacy_map_image = NULL;
    memset(legacy_tiles, 0, sizeof(legacy_tiles));
}

static void begin_legacy_tilemap(void) {
    if (legacy_map_enabled) return;
    legacy_map_enabled = true;
    legacy_tilemap = (struct arcade_tilemap){.size = 16};
    tilemap = NULL;
    current_tile_size = 16;
    ensure_tilemap_generation();
}

void game_set_legacy_tilemap(const struct arcade_image *image, int32_t size, const char *source, int line) {
    if (image && ((size_t)image->width * (size_t)image->height > ARCADE_TILEMAP_CELLS ||
            image->width > 256 || image->height > 256)) {
        fprintf(stderr, "%s:%d: Use up to 256 color-coded tiles per axis and 16384 cells.\n", source, line);
        exit(EXIT_FAILURE);
    }
    begin_legacy_tilemap();
    legacy_map_image = image;
    legacy_tilemap.width = image ? image->width : 0;
    legacy_tilemap.height = image ? image->height : 0;
    legacy_tilemap.size = size;
    current_tile_size = size;
    tilemap = image ? &legacy_tilemap : NULL;
}

void game_define_legacy_tile(int32_t index, const struct arcade_image *image, bool wall) {
    begin_legacy_tilemap();
    if (index >= 0 && index < 16) {
        legacy_tiles[index] = (struct legacy_tile_definition){.original = image, .wall = wall};
    }
}

void game_set_tilemap(struct arcade_tilemap *map) {
    end_legacy_tilemap();
    ensure_tilemap_generation();
    tilemap = map;
    if (map) current_tile_size = map->size;
}

void game_init_worldmap_list(struct arcade_worldmap_list *list, struct arcade_tilemap *const *maps,
        size_t count, const char *source, int line) {
    if (list->count || count > ARCADE_MAX_WORLD_MAPS) {
        fprintf(stderr, "%s:%d: Initialize the Arcade WorldMap array once within its bounds.\n", source, line);
        exit(EXIT_FAILURE);
    }
    *list = (struct arcade_worldmap_list){maps, count};
}

struct arcade_tilemap *game_worldmap_at(const struct arcade_worldmap_list *list,
        int32_t index, const char *source, int line) {
    if (index < 0 || (size_t)index >= list->count) {
        fprintf(stderr, "%s:%d: Arcade WorldMap index is outside the initialized array.\n", source, line);
        exit(EXIT_FAILURE);
    }
    return list->maps[index];
}

int32_t game_tilemap_dimension(bool columns) {
    return tilemap ? (columns ? tilemap->width : tilemap->height) : 0;
}

int32_t game_tilemap_width(void) {
    return tilemap ? tilemap->size : 0;
}

void game_set_fresh_tilemap(struct arcade_tilemap *map, const unsigned char *cells, const unsigned char *walls, int image_count) {
    const size_t count = (size_t)map->width * (size_t)map->height;
    memcpy(map->cells, cells, count);
    memcpy(map->walls, walls, count);
    map->image_count = image_count;
    game_set_tilemap(map);
}

struct arcade_tile_location game_tile_location(double column, double row) {
    // MakeCode keeps the TileMap object after a level is cleared.
    return (struct arcade_tile_location){column, row, tilemap_generation != 0};
}

double game_tile_location_axis(struct arcade_tile_location location, bool column, const char *source, int line) {
    if (!location.valid) {
        fprintf(stderr, "%s:%d: Cannot read a field of a null Arcade tile location.\n", source, line);
        exit(EXIT_FAILURE);
    }
    return column ? location.column : location.row;
}

int32_t game_tile_location_pixel(struct arcade_tile_location location, bool horizontal, const char *source, int line) {
    const int32_t cell = game_to_int32(game_tile_location_axis(location, horizontal, source, line));
    // The pinned Location getter applies a signed shift, then adds a half tile.
    const uint32_t bits = (uint32_t)cell * (uint32_t)current_tile_size;
    const int32_t shifted = (int32_t)(bits > INT32_MAX ? (int64_t)bits - INT64_C(4294967296) : bits);
    return shifted + current_tile_size / 2;
}

struct arcade_tile_location game_neighbor_tile(struct arcade_tile_location location, int dx, int dy,
        const char *source, int line) {
    const double column = game_tile_location_axis(location, true, source, line);
    return game_tile_location(column + dx, location.row + dy);
}

struct arcade_tile_location game_sprite_tile(unsigned slot) {
    const struct arcade_sprite *sprite = &sprites[slot];
    return game_tile_location((int32_t)floor_divide(sprite->x_fp / SUBPIXELS, current_tile_size),
        (int32_t)floor_divide(sprite->y_fp / SUBPIXELS, current_tile_size));
}

void game_place_on_tile(unsigned slot, struct arcade_tile_location location) {
    if (slot >= MAX_SPRITES || !sprites[slot].alive || !location.valid || !tilemap_generation) return;
    const int32_t x = game_tile_location_pixel(location, true, __FILE__, __LINE__);
    const int32_t y = game_tile_location_pixel(location, false, __FILE__, __LINE__);
    if (x < -POSITION_LIMIT || x > POSITION_LIMIT || y < -POSITION_LIMIT || y > POSITION_LIMIT) {
        SDL_SetError("Arcade tile location is outside the guarded fixed-point range");
        fail("Place Arcade sprite");
    }
    game_position(slot, (int)x, (int)y);
}

void game_camera_follow(int slot) {
    struct arcade_camera *state = current_camera();
    state->follow = slot;
    update_camera(state);
}

void game_register_sprite_event(int32_t kind, bool created, void (*callback)(unsigned)) {
    struct lifecycle_handlers *events = &sprite_events[current_dialog_depth()];
    unsigned *count = created ? &events->created_count : &events->destroyed_count;
    struct lifecycle_handler *handlers = created ? events->created : events->destroyed;
    if (*count == MAX_LIFECYCLE_HANDLERS) {
        SDL_SetError("Too many Arcade sprite lifecycle callbacks");
        fail("Register Arcade lifecycle callback");
    }
    handlers[(*count)++] = (struct lifecycle_handler){kind, callback};
}

static void dispatch_sprite_event(unsigned slot, const struct lifecycle_handler *handlers, unsigned count) {
    const int32_t kind = sprites[slot].kind;
    const struct sprite_slots previous_borrows = borrowed_overlap_slots;
    add_slot(&borrowed_overlap_slots, slot);
    for (unsigned index = 0; index < count; index++) {
        if (handlers[index].kind == kind) handlers[index].callback(slot);
    }
    borrowed_overlap_slots = previous_borrows;
}

static void remove_kind_membership(struct scene_kinds *scene, unsigned index) {
    scene->count--;
    memmove(scene->entries + index, scene->entries + index + 1,
        (scene->count - index) * sizeof(*scene->entries));
}

static unsigned find_kind_membership(const struct scene_kinds *scene, unsigned slot, int32_t kind) {
    for (unsigned index = 0; index < scene->count; index++) {
        const struct kind_membership entry = scene->entries[index];
        if (entry.slot == slot && entry.kind == kind) return index;
    }
    return scene->count;
}

static void create_sprite(unsigned slot, int width, int height, const unsigned char *pixels, int32_t kind, bool notify) {
    if (slot >= MAX_SPRITES || sprites[slot].alive || draw_count == MAX_SPRITES) {
        SDL_SetError("Arcade sprite slot cannot be reused while live");
        fail("Create Arcade sprite");
    }
    keep_camera_target_before_reuse(slot);
    sprites[slot] = (struct arcade_sprite){
        .alive = true,
        .dialog_depth = current_dialog_depth(),
        .generation = ++sprite_generation,
        .kind = -1,
        .x_fp = SUBPIXELS * ((WIDTH - width) / 2),
        .y_fp = SUBPIXELS * ((HEIGHT - height) / 2)
    };
    game_set_sprite_kind(slot, kind);
    game_image(slot, width, height, pixels);
    creation_order[draw_count++] = slot;
    if (notify) {
        const struct lifecycle_handlers *events = &sprite_events[sprites[slot].dialog_depth];
        dispatch_sprite_event(slot, events->created, events->created_count);
    }
}

void game_sprite(unsigned slot, int width, int height, const unsigned char *pixels, int32_t kind) {
    create_sprite(slot, width, height, pixels, kind, true);
}

static bool current_sprite_ref(struct arcade_sprite_ref ref) {
    return ref.slot < MAX_SPRITES && ref.generation != 0 && sprites[ref.slot].generation == ref.generation;
}

static bool same_sprite(struct arcade_sprite_ref first, struct arcade_sprite_ref second) {
    return first.slot == second.slot && first.generation == second.generation;
}

bool game_same_sprite(struct arcade_sprite_ref first, struct arcade_sprite_ref second) {
    return same_sprite(first, second) || (!first.generation && !second.generation);
}

static bool live_sprite_ref(struct arcade_sprite_ref ref) {
    return current_sprite_ref(ref) && sprites[ref.slot].alive;
}

struct arcade_sprite_ref game_capture_sprite(unsigned slot) {
    return (struct arcade_sprite_ref){slot, sprites[slot].generation};
}

unsigned game_resolve_sprite(struct arcade_sprite_ref ref, const char *source, int line) {
    if (!live_sprite_ref(ref)) {
        SDL_SetError("%s:%d: Arcade sprite binding is empty or its sprite has expired", source, line);
        fail("Read Arcade sprite");
    }
    return ref.slot;
}

unsigned game_resolve_contact_sprite(struct arcade_sprite_ref ref, const char *source, int line) {
    // A tile handler can still read the original object after destroying it.
    if (current_sprite_ref(ref)) return ref.slot;
    return game_resolve_sprite(ref, source, line);
}

int game_optional_sprite(struct arcade_sprite_ref ref) {
    return live_sprite_ref(ref) ? (int)ref.slot : -1;
}

void game_destroy_ref(struct arcade_sprite_ref ref, bool allow_null, const char *source, int line) {
    if (!allow_null && ref.generation == 0) game_resolve_sprite(ref, source, line);
    if (live_sprite_ref(ref)) game_destroy(ref.slot);
}

void game_track_sprite_bindings(const struct arcade_sprite_ref *const *bindings, size_t count) {
    global_sprite_bindings = bindings;
    global_sprite_binding_count = count;
}

static void retire_sprite(unsigned slot, bool notify);

static bool suspended_tile_contact_keeps_slot(unsigned slot) {
    if (root_tile_chain.suspended && root_tile_chain.sprite.slot == slot) return true;
    for (size_t index = 0; index < sizeof other_tile_chains / sizeof *other_tile_chains; index++) {
        const struct tile_contact_chain *chain = &other_tile_chains[index];
        if (chain->suspended && chain->sprite.slot == slot) return true;
    }
    return false;
}

static struct arcade_sprite_ref reserve_sprite_slot(const char *source, int line) {
    // Reclaim detached objects once their binding or runtime references are gone.
    for (unsigned slot = ARCADE_NAMED_SPRITES; slot < MAX_SPRITES; slot++) {
        if (slot_present(&borrowed_overlap_slots, slot) ||
                (waiting_overlap_scripts && overlap_script_keeps_slot(slot)) ||
                suspended_tile_contact_keeps_slot(slot)) continue;
        if (sprites[slot].detached && !sprite_is_retained(slot, false)) retire_sprite(slot, false);
        if (!sprites[slot].alive) {
            return (struct arcade_sprite_ref){slot, sprite_generation + 1};
        }
    }
    SDL_SetError("%s:%d: Arcade can keep at most %d spawned sprites live", source, line, ARCADE_SPAWNED_SPRITES);
    fail("Create Arcade sprite");
    return (struct arcade_sprite_ref){0};
}

struct arcade_sprite_ref game_spawn_sprite(int width, int height, const unsigned char *pixels,
        int32_t kind, const char *source, int line) {
    const struct arcade_sprite_ref ref = reserve_sprite_slot(source, line);
    game_sprite(ref.slot, width, height, pixels, kind);
    return ref;
}

int32_t game_sprite_kind(unsigned slot) {
    return sprites[slot].kind;
}

static bool kind_set_present(const struct scene_kinds *scene, int32_t kind) {
    for (size_t index = 0; index < scene->seen_count; index++) {
        if (scene->seen[index] == kind) return true;
    }
    return false;
}

static void remember_sprite_kind(struct scene_kinds *scene, int32_t kind) {
    if (kind_set_present(scene, kind)) return;
    if (scene->seen_count == scene->seen_capacity) {
        if (scene->seen_capacity > SIZE_MAX / sizeof(*scene->seen) / 2) {
            SDL_OutOfMemory();
            fail("Record Arcade sprite kind");
        }
        const size_t capacity = scene->seen_capacity ? scene->seen_capacity * 2 : 16;
        int32_t *seen = realloc(scene->seen, capacity * sizeof(*seen));
        if (!seen) {
            SDL_OutOfMemory();
            fail("Record Arcade sprite kind");
        }
        scene->seen = seen;
        scene->seen_capacity = capacity;
    }
    scene->seen[scene->seen_count++] = kind;
}

static void release_sprite_kind_storage(void) {
    for (unsigned depth = 0; depth <= MAX_DIALOG_DEPTH; depth++) free(sprite_kinds[depth].seen);
}

struct arcade_scene_kind_index game_scene_kind_index(void) {
    const unsigned depth = current_dialog_depth();
    return (struct arcade_scene_kind_index){depth, sprite_kinds[depth].generation};
}

bool game_has_sprite_kind(struct arcade_scene_kind_index index, int32_t kind) {
    const struct scene_kinds *scene = &sprite_kinds[index.depth];
    return index.generation == scene->generation && kind_set_present(scene, kind);
}

void game_set_sprite_kind(unsigned slot, int32_t kind) {
    struct arcade_sprite *sprite = &sprites[slot];
    if (sprite->kind == kind) return;
    if (!sprite->alive || sprite->destroyed) {
        sprite->kind = kind;
        return;
    }
    // MakeCode updates the active scene's kind index, even for an object
    // whose render and physics membership belongs to a covered scene.
    struct scene_kinds *scene = &sprite_kinds[current_dialog_depth()];
    const unsigned previous = find_kind_membership(scene, slot, sprite->kind);
    if (previous < scene->count) remove_kind_membership(scene, previous);
    if (kind >= 0 && find_kind_membership(scene, slot, kind) == scene->count) {
        if (scene->count == MAX_KIND_MEMBERSHIPS) {
            SDL_SetError("Arcade reached its limit of sprite kind memberships in one scene");
            fail("Set Arcade sprite kind");
        }
        remember_sprite_kind(scene, kind);
        scene->entries[scene->count++] = (struct kind_membership){slot, kind};
    }
    sprite->kind = kind;
}

static unsigned char *retire_status(unsigned slot);

static void unlink_sprite(unsigned slot) {
    unsigned index = 0;
    while (creation_order[index] != slot) index++;
    draw_count--;
    memmove(&creation_order[index], &creation_order[index + 1], (draw_count - index) * sizeof(*creation_order));
}

static void unlink_sprite_memberships(unsigned slot) {
    for (unsigned index = 0; index <= MAX_DIALOG_DEPTH; index++) {
        struct scene_kinds *scene = &sprite_kinds[index];
        for (unsigned member = scene->count; member > 0; member--) {
            if (scene->entries[member - 1].slot == slot) remove_kind_membership(scene, member - 1);
        }
    }
}

static void clear_legacy_speech(struct arcade_sprite *sprite) {
    struct arcade_legacy_speech *speech = sprite->legacy_speech;
    if (!speech) return;
    sprite->legacy_speech = NULL;
    if (live_sprite_ref(speech->bubble)) retire_sprite(speech->bubble.slot, false);
    free(speech);
}

static void retire_sprite(unsigned slot, bool notify) {
    struct arcade_sprite *sprite = &sprites[slot];
    if (!sprite->alive || sprite->destroying) return;
    const unsigned depth = sprite->detached ? current_dialog_depth() : sprite->dialog_depth;
    unlink_sprite_memberships(slot);
    if (!sprite->detached) unlink_sprite(slot);
    sprite->alive = sprite->detached = false;
    unsigned char *status_pixels = retire_status(slot);
    unsigned char *effect_image = sprites[slot].effect_image;
    sprites[slot].effect_image = NULL;
    struct arcade_text_sprite *text = sprite->text;
    sprite->text = NULL;
    free(sprite->speech);
    sprite->speech = NULL;
    if (notify || sprite->destroyed) {
        // Arcade leaves the ghost in its scene when the owner is removed
        // before its next update. Scene teardown still retires that sprite.
        free(sprite->legacy_speech);
        sprite->legacy_speech = NULL;
    } else {
        clear_legacy_speech(sprite);
    }
    if (notify) {
        const struct lifecycle_handlers *events = &sprite_events[depth];
        dispatch_sprite_event(slot, events->destroyed, events->destroyed_count);
    }
    if (text) {
        free(text->pixels);
        free(text);
    }
    free(effect_image);
    free(status_pixels);
}

static void destroy_sprite_in_scene(unsigned slot) {
    struct arcade_sprite *sprite = &sprites[slot];
    const unsigned depth = current_dialog_depth();
    if (sprite->detached || sprite->dialog_depth == depth) {
        const struct arcade_sprite_ref ref = game_capture_sprite(slot);
        if (callback_keeps_sprite(ref) || list_keeps_sprite(ref)) {
            // Keep the object readable by closures after removing it from the scene.
            unlink_sprite_memberships(slot);
            if (!sprite->detached) unlink_sprite(slot);
            sprite->detached = sprite->destroyed = true;
            const struct lifecycle_handlers *events = &sprite_events[depth];
            dispatch_sprite_event(slot, events->destroyed, events->destroyed_count);
        } else {
            retire_sprite(slot, true);
        }
        return;
    }
    // Destroying a covered sprite calls the active scene's handlers.
    // The covered scene keeps its render object, with collisions disabled.
    sprite->destroyed = true;
    struct scene_kinds *scene = &sprite_kinds[depth];
    const unsigned member = find_kind_membership(scene, slot, sprite->kind);
    if (member < scene->count) remove_kind_membership(scene, member);
    const struct lifecycle_handlers *events = &sprite_events[depth];
    dispatch_sprite_event(slot, events->destroyed, events->destroyed_count);
}

void game_destroy(unsigned slot) {
    if (slot >= MAX_SPRITES) return;
    const struct arcade_sprite *sprite = &sprites[slot];
    if (!sprite->alive || sprite->destroying || sprite->destroyed) return;
    destroy_sprite_in_scene(slot);
}

static bool in_kind_set(struct kind_membership member, int32_t kind) {
    const struct arcade_sprite *sprite = &sprites[member.slot];
    return member.kind == kind && sprite->alive && !sprite->destroyed && !sprite->destroying;
}

unsigned game_count_sprites(int32_t kind) {
    if (kind < 0) return 0;
    const struct scene_kinds *scene = &sprite_kinds[current_dialog_depth()];
    unsigned count = 0;
    for (unsigned index = 0; index < scene->count; index++) {
        if (in_kind_set(scene->entries[index], kind)) count++;
    }
    return count;
}

static void destroy_sprites_of_kind(int32_t kind, bool animated, enum arcade_effect effect, int32_t duration) {
    if (kind < 0) return;
    struct arcade_sprite_ref order[MAX_SPRITES];
    const struct scene_kinds *scene = &sprite_kinds[current_dialog_depth()];
    unsigned count = 0;
    for (unsigned index = 0; index < scene->count; index++) {
        const struct kind_membership member = scene->entries[index];
        if (in_kind_set(member, kind)) order[count++] = game_capture_sprite(member.slot);
    }
    for (unsigned index = 0; index < count; index++) {
        if (!live_sprite_ref(order[index])) continue;
        if (animated) game_destroy_effect(order[index].slot, effect, duration);
        else game_destroy(order[index].slot);
    }
}

void game_destroy_sprites(int32_t kind) {
    destroy_sprites_of_kind(kind, false, ARCADE_EFFECT_NONE, 0);
}

void game_destroy_sprites_effect(int32_t kind, enum arcade_effect effect, int32_t duration) {
    destroy_sprites_of_kind(kind, true, effect, duration);
}

int32_t game_sprite_z(unsigned slot) {
    return sprites[slot].z;
}

int32_t game_sprite_lifespan(unsigned slot, const char *source, int line) {
    if (!sprites[slot].has_lifespan) {
        fprintf(stderr, "%s:%d: Arcade sprite lifespan is unset.\n", source, line);
        exit(EXIT_FAILURE);
    }
    return sprites[slot].lifespan_ms;
}

void game_image(unsigned slot, int width, int height, const unsigned char *pixels) {
    struct arcade_sprite *sprite = &sprites[slot];
    // Changing the image keeps the top-left fixed, as MakeCode does.
    sprite->x_fp += (width - sprite->width) * HALF_PIXEL;
    sprite->y_fp += (height - sprite->height) * HALF_PIXEL;
    sprite->width = width;
    sprite->height = height;
    sprite->pixels = pixels;
    sprite->ink_left = width;
    sprite->ink_top = height;
    sprite->ink_right = -1;
    sprite->ink_bottom = -1;
    for (int y = 0; y < height; y++) {
        for (int x = 0; x < width; x++) {
            if (!pixels[y * width + x]) continue;
            if (x < sprite->ink_left) sprite->ink_left = x;
            if (x > sprite->ink_right) sprite->ink_right = x;
            if (y < sprite->ink_top) sprite->ink_top = y;
            if (y > sprite->ink_bottom) sprite->ink_bottom = y;
        }
    }
}

void game_set_lifespan(unsigned slot, int32_t remaining) {
    sprites[slot].lifespan_ms = remaining;
    sprites[slot].has_lifespan = true;
}

static void start_image_animation(unsigned slot, const struct arcade_image *const *frames, struct arcade_list *list,
        unsigned count, unsigned interval, bool loop) {
    const unsigned depth = current_dialog_depth();
    register_modern_animation(depth);
    sprites[slot].animations[depth] = (struct image_animation){
        .frames = frames, .list = list, .last_frame = UINT64_MAX, .order = ++animation_order,
        .count = count, .interval = interval, .loop = loop
    };
}

void game_start_image_animation(unsigned slot, const struct arcade_image *const *frames,
        unsigned count, unsigned interval, bool loop) {
    start_image_animation(slot, frames, NULL, count, interval, loop);
}

static bool image_animation_active(const struct image_animation *animation) {
    return animation->frames || animation->list;
}

void game_stop_image_animation(unsigned slot) {
    sprites[slot].animations[current_dialog_depth()] = (struct image_animation){0};
    sprites[slot].action = -1;
    sprites[slot].has_action = true;
}

static struct {
    const char *source;
    int line;
} missing_animation_target[MAX_DIALOG_DEPTH + 1];

static void start_ref_image_animation(struct arcade_sprite_ref ref, const struct arcade_image *const *frames,
        struct arcade_list *list, unsigned count, unsigned interval, bool loop, const char *source, int line) {
    if (!ref.generation) {
        const unsigned depth = current_dialog_depth();
        missing_animation_target[depth].source = source;
        missing_animation_target[depth].line = line;
    } else if (live_sprite_ref(ref)) {
        start_image_animation(ref.slot, frames, list, count, interval, loop);
    }
}

void game_start_ref_image_animation(struct arcade_sprite_ref ref, const struct arcade_image *const *frames,
        unsigned count, unsigned interval, bool loop, const char *source, int line) {
    start_ref_image_animation(ref, frames, NULL, count, interval, loop, source, line);
}

void game_start_list_image_animation(struct arcade_sprite_ref ref, struct arcade_list *frames, int32_t interval,
        bool loop, const char *source, int line) {
    if (interval < 0 || interval > 60000) {
        SDL_SetError("%s:%d: Arcade frame interval must be between 0 and 60000 ms", source, line);
        fail("Animate Arcade sprite");
    }
    start_ref_image_animation(ref, NULL, frames, 0, interval ? (unsigned)interval : 500, loop, source, line);
}

void game_stop_ref_image_animation(struct arcade_sprite_ref ref, const char *source, int line) {
    if (!ref.generation) game_resolve_sprite(ref, source, line);
    if (live_sprite_ref(ref)) game_stop_image_animation(ref.slot);
}

#include "movement-animation-host.inc"
#include "action-animation-host.inc"

static void update_image_animation(unsigned slot, struct image_animation *animation, uint64_t delta) {
    animation->elapsed += delta;
    const uint64_t frame = animation->elapsed / animation->interval;
    if (frame == animation->last_frame) return;
    animation->last_frame = frame;
    const unsigned count = animation->list ? (unsigned)game_list_length(animation->list) : animation->count;
    if (!count) return;
    if (!animation->loop && frame >= count) {
        *animation = (struct image_animation){0};
        return;
    }
    const unsigned index = (unsigned)(frame % count);
    const struct arcade_image *image = animation->list ?
        game_list_get(animation->list, (int32_t)index, __FILE__, __LINE__).image : animation->frames[index];
    if (!image) {
        SDL_SetError("Arcade animation frame %u is empty", index);
        fail("Animate Arcade sprite");
    }
    if (sprites[slot].pixels != image->pixels) game_image(slot, image->width, image->height, image->pixels);
}

struct animation_entry { unsigned slot; uint64_t order; bool movement; };

struct animation_frame {
    struct animation_entry entries[2 * MAX_SPRITES];
    uint64_t delta;
    unsigned count, index;
    bool active, legacy_pending;
};
static struct animation_frame root_animation_frame;

static void begin_animation_frame(struct animation_frame *frame, unsigned depth, uint64_t delta) {
    if (missing_animation_target[depth].source) {
        SDL_SetError("%s:%d: Arcade image animation has no sprite",
            missing_animation_target[depth].source, missing_animation_target[depth].line);
        fail("Advance Arcade image animation");
    }

    // MakeCode updates image and movement animations in registration order.
    // Order matters when an image changes the sprite's center.
    frame->count = frame->index = 0;
    frame->delta = delta;
    frame->active = true;
    frame->legacy_pending = legacy_animation_registration[depth] != 0;
    struct animation_entry *entries = frame->entries;
    for (unsigned slot = 0; slot < MAX_SPRITES; slot++) {
        const struct arcade_sprite *sprite = &sprites[slot];
        if (!sprite->alive) continue;
        if (image_animation_active(&sprite->animations[depth])) {
            entries[frame->count++] = (struct animation_entry){slot, sprite->animations[depth].order, false};
        }
        if (sprite->movements[depth].path) {
            entries[frame->count++] = (struct animation_entry){slot, sprite->movements[depth].order, true};
        }
    }
    for (unsigned index = 1; index < frame->count; index++) {
        const struct animation_entry entry = entries[index];
        unsigned position = index;
        while (position && entries[position - 1].order > entry.order) {
            entries[position] = entries[position - 1];
            position--;
        }
        entries[position] = entry;
    }
}

static void update_animations(struct animation_frame *frame, unsigned depth, uint64_t delta) {
    if (!frame->active) begin_animation_frame(frame, depth, delta);
    if (frame->legacy_pending && !hud.game_over && (!modern_animation_registration[depth] ||
            legacy_animation_registration[depth] < modern_animation_registration[depth])) {
        update_action_animations(depth);
        frame->legacy_pending = false;
    }
    for (; frame->index < frame->count && !hud.game_over; frame->index++) {
        const struct animation_entry entry = frame->entries[frame->index];
        struct arcade_sprite *sprite = &sprites[entry.slot];
        if (!sprite->alive) continue;
        if (entry.movement) {
            struct movement_animation *animation = &sprite->movements[depth];
            if (animation->path && animation->order == entry.order) {
                update_movement_animation(entry.slot, animation, frame->delta, depth);
            }
            if (!depth && tile_chain->suspended) return;
        } else {
            struct image_animation *animation = &sprite->animations[depth];
            if (image_animation_active(animation) && animation->order == entry.order) {
                update_image_animation(entry.slot, animation, frame->delta);
            }
        }
    }
    if (frame->legacy_pending && !hud.game_over) update_action_animations(depth);
    frame->active = false;
}

static bool accepts_contact(const struct arcade_sprite *sprite) {
    return sprite->alive && !sprite->destroyed && !(sprite->flags & (ARCADE_GHOST_THROUGH_SPRITES | ARCADE_RELATIVE_TO_CAMERA));
}

bool game_overlaps(unsigned first, unsigned second) {
    if (first >= MAX_SPRITES || second >= MAX_SPRITES) return false;
    const struct arcade_sprite *a = &sprites[first], *b = &sprites[second];
    if (first == second || !accepts_contact(a) || !accepts_contact(b) || a->ink_right < 0 || b->ink_right < 0) return false;

    const int64_t dx_fp = (a->x_fp - a->width * HALF_PIXEL) - (b->x_fp - b->width * HALF_PIXEL);
    const int64_t dy_fp = (a->y_fp - a->height * HALF_PIXEL) - (b->y_fp - b->height * HALF_PIXEL);
    // PXT first intersects opaque hitboxes in fixed-point coordinates.
    if (dx_fp + SUBPIXELS * a->ink_left > SUBPIXELS * b->ink_right || dx_fp + SUBPIXELS * a->ink_right < SUBPIXELS * b->ink_left ||
        dy_fp + SUBPIXELS * a->ink_top > SUBPIXELS * b->ink_bottom || dy_fp + SUBPIXELS * a->ink_bottom < SUBPIXELS * b->ink_top) return false;

    // Its image overlap operation then truncates the relative offset toward zero.
    const int dx = (int)(dx_fp / SUBPIXELS), dy = (int)(dy_fp / SUBPIXELS);
    for (int y = a->ink_top; y <= a->ink_bottom; y++) {
        const int by = y + dy;
        if (by < b->ink_top || by > b->ink_bottom) continue;
        for (int x = a->ink_left; x <= a->ink_right; x++) {
            const int bx = x + dx;
            if (bx >= b->ink_left && bx <= b->ink_right &&
                a->pixels[y * a->width + x] && b->pixels[by * b->width + bx]) return true;
        }
    }
    return false;
}

void game_register_overlap(int32_t first, int32_t second, void (*callback)(unsigned, unsigned)) {
    if (overlap_count == MAX_OVERLAP_HANDLERS) {
        SDL_SetError("Too many Arcade sprite overlap callbacks");
        fail("Register Arcade overlap");
    }
    overlap_handlers[overlap_count++] = (struct overlap_handler){callback, first, second};
}

static bool watches_overlap(int32_t kind) {
    for (unsigned index = 0; index < overlap_count; index++) {
        if (overlap_handlers[index].first_kind == kind || overlap_handlers[index].second_kind == kind) return true;
    }
    return false;
}

static bool watches_tile_overlap(int32_t kind) {
    for (unsigned index = 0; index < tile_overlap_count; index++) {
        if (tile_overlap_handlers[index].kind == kind) return true;
    }
    return false;
}

static void begin_overlap_grid(void) {
    overlap_grid.count = 0;
    if (!overlap_count) return;
    if (overlap_grid.lookup) {
        memset(overlap_grid.lookup, 0, overlap_grid.lookup_capacity * sizeof(*overlap_grid.lookup));
    }
    memset(observed_overlaps, 0, sizeof(observed_overlaps));
    int64_t width = 0, height = 0;
    for (unsigned index = 0; index < draw_count; index++) {
        const struct arcade_sprite *sprite = &sprites[creation_order[index]];
        width = larger64(width, sprite->width);
        height = larger64(height, sprite->height);
    }
    const int area_width = tilemap ? tilemap->width * tilemap->size : WIDTH;
    const int area_height = tilemap ? tilemap->height * tilemap->size : HEIGHT;
    overlap_grid.width = (int)smaller64(area_width / 4, larger64(8, width * 2));
    overlap_grid.height = (int)smaller64(area_height / 4, larger64(8, height * 2));
    overlap_grid.columns = area_width / overlap_grid.width;
    overlap_grid.rows = area_height / overlap_grid.height;
}

static void *grow_overlap_storage(void *items, unsigned *capacity, unsigned limit, size_t item_size,
        const char *description) {
    if (*capacity == limit) {
        SDL_SetError("Arcade %s reached its frame limit", description);
        fail("Track Arcade overlaps");
    }
    const unsigned size = *capacity ? (unsigned)smaller64((uint64_t)*capacity * 2, limit) : 32;
    void *larger = realloc(items, size * item_size);
    if (!larger) {
        SDL_OutOfMemory();
        fail("Track Arcade overlaps");
    }
    *capacity = size;
    return larger;
}

static unsigned *lookup_overlap_key(int key) {
    const unsigned mask = overlap_grid.lookup_capacity - 1;
    unsigned index = ((uint32_t)key * UINT32_C(2654435761)) & mask;
    while (overlap_grid.lookup[index] && overlap_grid.buckets[overlap_grid.lookup[index] - 1].key != key) {
        index = (index + 1) & mask;
    }
    return &overlap_grid.lookup[index];
}

static void grow_overlap_lookup(void) {
    const unsigned size = overlap_grid.lookup_capacity ? overlap_grid.lookup_capacity * 2 : 64;
    unsigned *lookup = calloc(size, sizeof(*lookup));
    if (!lookup) {
        SDL_OutOfMemory();
        fail("Index Arcade overlap cells");
    }
    free(overlap_grid.lookup);
    overlap_grid.lookup = lookup;
    overlap_grid.lookup_capacity = size;
    for (unsigned index = 0; index < overlap_grid.count; index++) {
        *lookup_overlap_key(overlap_grid.buckets[index].key) = index + 1;
    }
}

static void insert_overlap_key(int key, unsigned slot) {
    if (!overlap_grid.lookup_capacity) grow_overlap_lookup();
    unsigned *entry = lookup_overlap_key(key);
    if (!*entry) {
        if (overlap_grid.count == overlap_grid.capacity) {
            overlap_grid.buckets = grow_overlap_storage(overlap_grid.buckets, &overlap_grid.capacity,
                MAX_OVERLAP_BUCKETS, sizeof(*overlap_grid.buckets), "overlap grid");
        }
        if (overlap_grid.count == overlap_grid.lookup_capacity / 2) {
            grow_overlap_lookup();
            entry = lookup_overlap_key(key);
        }
        overlap_grid.buckets[overlap_grid.count] = (struct overlap_bucket){.key = key};
        *entry = ++overlap_grid.count;
    }
    struct overlap_bucket *bucket = &overlap_grid.buckets[*entry - 1];
    if (slot_present(&bucket->members, slot)) return;
    add_slot(&bucket->members, slot);
    bucket->slots[bucket->count++] = (uint8_t)slot;
}

static void insert_overlap_sprite(unsigned slot, int64_t x, int64_t y) {
    if (!watches_overlap(sprites[slot].kind) || !accepts_contact(&sprites[slot])) return;
    const struct arcade_sprite *sprite = &sprites[slot];
    const int64_t left = x - sprite->width * HALF_PIXEL;
    const int64_t top = y - sprite->height * HALF_PIXEL;
    const int width = overlap_grid.width, height = overlap_grid.height;
    const int first_column = (int)smaller64(overlap_grid.columns, larger64(0, left / (SUBPIXELS * width)));
    const int last_column = (int)smaller64(overlap_grid.columns,
        larger64(0, (left + SUBPIXELS * sprite->width) / (SUBPIXELS * width)));
    const int first_row = (int)smaller64(overlap_grid.rows, larger64(0, top / (SUBPIXELS * height)));
    const int last_row = (int)smaller64(overlap_grid.rows,
        larger64(0, (top + SUBPIXELS * sprite->height) / (SUBPIXELS * height)));
    for (int column = first_column; column <= last_column; column++) {
        for (int row = first_row; row <= last_row; row++) {
            insert_overlap_key(column + row * overlap_grid.columns, slot);
        }
    }
}

static void observe_overlaps(void) {
    struct sprite_slots compared[MAX_SPRITES] = {0};
    for (unsigned index = 0; index < overlap_grid.count; index++) {
        const struct overlap_bucket *bucket = &overlap_grid.buckets[index];
        for (unsigned a = 0; a < bucket->count; a++) {
            for (unsigned b = a + 1; b < bucket->count; b++) {
                const unsigned first = bucket->slots[a], second = bucket->slots[b];
                if (slot_present(&compared[first], second)) continue;
                add_slot(&compared[first], second);
                add_slot(&compared[second], first);
                if (waiting_overlap_scripts && overlap_script_busy(first, second)) continue;
                // PXT evaluates the overlap on the most recently created sprite.
                const bool first_is_newer = sprites[first].generation > sprites[second].generation;
                if (!(first_is_newer ? game_overlaps(first, second) : game_overlaps(second, first))) continue;

                for (unsigned h = 0; h < overlap_count; h++) {
                    const struct overlap_handler *handler = &overlap_handlers[h];
                    const int32_t left = sprites[first].kind, right = sprites[second].kind;
                    const bool ordered = handler->first_kind == left && handler->second_kind == right;
                    const bool reversed = handler->first_kind == right && handler->second_kind == left;
                    const uint16_t bit = (uint16_t)(1u << h);
                    if ((!ordered && !reversed) || (observed_overlaps[first][second] & bit)) continue;
                    observed_overlaps[first][second] |= bit;
                    observed_overlaps[second][first] |= bit;
                    const unsigned a_slot = ordered ? first : second, b_slot = ordered ? second : first;
                    if (overlap_queue_count == overlap_queue_capacity) {
                        overlap_queue = grow_overlap_storage(overlap_queue, &overlap_queue_capacity,
                            MAX_OVERLAP_EVENTS, sizeof(*overlap_queue), "overlap queue");
                    }
                    overlap_queue[overlap_queue_count++] = (struct overlap_event){
                        .handler = (uint8_t)h, .first = (uint8_t)a_slot, .second = (uint8_t)b_slot,
                        .first_generation = sprites[a_slot].generation, .second_generation = sprites[b_slot].generation
                    };
                }
            }
        }
    }
}

static void dispatch_overlaps(void) {
    for (unsigned index = 0; index < overlap_queue_count; index++) {
        const struct overlap_event event = overlap_queue[index];
        const struct arcade_sprite *first = &sprites[event.first], *second = &sprites[event.second];
        if (accepts_contact(first) && accepts_contact(second) && first->generation == event.first_generation &&
            second->generation == event.second_generation) {
            // The callback can destroy either argument and allocate a new body.
            // Keep the borrowed objects addressable until the callback returns.
            const struct sprite_slots previous_borrows = borrowed_overlap_slots;
            add_slot(&borrowed_overlap_slots, event.first);
            add_slot(&borrowed_overlap_slots, event.second);
            overlap_handlers[event.handler].callback(event.first, event.second);
            borrowed_overlap_slots = previous_borrows;
        }
    }
    overlap_queue_count = 0;
}

struct wall_bounds {
    int left, top, right, bottom;
};

static struct wall_bounds ink_bounds(const struct arcade_sprite *sprite) {
    return (struct wall_bounds){sprite->ink_left, sprite->ink_top,
        sprite->ink_right < 0 ? 0 : sprite->ink_right, sprite->ink_bottom < 0 ? 0 : sprite->ink_bottom};
}

static bool outside_tilemap(const struct arcade_tilemap *map, int64_t column, int64_t row) {
    return column < 0 || column >= map->width || row < 0 || row >= map->height;
}

static bool location_outside_tilemap(const struct arcade_tilemap *map, struct arcade_tile_location location) {
    return location.column < 0 || location.column >= map->width || location.row < 0 || location.row >= map->height;
}

static unsigned map_tile_index(const struct arcade_tilemap *map, int64_t column, int64_t row) {
    if (outside_tilemap(map, column, row)) return 0;
    const size_t index = (size_t)row * map->width + column;
    return map == &legacy_tilemap ? legacy_map_image->pixels[index] : map->cells[index];
}

static bool map_wall(const struct arcade_tilemap *map, int64_t column, int64_t row) {
    if (outside_tilemap(map, column, row)) return true;
    if (map == &legacy_tilemap) return legacy_tiles[map_tile_index(map, column, row)].wall;
    return map->walls[row * map->width + column];
}

static const struct arcade_image *map_tile_art(const struct arcade_tilemap *map, unsigned index) {
    if (map != &legacy_tilemap) return &map->images[index];
    struct legacy_tile_definition *tile = &legacy_tiles[index];
    const struct arcade_image *art = tile->original;
    const int size = map->size;
    if (art && art->width == size && art->height == size) {
        tile->cached_size = 0;
        return art;
    }
    if (tile->cached_size != size) {
        if (!art && !tile->solid_size) tile->solid_size = size;
        memset(tile->pixels, 0, (size_t)size * size);
        const int rows = (int)smaller64(size, art ? art->height : tile->solid_size);
        const int columns = (int)smaller64(size, art ? art->width : tile->solid_size);
        for (int row = 0; row < rows; row++) {
            if (art) memcpy(tile->pixels + row * size, art->pixels + row * art->width, columns);
            else memset(tile->pixels + row * size, index, columns);
        }
        tile->cached_size = size;
        tile->cached_image = (struct arcade_image){size, size, tile->pixels};
    }
    return &tile->cached_image;
}

static bool tile_images_equal(const struct arcade_image *a, const struct arcade_image *b) {
    return a->width == b->width && a->height == b->height &&
        memcmp(a->pixels, b->pixels, (size_t)a->width * a->height) == 0;
}

static int tile_image_index(struct arcade_tilemap *map, const struct arcade_image *image) {
    if (map == &legacy_tilemap) return -1;
    for (int i = 0; i < map->image_count; i++) {
        const struct arcade_image *candidate = &map->images[i];
        if (tile_images_equal(candidate, image)) return i;
    }
    if (map->image_count == ARCADE_TILE_LIMIT) return -1;
    const int index = map->image_count++;
    map->images[index] = *image;
    return index;
}

static int64_t tile_write_coordinate(double coordinate, int size) {
    // PXT's setters shift the location's signed 32-bit pixel center back to a cell.
    const uint32_t center = (uint32_t)((int64_t)game_to_int32(coordinate) * size + size / 2);
    const int64_t signed_center = center > INT32_MAX ? (int64_t)center - INT64_C(4294967296) : center;
    return floor_divide(signed_center, size);
}

void game_set_tile(struct arcade_tile_location location, const struct arcade_image *image) {
    if (!location.valid || !tilemap || current_dialog_depth()) return;
    const int index = tile_image_index(tilemap, image);
    const int64_t x = tile_write_coordinate(location.column, tilemap->size);
    const int64_t y = tile_write_coordinate(location.row, tilemap->size);
    if (index >= 0 && !outside_tilemap(tilemap, x, y)) {
        tilemap->cells[y * tilemap->width + x] = (unsigned char)index;
    }
}

void game_set_wall(struct arcade_tile_location location, bool on) {
    if (!location.valid || !tilemap || tilemap == &legacy_tilemap || current_dialog_depth()) return;
    const int64_t x = tile_write_coordinate(location.column, tilemap->size);
    const int64_t y = tile_write_coordinate(location.row, tilemap->size);
    if (!outside_tilemap(tilemap, x, y)) tilemap->walls[y * tilemap->width + x] = on;
}

struct arcade_tile_location game_random_tile(const struct arcade_image *image) {
    struct arcade_tile_location selected = {0};
    if (!tilemap) return selected;
    const int tile = tile_image_index(tilemap, image);
    if (tile < 0) return selected;
    unsigned matches = 0;
    // MakeCode samples one location with a reservoir in column-major traversal.
    for (int32_t column = 0; column < tilemap->width; column++) {
        for (int32_t row = 0; row < tilemap->height; row++) {
            if (map_tile_index(tilemap, column, row) != (unsigned)tile) continue;
            if (!matches || (unsigned)(arcade_random() * (matches + 1)) == 0) {
                selected = game_tile_location(column, row);
            }
            matches++;
        }
    }
    return selected;
}

void game_place_on_legacy_color(int32_t slot, int32_t index) {
    if (slot < 0 || slot >= MAX_SPRITES || !sprites[slot].alive || !tilemap) return;
    if (tilemap != &legacy_tilemap) {
        begin_legacy_tilemap();
        return;
    }
    if (index < 0 || index >= 16) return;
    unsigned count = 0;
    for (int32_t column = 0; column < tilemap->width; column++) {
        for (int32_t row = 0; row < tilemap->height; row++) {
            if (map_tile_index(tilemap, column, row) == (unsigned)index) count++;
        }
    }
    if (!count) return;
    unsigned choice = (unsigned)(arcade_random() * count);
    for (int32_t column = 0; column < tilemap->width; column++) {
        for (int32_t row = 0; row < tilemap->height; row++) {
            if (map_tile_index(tilemap, column, row) == (unsigned)index && choice-- == 0) {
                game_place_on_tile((unsigned)slot, game_tile_location(column, row));
                return;
            }
        }
    }
}

void game_place_on_random_tile(unsigned slot, const struct arcade_image *image) {
    if (slot >= MAX_SPRITES || !sprites[slot].alive) return;
    game_place_on_tile(slot, game_random_tile(image));
}

unsigned game_tile_count(const struct arcade_image *image) {
    if (!tilemap) return 0;
    const int tile = tile_image_index(tilemap, image);
    if (tile < 0) return 0;
    unsigned count = 0;
    const size_t cells = (size_t)tilemap->width * (size_t)tilemap->height;
    for (size_t index = 0; index < cells; index++) if (tilemap->cells[index] == (unsigned)tile) count++;
    return count;
}

static void select_tile_indices(struct arcade_tile_selection *selection, int tile) {
    *selection = (struct arcade_tile_selection){0};
    if (!tilemap || tile < 0) return;
    const uint32_t cells = (uint32_t)tilemap->width * (uint32_t)tilemap->height;
    if (cells > ARCADE_TILEMAP_CELLS) {
        SDL_SetError("Arcade tile map exceeds the snapshot limit");
        fail("Select Arcade tiles");
    }
    selection->rows = (uint32_t)tilemap->height;
    selection->cells = cells;
    // PXT evaluates the array before running the loop body and visits each column in order.
    uint32_t index = 0;
    for (int column = 0; column < tilemap->width; column++) {
        for (int row = 0; row < tilemap->height; row++, index++) {
            if (map_tile_index(tilemap, column, row) == (unsigned)tile) {
                selection->matches[index / 8] |= 1u << (index % 8);
            }
        }
    }
}

void game_select_tiles(struct arcade_tile_selection *selection, const struct arcade_image *image) {
    select_tile_indices(selection, tilemap ? tile_image_index(tilemap, image) : -1);
}

void game_select_legacy_tiles(struct arcade_tile_selection *selection, int32_t color) {
    begin_legacy_tilemap();
    select_tile_indices(selection, color >= 0 && color < 16 ? color : -1);
}

void game_place_on_legacy_tile(int32_t slot, struct arcade_tile_location location, const char *source, int line) {
    if (slot < 0 || !location.valid) return;
    if (!legacy_map_enabled) {
        fprintf(stderr, "%s:%d: Place a selected color-coded tile while its legacy map is active.\n", source, line);
        exit(EXIT_FAILURE);
    }
    game_place_on_tile((unsigned)slot, location);
}

struct arcade_tile_location game_next_selected_tile(struct arcade_tile_selection *selection) {
    while (selection->cursor < selection->cells) {
        const uint32_t index = selection->cursor++;
        if (selection->matches[index / 8] & (1u << (index % 8))) {
            return (struct arcade_tile_location){index / selection->rows, index % selection->rows, true};
        }
    }
    return (struct arcade_tile_location){0};
}

bool game_sprite_tile_kind_at(unsigned slot, int dx, int dy, const struct arcade_image *image) {
    if (!tilemap) return false;
    const struct arcade_tile_location location = game_sprite_tile(slot);
    const unsigned index = map_tile_index(tilemap, (int64_t)location.column + dx, (int64_t)location.row + dy);
    const struct arcade_image *tile = map_tile_art(tilemap, index);
    if (image->width != tilemap->size || image->height != tilemap->size) return false;
    // The pinned renderer pads or crops a tileset image to the map tile size.
    for (int y = 0; y < image->height; y++) {
        for (int x = 0; x < image->width; x++) {
            const unsigned ink = x < tile->width && y < tile->height ? tile->pixels[y * tile->width + x] : 0;
            if (ink != image->pixels[y * image->width + x]) return false;
        }
    }
    return true;
}

bool game_tile_equals(struct arcade_tile_location location, const struct arcade_image *image) {
    if (!location.valid || !tilemap) return false;
    const int index = tile_image_index(tilemap, image);
    if (index < 0) return false;
    // The location's bounds are checked before the backing tile buffer truncates its indices.
    const unsigned cell = location_outside_tilemap(tilemap, location) ? 0 :
        map_tile_index(tilemap, game_to_int32(location.column), game_to_int32(location.row));
    return cell == (unsigned)index;
}

bool game_tile_is_wall(struct arcade_tile_location location) {
    return location.valid && tilemap && (location_outside_tilemap(tilemap, location) ||
        map_wall(tilemap, game_to_int32(location.column), game_to_int32(location.row)));
}

static bool is_on_wall(const struct arcade_sprite *sprite, const struct arcade_tilemap *map) {
    const struct wall_bounds ink = ink_bounds(sprite);
    const int64_t x = sprite->x_fp - sprite->width * HALF_PIXEL, y = sprite->y_fp - sprite->height * HALF_PIXEL;
    const int span = SUBPIXELS * map->size;
    const int64_t end_x = floor_divide(x + SUBPIXELS * ink.right, span), end_y = floor_divide(y + SUBPIXELS * ink.bottom, span);
    for (int64_t column = floor_divide(x + SUBPIXELS * ink.left, span); column <= end_x; column++) {
        for (int64_t row = floor_divide(y + SUBPIXELS * ink.top, span); row <= end_y; row++) {
            if (map_wall(map, column, row)) return true;
        }
    }
    return false;
}

static int64_t round_wall_coordinate(int64_t fixed) {
    // PXT Fx.toInt rounds to the nearest pixel with half values toward positive infinity.
    return floor_divide(fixed + HALF_PIXEL, SUBPIXELS);
}

static bool resolve_clipping(struct arcade_sprite *sprite, const struct arcade_tilemap *map) {
    if (sprite->flags & ARCADE_GHOST_THROUGH_WALLS) return false;
    const struct wall_bounds ink = ink_bounds(sprite);
    const int64_t x = sprite->x_fp - sprite->width * HALF_PIXEL, y = sprite->y_fp - sprite->height * HALF_PIXEL;
    const int64_t left = round_wall_coordinate(x) + ink.left, right = round_wall_coordinate(x) + ink.right;
    const int64_t top = round_wall_coordinate(y) + ink.top, bottom = round_wall_coordinate(y) + ink.bottom;
    const int size = map->size;
    const int64_t amounts[] = {
        (bottom + 1) % size, (floor_divide(top, size) + 1) * size - top,
        (right + 1) % size, (floor_divide(left, size) + 1) * size - left
    };
    for (unsigned direction = 0; direction < 4; direction++) {
        if (amounts[direction] > WALL_STEP) continue;
        int64_t *center = direction < 2 ? &sprite->y_fp : &sprite->x_fp;
        const int64_t old = *center;
        *center += direction % 2 ? SUBPIXELS * amounts[direction] : -SUBPIXELS * amounts[direction];
        if (!is_on_wall(sprite, map)) return true;
        *center = old;
    }
    return false;
}

static bool blocks_on_wall(const struct arcade_sprite *sprite) {
    return sprite->alive && !sprite->destroyed && !sprite->clipping &&
        !(sprite->flags & (ARCADE_GHOST_THROUGH_WALLS | ARCADE_RELATIVE_TO_CAMERA));
}

enum axis_wall_response { WALL_NONE, WALL_STOP, WALL_BOUNCE };
struct motion_wall_response { enum axis_wall_response x, y; };

static void register_wall_hit(int32_t kind, int32_t color, arcade_location_callback callback) {
    if (wall_handler_count == MAX_LOCATION_HANDLERS) {
        SDL_SetError("Too many Arcade wall hit callbacks");
        fail("Register Arcade wall hit");
    }
    wall_handlers[wall_handler_count++] = (struct wall_handler){kind, color, callback};
}

void game_register_wall_hit(int32_t kind, arcade_location_callback callback) {
    register_wall_hit(kind, -1, callback);
}

void game_register_legacy_wall_hit(int32_t kind, int32_t color, arcade_location_callback callback) {
    if (color >= 0 && color < 16) register_wall_hit(kind, color, callback);
}

int game_require_other_wall_sprite(int slot, const char *source, int line) {
    if (slot >= 0 && slot < MAX_SPRITES && slot_present(&active_wall_hits, (unsigned)slot)) {
        SDL_SetError("%s:%d: An Arcade wall handler cannot move its active collision sprite", source, line);
        fail("Move another Arcade sprite");
    }
    return slot;
}

static void run_wall_handlers(unsigned slot, int32_t column, int32_t row, int32_t color) {
    const int32_t kind = sprites[slot].kind;
    for (unsigned index = 0; index < wall_handler_count; index++) {
        const struct wall_handler *handler = &wall_handlers[index];
        if (handler->color == color && handler->kind == kind) handler->callback(slot, column, row);
    }
}

static void dispatch_wall_hits(unsigned slot, int32_t column, int32_t row, int32_t color) {
    const struct sprite_slots previous_borrows = borrowed_overlap_slots;
    const struct sprite_slots previous_hits = active_wall_hits;
    add_slot(&borrowed_overlap_slots, slot);
    add_slot(&active_wall_hits, slot);
    // Indexed handlers run before the generic wall-handler selection.
    run_wall_handlers(slot, column, row, color);
    run_wall_handlers(slot, column, row, -1);
    active_wall_hits = previous_hits;
    borrowed_overlap_slots = previous_borrows;
}

static enum axis_wall_response collide_axis(unsigned slot, const struct arcade_tilemap *map, struct wall_bounds ink,
        bool horizontal, bool forward, int64_t other_delta) {
    struct arcade_sprite *sprite = &sprites[slot];
    const int64_t x = sprite->x_fp - sprite->width * HALF_PIXEL, y = sprite->y_fp - sprite->height * HALF_PIXEL;
    const int near = horizontal ? ink.left : ink.top, far = horizontal ? ink.right : ink.bottom;
    const int span = SUBPIXELS * map->size;

    // Arcade checks a one-pixel leading edge and rounds the sample by half a pixel.
    const int64_t edge = (horizontal ? x : y) + SUBPIXELS * (forward ? far + 1 : near - 1);
    const int64_t axis_cell = floor_divide(edge + HALF_PIXEL, span);
    const int64_t cross_start = (horizontal ? y + SUBPIXELS * ink.top : x + SUBPIXELS * ink.left) - other_delta;
    const int64_t cross_end = (horizontal ? y + SUBPIXELS * ink.bottom : x + SUBPIXELS * ink.right) - other_delta;
    bool seen[256] = {false};
    struct wall_hit {int32_t column, row, color;} hits[ARCADE_MAX_SPRITE_IMAGE / 4 + 2];
    unsigned count = 0;
    for (int64_t p = cross_start; p < cross_end + span; p += span) {
        const int64_t cross_cell = floor_divide(smaller64(p, cross_end) + HALF_PIXEL, span);
        const int64_t column = horizontal ? axis_cell : cross_cell;
        const int64_t row = horizontal ? cross_cell : axis_cell;
        if (!map_wall(map, column, row)) continue;
        const unsigned tile = map_tile_index(map, column, row);
        if (seen[tile]) continue;
        seen[tile] = true;
        hits[count++] = (struct wall_hit){(int32_t)column, (int32_t)row, (int32_t)tile};
    }
    if (!count) return WALL_NONE;
    const enum arcade_edge direction = horizontal ? (forward ? ARCADE_EDGE_RIGHT : ARCADE_EDGE_LEFT) :
        (forward ? ARCADE_EDGE_BOTTOM : ARCADE_EDGE_TOP);
    sprite->obstacles |= 1u << direction;
    const int64_t start = forward ? axis_cell * map->size - far - 1 : (axis_cell + 1) * map->size - near;
    if (horizontal) sprite->x_fp = SUBPIXELS * start + sprite->width * HALF_PIXEL;
    else sprite->y_fp = SUBPIXELS * start + sprite->height * HALF_PIXEL;
    for (unsigned i = 0; i < count && blocks_on_wall(sprite); i++) {
        dispatch_wall_hits(slot, hits[i].column, hits[i].row, hits[i].color);
    }
    if (sprite->flags & ARCADE_DESTROY_ON_WALL) game_destroy(slot);
    if (!blocks_on_wall(sprite)) return WALL_NONE;
    int32_t *speed = horizontal ? &sprite->vx_fp : &sprite->vy_fp;
    if (sprite->flags & ARCADE_BOUNCE_ON_WALL) {
        if (forward ? *speed > 0 : *speed < 0) {
            *speed = -*speed;
            return WALL_BOUNCE;
        }
        return WALL_NONE;
    }
    *speed = 0;
    return WALL_STOP;
}

void game_register_tile_overlap(int32_t kind, const struct arcade_image *tile,
        arcade_location_callback callback) {
    if (tile_overlap_count == ARCADE_MAX_TILE_OVERLAP_HANDLERS) {
        SDL_SetError("Too many Arcade tile overlap callbacks");
        fail("Register Arcade tile overlap");
    }
    tile_overlap_handlers[tile_overlap_count++] = (struct tile_overlap_handler){kind, tile, callback};
}

static void run_tile_handlers(uint64_t handlers, unsigned slot, int32_t column, int32_t row) {
    const struct sprite_slots previous_borrows = borrowed_overlap_slots;
    add_slot(&borrowed_overlap_slots, slot);
    tile_chain->inside_callback = true;
    for (unsigned index = 0; index < tile_overlap_count && !tile_chain->suspended; index++) {
        const uint64_t bit = UINT64_C(1) << index;
        if (!(handlers & bit)) continue;
        handlers &= ~bit;
        tile_overlap_handlers[index].callback(slot, column, row);
        if (tile_chain->child && !tile_chain->suspended) {
            SDL_SetError("Arcade tile callback has a suspended move without a continuation");
            fail("Resume Arcade tile callback");
        }
    }
    tile_chain->inside_callback = false;
    borrowed_overlap_slots = previous_borrows;
    if (tile_chain->suspended) {
        tile_chain->handlers = handlers;
        tile_chain->sprite = game_capture_sprite(slot);
        tile_chain->current = (struct tile_contact){column, row};
    }
}

static void dispatch_tile_overlaps(unsigned slot, int32_t column, int32_t row) {
    if (!tilemap) return;
    // PXT Location retains the TileMap object, whose data can change.
    const struct arcade_image *tile = map_tile_art(tilemap, map_tile_index(tilemap, column, row));
    uint64_t matches = 0;
    for (unsigned index = 0; index < tile_overlap_count; index++) {
        const struct tile_overlap_handler *handler = &tile_overlap_handlers[index];
        if ((handler->kind == sprites[slot].kind) && tile_images_equal(tile, handler->tile)) matches |= UINT64_C(1) << index;
    }
    // Retain the preselected handlers even if the first changes the current tile.
    run_tile_handlers(matches, slot, column, row);
}

static void continue_tile_contacts(void) {
    while (tile_chain->next < tile_chain->count && !tile_chain->suspended && !hud.game_over) {
        if (!current_sprite_ref(tile_chain->sprite)) break;
        const struct tile_contact contact = tile_chain->contacts[tile_chain->next++];
        dispatch_tile_overlaps(tile_chain->sprite.slot, contact.column, contact.row);
    }
    if (!tile_chain->suspended) tile_chain->count = 0;
}

static void observe_tile_overlap(unsigned slot, const struct arcade_tilemap *map) {
    if (tile_chain->suspended || !watches_tile_overlap(sprites[slot].kind)) return;
    const struct arcade_sprite *sprite = &sprites[slot];
    if (!sprite->alive || sprite->destroyed || sprite->flags & (ARCADE_RELATIVE_TO_CAMERA | ARCADE_GHOST_THROUGH_TILES)) return;
    const struct wall_bounds ink = ink_bounds(sprite);
    const int64_t x = sprite->x_fp - sprite->width * HALF_PIXEL, y = sprite->y_fp - sprite->height * HALF_PIXEL;
    const int size = SUBPIXELS * map->size;
    const int64_t left = floor_divide(x + SUBPIXELS * ink.left + HALF_PIXEL, size);
    const int64_t right = floor_divide(x + SUBPIXELS * ink.right + HALF_PIXEL, size);
    const int64_t top = floor_divide(y + SUBPIXELS * ink.top + HALF_PIXEL, size);
    const int64_t bottom = floor_divide(y + SUBPIXELS * ink.bottom + HALF_PIXEL, size);
    struct tile_contact contacts[MAX_CONTACT_AXIS * MAX_CONTACT_AXIS];
    unsigned count = 0;
    for (int64_t column = left; column <= right; column++) {
        for (int64_t row = top; row <= bottom; row++) {
            if (map_wall(map, column, row) && !(sprite->flags & ARCADE_GHOST_THROUGH_WALLS)) continue;
            contacts[count].column = (int32_t)column;
            contacts[count++].row = (int32_t)row;
        }
    }
    for (unsigned index = 0; index < count; index++) {
        const int32_t column = contacts[index].column, row = contacts[index].row;
        dispatch_tile_overlaps(slot, column, row);
        if (tile_chain->suspended) {
            tile_chain->sprite = game_capture_sprite(slot);
            tile_chain->next = 0;
            tile_chain->count = count - index - 1;
            memcpy(tile_chain->contacts, contacts + index + 1,
                tile_chain->count * sizeof(*contacts));
            break;
        }
    }
}

static struct motion_wall_response move_sprite_on_chain(unsigned slot, int64_t x_fp, int64_t y_fp) {
    const int64_t limit = SUBPIXELS * (int64_t)POSITION_LIMIT;
    if (x_fp < -limit || x_fp > limit || y_fp < -limit || y_fp > limit) {
        SDL_SetError("Arcade coordinate is outside the guarded fixed-point range");
        fail("Move Arcade sprite");
    }
    struct arcade_sprite *sprite = &sprites[slot];
    const int64_t dx = x_fp - sprite->x_fp, dy = y_fp - sprite->y_fp;
    sprite->x_fp = x_fp;
    sprite->y_fp = y_fp;
    const struct arcade_tilemap *map = sprite->dialog_depth ? NULL : tilemap;
    struct motion_wall_response walls = {0};
    if (!map) return walls;
    if (llabs(round_wall_coordinate(dx)) > WALL_STEP || llabs(round_wall_coordinate(dy)) > WALL_STEP) {
        // Direct jumps only try to resolve clipping at the destination.
        sprite->clipping = is_on_wall(sprite, map) && !resolve_clipping(sprite, map);
        return walls;
    }
    if (sprite->clipping && !is_on_wall(sprite, map)) sprite->clipping = false;
    if (blocks_on_wall(sprite)) {
        const struct wall_bounds ink = ink_bounds(sprite);
        if (dx) walls.x = collide_axis(slot, map, ink, true, dx > 0, dy);
        if (dy && blocks_on_wall(sprite)) walls.y = collide_axis(slot, map, ink, false, dy > 0, 0);
    }
    observe_tile_overlap(slot, map);
    return walls;
}

static struct motion_wall_response move_sprite(unsigned slot, int64_t x_fp, int64_t y_fp) {
    if (!tile_chain->inside_callback) return move_sprite_on_chain(slot, x_fp, y_fp);
    struct tile_contact_chain *parent = tile_chain;
    if (parent->child) {
        SDL_SetError("Arcade tile callback already has a suspended move");
        fail("Move Arcade sprite");
    }
    struct tile_contact_chain *child = available_tile_chain();
    tile_chain = child;
    const struct motion_wall_response response = move_sprite_on_chain(slot, x_fp, y_fp);
    child->in_use = false;
    tile_chain = parent;
    if (child->suspended) {
        child->parent = parent;
        parent->child = child;
    }
    return response;
}

static int32_t project_fixed(int64_t fixed, enum arcade_rounding rounding) {
    if (rounding == ARCADE_CEIL) return (int32_t)-floor_divide(-fixed, SUBPIXELS);
    return (int32_t)floor_divide(fixed + (rounding == ARCADE_ROUND ? HALF_PIXEL : 0), SUBPIXELS);
}

int32_t game_sprite_center(unsigned slot, bool horizontal, enum arcade_rounding rounding) {
    const struct arcade_sprite *sprite = &sprites[slot];
    return project_fixed(horizontal ? sprite->x_fp : sprite->y_fp, rounding);
}

bool game_is_hitting_tile(unsigned slot, enum arcade_edge edge) {
    return (sprites[slot].obstacles & (1u << edge)) != 0;
}

int32_t game_number_round(double value, enum arcade_rounding rounding, const char *source, int line) {
    const double lower = floor(value);
    const double rounded = rounding == ARCADE_TRUNC ? trunc(value) : rounding == ARCADE_CEIL ? ceil(value) :
        rounding == ARCADE_ROUND && value - lower >= 0.5 ? lower + 1 : lower;
    if (!isfinite(rounded) || rounded < INT32_MIN || rounded > INT32_MAX) {
        fprintf(stderr, "%s:%d: Rounded Arcade number is outside the signed 32-bit range.\n", source, line);
        exit(EXIT_FAILURE);
    }
    return (int32_t)rounded;
}

int32_t game_to_int32(double value) {
    if (!isfinite(value)) return 0;
    double bits = fmod(trunc(value), 4294967296.0);
    if (bits < 0) bits += 4294967296.0;
    return (int32_t)(bits > INT32_MAX ? bits - 4294967296.0 : bits);
}

static bool horizontal_edge(enum arcade_edge edge) {
    return edge == ARCADE_EDGE_LEFT || edge == ARCADE_EDGE_RIGHT;
}

static int64_t sprite_edge_offset(const struct arcade_sprite *sprite, enum arcade_edge edge) {
    const int size = horizontal_edge(edge) ? sprite->width : sprite->height;
    return (edge == ARCADE_EDGE_LEFT || edge == ARCADE_EDGE_TOP ? -size : size) * HALF_PIXEL;
}

static int64_t sprite_edge_fixed(unsigned slot, enum arcade_edge edge) {
    const struct arcade_sprite *sprite = &sprites[slot];
    return (horizontal_edge(edge) ? sprite->x_fp : sprite->y_fp) + sprite_edge_offset(sprite, edge);
}

int32_t game_sprite_edge(unsigned slot, enum arcade_edge edge, const char *source, int line) {
    const int64_t fixed = sprite_edge_fixed(slot, edge);
    if (fixed % SUBPIXELS) {
        fprintf(stderr, "%s:%d: Use Math.floor, Math.ceil or Math.round to read a fractional Arcade sprite edge.\n", source, line);
        exit(EXIT_FAILURE);
    }
    return (int32_t)(fixed / SUBPIXELS);
}

int32_t game_sprite_edge_rounded(unsigned slot, enum arcade_edge edge, enum arcade_rounding rounding) {
    return project_fixed(sprite_edge_fixed(slot, edge), rounding);
}

void game_set_edge(unsigned slot, enum arcade_edge edge, int32_t coordinate) {
    const struct arcade_sprite *sprite = &sprites[slot];
    const int64_t center = SUBPIXELS * (int64_t)coordinate - sprite_edge_offset(sprite, edge);
    const bool horizontal = horizontal_edge(edge);
    move_sprite(slot, horizontal ? center : sprite->x_fp, horizontal ? sprite->y_fp : center);
}

int32_t game_sprite_size(unsigned slot, bool horizontal) {
    return horizontal ? sprites[slot].width : sprites[slot].height;
}

void game_projectile(unsigned slot, int width, int height, const unsigned char *pixels,
        int32_t kind, double vx, double vy, int from) {
    const struct arcade_sprite_ref ref = {slot, sprite_generation + 1};
    game_sprite(slot, width, height, pixels, kind ? kind : 1);
    if (!live_sprite_ref(ref)) return;
    game_velocity_precise(slot, vx, vy);
    if (from >= 0) {
        move_sprite(slot, sprites[from].x_fp, sprites[from].y_fp);
    } else {
        const struct arcade_camera *state = current_camera();
        const bool has_tilemap = !sprites[slot].dialog_depth && tilemap;
        const int half_width = sprites[slot].width / 2, half_height = sprites[slot].height / 2;
        const int x_offset = has_tilemap ? -half_width : half_width - 1;
        const int y_offset = has_tilemap ? -half_height : half_height - 1;
        const int64_t x = state->x + (vx < 0 ? WIDTH + x_offset : vx > 0 ? -x_offset : 0);
        const int64_t y = state->y + (vy < 0 ? HEIGHT + y_offset : vy > 0 ? -y_offset : 0);
        move_sprite(slot, x * SUBPIXELS, y * SUBPIXELS);
    }
    sprites[slot].flags |= ARCADE_AUTO_DESTROY | ARCADE_DESTROY_ON_WALL;
}

struct arcade_sprite_ref game_spawn_projectile(int width, int height, const unsigned char *pixels,
        int32_t kind, double vx, double vy, int from, const char *source, int line) {
    const struct arcade_sprite_ref ref = reserve_sprite_slot(source, line);
    game_projectile(ref.slot, width, height, pixels, kind, vx, vy, from);
    return ref;
}

void game_position(unsigned slot, int32_t x, int32_t y) {
    move_sprite(slot, SUBPIXELS * (int64_t)x, SUBPIXELS * (int64_t)y);
}

void game_set_axis(unsigned slot, bool horizontal, int32_t coordinate) {
    const struct arcade_sprite *sprite = &sprites[slot];
    const int64_t center = SUBPIXELS * (int64_t)coordinate;
    move_sprite(slot, horizontal ? center : sprite->x_fp, horizontal ? sprite->y_fp : center);
}

void game_move(unsigned slot, int64_t dx, int64_t dy) {
    const struct arcade_sprite *sprite = &sprites[slot];
    move_sprite(slot, sprite->x_fp + SUBPIXELS * dx, sprite->y_fp + SUBPIXELS * dy);
}

static int32_t checked_speed(int32_t speed) {
    if (speed < -POSITION_LIMIT || speed > POSITION_LIMIT) {
        SDL_SetError("Arcade velocity is outside the guarded fixed-point range");
        fail("Set Arcade sprite velocity");
    }
    return speed;
}

void game_set_velocity(unsigned slot, int32_t x, int32_t y) {
    sprites[slot].vx_fp = SUBPIXELS * checked_speed(x);
    sprites[slot].vy_fp = SUBPIXELS * checked_speed(y);
}

void game_set_velocity_axis(unsigned slot, bool horizontal, int32_t speed) {
    const int32_t fixed = SUBPIXELS * checked_speed(speed);
    if (horizontal) sprites[slot].vx_fp = fixed;
    else sprites[slot].vy_fp = fixed;
}

static int32_t *motion_rate(unsigned slot, bool horizontal, bool friction) {
    struct arcade_sprite *sprite = &sprites[slot];
    if (friction) return horizontal ? &sprite->fx_fp : &sprite->fy_fp;
    return horizontal ? &sprite->ax_fp : &sprite->ay_fp;
}

void game_set_motion_rate(unsigned slot, bool horizontal, bool friction, int32_t rate) {
    // PXT multiplies Fx8 rates by the capped 100 ms frame time with Math.imul.
    enum { RATE_LIMIT = INT32_MAX / SUBPIXELS / MAX_TIME_STEP };
    if (friction && rate < 0) rate = 0;
    if (rate < -RATE_LIMIT || rate > RATE_LIMIT) {
        SDL_SetError("Arcade acceleration or friction is outside the guarded fixed-point range");
        fail("Set Arcade sprite motion rate");
    }
    *motion_rate(slot, horizontal, friction) = SUBPIXELS * rate;
}

int32_t game_sprite_motion_rate(unsigned slot, bool horizontal, bool friction) {
    return *motion_rate(slot, horizontal, friction) / SUBPIXELS;
}

static int32_t velocity_fixed(unsigned slot, bool horizontal) {
    return horizontal ? sprites[slot].vx_fp : sprites[slot].vy_fp;
}

int32_t game_sprite_velocity(unsigned slot, bool horizontal, const char *source, int line) {
    const int32_t fixed = velocity_fixed(slot, horizontal);
    if (fixed % SUBPIXELS) {
        fprintf(stderr, "%s:%d: Use Math.floor, Math.ceil or Math.round to read fractional Arcade velocity.\n", source, line);
        exit(EXIT_FAILURE);
    }
    return fixed / SUBPIXELS;
}

int32_t game_sprite_velocity_rounded(unsigned slot, bool horizontal, enum arcade_rounding rounding) {
    return project_fixed(velocity_fixed(slot, horizontal), rounding);
}

double game_sprite_coordinate(unsigned slot, enum arcade_coordinate coordinate) {
    const struct arcade_sprite *sprite = &sprites[slot];
    switch (coordinate) {
    case ARCADE_COORD_X: return sprite->x_fp / (double)SUBPIXELS;
    case ARCADE_COORD_Y: return sprite->y_fp / (double)SUBPIXELS;
    case ARCADE_COORD_VX: return sprite->vx_fp / (double)SUBPIXELS;
    case ARCADE_COORD_VY: return sprite->vy_fp / (double)SUBPIXELS;
    default: return sprite_edge_fixed(slot, (enum arcade_edge)(coordinate - ARCADE_COORD_LEFT)) / (double)SUBPIXELS;
    }
}

static int64_t precise_fixed(double value) {
    if (!isfinite(value) || fabs(value) > POSITION_LIMIT + 64) {
        SDL_SetError("Arcade coordinate or velocity is outside the guarded fixed-point range");
        fail("Write Arcade sprite position or velocity");
    }
    return (int64_t)(value * SUBPIXELS);
}

static void move_along_path(unsigned slot, double x, double y) {
    const struct arcade_sprite *sprite = &sprites[slot];
    const int64_t dx = precise_fixed(x - sprite->x_fp / (double)SUBPIXELS);
    const int64_t dy = precise_fixed(y - sprite->y_fp / (double)SUBPIXELS);
    move_sprite(slot, sprite->x_fp + dx, sprite->y_fp + dy);
}

void game_position_precise(unsigned slot, double x, double y) {
    const struct arcade_sprite *sprite = &sprites[slot];
    const int64_t half_width = sprite->width * HALF_PIXEL;
    const int64_t half_height = sprite->height * HALF_PIXEL;
    // PXT converts each setPosition delta to Fx8. A nonfinite delta is zero.
    const int64_t center_x = isfinite(x) ? precise_fixed(x - sprite->width / 2.0) + half_width : sprite->x_fp;
    const int64_t center_y = isfinite(y) ? precise_fixed(y - sprite->height / 2.0) + half_height : sprite->y_fp;
    move_sprite(slot, center_x, center_y);
}

static int32_t precise_speed(double value) {
    // PXT's Fx8 conversion projects Infinity and NaN to zero.
    if (!isfinite(value)) return 0;
    if (fabs(value) > POSITION_LIMIT) {
        SDL_SetError("Arcade velocity is outside the guarded fixed-point range");
        fail("Set Arcade sprite velocity");
    }
    return (int32_t)(value * SUBPIXELS);
}

void game_velocity_precise(unsigned slot, double x, double y) {
    struct arcade_sprite *sprite = &sprites[slot];
    sprite->vx_fp = precise_speed(x);
    sprite->vy_fp = precise_speed(y);
}

void game_write_coordinate(unsigned slot, enum arcade_coordinate coordinate, double value, int adjustment) {
    struct arcade_sprite *sprite = &sprites[slot];
    if (adjustment) value = game_sprite_coordinate(slot, coordinate) + adjustment * value;
    if (coordinate == ARCADE_COORD_VX || coordinate == ARCADE_COORD_VY) {
        const int32_t fixed = precise_speed(value);
        if (coordinate == ARCADE_COORD_VX) sprite->vx_fp = fixed;
        else sprite->vy_fp = fixed;
        return;
    }
    const bool horizontal = coordinate == ARCADE_COORD_X || coordinate == ARCADE_COORD_LEFT || coordinate == ARCADE_COORD_RIGHT;
    const int size = horizontal ? sprite->width : sprite->height;
    if (coordinate == ARCADE_COORD_X || coordinate == ARCADE_COORD_Y) value -= size / 2.0;
    else if (coordinate == ARCADE_COORD_RIGHT || coordinate == ARCADE_COORD_BOTTOM) value -= size;
    // Property setters convert the destination edge, rather than a delta.
    const int64_t edge = isfinite(value) ? precise_fixed(value) : 0;
    const int64_t center = edge + size * HALF_PIXEL;
    move_sprite(slot, horizontal ? center : sprite->x_fp, horizontal ? sprite->y_fp : center);
}

void game_control_player_sprite(unsigned player, unsigned slot, int32_t x, int32_t y) {
    if (slot >= MAX_SPRITES || !sprites[slot].alive) return;
    struct arcade_sprite *sprite = &sprites[slot];
    struct arcade_sprite_control *control = &sprite->controls[player - 1];
    if (control->x && !x) sprite->vx_fp = 0;
    if (control->y && !y) sprite->vy_fp = 0;
    control->x = checked_speed(x);
    control->y = checked_speed(y);
    control->registered = true;
}

void game_control_sprite(unsigned slot, int32_t x, int32_t y) {
    game_control_player_sprite(1, slot, x, y);
}

void game_stop_player_control(unsigned player, unsigned slot) {
    if (slot < MAX_SPRITES) sprites[slot].controls[player - 1] = (struct arcade_sprite_control){0};
}

void game_stop_control(unsigned slot) {
    game_stop_player_control(1, slot);
}

static struct multiplayer_binding {
    struct arcade_sprite_ref sprite;
    int32_t x, y;
    bool controls;
} multiplayer_bindings[MAX_DIALOG_DEPTH + 1][ARCADE_PLAYERS];

struct arcade_sprite_ref game_mp_player_sprite(unsigned player) {
    return multiplayer_bindings[current_dialog_depth()][player - 1].sprite;
}

void game_mp_bind_sprite(unsigned player, struct arcade_sprite_ref sprite) {
    struct multiplayer_binding *binding = &multiplayer_bindings[current_dialog_depth()][player - 1];
    if (binding->controls && live_sprite_ref(binding->sprite)) {
        game_stop_player_control(player, binding->sprite.slot);
    }
    binding->sprite = sprite;
    if (binding->controls && live_sprite_ref(sprite)) {
        game_control_player_sprite(player, sprite.slot, binding->x, binding->y);
    }
}

void game_mp_move_with_buttons(unsigned player, int32_t x, int32_t y) {
    struct multiplayer_binding *binding = &multiplayer_bindings[current_dialog_depth()][player - 1];
    binding->controls = true;
    binding->x = x;
    binding->y = y;
    if (live_sprite_ref(binding->sprite)) game_control_player_sprite(player, binding->sprite.slot, x, y);
}

static void update_controlled_sprites(void) {
    // When several players control one sprite, PXT applies them in player order.
    for (unsigned player = 1; player <= ARCADE_PLAYERS; player++) {
        const int x = game_player_button_pressed(player, ARCADE_BUTTON_RIGHT) -
            game_player_button_pressed(player, ARCADE_BUTTON_LEFT);
        const int y = game_player_button_pressed(player, ARCADE_BUTTON_DOWN) -
            game_player_button_pressed(player, ARCADE_BUTTON_UP);
        const int diagonal = 181; // Arcade truncates 256 / sqrt(2) for digital input.
        for (unsigned index = 0; index < draw_count; index++) {
            struct arcade_sprite *sprite = &sprites[creation_order[index]];
            struct arcade_sprite_control *control = &sprite->controls[player - 1];
            if (!control->registered) continue;
            const int32_t horizontal = control->x, vertical = control->y;
            if (control->had_input) {
                if (horizontal) sprite->vx_fp = 0;
                if (vertical) sprite->vy_fp = 0;
            }
            control->had_input = x || y;
            if (control->had_input) {
                const int scale = horizontal && vertical && x && y ? diagonal : SUBPIXELS;
                if (horizontal) sprite->vx_fp = x * scale * horizontal;
                if (vertical) sprite->vy_fp = y * scale * vertical;
            }
        }
    }
}

static bool has_screen_edges(const struct arcade_sprite *sprite) {
    return (sprite->flags & ARCADE_STAY_IN_SCREEN) ||
        ((sprite->flags & ARCADE_BOUNCE_ON_WALL) && !tilemap);
}

static int64_t screen_edge_offset(int64_t start, int64_t end, int64_t viewport, int size) {
    const int64_t before = start - viewport;
    return before < 0 ? before : larger64(end - viewport - size * SUBPIXELS, 0);
}

static bool constrain_to_screen(unsigned slot, struct wall_bounds ink, bool horizontal) {
    struct arcade_sprite *sprite = &sprites[slot];
    if (horizontal && camera.follow >= 0) {
        const struct arcade_sprite *followed = &sprites[camera.follow];
        if (followed->x_fp != camera.followed_x || followed->y_fp != camera.followed_y) update_camera(&camera);
    }
    const int64_t start = horizontal ? sprite->x_fp - sprite->width * HALF_PIXEL : sprite->y_fp - sprite->height * HALF_PIXEL;
    const int first = horizontal ? ink.left : ink.top, last = horizontal ? ink.right : ink.bottom;
    const int64_t offset = screen_edge_offset(start + SUBPIXELS * first, start + SUBPIXELS * last,
        (horizontal ? camera.x : camera.y) * SUBPIXELS, horizontal ? WIDTH : HEIGHT);
    if (!offset) return false;
    if (horizontal) move_sprite(slot, sprite->x_fp - offset, sprite->y_fp);
    else move_sprite(slot, sprite->x_fp, sprite->y_fp - offset);
    return true;
}

static bool reversed_velocity(int32_t before, int32_t after) {
    return before && after && (before < 0) != (after < 0);
}

static int32_t clamp_velocity(int64_t speed) {
    return (int32_t)smaller64(larger64(speed, -MAX_SPEED * SUBPIXELS), MAX_SPEED * SUBPIXELS);
}

static int integrate_axis(int32_t *speed, int32_t acceleration, int32_t friction, int millis) {
    const int32_t previous = clamp_velocity(*speed);
    int64_t next = *speed;
    if (acceleration) {
        next += acceleration * millis / 1000;
    } else if (friction) {
        const int drag = friction * millis / 1000;
        next = next < 0 ? smaller64(0, next + drag) : larger64(0, next - drag);
    }
    *speed = clamp_velocity(next);
    // PXT averages the entering and leaving speeds with a truncated half-frame duration.
    return (previous + *speed) * (millis / 2) / 1000;
}

struct moving_sprite {
    struct arcade_sprite_ref ref;
    int dx, dy, sx, sy;
    bool active;
};

static struct moving_sprite sprite_motion(unsigned slot, int millis) {
    struct arcade_sprite *sprite = &sprites[slot];
    const int dx = integrate_axis(&sprite->vx_fp, sprite->ax_fp, sprite->fx_fp, millis);
    const int dy = integrate_axis(&sprite->vy_fp, sprite->ay_fp, sprite->fy_fp, millis);
    int sx = dx, sy = dy;
    while (abs(sx) > MAX_STEP || abs(sy) > MAX_STEP) {
        if (abs(sx) > MIN_STEP) sx /= 2;
        if (abs(sy) > MIN_STEP) sy /= 2;
    }
    return (struct moving_sprite){game_capture_sprite(slot), dx, dy, sx, sy, true};
}

static int motion_steps(int millis) {
    return (millis * MAX_SPEED / 2 + 500) / 1000;
}

static int motion_step(int remaining, int stride) {
    return abs(stride) > abs(remaining) ? remaining : stride;
}

static bool motion_remaining(const struct moving_sprite *motion) {
    return abs(motion->dx) > SUBPIXELS / 10 || abs(motion->dy) > SUBPIXELS / 10;
}

static struct {
    struct moving_sprite moving[MAX_SPRITES];
    struct arcade_sprite_ref frame_sprites[MAX_SPRITES];
    unsigned count, index, stationary, frame_sprite_count;
    int steps, step;
    struct sprite_slots processed;
    uint64_t delta, restart_poll_origin, restart_at;
    bool active, remaining, restored;
    enum { MOTION_MOVE, MOTION_SCREEN_X, MOTION_SCREEN_Y, MOTION_FINISH } phase;
    struct motion_wall_response walls;
    struct wall_bounds screen_ink;
    bool screen_edges, screen_collision;
    int x, y;
    int32_t vx, vy;
} physics;

struct sprite_follow {
    struct arcade_sprite_ref follower, target;
    double speed, turn_rate;
};

struct scene_followers {
    struct sprite_follow entries[MAX_SPRITES];
    uint64_t millis, last_update;
    unsigned count;
    bool initialized;
};

static struct scene_followers followers[MAX_DIALOG_DEPTH + 1];

struct follow_frame {
    struct sprite_follow entries[MAX_SPRITES];
    unsigned count, next;
    uint64_t physics_delta;
    double seconds;
    bool active;
    enum { FOLLOW_MOVE, FOLLOW_SNAP_Y, FOLLOW_STOP } phase;
};

static struct follow_frame root_follow_frame;

static void remove_follower(struct scene_followers *scene, unsigned index) {
    scene->count--;
    memmove(scene->entries + index, scene->entries + index + 1,
        (scene->count - index) * sizeof(*scene->entries));
}

static bool following_sprite_live(struct arcade_sprite_ref ref) {
    return live_sprite_ref(ref) && !sprites[ref.slot].destroyed && !sprites[ref.slot].destroying;
}

static void prune_followers(struct scene_followers *scene) {
    for (unsigned index = scene->count; index > 0; index--) {
        const struct sprite_follow entry = scene->entries[index - 1];
        if (following_sprite_live(entry.follower) && following_sprite_live(entry.target)) continue;
        if (current_sprite_ref(entry.follower)) game_set_velocity(entry.follower.slot, 0, 0);
        remove_follower(scene, index - 1);
    }
}

void game_follow_sprite(unsigned slot, int target, double speed, double turn_rate) {
    if (slot >= MAX_SPRITES || target == (int)slot) return;
    if (!isfinite(speed) || !isfinite(turn_rate) || speed < 0 || speed > POSITION_LIMIT ||
            turn_rate < 0 || turn_rate > INT32_MAX) {
        SDL_SetError("Arcade follow requires a bounded nonnegative speed and turn rate");
        fail("Set Arcade sprite following");
    }
    const struct arcade_sprite_ref follower = game_capture_sprite(slot);
    struct scene_followers *scene = &followers[current_dialog_depth()];
    if (!scene->initialized) {
        scene->initialized = true;
        scene->last_update = scene->millis;
    }
    unsigned index = 0;
    while (index < scene->count && !same_sprite(scene->entries[index].follower, follower)) index++;
    if (target < 0 || target >= MAX_SPRITES || !speed) {
        if (index < scene->count) {
            remove_follower(scene, index);
            game_set_velocity(slot, 0, 0);
        }
        return;
    }
    if (index == scene->count) {
        if (scene->count == MAX_SPRITES) {
            prune_followers(scene);
            if (scene->count == MAX_SPRITES) {
                SDL_SetError("Arcade scene has no free follower entries");
                fail("Set Arcade sprite following");
            }
            index = scene->count;
        }
        scene->count++;
    }
    scene->entries[index] = (struct sprite_follow){follower, game_capture_sprite((unsigned)target), speed, turn_rate};
}

static void begin_follow_frame(struct follow_frame *frame, unsigned depth, uint64_t delta) {
    struct scene_followers *scene = &followers[depth];
    scene->millis += delta;
    frame->physics_delta = delta;
    if (!scene->initialized) return;
    frame->seconds = (scene->millis - scene->last_update) / 1000.0;
    scene->last_update = scene->millis;
    frame->count = scene->count;
    frame->next = 0;
    frame->phase = FOLLOW_MOVE;
    frame->active = frame->count != 0;
    memcpy(frame->entries, scene->entries, frame->count * sizeof(*frame->entries));
}

static void resume_follow_frame(struct follow_frame *frame, unsigned depth) {
    const bool already_waiting = tile_chain->suspended;
    while (frame->next < frame->count && !hud.game_over) {
        const struct sprite_follow entry = frame->entries[frame->next];
        const unsigned self = entry.follower.slot, target = entry.target.slot;
        if (!following_sprite_live(entry.follower) || !following_sprite_live(entry.target)) {
            if (current_sprite_ref(entry.follower)) game_set_velocity(self, 0, 0);
            frame->phase = FOLLOW_MOVE;
            frame->next++;
            continue;
        }
        const int64_t dx = sprites[target].x_fp - sprites[self].x_fp;
        const int64_t dy = sprites[target].y_fp - sprites[self].y_fp;
        if (frame->phase == FOLLOW_MOVE && llabs(dx) < 2 * SUBPIXELS && llabs(dy) < 2 * SUBPIXELS) {
            frame->phase = FOLLOW_SNAP_Y;
            move_sprite(self, sprites[target].x_fp, sprites[self].y_fp);
            if (!already_waiting && tile_chain->suspended) return;
            continue;
        }
        if (frame->phase == FOLLOW_SNAP_Y) {
            frame->phase = FOLLOW_STOP;
            move_sprite(self, sprites[self].x_fp, sprites[target].y_fp);
            if (!already_waiting && tile_chain->suspended) return;
            continue;
        }
        if (frame->phase == FOLLOW_STOP) {
            game_set_velocity(self, 0, 0);
            frame->phase = FOLLOW_MOVE;
            frame->next++;
            continue;
        }
        const double change = frame->seconds * entry.turn_rate * (entry.speed / 50.0);
        const double angle = atan2((double)dy, (double)dx);
        const double vx = sprites[self].vx_fp / (double)SUBPIXELS;
        const double vy = sprites[self].vy_fp / (double)SUBPIXELS;
        game_velocity_precise(self, vx + fmax(-change, fmin(change, cos(angle) * entry.speed - vx)),
            vy + fmax(-change, fmin(change, sin(angle) * entry.speed - vy)));
        frame->next++;
    }
    frame->active = false;
    prune_followers(&followers[depth]);
}

static bool root_frame_in_progress(void) {
    return root_follow_frame.active || physics.active || root_animation_frame.active;
}

static void begin_physics(uint64_t delta) {
    const int millis = delta < MAX_TIME_STEP ? (int)delta : MAX_TIME_STEP;
    physics.active = true;
    physics.delta = delta;
    physics.steps = motion_steps(millis);
    physics.step = 0;
    physics.count = physics.index = physics.stationary = 0;
    physics.processed = (struct sprite_slots){0};
    physics.phase = MOTION_MOVE;
    physics.frame_sprite_count = draw_count;
    for (unsigned index = 0; index < draw_count; index++) {
        const unsigned slot = creation_order[index];
        physics.frame_sprites[index] = game_capture_sprite(slot);
        struct arcade_sprite *sprite = &sprites[slot];
        if (sprite->vx_fp || sprite->vy_fp) sprite->obstacles = 0;
        if (!sprite->vx_fp && !sprite->vy_fp && !sprite->ax_fp && !sprite->ay_fp && !has_screen_edges(sprite) &&
            !watches_overlap(sprite->kind) && !(tilemap && watches_tile_overlap(sprite->kind))) continue;
        physics.moving[physics.count++] = sprite_motion(slot, millis);
    }
    physics.remaining = false;
    if (!physics.count) physics.step = physics.steps;
}

static void resume_motion(struct moving_sprite *motion) {
    const unsigned slot = motion->ref.slot;
    struct arcade_sprite *sprite = &sprites[slot];
    if (physics.phase == MOTION_MOVE) {
        physics.x = motion_step(motion->dx, motion->sx);
        physics.y = motion_step(motion->dy, motion->sy);
        physics.vx = sprite->vx_fp;
        physics.vy = sprite->vy_fp;
        const int64_t next_x = sprite->x_fp + physics.x, next_y = sprite->y_fp + physics.y;
        insert_overlap_sprite(slot, next_x, next_y);
        physics.walls = move_sprite(slot, next_x, next_y);
        physics.phase = MOTION_SCREEN_X;
        if (tile_chain->suspended) return;
    }
    if (physics.phase == MOTION_SCREEN_X) {
        physics.phase = MOTION_SCREEN_Y;
        physics.screen_edges = sprite->alive && has_screen_edges(sprite);
        physics.screen_collision = false;
        if (physics.screen_edges) {
            physics.screen_ink = ink_bounds(sprite);
            physics.screen_collision = constrain_to_screen(slot, physics.screen_ink, true);
        }
        if (tile_chain->suspended) return;
    }
    if (physics.phase == MOTION_SCREEN_Y) {
        physics.phase = MOTION_FINISH;
        if (physics.screen_collision && (sprite->flags & ARCADE_BOUNCE_ON_WALL)) sprite->vx_fp = -sprite->vx_fp;
        physics.screen_collision = physics.screen_edges && constrain_to_screen(slot, physics.screen_ink, false);
        if (tile_chain->suspended) return;
    }
    if (physics.screen_collision && (sprite->flags & ARCADE_BOUNCE_ON_WALL)) sprite->vy_fp = -sprite->vy_fp;
    add_slot(&physics.processed, slot);
    motion->dx = physics.walls.x == WALL_STOP || (physics.vx && !sprite->vx_fp) ? 0 : motion->dx - physics.x;
    motion->dy = physics.walls.y == WALL_STOP || (physics.vy && !sprite->vy_fp) ? 0 : motion->dy - physics.y;
    // MakeCode flips remaining tile motion at impact and again when
    // the next substep observes the reflected velocity.
    if ((physics.walls.x == WALL_BOUNCE) != reversed_velocity(physics.vx, sprite->vx_fp)) {
        motion->dx = -motion->dx;
        motion->sx = -motion->sx;
    }
    if ((physics.walls.y == WALL_BOUNCE) != reversed_velocity(physics.vy, sprite->vy_fp)) {
        motion->dy = -motion->dy;
        motion->sy = -motion->sy;
    }
    motion->active = sprite->alive && motion_remaining(motion);
    physics.phase = MOTION_MOVE;
    physics.remaining |= motion->active;
}

static void resume_physics(void) {
    // Visit each sprite before starting the next substep. Keep both cursors
    // when a contact opens a dialog so earlier motion is not integrated twice.
    while (physics.step < physics.steps) {
        while (physics.index < physics.count) {
            struct moving_sprite *motion = &physics.moving[physics.index];
            if (motion->active && live_sprite_ref(motion->ref)) resume_motion(motion);
            else physics.phase = MOTION_MOVE;
            if (tile_chain->suspended) return;
            physics.index++;
        }
        observe_overlaps();
        physics.index = 0;
        physics.step = physics.remaining ? physics.step + 1 : physics.steps;
        physics.remaining = false;
    }

    while (tilemap && tile_overlap_count && physics.stationary < physics.frame_sprite_count) {
        const struct arcade_sprite_ref sprite = physics.frame_sprites[physics.stationary++];
        if (live_sprite_ref(sprite) && !slot_present(&physics.processed, sprite.slot)) {
            observe_tile_overlap(sprite.slot, tilemap);
        }
        if (tile_chain->suspended) return;
    }
    physics.active = false;
}

enum { MUSIC_VOICES = 8, MELODY_PLAYERS = 5, MUSIC_WAITERS = 32, MUSIC_BLOCK = AUDIO_RATE * FRAME_PERIOD_MS / 1000 };

struct arcade_music_waiter {
    void (*resume)(void);
    struct arcade_fiber *fiber;
    uint64_t due;
    bool under_dialog;
};

struct arcade_music_voice {
    const struct arcade_score *score;
    uint64_t start, order;
    struct arcade_music_waiter waiter;
    bool loop;
    double gain;
    struct arcade_audio_span tone;
    struct arcade_score tone_score;
};

static struct arcade_music_voice music_voices[MUSIC_VOICES];
static struct arcade_music_waiter music_ready[MUSIC_WAITERS];
static void resume_music_fiber(struct arcade_fiber *fiber, bool under_dialog);
static void finish_frame_state(uint64_t delta);
static unsigned music_ready_count, music_starts, music_completions, music_stops;
static uint64_t music_order;
static int32_t music_volume = 128;
static int32_t music_tempo = 120;

int32_t game_music_tempo(void) {
    return music_tempo;
}

int32_t game_music_beat(int32_t numerator, int32_t denominator) {
    return (int32_t)((60000 * numerator) / ((int64_t)music_tempo * denominator));
}

void game_set_music_tempo(int32_t bpm, bool relative) {
    const int64_t next = (int64_t)bpm + (relative ? music_tempo : 0);
    if (next <= 0) return;
    const int32_t wrapped = game_to_int32((double)next);
    music_tempo = wrapped > 0 ? wrapped : 1;
}
static bool music_used;
static uint64_t music_output_end, music_pcm_frames, music_legacy_start;
static struct arcade_audio_span music_legacy_tone;
static unsigned music_peak;
static uint32_t music_pcm_hash;

int32_t game_music_volume(void) {
    return music_volume;
}

void game_set_music_volume(int32_t value) {
    music_used = true;
    music_volume = value < 0 ? 0 : value > 255 ? 255 : value;
    if (!music_volume && audio) SDL_ClearQueuedAudio(audio);
}

static void wake_music_waiter(struct arcade_music_voice *voice, bool stopped) {
    if (!voice->waiter.resume && !voice->waiter.fiber) return;
    if (music_ready_count == MUSIC_WAITERS) {
        SDL_SetError("Arcade reached its limit of suspended music callbacks");
        fail("Resume Arcade music");
    }
    if (stopped) {
        const uint64_t now = clock_millis * (AUDIO_RATE / 1000);
        const uint64_t elapsed = now - voice->start;
        for (unsigned index = 0; index < voice->score->stop_count; index++) {
            const struct arcade_music_stop_point *point = &voice->score->stop_points[index];
            if (point->poll < elapsed) continue;
            voice->waiter.due = voice->start + point->queued;
            break;
        }
    }
    music_ready[music_ready_count++] = voice->waiter;
    voice->waiter = (struct arcade_music_waiter){0};
}

static void play_score(const struct arcade_score *score, bool loop, bool shared, int volume,
        struct arcade_music_waiter waiter, bool owns_tone) {
    if (hud.game_over) return;
    music_used = true;
    const uint64_t now = clock_millis * (AUDIO_RATE / 1000);
    struct arcade_music_voice *slot = NULL, *latest_melody = NULL;
    unsigned melodies = 0;
    for (unsigned index = 0; index < MUSIC_VOICES; index++) {
        struct arcade_music_voice *voice = &music_voices[index];
        if (shared && voice->score == score) {
            slot = voice;
            break;
        }
        if (!slot && !voice->score) slot = voice;
        if (voice->score && voice->score->melody && (voice->loop || now < voice->start + voice->score->duration)) {
            melodies++;
            if (!latest_melody || voice->order > latest_melody->order) latest_melody = voice;
        }
    }
    // MakeCode removes the most recently registered melody when its stack is full.
    if (score->melody && melodies >= MELODY_PLAYERS && !(slot && slot->score)) slot = latest_melody;
    if (!slot) {
        SDL_SetError("Arcade reached its limit of simultaneous music playbacks");
        fail("Start Arcade music");
    }
    // A playable samples volume at launch. Fixed melodies apply their
    // requested volume on top of the global mixer level.
    wake_music_waiter(slot, true);
    const double level = music_volume / 255.0;
    *slot = (struct arcade_music_voice){.score = score, .start = now, .order = ++music_order,
        .waiter = waiter, .loop = loop, .gain = level * (volume < 0 ? level : volume / 255.0)};
    if (owns_tone) {
        slot->tone = score->spans[0];
        slot->tone_score = *score;
        slot->tone_score.spans = &slot->tone;
        slot->score = &slot->tone_score;
    }
    music_starts++;
}

void game_play_score(const struct arcade_score *score, bool loop, bool shared, int volume, void (*resume)(void)) {
    play_score(score, loop, shared, volume, (struct arcade_music_waiter){.resume = resume}, false);
}

void game_stop_music(void) {
    music_used = true;
    for (unsigned index = 0; index < MUSIC_VOICES; index++) {
        wake_music_waiter(&music_voices[index], true);
        music_voices[index].score = NULL;
    }
    music_legacy_tone.length = 0;
    if (audio) SDL_ClearQueuedAudio(audio);
    music_stops++;
}

static void tick_music(uint64_t millis) {
    if (hud.game_over) return;
    const uint64_t now = millis * (AUDIO_RATE / 1000);
    for (unsigned index = 0; index < MUSIC_VOICES; index++) {
        struct arcade_music_voice *voice = &music_voices[index];
        if (!voice->score || voice->loop) continue;
        if (now >= voice->start + voice->score->duration) wake_music_waiter(voice, false);
        // Background scores can release the mixer slot once their last sample plays.
        if (now >= voice->start + voice->score->end && !voice->waiter.resume && !voice->waiter.fiber) {
            music_completions++;
            voice->score = NULL;
        }
    }
    const unsigned pending = music_ready_count;
    unsigned ready_count = 0;
    struct arcade_music_waiter ready[MUSIC_WAITERS];
    music_ready_count = 0;
    for (unsigned index = 0; index < pending; index++) {
        const struct arcade_music_waiter waiter = music_ready[index];
        if (waiter.due <= now) ready[ready_count++] = waiter;
        else music_ready[music_ready_count++] = waiter;
    }
    for (unsigned index = 0; index < ready_count && !hud.game_over; index++) {
        if (ready[index].fiber) resume_music_fiber(ready[index].fiber, ready[index].under_dialog);
        else ready[index].resume();
    }
}

static double music_wave(unsigned wave, double turns, uint64_t sample) {
    const double phase = turns - floor(turns);
    switch (wave) {
        case 1: return 1.0 - 4.0 * fabs(phase - 0.5);
        case 2: return phase * 2.0 - 1.0;
        case 3: return sin(phase * 2.0 * 3.14159265358979323846);
        case 4:
        case 5: {
            uint32_t noise = (uint32_t)(wave == 4 ? (uint64_t)(turns * 2) : sample) ^ UINT32_C(0xa511e9b3);
            noise ^= noise >> 16;
            noise *= UINT32_C(0x7feb352d);
            noise ^= noise >> 15;
            return noise & 1 ? 1.0 : -1.0;
        }
        default: {
            const double duty = wave >= 11 && wave <= 15 ? (wave - 10) / 10.0 : 0.5;
            return phase < duty ? 1.0 : -1.0;
        }
    }
}

static void mix_music_span(double *mix, const struct arcade_audio_span *span, uint64_t origin,
        uint64_t first, uint64_t last, double gain) {
    const uint64_t start = origin + span->first, end = start + span->length;
    const uint64_t low = first > start ? first : start, high = last < end ? last : end;
    if (low >= high) return;
    for (uint64_t sample = low; sample < high; sample++) {
        const double age = (double)(sample - start), ratio = age / span->length;
        const double turns = span->phase + age *
            (span->frequency + 0.5 * (span->end_frequency - span->frequency) * ratio) / AUDIO_RATE;
        const double level = span->gain + ratio * (span->end_gain - span->gain);
        mix[sample - first] += music_wave(span->wave, turns, sample - origin) * level * gain * 4096.0;
    }
}

static void render_music(uint64_t millis) {
    if (!music_used) return;
    const uint64_t cursor = millis * (AUDIO_RATE / 1000);
    const uint64_t first = music_output_end > cursor ? music_output_end : cursor, last = cursor + MUSIC_BLOCK;
    if (first >= last) return;
    music_output_end = last;
    double mixed[MUSIC_BLOCK] = {0};
    for (unsigned index = 0; music_volume && index < MUSIC_VOICES; index++) {
        const struct arcade_music_voice *voice = &music_voices[index];
        const struct arcade_score *score = voice->score;
        if (!score || voice->start >= last) continue;
        uint64_t cycle = voice->start;
        if (voice->loop && first > cycle + score->end) {
            cycle += (first - cycle - score->end) / score->duration * score->duration;
        }
        do {
            for (unsigned i = 0; i < score->count; i++) {
                const struct arcade_audio_span *span = &score->spans[i];
                if (cycle + span->first >= last) break;
                mix_music_span(mixed, span, cycle, first, last, voice->gain);
            }
            cycle += score->duration;
        } while (voice->loop && cycle < last);
    }
    mix_music_span(mixed, &music_legacy_tone, music_legacy_start, first, last, music_volume / 255.0);
    const unsigned length = (unsigned)(last - first);
    int16_t pcm[MUSIC_BLOCK];
    music_peak = 0;
    music_pcm_hash = UINT32_C(2166136261);
    for (unsigned index = 0; index < length; index++) {
        const double bounded = mixed[index] < INT16_MIN ? INT16_MIN : mixed[index] > INT16_MAX ? INT16_MAX : mixed[index];
        pcm[index] = (int16_t)lround(bounded);
        const unsigned magnitude = (unsigned)abs(pcm[index]);
        if (magnitude > music_peak) music_peak = magnitude;
        const uint16_t bits = (uint16_t)pcm[index];
        music_pcm_hash = (music_pcm_hash ^ (bits & 255)) * UINT32_C(16777619);
        music_pcm_hash = (music_pcm_hash ^ (bits >> 8)) * UINT32_C(16777619);
    }
    music_pcm_frames += length;
    if (SDL_GetQueuedAudioSize(audio) > 3 * MUSIC_BLOCK * sizeof(*pcm) || probe_input) SDL_ClearQueuedAudio(audio);
    if (SDL_QueueAudio(audio, pcm, length * sizeof(*pcm)) < 0) fail("Queue Arcade music");
}

void game_tone(int hz, int milliseconds) {
    const unsigned samples = (unsigned)milliseconds * AUDIO_RATE / 1000;
    int16_t pcm[AUDIO_RATE / 5];
    unsigned crossings = 0, peak = 0;
    for (unsigned index = 0; index < samples; index++) {
        const double phase = 2.0 * 3.14159265358979323846 * hz * index / AUDIO_RATE;
        pcm[index] = (int16_t)lround(sin(phase) * 4096.0);
        const unsigned magnitude = (unsigned)abs(pcm[index]);
        if (magnitude > peak) peak = magnitude;
        if (index && pcm[index] > 0 && pcm[index - 1] <= 0) crossings++;
    }
    if (music_used) {
        music_legacy_start = clock_millis * (AUDIO_RATE / 1000);
        music_legacy_tone = (struct arcade_audio_span){0, samples, 3, hz, hz, 1, 1, 0};
    } else {
        SDL_ClearQueuedAudio(audio);
        if (SDL_QueueAudio(audio, pcm, samples * sizeof(*pcm)) < 0) fail("Queue tone");
    }
    tone_count++;
    last_samples = samples;
    last_crossings = crossings;
    last_peak = peak;
    last_hz = hz;
}

void game_fiber_play_tone(struct arcade_fiber *fiber, int32_t hz, int32_t milliseconds, unsigned step,
        const char *source, int line) {
    if (hz < 0 || hz > 20000 || milliseconds < 1 || milliseconds > 2000) {
        fprintf(stderr, "%s:%d: Use a tone from 0 to 20000 Hz lasting 1 to 2000 milliseconds.\n", source, line);
        exit(EXIT_FAILURE);
    }
    if (hz) {
        const unsigned samples = (unsigned)milliseconds * (AUDIO_RATE / 1000);
        const struct arcade_audio_span span = {0, samples, 3, hz, hz, 1, 1, 0};
        const struct arcade_score score = {.duration = samples, .end = samples, .count = 1, .spans = &span};
        play_score(&score, false, false, 255, (struct arcade_music_waiter){0}, true);
    }
    game_fiber_pause(fiber, milliseconds, step);
}

static void color(SDL_Renderer *renderer, unsigned index) {
    const uint32_t rgb = palette[index];
    if (SDL_SetRenderDrawColor(renderer, (Uint8)(rgb >> 16), (Uint8)(rgb >> 8), (Uint8)rgb, 255) < 0) fail("Set draw color");
}

static void draw_image(SDL_Renderer *renderer, int width, int height, const unsigned char *pixels,
        int64_t left, int64_t top, bool transparent) {
    for (int row = 0; row < height; row++) {
        const int64_t y = top + row;
        if (y < 0 || y >= HEIGHT) continue;
        for (int column = 0; column < width; column++) {
            const unsigned ink = pixels[row * width + column];
            const int64_t x = left + column;
            if ((ink || !transparent) && x >= 0 && x < WIDTH) {
                color(renderer, ink);
                if (SDL_RenderDrawPoint(renderer, (int)x, (int)y) < 0) fail("Draw Arcade image");
            }
        }
    }
}

static int wrap_screen(int64_t value, int extent) {
    const int remainder = (int)(value % extent);
    return remainder < 0 ? remainder + extent : remainder;
}

static int smaller(int a, int b) {
    return a < b ? a : b;
}

static void draw_parallax(SDL_Renderer *renderer, const struct arcade_layer *layer) {
    const double scale = 1.0 + layer->distance;
    int64_t start_x = -(int64_t)floor(camera.rendered_x / scale + 0.5);
    int64_t start_y = -(int64_t)floor(camera.rendered_y / scale + 0.5);
    const int w = layer->width, h = layer->height;
    const enum arcade_alignment alignment = layer->alignment;
    const bool repeat_x = alignment != ARCADE_ALIGN_LEFT && alignment != ARCADE_ALIGN_RIGHT;
    const bool repeat_y = alignment != ARCADE_ALIGN_TOP && alignment != ARCADE_ALIGN_BOTTOM;
    if (alignment == ARCADE_ALIGN_RIGHT) start_x -= WIDTH + w;
    else if (repeat_x) start_x -= (WIDTH + w) / 2;
    if (alignment == ARCADE_ALIGN_BOTTOM) start_y -= HEIGHT + h;
    else if (repeat_y) start_y -= (HEIGHT + h) / 2;

    const int left = wrap_screen(start_x, WIDTH);
    int top = wrap_screen(start_y, HEIGHT);
    // Arcade wraps tile origins at the screen edges and draws each image opaquely.
    for (int y = 0; y < HEIGHT;) {
        const int dh = smaller(h - y % h, HEIGHT - top);
        int x_origin = left;
        for (int x = 0; x < WIDTH;) {
            const int dw = smaller(w - x % w, WIDTH - x_origin);
            draw_image(renderer, w, h, layer->pixels, x_origin, top, false);
            x_origin = (x_origin + dw) % WIDTH;
            x += repeat_x ? dw : WIDTH;
        }
        top = (top + dh) % HEIGHT;
        y += repeat_y ? dh : HEIGHT;
    }
}

static void draw_tilemap(SDL_Renderer *renderer) {
    const int size = tilemap->size;
    const int64_t first_x = larger64(floor_divide(camera.rendered_x, size), 0);
    const int64_t first_y = larger64(floor_divide(camera.rendered_y, size), 0);
    const int64_t last_x = smaller64(tilemap->width, floor_divide(camera.rendered_x + WIDTH, size) + 1);
    const int64_t last_y = smaller64(tilemap->height, floor_divide(camera.rendered_y + HEIGHT, size) + 1);
    const int residual_x = wrap_screen(camera.rendered_x, size), residual_y = wrap_screen(camera.rendered_y, size);
    for (int64_t x = first_x; x <= last_x; x++) {
        for (int64_t y = first_y; y <= last_y; y++) {
            // Arcade draws tile zero when it samples the row or column just outside the map.
            const unsigned index = map_tile_index(tilemap, x, y);
            const struct arcade_image *image = map_tile_art(tilemap, index);
            draw_image(renderer, image->width, image->height, image->pixels,
                (x - first_x) * size - residual_x, (y - first_y) * size - residual_y, true);
        }
    }
}

/*
 * Glyphs, dialog artwork and heart artwork from the pinned MakeCode Arcade SDK.
 * The small font is derived from the micro:bit DAL font.
 *
 * Copyright (c) Microsoft Corporation. All rights reserved.
 * Copyright (c) 2016 British Broadcasting Corporation.
 * The micro:bit font was provided by Lancaster University by arrangement with the BBC.
 *
 * MIT License
 *
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE
 */
enum { HUD_CHARACTER_WIDTH = 6, HUD_CHARACTER_HEIGHT = 8 };
static const unsigned char arcade_font8[][HUD_CHARACTER_WIDTH] = {
    {0x00, 0x00, 0x00, 0x00, 0x00, 0x00},
    {0x00, 0x00, 0x5e, 0x00, 0x00, 0x00},
    {0x00, 0x0e, 0x00, 0x0e, 0x00, 0x00},
    {0x28, 0xfe, 0x28, 0xfe, 0x28, 0x00},
    {0x4c, 0x92, 0xff, 0x92, 0x64, 0x00},
    {0x02, 0x65, 0x12, 0x48, 0xa6, 0x40},
    {0x6c, 0x92, 0x92, 0x6c, 0xa0, 0x00},
    {0x00, 0x00, 0x0e, 0x00, 0x00, 0x00},
    {0x00, 0x00, 0x7c, 0x82, 0x00, 0x00},
    {0x00, 0x00, 0x82, 0x7c, 0x00, 0x00},
    {0x54, 0x38, 0x10, 0x38, 0x54, 0x00},
    {0x10, 0x10, 0x7c, 0x10, 0x10, 0x00},
    {0x00, 0x00, 0x90, 0x70, 0x00, 0x00},
    {0x10, 0x10, 0x10, 0x10, 0x10, 0x00},
    {0x00, 0x00, 0x60, 0x60, 0x00, 0x00},
    {0x00, 0x60, 0x10, 0x08, 0x06, 0x00},
    {0x00, 0x3c, 0x42, 0x42, 0x3c, 0x00},
    {0x00, 0x44, 0x7e, 0x40, 0x00, 0x00},
    {0x00, 0x44, 0x62, 0x52, 0x4c, 0x00},
    {0x00, 0x42, 0x4a, 0x4e, 0x32, 0x00},
    {0x30, 0x28, 0x24, 0x7e, 0x20, 0x00},
    {0x00, 0x4e, 0x4a, 0x4a, 0x32, 0x00},
    {0x00, 0x3c, 0x4a, 0x4a, 0x30, 0x00},
    {0x00, 0x02, 0x62, 0x12, 0x0e, 0x00},
    {0x00, 0x34, 0x4a, 0x4a, 0x34, 0x00},
    {0x00, 0x0c, 0x52, 0x52, 0x3c, 0x00},
    {0x00, 0x00, 0x6c, 0x6c, 0x00, 0x00},
    {0x00, 0x00, 0x96, 0x76, 0x00, 0x00},
    {0x10, 0x28, 0x28, 0x44, 0x44, 0x00},
    {0x28, 0x28, 0x28, 0x28, 0x28, 0x00},
    {0x44, 0x44, 0x28, 0x28, 0x10, 0x00},
    {0x00, 0x02, 0x59, 0x09, 0x06, 0x00},
    {0x3c, 0x42, 0x5a, 0x56, 0x08, 0x00},
    {0x78, 0x14, 0x12, 0x14, 0x78, 0x00},
    {0x7e, 0x4a, 0x4a, 0x4a, 0x34, 0x00},
    {0x00, 0x3c, 0x42, 0x42, 0x24, 0x00},
    {0x00, 0x7e, 0x42, 0x42, 0x3c, 0x00},
    {0x00, 0x7e, 0x4a, 0x4a, 0x42, 0x00},
    {0x00, 0x7e, 0x0a, 0x0a, 0x02, 0x00},
    {0x00, 0x3c, 0x42, 0x52, 0x34, 0x00},
    {0x00, 0x7e, 0x08, 0x08, 0x7e, 0x00},
    {0x00, 0x42, 0x7e, 0x42, 0x00, 0x00},
    {0x20, 0x40, 0x42, 0x3e, 0x02, 0x00},
    {0x00, 0x7e, 0x08, 0x14, 0x62, 0x00},
    {0x00, 0x7e, 0x40, 0x40, 0x40, 0x00},
    {0x7e, 0x04, 0x18, 0x04, 0x7e, 0x00},
    {0x00, 0x7e, 0x04, 0x08, 0x7e, 0x00},
    {0x3c, 0x42, 0x42, 0x42, 0x3c, 0x00},
    {0x00, 0x7e, 0x12, 0x12, 0x0c, 0x00},
    {0x00, 0x3c, 0x52, 0x62, 0xbc, 0x00},
    {0x00, 0x7e, 0x12, 0x12, 0x6c, 0x00},
    {0x00, 0x24, 0x4a, 0x52, 0x24, 0x00},
    {0x02, 0x02, 0x7e, 0x02, 0x02, 0x00},
    {0x00, 0x3e, 0x40, 0x40, 0x3e, 0x00},
    {0x00, 0x1e, 0x70, 0x70, 0x1e, 0x00},
    {0x7e, 0x20, 0x18, 0x20, 0x7e, 0x00},
    {0x42, 0x24, 0x18, 0x24, 0x42, 0x00},
    {0x06, 0x08, 0x70, 0x08, 0x06, 0x00},
    {0x00, 0x62, 0x52, 0x4a, 0x46, 0x00},
    {0x00, 0x7e, 0x42, 0x42, 0x00, 0x00},
    {0x00, 0x06, 0x08, 0x10, 0x60, 0x00},
    {0x00, 0x42, 0x42, 0x7e, 0x00, 0x00},
    {0x08, 0x04, 0x02, 0x04, 0x08, 0x00},
    {0x80, 0x80, 0x80, 0x80, 0x80, 0x00},
    {0x00, 0x00, 0x02, 0x04, 0x00, 0x00},
    {0x00, 0x30, 0x48, 0x48, 0x78, 0x00},
    {0x00, 0x7e, 0x48, 0x48, 0x30, 0x00},
    {0x00, 0x30, 0x48, 0x48, 0x48, 0x00},
    {0x00, 0x30, 0x48, 0x48, 0x7e, 0x00},
    {0x00, 0x30, 0x68, 0x58, 0x50, 0x00},
    {0x00, 0x10, 0x7c, 0x12, 0x04, 0x00},
    {0x00, 0x18, 0xa4, 0xa4, 0x78, 0x00},
    {0x00, 0x7e, 0x08, 0x08, 0x70, 0x00},
    {0x00, 0x48, 0x7a, 0x40, 0x00, 0x00},
    {0x00, 0x40, 0x84, 0x7d, 0x00, 0x00},
    {0x00, 0x7e, 0x10, 0x28, 0x40, 0x00},
    {0x00, 0x42, 0x7e, 0x40, 0x00, 0x00},
    {0x78, 0x08, 0x30, 0x08, 0x70, 0x00},
    {0x00, 0x78, 0x08, 0x08, 0x70, 0x00},
    {0x00, 0x30, 0x48, 0x48, 0x30, 0x00},
    {0x00, 0xfc, 0x24, 0x24, 0x18, 0x00},
    {0x00, 0x18, 0x24, 0x24, 0xfc, 0x00},
    {0x00, 0x78, 0x10, 0x08, 0x10, 0x00},
    {0x00, 0x50, 0x58, 0x68, 0x28, 0x00},
    {0x00, 0x08, 0x3e, 0x48, 0x20, 0x00},
    {0x00, 0x38, 0x40, 0x40, 0x78, 0x00},
    {0x00, 0x18, 0x60, 0x60, 0x18, 0x00},
    {0x38, 0x40, 0x30, 0x40, 0x38, 0x00},
    {0x00, 0x48, 0x30, 0x30, 0x48, 0x00},
    {0x00, 0x5c, 0xa0, 0xa0, 0x7c, 0x00},
    {0x00, 0x48, 0x68, 0x58, 0x48, 0x00},
    {0x00, 0x08, 0x36, 0x41, 0x00, 0x00},
    {0x00, 0x00, 0xfe, 0x00, 0x00, 0x00},
    {0x00, 0x41, 0x36, 0x08, 0x00, 0x00},
    {0x00, 0x08, 0x04, 0x08, 0x04, 0x00},
};

static const unsigned char arcade_latin_font8[][HUD_CHARACTER_WIDTH] = {
    {0x00, 0x00, 0x00, 0x00, 0x00, 0x00},
    {0x00, 0x00, 0x7a, 0x00, 0x00, 0x00},
    {0x00, 0x30, 0x48, 0xfc, 0x48, 0x00},
    {0x90, 0xfc, 0x92, 0x92, 0x84, 0x00},
    {0x54, 0x28, 0x44, 0x28, 0x54, 0x00},
    {0x2a, 0x2c, 0x78, 0x2c, 0x2a, 0x00},
    {0x00, 0x00, 0xee, 0x00, 0x00, 0x00},
    {0x00, 0x94, 0xaa, 0xaa, 0x52, 0x00},
    {0x00, 0x02, 0x00, 0x02, 0x00, 0x00},
    {0x3e, 0x41, 0x49, 0x55, 0x41, 0x3e},
    {0x00, 0x24, 0x2a, 0x2e, 0x00, 0x00},
    {0x10, 0x28, 0x54, 0x28, 0x44, 0x00},
    {0x00, 0x10, 0x10, 0x10, 0x70, 0x00},
    {0x00, 0x10, 0x10, 0x10, 0x10, 0x00},
    {0x3e, 0x41, 0x5d, 0x45, 0x41, 0x3e},
    {0x00, 0x02, 0x02, 0x02, 0x02, 0x00},
    {0x00, 0x08, 0x14, 0x14, 0x08, 0x00},
    {0x88, 0x88, 0xbe, 0x88, 0x88, 0x00},
    {0x00, 0x24, 0x32, 0x2c, 0x00, 0x00},
    {0x00, 0x22, 0x2a, 0x14, 0x00, 0x00},
    {0x00, 0x00, 0x04, 0x02, 0x00, 0x00},
    {0x00, 0xf8, 0x40, 0x20, 0x78, 0x00},
    {0x0c, 0x1e, 0x7e, 0x02, 0x7e, 0x00},
    {0x00, 0x00, 0x10, 0x00, 0x00, 0x00},
    {0x00, 0x00, 0x80, 0x40, 0x00, 0x00},
    {0x00, 0x24, 0x3e, 0x20, 0x00, 0x00},
    {0x00, 0x24, 0x2a, 0x24, 0x00, 0x00},
    {0x44, 0x28, 0x54, 0x28, 0x10, 0x00},
    {0x02, 0x5f, 0x70, 0xf8, 0x40, 0x00},
    {0x02, 0x1f, 0x90, 0xc8, 0xb0, 0x00},
    {0x11, 0x55, 0x7a, 0xf8, 0x40, 0x00},
    {0x00, 0x30, 0x48, 0x4d, 0x20, 0x00},
    {0x60, 0x19, 0x16, 0x18, 0x60, 0x00},
    {0x60, 0x18, 0x16, 0x19, 0x60, 0x00},
    {0x60, 0x1a, 0x15, 0x1a, 0x60, 0x00},
    {0x60, 0x1a, 0x15, 0x1a, 0x61, 0x00},
    {0x60, 0x19, 0x14, 0x19, 0x60, 0x00},
    {0x60, 0x1a, 0x15, 0x1a, 0x60, 0x00},
    {0x7c, 0x0a, 0x7e, 0x4a, 0x42, 0x00},
    {0x00, 0x1e, 0xa1, 0x61, 0x12, 0x00},
    {0x00, 0x7c, 0x55, 0x56, 0x44, 0x00},
    {0x00, 0x7c, 0x56, 0x55, 0x44, 0x00},
    {0x00, 0x7c, 0x56, 0x55, 0x46, 0x00},
    {0x00, 0x7c, 0x55, 0x54, 0x45, 0x00},
    {0x00, 0x45, 0x7e, 0x44, 0x00, 0x00},
    {0x00, 0x44, 0x7e, 0x45, 0x00, 0x00},
    {0x00, 0x46, 0x7d, 0x46, 0x00, 0x00},
    {0x00, 0x45, 0x7c, 0x45, 0x00, 0x00},
    {0x08, 0x7e, 0x4a, 0x42, 0x3c, 0x00},
    {0x00, 0x7e, 0x09, 0x12, 0x7d, 0x00},
    {0x00, 0x38, 0x45, 0x46, 0x38, 0x00},
    {0x00, 0x38, 0x46, 0x45, 0x38, 0x00},
    {0x00, 0x38, 0x46, 0x45, 0x3a, 0x00},
    {0x00, 0x3a, 0x45, 0x46, 0x39, 0x00},
    {0x00, 0x38, 0x45, 0x44, 0x39, 0x00},
    {0x44, 0x28, 0x10, 0x28, 0x44, 0x00},
    {0x00, 0xfc, 0x72, 0x4e, 0x3f, 0x00},
    {0x00, 0x3c, 0x41, 0x42, 0x3c, 0x00},
    {0x00, 0x3c, 0x42, 0x41, 0x3c, 0x00},
    {0x00, 0x3c, 0x42, 0x41, 0x3e, 0x00},
    {0x00, 0x3c, 0x41, 0x40, 0x3d, 0x00},
    {0x04, 0x08, 0x72, 0x09, 0x04, 0x00},
    {0x00, 0x7e, 0x24, 0x24, 0x18, 0x00},
    {0x00, 0x7c, 0x02, 0x5a, 0x24, 0x00},
    {0x00, 0x30, 0x49, 0x4a, 0x78, 0x00},
    {0x00, 0x30, 0x4a, 0x49, 0x78, 0x00},
    {0x00, 0x30, 0x4a, 0x49, 0x7a, 0x00},
    {0x00, 0x32, 0x49, 0x4a, 0x79, 0x00},
    {0x00, 0x30, 0x4a, 0x48, 0x7a, 0x00},
    {0x00, 0x30, 0x4a, 0x4d, 0x7a, 0x00},
    {0x30, 0x48, 0x78, 0x68, 0x50, 0x00},
    {0x00, 0x18, 0xa4, 0x64, 0x24, 0x00},
    {0x00, 0x30, 0x69, 0x5a, 0x50, 0x00},
    {0x00, 0x30, 0x6a, 0x59, 0x50, 0x00},
    {0x00, 0x30, 0x6a, 0x59, 0x52, 0x00},
    {0x00, 0x30, 0x6a, 0x58, 0x52, 0x00},
    {0x00, 0x49, 0x7a, 0x40, 0x00, 0x00},
    {0x00, 0x48, 0x7a, 0x41, 0x00, 0x00},
    {0x00, 0x4a, 0x79, 0x42, 0x00, 0x00},
    {0x00, 0x4a, 0x78, 0x42, 0x00, 0x00},
    {0x00, 0x30, 0x4a, 0x4b, 0x3d, 0x00},
    {0x00, 0x7a, 0x09, 0x0a, 0x71, 0x00},
    {0x00, 0x30, 0x49, 0x4a, 0x30, 0x00},
    {0x00, 0x30, 0x4a, 0x49, 0x30, 0x00},
    {0x00, 0x30, 0x4a, 0x49, 0x32, 0x00},
    {0x00, 0x32, 0x49, 0x4a, 0x31, 0x00},
    {0x00, 0x30, 0x4a, 0x48, 0x32, 0x00},
    {0x10, 0x10, 0x54, 0x10, 0x10, 0x00},
    {0x00, 0x70, 0x68, 0x58, 0x38, 0x00},
    {0x00, 0x38, 0x41, 0x42, 0x78, 0x00},
    {0x00, 0x38, 0x42, 0x41, 0x78, 0x00},
    {0x00, 0x38, 0x42, 0x41, 0x7a, 0x00},
    {0x00, 0x38, 0x42, 0x40, 0x7a, 0x00},
    {0x00, 0xb8, 0x42, 0x41, 0xf8, 0x00},
    {0x00, 0xff, 0x24, 0x24, 0x18, 0x00},
    {0x00, 0x5c, 0xa1, 0xa0, 0x7d, 0x00},
    {0x60, 0x19, 0x15, 0x19, 0x60, 0x00},
    {0x00, 0x30, 0x4a, 0x4a, 0x7a, 0x00},
    {0x61, 0x1a, 0x16, 0x19, 0x60, 0x00},
    {0x00, 0x31, 0x4a, 0x4a, 0x79, 0x00},
    {0x3c, 0x0a, 0x09, 0x4a, 0xbc, 0x00},
    {0x00, 0x18, 0x24, 0x64, 0xbc, 0x00},
    {0x00, 0x38, 0x46, 0x45, 0x28, 0x00},
    {0x00, 0x30, 0x4a, 0x49, 0x48, 0x00},
    {0x00, 0x38, 0x46, 0x45, 0x2a, 0x00},
    {0x00, 0x30, 0x4a, 0x49, 0x4a, 0x00},
    {0x00, 0x38, 0x44, 0x45, 0x28, 0x00},
    {0x00, 0x30, 0x48, 0x4a, 0x48, 0x00},
    {0x00, 0x38, 0x45, 0x46, 0x29, 0x00},
    {0x00, 0x30, 0x49, 0x4a, 0x49, 0x00},
    {0x00, 0x7c, 0x45, 0x46, 0x39, 0x00},
    {0x00, 0x31, 0x4a, 0x49, 0x7e, 0x00},
    {0x08, 0x7e, 0x4a, 0x42, 0x3c, 0x00},
    {0x30, 0x48, 0x4c, 0x7e, 0x04, 0x00},
    {0x00, 0x7d, 0x55, 0x55, 0x45, 0x00},
    {0x00, 0x32, 0x6a, 0x5a, 0x52, 0x00},
    {0x00, 0x7d, 0x56, 0x56, 0x45, 0x00},
    {0x00, 0x31, 0x6a, 0x5a, 0x51, 0x00},
    {0x00, 0x7c, 0x55, 0x54, 0x44, 0x00},
    {0x00, 0x30, 0x6a, 0x58, 0x50, 0x00},
    {0x00, 0x3f, 0x65, 0xa5, 0x21, 0x00},
    {0x00, 0x18, 0x74, 0xac, 0x28, 0x00},
    {0x00, 0x7c, 0x55, 0x56, 0x45, 0x00},
    {0x00, 0x30, 0x69, 0x5a, 0x51, 0x00},
    {0x00, 0x38, 0x46, 0x55, 0x36, 0x00},
    {0x00, 0x30, 0x4a, 0x49, 0xf2, 0x00},
    {0x00, 0x39, 0x46, 0x56, 0x35, 0x00},
    {0x00, 0x31, 0x4a, 0x4a, 0xf1, 0x00},
    {0x00, 0x38, 0x44, 0x55, 0x34, 0x00},
    {0x00, 0x18, 0xa4, 0xa5, 0x78, 0x00},
    {0x00, 0x1e, 0xa1, 0x69, 0x1a, 0x00},
    {0x00, 0x18, 0xa6, 0xa5, 0x78, 0x00},
    {0x00, 0x78, 0x12, 0x11, 0x7a, 0x00},
    {0x7e, 0x08, 0x0a, 0x71, 0x02, 0x00},
    {0x04, 0x7e, 0x14, 0x7e, 0x04, 0x00},
    {0x04, 0x7e, 0x0c, 0x08, 0x70, 0x00},
    {0x00, 0x02, 0x45, 0x7e, 0x45, 0x00},
    {0x00, 0x02, 0x49, 0x7a, 0x41, 0x00},
    {0x00, 0x45, 0x7d, 0x45, 0x00, 0x00},
    {0x00, 0x4a, 0x7a, 0x42, 0x00, 0x00},
    {0x00, 0x01, 0x4a, 0x7a, 0x49, 0x00},
    {0x00, 0x01, 0x4a, 0x7a, 0x41, 0x00},
    {0x00, 0x21, 0x7f, 0xa1, 0x00, 0x00},
    {0x00, 0x24, 0x7d, 0xa0, 0x00, 0x00},
    {0x00, 0x44, 0x7d, 0x44, 0x00, 0x00},
    {0x00, 0x48, 0x78, 0x40, 0x00, 0x00},
    {0x7e, 0x00, 0x22, 0x42, 0x3e, 0x00},
    {0x3d, 0x00, 0x40, 0x84, 0x7d, 0x00},
    {0x20, 0x40, 0x46, 0x3d, 0x06, 0x00},
    {0x00, 0x80, 0x0a, 0xf9, 0x02, 0x00},
    {0x00, 0xbf, 0x44, 0x0a, 0x31, 0x00},
    {0x00, 0xbf, 0x48, 0x14, 0x20, 0x00},
    {0x00, 0x78, 0x10, 0x28, 0x48, 0x00},
    {0x00, 0x7c, 0x40, 0x42, 0x41, 0x00},
    {0x00, 0x46, 0x7d, 0x40, 0x00, 0x00},
    {0x00, 0x3f, 0xa0, 0x60, 0x20, 0x00},
    {0x00, 0xa1, 0x7f, 0x20, 0x00, 0x00},
    {0x00, 0x7c, 0x41, 0x42, 0x41, 0x00},
    {0x00, 0x45, 0x7e, 0x41, 0x00, 0x00},
    {0x00, 0x7e, 0x40, 0x48, 0x40, 0x00},
    {0x00, 0x42, 0x7e, 0x40, 0x08, 0x00},
    {0x10, 0x7e, 0x48, 0x40, 0x40, 0x00},
    {0x00, 0x52, 0x7e, 0x48, 0x00, 0x00},
    {0x00, 0x7c, 0x0a, 0x11, 0x7c, 0x00},
    {0x00, 0x78, 0x0a, 0x09, 0x70, 0x00},
    {0x00, 0xbf, 0x42, 0x04, 0x3f, 0x00},
    {0x00, 0xbc, 0x44, 0x04, 0x38, 0x00},
    {0x00, 0x7c, 0x09, 0x12, 0x7d, 0x00},
    {0x00, 0x79, 0x0a, 0x09, 0x70, 0x00},
    {0x0a, 0x06, 0x78, 0x08, 0x70, 0x00},
    {0x00, 0x3f, 0x02, 0x84, 0x7f, 0x00},
    {0x00, 0x3c, 0x04, 0x84, 0x78, 0x00},
    {0x39, 0x45, 0x45, 0x45, 0x39, 0x00},
    {0x00, 0x32, 0x4a, 0x4a, 0x32, 0x00},
    {0x39, 0x46, 0x46, 0x46, 0x39, 0x00},
    {0x00, 0x31, 0x4a, 0x4a, 0x31, 0x00},
    {0x3a, 0x45, 0x44, 0x46, 0x39, 0x00},
    {0x32, 0x49, 0x48, 0x32, 0x01, 0x00},
    {0x3c, 0x42, 0x7e, 0x4a, 0x42, 0x00},
    {0x30, 0x48, 0x30, 0x68, 0x50, 0x00},
    {0x00, 0x7c, 0x16, 0x35, 0x48, 0x00},
    {0x00, 0x78, 0x12, 0x09, 0x10, 0x00},
    {0x00, 0xbf, 0x49, 0x09, 0x36, 0x00},
    {0x00, 0xbc, 0x48, 0x04, 0x08, 0x00},
    {0x00, 0x7d, 0x16, 0x35, 0x48, 0x00},
    {0x00, 0x79, 0x12, 0x09, 0x10, 0x00},
    {0x00, 0x48, 0x56, 0x55, 0x24, 0x00},
    {0x00, 0x50, 0x5a, 0x69, 0x28, 0x00},
    {0x00, 0x48, 0x56, 0x55, 0x26, 0x00},
    {0x00, 0x50, 0x5a, 0x69, 0x2a, 0x00},
    {0x00, 0x12, 0xa5, 0x69, 0x12, 0x00},
    {0x00, 0x28, 0xac, 0x74, 0x14, 0x00},
    {0x00, 0x48, 0x55, 0x56, 0x25, 0x00},
    {0x00, 0x50, 0x59, 0x6a, 0x29, 0x00},
    {0x01, 0x01, 0xbf, 0x41, 0x01, 0x00},
    {0x00, 0x04, 0x9f, 0x64, 0x10, 0x00},
    {0x04, 0x05, 0x7e, 0x05, 0x04, 0x00},
    {0x00, 0x08, 0x3d, 0x4a, 0x21, 0x00},
    {0x02, 0x12, 0x7e, 0x12, 0x02, 0x00},
    {0x00, 0x18, 0x3e, 0x58, 0x20, 0x00},
    {0x00, 0x3a, 0x41, 0x42, 0x39, 0x00},
    {0x00, 0x3a, 0x41, 0x42, 0x79, 0x00},
    {0x00, 0x3d, 0x41, 0x41, 0x3d, 0x00},
    {0x00, 0x3a, 0x42, 0x42, 0x7a, 0x00},
    {0x00, 0x39, 0x42, 0x42, 0x39, 0x00},
    {0x00, 0x39, 0x42, 0x42, 0x79, 0x00},
    {0x00, 0x3a, 0x45, 0x45, 0x3a, 0x00},
    {0x00, 0x3a, 0x45, 0x45, 0x7a, 0x00},
    {0x3a, 0x41, 0x40, 0x3a, 0x01, 0x00},
    {0x3a, 0x41, 0x40, 0x7a, 0x01, 0x00},
    {0x00, 0x1f, 0x60, 0xa0, 0x1f, 0x00},
    {0x00, 0x1c, 0x60, 0xa0, 0x3c, 0x00},
    {0x78, 0x22, 0x11, 0x22, 0x78, 0x00},
    {0x38, 0x42, 0x31, 0x42, 0x38, 0x00},
    {0x08, 0x12, 0x61, 0x12, 0x08, 0x00},
    {0x00, 0xb8, 0x42, 0x41, 0xfa, 0x00},
    {0x04, 0x09, 0x70, 0x09, 0x04, 0x00},
    {0x00, 0x64, 0x56, 0x4d, 0x44, 0x00},
    {0x00, 0x48, 0x6a, 0x59, 0x48, 0x00},
    {0x00, 0x64, 0x54, 0x4d, 0x44, 0x00},
    {0x00, 0x48, 0x68, 0x5a, 0x48, 0x00},
    {0x00, 0x64, 0x55, 0x4e, 0x45, 0x00},
    {0x00, 0x48, 0x69, 0x5a, 0x49, 0x00},
    {0x00, 0x08, 0x7c, 0x02, 0x04, 0x00},
};

static const unsigned char arcade_font5[][HUD_CHARACTER_WIDTH] = {
    {0x00, 0x00, 0x00, 0x00, 0x00, 0x00},
    {0x00, 0x17, 0x00, 0x00, 0x00, 0x00},
    {0x00, 0x03, 0x00, 0x03, 0x00, 0x00},
    {0x0a, 0x1f, 0x0a, 0x1f, 0x0a, 0x00},
    {0x0a, 0x17, 0x15, 0x1d, 0x0a, 0x00},
    {0x13, 0x09, 0x04, 0x12, 0x19, 0x00},
    {0x0a, 0x15, 0x15, 0x0a, 0x10, 0x00},
    {0x00, 0x03, 0x00, 0x00, 0x00, 0x00},
    {0x00, 0x0e, 0x11, 0x00, 0x00, 0x00},
    {0x00, 0x11, 0x0e, 0x00, 0x00, 0x00},
    {0x00, 0x0a, 0x04, 0x0a, 0x00, 0x00},
    {0x00, 0x04, 0x0e, 0x04, 0x00, 0x00},
    {0x00, 0x10, 0x08, 0x00, 0x00, 0x00},
    {0x00, 0x04, 0x04, 0x04, 0x00, 0x00},
    {0x00, 0x08, 0x00, 0x00, 0x00, 0x00},
    {0x10, 0x08, 0x04, 0x02, 0x01, 0x00},
    {0x0e, 0x11, 0x11, 0x0e, 0x00, 0x00},
    {0x00, 0x12, 0x1f, 0x10, 0x00, 0x00},
    {0x19, 0x15, 0x15, 0x12, 0x00, 0x00},
    {0x09, 0x11, 0x15, 0x0b, 0x00, 0x00},
    {0x0c, 0x0a, 0x09, 0x1f, 0x08, 0x00},
    {0x17, 0x15, 0x15, 0x15, 0x09, 0x00},
    {0x08, 0x14, 0x16, 0x15, 0x08, 0x00},
    {0x11, 0x09, 0x05, 0x03, 0x01, 0x00},
    {0x0a, 0x15, 0x15, 0x15, 0x0a, 0x00},
    {0x02, 0x15, 0x0d, 0x05, 0x02, 0x00},
    {0x00, 0x0a, 0x00, 0x00, 0x00, 0x00},
    {0x00, 0x10, 0x0a, 0x00, 0x00, 0x00},
    {0x00, 0x04, 0x0a, 0x11, 0x00, 0x00},
    {0x00, 0x0a, 0x0a, 0x0a, 0x00, 0x00},
    {0x00, 0x11, 0x0a, 0x04, 0x00, 0x00},
    {0x02, 0x01, 0x15, 0x05, 0x02, 0x00},
    {0x0e, 0x11, 0x15, 0x09, 0x0e, 0x00},
    {0x1e, 0x05, 0x05, 0x1e, 0x00, 0x00},
    {0x1f, 0x15, 0x15, 0x0a, 0x00, 0x00},
    {0x0e, 0x11, 0x11, 0x11, 0x00, 0x00},
    {0x1f, 0x11, 0x11, 0x0e, 0x00, 0x00},
    {0x1f, 0x15, 0x15, 0x11, 0x00, 0x00},
    {0x1f, 0x05, 0x05, 0x01, 0x00, 0x00},
    {0x0e, 0x11, 0x11, 0x15, 0x0c, 0x00},
    {0x1f, 0x04, 0x04, 0x1f, 0x00, 0x00},
    {0x11, 0x1f, 0x11, 0x00, 0x00, 0x00},
    {0x09, 0x11, 0x11, 0x0f, 0x01, 0x00},
    {0x1f, 0x04, 0x0a, 0x11, 0x00, 0x00},
    {0x1f, 0x10, 0x10, 0x10, 0x00, 0x00},
    {0x1f, 0x02, 0x04, 0x02, 0x1f, 0x00},
    {0x1f, 0x02, 0x04, 0x08, 0x1f, 0x00},
    {0x0e, 0x11, 0x11, 0x0e, 0x00, 0x00},
    {0x1f, 0x05, 0x05, 0x02, 0x00, 0x00},
    {0x06, 0x09, 0x19, 0x16, 0x00, 0x00},
    {0x1f, 0x05, 0x05, 0x0a, 0x10, 0x00},
    {0x12, 0x15, 0x15, 0x09, 0x00, 0x00},
    {0x01, 0x01, 0x1f, 0x01, 0x01, 0x00},
    {0x0f, 0x10, 0x10, 0x0f, 0x00, 0x00},
    {0x07, 0x08, 0x10, 0x08, 0x07, 0x00},
    {0x1f, 0x08, 0x04, 0x08, 0x1f, 0x00},
    {0x1b, 0x04, 0x04, 0x1b, 0x00, 0x00},
    {0x01, 0x02, 0x1c, 0x02, 0x01, 0x00},
    {0x19, 0x15, 0x13, 0x11, 0x00, 0x00},
    {0x00, 0x1f, 0x11, 0x11, 0x00, 0x00},
    {0x01, 0x02, 0x04, 0x08, 0x10, 0x00},
    {0x00, 0x11, 0x11, 0x1f, 0x00, 0x00},
    {0x00, 0x02, 0x01, 0x02, 0x00, 0x00},
    {0x10, 0x10, 0x10, 0x10, 0x10, 0x00},
    {0x00, 0x01, 0x02, 0x00, 0x00, 0x00},
    {0x0c, 0x12, 0x12, 0x1e, 0x10, 0x00},
    {0x1f, 0x14, 0x14, 0x08, 0x00, 0x00},
    {0x0c, 0x12, 0x12, 0x12, 0x00, 0x00},
    {0x08, 0x14, 0x14, 0x1f, 0x00, 0x00},
    {0x0e, 0x15, 0x15, 0x12, 0x00, 0x00},
    {0x04, 0x1e, 0x05, 0x01, 0x00, 0x00},
    {0x02, 0x15, 0x15, 0x0f, 0x00, 0x00},
    {0x1f, 0x04, 0x04, 0x18, 0x00, 0x00},
    {0x00, 0x1d, 0x00, 0x00, 0x00, 0x00},
    {0x00, 0x10, 0x10, 0x0d, 0x00, 0x00},
    {0x1f, 0x04, 0x0a, 0x10, 0x00, 0x00},
    {0x00, 0x0f, 0x10, 0x10, 0x00, 0x00},
    {0x1e, 0x02, 0x04, 0x02, 0x1e, 0x00},
    {0x1e, 0x02, 0x02, 0x1c, 0x00, 0x00},
    {0x0c, 0x12, 0x12, 0x0c, 0x00, 0x00},
    {0x1e, 0x0a, 0x0a, 0x04, 0x00, 0x00},
    {0x04, 0x0a, 0x0a, 0x1e, 0x00, 0x00},
    {0x1c, 0x02, 0x02, 0x02, 0x00, 0x00},
    {0x10, 0x14, 0x0a, 0x02, 0x00, 0x00},
    {0x00, 0x0f, 0x14, 0x14, 0x10, 0x00},
    {0x0e, 0x10, 0x10, 0x1e, 0x10, 0x00},
    {0x06, 0x08, 0x10, 0x08, 0x06, 0x00},
    {0x1e, 0x10, 0x08, 0x10, 0x1e, 0x00},
    {0x12, 0x0c, 0x0c, 0x12, 0x00, 0x00},
    {0x12, 0x14, 0x08, 0x04, 0x02, 0x00},
    {0x12, 0x1a, 0x16, 0x12, 0x00, 0x00},
    {0x00, 0x04, 0x1f, 0x11, 0x00, 0x00},
    {0x00, 0x1f, 0x00, 0x00, 0x00, 0x00},
    {0x11, 0x1f, 0x04, 0x00, 0x00, 0x00},
    {0x00, 0x04, 0x04, 0x08, 0x08, 0x00},
};

static const unsigned char hud_heart_pixels[] = {
    0, 12, 2, 2, 0, 2, 2, 0,
    12, 2, 2, 2, 2, 2, 4, 2,
    12, 2, 2, 2, 2, 4, 2, 2,
    12, 2, 2, 2, 2, 2, 2, 2,
    0, 12, 2, 2, 2, 2, 2, 0,
    0, 0, 12, 2, 2, 2, 0, 0,
    0, 0, 0, 12, 2, 0, 0, 0,
};

static const struct arcade_image default_heart = {8, 7, hud_heart_pixels};
static const unsigned char hud_multiplier[] = {
    1, 0, 0, 0, 1,
    0, 1, 0, 1, 0,
    0, 0, 1, 0, 0,
    0, 1, 0, 1, 0,
    1, 0, 0, 0, 1
};

static void hud_box(SDL_Renderer *renderer, int x, int y, int width, int height, unsigned ink) {
    SDL_Rect rect = {x, y, width, height};
    color(renderer, ink);
    if (SDL_RenderFillRect(renderer, &rect) < 0) fail("Draw Arcade HUD rectangle");
}

static void hud_rect(SDL_Renderer *renderer, int x, int width, int height, unsigned ink) {
    hud_box(renderer, x, 0, width, height, ink);
}

static void hud_text(SDL_Renderer *renderer, const char *text, int x, int y, bool small, unsigned ink) {
    const unsigned char (*glyphs)[HUD_CHARACTER_WIDTH] = small ? arcade_font5 : arcade_font8;
    const int height = small ? 5 : HUD_CHARACTER_HEIGHT;
    color(renderer, ink);
    for (; *text; text++, x += HUD_CHARACTER_WIDTH) {
        const int glyph = *text - ' ';
        if (small) {
            if ((*text < '0' || *text > '9') && *text != '-') continue;
        }
        for (int column = 0; column < HUD_CHARACTER_WIDTH; column++) {
            for (int row = 0; row < height; row++) {
                if ((glyphs[glyph][column] & (1u << row)) &&
                    SDL_RenderDrawPoint(renderer, x + column, y + row) < 0) fail("Draw Arcade HUD text");
            }
        }
    }
}

static void draw_score(SDL_Renderer *renderer) {
    const int32_t score = hud.players[0].score;
    const bool small = score >= 1000000;
    char text[16];
    const int width = HUD_CHARACTER_WIDTH * snprintf(text, sizeof(text), "%" PRId32, score);
    hud_rect(renderer, WIDTH - width - 2, width + 2, HUD_CHARACTER_HEIGHT + 3, hud.colors[ARCADE_INFO_BORDER]);
    hud_rect(renderer, WIDTH - width - 1, width + 1, HUD_CHARACTER_HEIGHT + 2, hud.colors[ARCADE_INFO_BACKGROUND]);
    hud_text(renderer, text, WIDTH - width, small ? 2 : 1, small, hud.colors[ARCADE_INFO_FONT]);
}

static void draw_multiplayer_hud(SDL_Renderer *renderer) {
    static const unsigned inks[ARCADE_PLAYERS] = {2, 8, 4, 7};
    static const unsigned char heart_pixels[] = {
        0, 0, 1, 0, 1, 0, 0, 0, 1, 2, 1, 4, 1, 0, 0, 1, 2, 4, 2, 1, 0,
        0, 0, 1, 2, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0
    };
    static const unsigned char times_pixels[] = {1, 0, 1, 0, 1, 0, 1, 0, 1};
    static const struct arcade_image default_multi_heart = {7, 5, heart_pixels};
    const struct arcade_image *heart = hud.heart ? hud.heart : &default_multi_heart;
    enum { FONT_HEIGHT = 5, MARKER_WIDTH = HUD_CHARACTER_WIDTH + 1, TIMES_WIDTH = 3 };
    for (unsigned index = 0; index < ARCADE_PLAYERS; index++) {
        const struct arcade_player_hud *status = &hud.players[index];
        const bool show_score = status->score_set && !status->score_hidden;
        // Multiplayer keeps the zero banner after the SDK clears the
        // live value. hasLife() is false at that point.
        const bool show_life = status->life_state != ARCADE_LIFE_UNSET && life_is_visible(status);
        const bool show_marker = status->marker_set ? status->marker_visible :
            status->score_set || status->life_state != ARCADE_LIFE_UNSET;
        if (!show_score && !show_life && !show_marker) continue;
        char value[16], life[16], marker[] = {(char)('1' + index), 0};
        const int score_width = show_score ? snprintf(value, sizeof(value), "%" PRId32, status->score) *
            HUD_CHARACTER_WIDTH + 3 : 0;
        const int32_t life_value = status->life_state == ARCADE_LIFE_ACTIVE ? status->life : 0;
        const int life_width = show_life ? snprintf(life, sizeof(life), "%" PRId32, life_value) *
            HUD_CHARACTER_WIDTH + heart->width + TIMES_WIDTH + 3 : 0;
        const int width = score_width > life_width ? score_width : life_width;
        const int height = 4 + (show_score ? FONT_HEIGHT : 0) +
            (show_life ? heart->height + show_score : 0);
        const bool right = index % 2, bottom = index >= 2;
        const int x = right ? WIDTH - width : 0;
        const int y = bottom ? HEIGHT - height : 0;
        if (width) {
            hud_box(renderer, x, y, width, height, 1);
            hud_box(renderer, x + 1, y + 1, width - 2, height - 2, inks[index]);
        }
        if (show_score) hud_text(renderer, value, x + 2 + (right ? width - score_width : 0), y + 2, true, 1);
        if (show_life) {
            const int life_x = x + 1 + (right ? width - life_width : 0);
            const int life_y = y + 2 + (show_score ? FONT_HEIGHT + 1 : 0);
            draw_image(renderer, heart->width, heart->height, heart->pixels, life_x, life_y, true);
            draw_image(renderer, TIMES_WIDTH, 3, times_pixels, life_x + heart->width, life_y + 1, true);
            hud_text(renderer, life, life_x + heart->width + TIMES_WIDTH + 1, life_y, true, 1);
        }
        if (show_marker) {
            const int marker_x = right ? x - MARKER_WIDTH + (width > 0) : x + width - (width > 0);
            const int marker_y = y - (!width && bottom ? 3 : 0);
            const int marker_height = height > FONT_HEIGHT + 2 ? height : FONT_HEIGHT + 2;
            hud_box(renderer, marker_x, marker_y, MARKER_WIDTH, marker_height, 1);
            hud_text(renderer, marker, marker_x + 1, marker_y + marker_height / 2 - FONT_HEIGHT / 2, true, inks[index]);
        }
    }
}

static void draw_lives(SDL_Renderer *renderer) {
    const struct arcade_image *heart = hud.heart ? hud.heart : &default_heart;
    const int step = heart->width + 1;
    const int32_t life = hud.players[0].life;
    if (life < 0) return;
    if (life <= 4) {
        const int width = life * step + 3;
        hud_rect(renderer, 0, width, heart->height + 4, hud.colors[ARCADE_INFO_BORDER]);
        hud_rect(renderer, 0, width - 1, heart->height + 3, hud.colors[ARCADE_INFO_BACKGROUND]);
        for (int index = 0; index < life; index++) {
            draw_image(renderer, heart->width, heart->height, heart->pixels, 1 + index * step, 1, true);
        }
    } else {
        enum { MULTIPLIER_SIZE = 5 };
        char text[16];
        const int text_width = HUD_CHARACTER_WIDTH * snprintf(text, sizeof(text), "%" PRId32, life) - 1;
        const int width = heart->width + MULTIPLIER_SIZE + text_width + 5;
        hud_rect(renderer, 0, width, heart->height + 4, hud.colors[ARCADE_INFO_BORDER]);
        hud_rect(renderer, 0, width - 1, heart->height + 3, hud.colors[ARCADE_INFO_BACKGROUND]);
        draw_image(renderer, heart->width, heart->height, heart->pixels, 1, 1, true);
        unsigned char multiplier[sizeof(hud_multiplier)];
        for (unsigned index = 0; index < sizeof(hud_multiplier); index++) {
            multiplier[index] = hud_multiplier[index] ? hud.colors[ARCADE_INFO_FONT] : 0;
        }
        draw_image(renderer, MULTIPLIER_SIZE, MULTIPLIER_SIZE, multiplier,
            heart->width + 2, HUD_CHARACTER_HEIGHT - MULTIPLIER_SIZE - 1, true);
        hud_text(renderer, text, heart->width + 3 + MULTIPLIER_SIZE, 1, false, hud.colors[ARCADE_INFO_FONT]);
    }
}

static void draw_countdown(SDL_Renderer *renderer, int32_t millis) {
    const int seconds = millis / 1000;
    const int width = HUD_CHARACTER_WIDTH * 5 - 2;
    const int left = WIDTH / 2 - width / 2 + 1;
    const bool blink = seconds < 10 && (seconds & 1);
    const unsigned ink = hud.colors[blink ? ARCADE_INFO_BACKGROUND : ARCADE_INFO_FONT];
    const unsigned panel = hud.colors[blink ? ARCADE_INFO_FONT : ARCADE_INFO_BACKGROUND];
    hud_rect(renderer, left - 3, width + 6, HUD_CHARACTER_HEIGHT + 3, hud.colors[ARCADE_INFO_BORDER]);
    hud_rect(renderer, left - 2, width + 4, HUD_CHARACTER_HEIGHT + 2, panel);
    char text[16];
    if (seconds < 60) {
        snprintf(text, sizeof(text), "%02d.", seconds);
        hud_text(renderer, text, left, 1, false, ink);
        snprintf(text, sizeof(text), "%02d", millis % 1000 / 10);
        hud_text(renderer, text, left + 3 * HUD_CHARACTER_WIDTH, 3, true, ink);
    } else {
        snprintf(text, sizeof(text), "%02d:%02d", seconds / 60, seconds % 60);
        hud_text(renderer, text, left, 1, false, ink);
    }
}

static const unsigned char default_dialog_frame_pixels[] = {
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    0, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 0,
    0, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 12,
    0, 11, 11, 13, 1, 1, 1, 1, 13, 11, 11, 12,
    0, 11, 11, 1, 1, 1, 1, 1, 1, 11, 11, 12,
    0, 11, 11, 1, 1, 1, 1, 1, 1, 11, 11, 12,
    0, 11, 11, 1, 1, 1, 1, 1, 1, 11, 11, 12,
    0, 11, 11, 1, 1, 1, 1, 1, 1, 11, 11, 12,
    0, 11, 11, 13, 1, 1, 1, 1, 13, 11, 11, 12,
    0, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 12,
    0, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 12,
    0, 0, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12
};
static const struct arcade_image default_dialog_frame = {12, 12, default_dialog_frame_pixels};
static const unsigned char default_dialog_cursor_pixels[] = {
    0, 0, 0, 6, 6, 6, 6, 6, 0, 0, 0,
    0, 6, 6, 7, 7, 7, 7, 7, 6, 6, 0,
    0, 6, 7, 7, 1, 1, 1, 7, 7, 6, 0,
    6, 7, 7, 1, 7, 7, 7, 1, 7, 7, 6,
    6, 7, 7, 1, 7, 7, 7, 1, 7, 7, 6,
    6, 7, 7, 1, 1, 1, 1, 1, 7, 7, 6,
    6, 6, 7, 1, 7, 7, 7, 1, 7, 6, 6,
    8, 6, 6, 1, 7, 7, 7, 1, 6, 6, 8,
    8, 6, 6, 7, 6, 6, 6, 7, 6, 6, 8,
    0, 8, 6, 6, 6, 6, 6, 6, 6, 8, 0,
    0, 0, 8, 8, 8, 8, 8, 8, 8, 0, 0
};
static const struct arcade_image default_dialog_cursor = {11, 11, default_dialog_cursor_pixels};
static const unsigned char splash_frame_pixels[] = {
    1, 1, 1,
    15, 15, 15,
    1, 1, 1
};
static const struct arcade_image splash_frame = {3, 3, splash_frame_pixels};

enum { MAX_DIALOG_TITLE = 160, MAX_DIALOG_TEXT = 2048, MAX_FINISH_TEXT = 120, MAX_PROMPT_TEXT = 24 };

struct arcade_dialog {
    struct arcade_camera camera;
    struct arcade_scene_background background;
    const struct arcade_image *frame, *cursor;
    char16_t text[MAX_DIALOG_TEXT + 1], subtitle[MAX_DIALOG_TITLE + 1];
    void (*resume)(void);
    struct arcade_fiber *fiber;
    enum arcade_dialog_layout layout;
    struct tile_contact_chain *tile_chain;
    bool splash, active;
    bool number_prompt, text_prompt, confirm_prompt, prompt_confirmed, prompt_keyboard, prompt_upper;
    bool confirm_answer, confirm_a_released, confirm_b_released;
    unsigned prompt_length, prompt_size, prompt_row, prompt_column;
    char number_text[11];
    char16_t prompt_text[MAX_PROMPT_TEXT + 1];
    uint64_t prompt_changed_at;
    unsigned page, cursor_tick, ink, drawn_page, drawn_cursor_tick;
    bool advance_latched, back_latched;
    uint64_t opened_at, splash_updated_at, poll_origin, frame_at;
    unsigned splash_hold_ms;
    int splash_offset, frame_phase;
};

struct arcade_dialog_waiter {
    void (*resume)(void);
    struct arcade_fiber *fiber;
    uint64_t due, poll_origin;
    struct tile_contact_chain *tile_chain;
    int frame_phase;
    double number_answer;
    struct arcade_text_value text_answer;
};

static struct arcade_dialog dialog, dialog_parents[MAX_DIALOG_DEPTH - 1];
static struct arcade_dialog_waiter dialog_waiters[MAX_DIALOG_WAITERS];
static unsigned dialog_parent_count, dialog_waiter_count;
static uint64_t last_dialog_poll, dialog_continuation_at;
static const struct arcade_image *dialog_frame, *dialog_cursor;
static unsigned dialog_ink = 15;

static bool dialog_busy(void) {
    return dialog.active || dialog_waiter_count;
}

static unsigned current_dialog_depth(void) {
    return dialog.active ? dialog_parent_count + 1 : 0;
}

static void release_dialog_scene(void) {
    const unsigned depth = current_dialog_depth();
    missing_animation_target[depth].source = NULL;
    release_action_animation_scene(depth);
    modern_animation_registration[depth] = 0;
    followers[depth] = (struct scene_followers){0};
    for (unsigned player = 1; player <= ARCADE_PLAYERS; player++) {
        struct multiplayer_binding *binding = &multiplayer_bindings[depth][player - 1];
        if (binding->controls && live_sprite_ref(binding->sprite)) {
            game_stop_player_control(player, binding->sprite.slot);
        }
        *binding = (struct multiplayer_binding){0};
    }
    sprite_events[depth].created_count = 0;
    sprite_events[depth].destroyed_count = 0;
    struct scene_kinds *kinds = &sprite_kinds[depth];
    free(kinds->seen);
    *kinds = (struct scene_kinds){.generation = kinds->generation + 1};
    for (unsigned slot = 0; slot < MAX_SPRITES; slot++) {
        sprites[slot].animations[depth] = (struct image_animation){0};
        sprites[slot].movements[depth].path = NULL;
    }
    for (unsigned index = draw_count; index > 0; index--) {
        const unsigned slot = creation_order[index - 1];
        if (sprites[slot].dialog_depth != depth) continue;
        if (sprite_is_retained(slot, true)) {
            unlink_sprite(slot);
            sprites[slot].detached = true;
        } else {
            retire_sprite(slot, false);
        }
    }
}

static struct arcade_camera *current_camera(void) {
    return dialog.active ? &dialog.camera : &camera;
}

static void detach_camera_target(struct arcade_camera *state, unsigned slot) {
    if (state->follow != (int)slot) return;
    update_camera_follow(state);
    state->follow = -1;
}

static void keep_camera_target_before_reuse(unsigned slot) {
    // Keep the old sprite coordinates when a slot is reused.
    detach_camera_target(&camera, slot);
    if (dialog.active) detach_camera_target(&dialog.camera, slot);
    for (unsigned index = 0; index < dialog_parent_count; index++) {
        detach_camera_target(&dialog_parents[index].camera, slot);
    }
}

static struct arcade_scene_background *current_background(void) {
    return dialog.active ? &dialog.background : &root_background;
}

void game_background(int color) {
    current_background()->color = color;
}

int32_t game_background_color(void) {
    return current_background()->color;
}

void game_set_background_number(int32_t value, const char *source, int line) {
    if (value < 0 || value > 15) {
        fprintf(stderr, "%s:%d: Arcade background color must be between 0 and 15.\n", source, line);
        exit(EXIT_FAILURE);
    }
    game_background(value);
}

void game_backdrop(int width, int height, const unsigned char *pixels) {
    current_background()->backdrop = (struct arcade_image){width, height, pixels};
}

void game_parallax(int width, int height, const unsigned char *pixels, int32_t distance,
        enum arcade_alignment alignment) {
    struct arcade_scene_background *background = current_background();
    if (background->layer_count == MAX_LAYERS) {
        SDL_SetError("Arcade parallax layer limit exceeded");
        fail("Add Arcade background layer");
    }
    unsigned index = background->layer_count++;
    while (index > 0 && background->layers[index - 1].distance < distance) {
        background->layers[index] = background->layers[index - 1];
        index--;
    }
    background->layers[index] = (struct arcade_layer){width, height, pixels, distance, alignment};
}

enum { ENDING_PANEL_MS = 400, ENDING_INPUT_MS = 900 };
static char16_t finish_messages[2][MAX_FINISH_TEXT + 1];
static bool finish_message_set[2];
static enum arcade_effect finish_effects[2] = {ARCADE_EFFECT_MELT, ARCADE_EFFECT_CONFETTI};
static bool finish_effect_set, finish_music_set;
static enum arcade_scoring finish_scoring;
static struct arcade_finish_music {
    const struct arcade_score *score;
    int volume;
    bool loop;
} finish_music[2];
static bool show_finish, finish_win, finish_new_best, finish_show_best, finish_multiplayer;
static bool finish_in_tile_callback;
static bool finish_panel_new_best;
static unsigned finish_winner, finish_title_player, finish_score_count;
static bool finish_multiplayer_message;
static struct arcade_result_score {
    unsigned player;
    int32_t value;
} finish_scores[ARCADE_PLAYERS];
static bool best_score_set, restart_requested;
static int32_t best_score, finish_panel_best;
static uint64_t finish_opened_at;
static unsigned finish_cursor_frame;

static void end_arcade_run(void);
static void begin_ending_effect(enum arcade_effect effect);

#include "score-store.inc"

bool game_has_ended(void) {
    return hud.game_over;
}

void game_set_finish_effect(bool win, enum arcade_effect effect) {
    finish_effects[win] = effect;
    finish_effect_set = true;
}

void game_set_finish_scoring(enum arcade_scoring scoring) {
    finish_scoring = scoring;
}

void game_set_default_finish_score(bool win, const struct arcade_score *score) {
    finish_music[win] = (struct arcade_finish_music){score, -1, false};
}

void game_set_finish_score(bool win, const struct arcade_score *score, int volume, bool loop) {
    finish_music[win] = (struct arcade_finish_music){score, volume, loop};
    finish_music_set = true;
}

static void snapshot_results(bool win, unsigned winner_override) {
    const bool judged = !winner_override && finish_scoring != ARCADE_SCORE_NONE;
    struct arcade_result_score winner = {0};
    for (unsigned index = 0; index < ARCADE_PLAYERS; index++) {
        if (!hud.players[index].score_set) continue;
        const struct arcade_result_score score = {index + 1, hud.players[index].score};
        finish_scores[finish_score_count++] = score;
        if (index) finish_multiplayer = true;
        if (win && judged && (!winner.player || better_arcade_score(score.value, winner.value))) winner = score;
    }
    finish_multiplayer |= winner_override != 0;
    finish_multiplayer_message = winner_override || (judged && finish_multiplayer);
    finish_winner = winner_override ? winner_override : winner.player;
    finish_title_player = finish_winner;
    if (win && !finish_title_player && finish_score_count == 1) finish_title_player = finish_scores[0].player;
    finish_show_best = winner.player != 0;
    if (finish_show_best) {
        finish_new_best = record_arcade_best(winner.value, &finish_panel_best);
        // The SDK feeds the previous highScore() to its result panel. A
        // missing record reads as zero even when the new score is saved.
        finish_panel_new_best = better_arcade_score(winner.value, finish_panel_best);
    }
}

static void finish_game(bool win, unsigned winner_override) {
    if (hud.game_over) return;
    show_finish = true;
    finish_win = win;
    finish_opened_at = clock_millis;
    finish_in_tile_callback = tile_chain->inside_callback;
    snapshot_results(win, winner_override);
    begin_ending_effect(finish_effects[win]);
    memset(music_voices, 0, sizeof(music_voices));
    music_ready_count = 0;
    music_legacy_tone.length = 0;
    music_output_end = 0;
    const struct arcade_finish_music *ending = &finish_music[win];
    if (ending->score) game_play_score(ending->score, ending->loop, false, ending->volume, NULL);
    end_arcade_run();
}

void game_finish(bool win) {
    finish_game(win, 0);
}

void game_finish_player(int32_t player) {
    if (player < 1 || player > ARCADE_PLAYERS) {
        SDL_SetError("Expected Arcade winner number 1 through 4");
        fail("Finish Arcade game");
    }
    finish_game(true, (unsigned)player);
}

static void finish_after_hud_loss(void) {
    if (!finish_effect_set) finish_effects[false] = ARCADE_EFFECT_NONE;
    if (!finish_music_set) finish_music[false].score = NULL;
    game_finish(false);
}

void game_finish_legacy(bool win, enum arcade_effect effect) {
    if (!finish_effect_set) finish_effects[win] = effect;
    game_finish(win);
}

static void remember_frame(SDL_Renderer *renderer) {
    if (SDL_RenderReadPixels(renderer, NULL, SDL_PIXELFORMAT_RGB24, last_frame, WIDTH * 3) < 0) {
        fail("Capture Arcade ending background");
    }
}

void game_dialog_append_text(struct arcade_dialog_buffer *buffer, const char16_t *value, const char *source, int line) {
    while (*value) {
        if (buffer->length + 1 >= buffer->capacity) {
            fprintf(stderr, "%s:%d: Arcade dialog text exceeds %zu characters.\n", source, line, buffer->capacity - 1);
            exit(EXIT_FAILURE);
        }
        buffer->data[buffer->length++] = *value++;
    }
    buffer->data[buffer->length] = 0;
}

struct arcade_text_value game_text_join(struct arcade_text_value left, struct arcade_text_value right,
    const char *source, int line) {
    struct arcade_text_value result = {0};
    struct arcade_dialog_buffer buffer = {result.data, 0, sizeof(result.data) / sizeof(result.data[0])};
    game_dialog_append_text(&buffer, left.data, source, line);
    game_dialog_append_text(&buffer, right.data, source, line);
    return result;
}

struct arcade_text_value game_text_number(double value, const char *source, int line) {
    struct arcade_text_value result = {0};
    struct arcade_dialog_buffer buffer = {result.data, 0, sizeof(result.data) / sizeof(result.data[0])};
    game_dialog_append_number(&buffer, value, source, line);
    return result;
}

static int dialog_decimal_digits(double value, char digits[DBL_DECIMAL_DIG + 2], int *exponent) {
    char scientific[48];
    int count = 0;
    for (int precision = 1; precision <= DBL_DECIMAL_DIG; precision++) {
        snprintf(scientific, sizeof(scientific), "%.*e", precision - 1, value);
        const char *power = strchr(scientific, 'e');
        *exponent = atoi(power + 1);
        count = 0;
        uint64_t significand = 0;
        for (const char *p = scientific; p < power; p++) {
            if (*p == '.') continue;
            digits[count++] = *p;
            significand = significand * 10 + (unsigned)(*p - '0');
        }
        const double rounded = strtod(scientific, NULL);
        if (rounded == value) break;

        // A double at a power-of-two boundary has unequal rounding intervals.
        // The adjacent decimal on the wider side can round-trip at this precision.
        const uint64_t adjacent = rounded < value ? significand + 1 : significand - 1;
        snprintf(scientific, sizeof(scientific), "%" PRIu64 "e%d", adjacent, *exponent - precision + 1);
        if (strtod(scientific, NULL) == value) {
            count = snprintf(digits, DBL_DECIMAL_DIG + 2, "%" PRIu64, adjacent);
            *exponent += count - precision;
            while (count > 1 && digits[count - 1] == '0') count--;
            break;
        }
    }
    return count;
}

void game_dialog_append_number(struct arcade_dialog_buffer *buffer, double value, const char *source, int line) {
    if (!isfinite(value) || value == 0) {
        const char16_t *label = isnan(value) ? u"NaN" : value == 0 ? u"0" : value < 0 ? u"-Infinity" : u"Infinity";
        game_dialog_append_text(buffer, label, source, line);
        return;
    }

    // Find the shortest decimal that parses back to the same value.
    int exponent;
    char digits[DBL_DECIMAL_DIG + 2];
    const int count = dialog_decimal_digits(fabs(value), digits, &exponent);

    // MakeCode follows JavaScript's fixed/scientific notation thresholds.
    char16_t text[48];
    int length = 0;
    if (value < 0) text[length++] = '-';
    if (exponent < -6 || exponent >= 21) {
        text[length++] = digits[0];
        if (count > 1) text[length++] = '.';
        for (int index = 1; index < count; index++) text[length++] = digits[index];
        text[length++] = 'e';
        char suffix[16];
        snprintf(suffix, sizeof(suffix), "%+d", exponent);
        for (const char *p = suffix; *p; p++) text[length++] = (unsigned char)*p;
    } else {
        const int point = exponent + 1;
        if (point <= 0) {
            text[length++] = '0';
            text[length++] = '.';
        }
        const int end = count > point ? count : point;
        for (int index = point < 0 ? point : 0; index < end; index++) {
            if (index == point && point > 0) text[length++] = '.';
            text[length++] = index < 0 || index >= count ? '0' : digits[index];
        }
    }
    text[length] = 0;
    game_dialog_append_text(buffer, text, source, line);
}

void game_set_finish_message(bool win, const char16_t *message) {
    struct arcade_dialog_buffer text = {finish_messages[win], 0, MAX_FINISH_TEXT + 1};
    game_dialog_append_text(&text, message, __FILE__, __LINE__);
    finish_message_set[win] = true;
}

void game_set_dialog_text_color(int32_t ink) {
    dialog_ink = ink < 0 ? 0u : ink > 15 ? 15u : (unsigned)ink;
}

void game_set_dialog_art(bool frame, const struct arcade_image *image) {
    if (frame) dialog_frame = image;
    else dialog_cursor = image;
}

static uint64_t dialog_poll_origin(void) {
    if (dialog_parent_count) return clock_millis;
    for (unsigned index = 0; index < dialog_waiter_count; index++) {
        if (dialog_waiters[index].tile_chain) return dialog_waiters[index].poll_origin;
    }
    if (dialog_continuation_at) return dialog_continuation_at;
    return last_dialog_poll && clock_millis - last_dialog_poll < CONDITION_POLL_MS ?
        last_dialog_poll : clock_millis;
}

// A chained dialog starts its EventContext at the condition poll, which
// can land halfway between the host's render slots. Preserve that phase
// when deciding which poll has settled by the restored scene's next frame.
static uint64_t dialog_frame_time(uint64_t millis, int phase) {
    if (phase >= 0) return millis + (unsigned)phase;
    return millis - smaller64(millis, (unsigned)-phase);
}

static void open_dialog(const char16_t *text, const char16_t *subtitle, enum arcade_dialog_layout layout,
    bool splash, void (*resume)(void)) {
    if (hud.game_over) return;
    if (dialog.active) {
        if (dialog_parent_count == MAX_DIALOG_DEPTH - 1) {
            SDL_SetError("Arcade reached its limit of nested dialogs");
            fail("Open Arcade dialog");
        }
        dialog_parents[dialog_parent_count++] = dialog;
    } else {
        game_particle_control(ARCADE_PARTICLES_CLEAR);
        game_particle_control(ARCADE_PARTICLES_DISABLE);
    }
    const int phase = (int)(dialog_continuation_at % FRAME_PERIOD_MS);
    dialog = (struct arcade_dialog){
        .frame_phase = phase > FRAME_PERIOD_MS / 2 ? phase - FRAME_PERIOD_MS : phase,
        .camera = {.follow = -1},
        .frame = splash ? &splash_frame : dialog_frame ? dialog_frame : &default_dialog_frame,
        .cursor = dialog_cursor ? dialog_cursor : &default_dialog_cursor,
        .resume = resume, .layout = layout, .splash = splash,
        .active = true, .ink = splash ? 1u : dialog_ink, .opened_at = clock_millis,
        .advance_latched = true, .back_latched = true,
        .poll_origin = dialog_poll_origin(),
        .splash_updated_at = clock_millis, .splash_hold_ms = 2000, .frame_at = clock_millis
    };
    struct arcade_dialog_buffer title = {dialog.text, 0, splash ? MAX_DIALOG_TITLE + 1 : MAX_DIALOG_TEXT + 1};
    game_dialog_append_text(&title, text, __FILE__, __LINE__);
    if (subtitle) {
        struct arcade_dialog_buffer sub = {dialog.subtitle, 0, MAX_DIALOG_TITLE + 1};
        game_dialog_append_text(&sub, subtitle, __FILE__, __LINE__);
    }
}

void game_continue_after_tile_move(void (*resume)(void)) {
    if (hud.game_over) return;
    if (tile_chain->suspended) tile_chain->startup_resume = resume;
    else resume();
}

void game_dialog_splash(const char16_t *title, const char16_t *subtitle, void (*resume)(void)) {
    open_dialog(title, subtitle, ARCADE_DIALOG_CENTER, true, resume);
}

void game_dialog_text(const char16_t *text, enum arcade_dialog_layout layout, void (*resume)(void)) {
    open_dialog(text, NULL, layout, false, resume);
}

void game_dialog_number(const char16_t *message, int32_t length, bool on_screen_keyboard) {
    if (hud.game_over) return;
    open_dialog(message, NULL, ARCADE_DIALOG_CENTER, false, NULL);
    dialog.number_prompt = true;
    dialog.prompt_length = length < 0 ? 0u : length > 10 ? 10u : (unsigned)length;
    dialog.prompt_keyboard = !on_screen_keyboard;
}

void game_dialog_string(const char16_t *message, int32_t length, bool on_screen_keyboard) {
    if (hud.game_over) return;
    open_dialog(message, NULL, ARCADE_DIALOG_CENTER, false, NULL);
    dialog.text_prompt = true;
    dialog.prompt_length = length < 0 ? 0u : length > MAX_PROMPT_TEXT ? MAX_PROMPT_TEXT : (unsigned)length;
    dialog.prompt_keyboard = !on_screen_keyboard;
}

void game_dialog_confirm(const char16_t *title, const char16_t *subtitle) {
    if (hud.game_over) return;
    open_dialog(title, subtitle, ARCADE_DIALOG_CENTER, false, NULL);
    dialog.confirm_prompt = true;
}

static SDL_Rect dialog_bounds(const struct arcade_dialog *overlay) {
    if (overlay->number_prompt || overlay->text_prompt || overlay->confirm_prompt) return (SDL_Rect){0, 0, WIDTH, HEIGHT};
    const int short_side = WIDTH / 3 + 5;
    const int short_height = HEIGHT / 3 + 5;
    if (overlay->splash) {
        const int height = *overlay->subtitle ? 42 : 35;
        return (SDL_Rect){0, (HEIGHT - height) / 2, WIDTH, height};
    }
    switch (overlay->layout) {
        case ARCADE_DIALOG_BOTTOM: return (SDL_Rect){2, HEIGHT - short_height, WIDTH - 4, short_height};
        case ARCADE_DIALOG_TOP: return (SDL_Rect){2, 0, WIDTH - 4, short_height};
        case ARCADE_DIALOG_LEFT: return (SDL_Rect){0, 0, short_side, HEIGHT};
        case ARCADE_DIALOG_RIGHT: return (SDL_Rect){WIDTH - short_side, 0, short_side, HEIGHT};
        case ARCADE_DIALOG_CENTER: {
            const int size = WIDTH * 2 / 3;
            return (SDL_Rect){(WIDTH - size) / 2, (HEIGHT - size) / 2, size, size};
        }
        case ARCADE_DIALOG_FULL: return (SDL_Rect){0, 0, WIDTH, HEIGHT};
    }
    return (SDL_Rect){0, 0, WIDTH, HEIGHT};
}

struct dialog_area {
    SDL_Rect bounds;
    int unit, left, top, width, height;
};

static struct dialog_area dialog_text_area(const struct arcade_dialog *overlay) {
    const SDL_Rect bounds = dialog_bounds(overlay);
    const int unit = overlay->frame->width / 3;
    const int left = (bounds.w % unit) / 2, top = (bounds.h % unit) / 2;
    return (struct dialog_area){bounds, unit, left, top,
        bounds.w - 2 * (left + unit) - 2, bounds.h - 2 * (top + unit) - 1};
}

struct dialog_line {const char16_t *text; size_t length;};

static size_t dialog_length(const char16_t *text) {
    const char16_t *end = text;
    while (*end) end++;
    return (size_t)(end - text);
}

enum { DIALOG_LINES = HEIGHT / (HUD_CHARACTER_HEIGHT + 1) + 1 };

struct dialog_font {
    int width, height;
};

static const struct dialog_font narrow_dialog_font = {HUD_CHARACTER_WIDTH, HUD_CHARACTER_HEIGHT};
static const struct arcade_dialog_glyph *dialog_glyph_table;
static size_t dialog_glyph_count;

void game_set_dialog_glyphs(const struct arcade_dialog_glyph *glyphs, size_t count) {
    dialog_glyph_table = glyphs;
    dialog_glyph_count = count;
}

static struct dialog_font dialog_font_for(const char16_t *text) {
    if (text) for (; *text; text++) {
        if (*text > 0x2000) return (struct dialog_font){12, 12};
    }
    return narrow_dialog_font;
}

static const uint16_t *find_dialog_glyph(char16_t glyph, int height) {
    const uint32_t key = (uint32_t)height * 65536 + glyph;
    size_t first = 0, end = dialog_glyph_count;
    while (first < end) {
        const size_t middle = first + (end - first) / 2;
        if (dialog_glyph_table[middle].key < key) first = middle + 1;
        else end = middle;
    }
    return first < dialog_glyph_count && dialog_glyph_table[first].key == key ?
        dialog_glyph_table[first].columns : NULL;
}

/* Arcade Text v1.3.0 rendering contract.

MIT License

    Copyright (c) Microsoft Corporation.

    Permission is hereby granted, free of charge, to any person obtaining a copy
    of this software and associated documentation files (the "Software"), to deal
    in the Software without restriction, including without limitation the rights
    to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
    copies of the Software, and to permit persons to whom the Software is
    furnished to do so, subject to the following conditions:

    The above copyright notice and this permission notice shall be included in all
    copies or substantial portions of the Software.

    THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
    IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
    FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
    AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
    LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
    OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
    SOFTWARE
*/
static const struct { char16_t glyph; unsigned char columns[6]; } arcade_font5_extra[] = {
    {0x00d3, {0x0c, 0x12, 0x13, 0x13, 0x0c, 0x00}},
    {0x00f3, {0x0c, 0x12, 0x13, 0x0d, 0x00, 0x00}},
    {0x0104, {0x0e, 0x05, 0x05, 0x1e, 0x10, 0x00}},
    {0x0105, {0x06, 0x09, 0x19, 0x1f, 0x08, 0x00}},
    {0x0106, {0x0c, 0x12, 0x13, 0x13, 0x12, 0x00}},
    {0x0107, {0x0c, 0x12, 0x13, 0x13, 0x00, 0x00}},
    {0x0118, {0x0f, 0x0b, 0x1b, 0x19, 0x00, 0x00}},
    {0x0119, {0x0e, 0x15, 0x1d, 0x1a, 0x00, 0x00}},
    {0x0141, {0x1f, 0x14, 0x12, 0x10, 0x00, 0x00}},
    {0x0142, {0x10, 0x0f, 0x14, 0x12, 0x00, 0x00}},
    {0x0143, {0x1f, 0x02, 0x05, 0x08, 0x1f, 0x00}},
    {0x0144, {0x1e, 0x03, 0x03, 0x1c, 0x00, 0x00}},
    {0x015a, {0x10, 0x14, 0x0b, 0x03, 0x02, 0x00}},
    {0x015b, {0x10, 0x14, 0x0b, 0x03, 0x00, 0x00}},
    {0x0179, {0x12, 0x1a, 0x17, 0x13, 0x00, 0x00}},
    {0x017a, {0x12, 0x1a, 0x17, 0x13, 0x00, 0x00}},
    {0x017b, {0x12, 0x1b, 0x17, 0x12, 0x00, 0x00}},
    {0x017c, {0x12, 0x1b, 0x17, 0x12, 0x00, 0x00}},
};

static unsigned arcade_text_column(char16_t glyph, int height, int column) {
    if (glyph >= ' ' && glyph <= '~') {
        if (height == 5) return arcade_font5[glyph - ' '][column];
        if (height == 8) return arcade_font8[glyph - ' '][column];
    }
    if (height == 8 && glyph >= 0x00a0 && glyph <= 0x017f) return arcade_latin_font8[glyph - 0x00a0][column];
    if (height == 5) {
        for (size_t i = 0; i < sizeof(arcade_font5_extra) / sizeof(*arcade_font5_extra); i++) {
            if (arcade_font5_extra[i].glyph == glyph) return arcade_font5_extra[i].columns[column];
        }
    }
    const uint16_t *columns = find_dialog_glyph(glyph, height);
    return columns ? columns[column] : 0;
}

static struct arcade_text_sprite *text_sprite(unsigned slot) {
    struct arcade_text_sprite *text = sprites[slot].text;
    if (!text) {
        SDL_SetError("Expected an Arcade text sprite");
        fail("Update Arcade text");
    }
    return text;
}

static int text_spacing(int32_t value) {
    if (value > ARCADE_TEXT_IMAGE_LIMIT / 2) {
        SDL_SetError("Arcade text spacing exceeds the native image limit");
        fail("Update Arcade text");
    }
    return value < 0 ? 0 : value;
}

static int text_ink(int32_t value) {
    if (value < 0 || value > 15) {
        SDL_SetError("Arcade text colour must be between 0 and 15");
        fail("Update Arcade text");
    }
    return value;
}

static void outline_text(unsigned char *pixels, int width, int height, const struct arcade_text_sprite *text) {
    if (!text->outline_width || !width || !height) return;
    // Query the original foreground colour in each square without letting
    // earlier outline pixels affect the answer.
    const size_t stride = width + 1;
    unsigned *prefix = calloc(stride * (height + 1), sizeof(*prefix));
    if (!prefix) fail("Allocate Arcade text outline");
    for (int y = 0; y < height; y++) {
        unsigned row = 0;
        for (int x = 0; x < width; x++) {
            row += pixels[y * width + x] == text->fg;
            prefix[(y + 1) * stride + x + 1] = prefix[y * stride + x + 1] + row;
        }
    }
    for (int y = 0; y < height; y++) for (int x = 0; x < width; x++) {
        if (pixels[y * width + x] == text->fg) continue;
        const int radius = text->outline_width;
        const int l = x < radius ? 0 : x - radius;
        const int t = y < radius ? 0 : y - radius;
        const int r = x + radius >= width ? width : x + radius + 1;
        const int b = y + radius >= height ? height : y + radius + 1;
        const unsigned count = prefix[b * stride + r] + prefix[t * stride + l] -
            prefix[b * stride + l] - prefix[t * stride + r];
        const bool transparent_edge = !text->fg && (x < radius || y < radius || x + radius >= width || y + radius >= height);
        if (count || transparent_edge) pixels[y * width + x] = text->outline_color;
    }
    free(prefix);
}

static void paint_text_sprite(unsigned slot) {
    struct arcade_text_sprite *text = text_sprite(slot);
    int length = 0;
    bool wide = false;
    for (; text->value[length]; length++) wide |= text->value[length] > 0x2000;
    const int font_height = wide ? 12 : text->max_height % 8 <= text->max_height % 5 ? 8 : 5;
    const int font_width = wide ? 12 : 6;
    int scale = text->max_height / font_height;
    if (scale < 1) scale = 1;
    const int inset = text->border_width + text->padding + text->outline_width;
    const struct arcade_image *icon = text->icon;
    const int icon_width = icon ? icon->width + text->padding + text->outline_width : 0;
    const int icon_height = icon ? icon->height : 0;
    const int glyph_height = font_height * scale;
    const int width = icon_width + length * font_width * scale + 2 * inset;
    const int height = (icon_height > glyph_height ? icon_height : glyph_height) + 2 * inset;
    if (width > ARCADE_TEXT_IMAGE_LIMIT || height > ARCADE_TEXT_IMAGE_LIMIT) {
        SDL_SetError("Arcade text raster exceeds %d by %d pixels", ARCADE_TEXT_IMAGE_LIMIT, ARCADE_TEXT_IMAGE_LIMIT);
        fail("Render Arcade text");
    }
    const size_t area = (size_t)width * height;
    unsigned char *pixels = malloc(area ? area : 1);
    if (!pixels) fail("Allocate Arcade text raster");
    memset(pixels, text->border_color, area);
    const int border = text->border_width;
    for (int y = border; y < height - border; y++) {
        memset(pixels + y * width + border, text->bg, width - 2 * border);
    }
    if (icon) {
        const int y = (height - icon_height) / 2;
        for (int row = 0; row < icon_height; row++) for (int col = 0; col < icon->width; col++) {
            const unsigned char color = icon->pixels[row * icon->width + col];
            if (color) pixels[(y + row) * width + inset + col] = color;
        }
    }
    const int start_x = icon_width + inset;
    int x = start_x, y = (height - glyph_height) / 2;
    for (int i = 0; i < length; i++) {
        const char16_t glyph = text->value[i];
        if (glyph == '\n') {
            x = start_x;
            y += glyph_height + 2;
        }
        if (glyph < 32) continue;
        for (int col = 0; col < font_width; col++) {
            const unsigned bits = arcade_text_column(glyph, font_height, col);
            for (int row = 0; row < font_height; row++) {
                if (!(bits & (1u << row))) continue;
                for (int dy = 0; dy < scale && y + row * scale + dy < height; dy++) {
                    memset(pixels + (y + row * scale + dy) * width + x + col * scale,
                        text->fg ? text->fg : 1, scale);
                }
            }
        }
        x += font_width * scale;
    }
    outline_text(pixels, width, height, text);
    unsigned char *old = text->pixels;
    text->pixels = pixels;
    game_image(slot, width, height, pixels);
    free(old);
}

void game_text_sprite_set_text(unsigned slot, const char16_t *value) {
    struct arcade_text_sprite *text = text_sprite(slot);
    size_t i = 0;
    for (; i < ARCADE_TEXT_LIMIT && value[i]; i++) text->value[i] = value[i];
    if (value[i]) {
        SDL_SetError("Arcade text exceeds %d characters", ARCADE_TEXT_LIMIT);
        fail("Update Arcade text");
    }
    text->value[i] = 0;
    paint_text_sprite(slot);
}

void game_create_text_sprite(unsigned slot, const char16_t *value, int32_t bg, int32_t fg, int32_t kind) {
    // The pinned extension starts with a zero-size image at the screen
    // centre. Its first raster and every resize preserve that image origin.
    create_sprite(slot, 0, 0, NULL, -1, false);
    struct arcade_text_sprite *text = calloc(1, sizeof(*text));
    if (!text) fail("Allocate Arcade text sprite");
    sprites[slot].text = text;
    text->bg = text_ink(bg);
    text->fg = text_ink(fg);
    text->max_height = 8;
    game_flag(slot, ARCADE_GHOST_THROUGH_SPRITES | ARCADE_GHOST_THROUGH_WALLS | ARCADE_GHOST_THROUGH_TILES, true);
    game_set_sprite_kind(slot, kind);
    game_text_sprite_set_text(slot, value);
}

struct arcade_sprite_ref game_spawn_text_sprite(const char16_t *value, int32_t bg, int32_t fg, int32_t kind,
    const char *source, int line) {
    const struct arcade_sprite_ref ref = reserve_sprite_slot(source, line);
    game_create_text_sprite(ref.slot, value, bg, fg, kind);
    return ref;
}

void game_text_sprite_set_height(unsigned slot, int32_t height) {
    if (height < 0 || height > 64) {
        SDL_SetError("Arcade text font height must be between 0 and 64");
        fail("Update Arcade text");
    }
    text_sprite(slot)->max_height = height;
    paint_text_sprite(slot);
}

void game_text_sprite_set_icon(unsigned slot, const struct arcade_image *icon) {
    text_sprite(slot)->icon = icon;
    paint_text_sprite(slot);
}

void game_text_sprite_set_outline(unsigned slot, int32_t width, int32_t color) {
    struct arcade_text_sprite *text = text_sprite(slot);
    text->outline_width = text_spacing(width);
    text->outline_color = text_ink(color);
    paint_text_sprite(slot);
}

void game_text_sprite_set_border(unsigned slot, int32_t width, int32_t color, int32_t padding) {
    struct arcade_text_sprite *text = text_sprite(slot);
    text->border_width = text_spacing(width);
    text->border_color = text_ink(color);
    text->padding = text_spacing(padding);
    paint_text_sprite(slot);
}

static bool is_dialog_break(char16_t unit) {
    return unit <= 32 || (unit >= 58 && unit <= 64) ||
        (unit >= 91 && unit <= 96) || (unit >= 123 && unit <= 126) ||
        (unit >= 0x4e00 && unit <= 0x9fa5) || unit == 0x3002 || unit == 0xff0c;
}

static struct dialog_line dialog_line(const char16_t *start, size_t length) {
    while (length && *start == ' ') {
        start++;
        length--;
    }
    return (struct dialog_line){start, length};
}

static unsigned dialog_page(const struct arcade_dialog *overlay, struct dialog_area area, unsigned wanted, struct dialog_line lines[DIALOG_LINES], bool *next) {
    const struct dialog_font font = dialog_font_for(overlay->text);
    const int row_height = font.height + 1;
    const int columns = area.width / font.width;
    const int cursor_columns = (columns * font.width - overlay->cursor->width) / font.width;
    const int rows = area.height / row_height;
    const int cursor_rows = (overlay->cursor->height + row_height - 1) / row_height;
    const char16_t *start = overlay->text, *last_break = start;
    unsigned page = 0, count = 0;
    *next = false;
    if (rows < 1 || cursor_columns < 1) return 0;
    int limit = rows > cursor_rows ? columns : cursor_columns;
    for (const char16_t *p = start; *p; p++) {
        if (*p == '\n' || (*p == '\\' && p[1] == 'n')) {
            if (page == wanted) lines[count] = dialog_line(start, (size_t)(p - start));
            count++;
            p += *p == '\n' ? 1 : 2;
            start = p;
        } else if (is_dialog_break(*p)) last_break = p;

        if (count < (unsigned)rows && p - start == limit) {
            const char16_t *end = last_break > start ? last_break : p;
            if (page == wanted) lines[count] = dialog_line(start, (size_t)(end - start));
            count++;
            start = end;
        }
        if (count == (unsigned)rows) {
            if (page == wanted) {
                *next = *dialog_line(start, dialog_length(start)).text != '\0';
                return count;
            }
            page++;
            count = 0;
        }
        limit = (int)count < rows - cursor_rows ? columns : cursor_columns;
        if (!*p) break;
    }
    if (page != wanted) return 0;
    const struct dialog_line rest = dialog_line(start, dialog_length(start));
    if (count || rest.length) lines[count++] = rest;
    return count;
}

static void dialog_pixels(const struct arcade_image *art, unsigned char *pixels, SDL_Rect bounds,
    int x, int y, bool transparent) {
    for (int row = 0; row < art->height && y + row < bounds.h; row++) {
        if (y + row < 0) continue;
        for (int col = 0; col < art->width && x + col < bounds.w; col++) {
            if (x + col < 0) continue;
            const unsigned ink = art->pixels[row * art->width + col];
            if (ink || !transparent) pixels[(y + row) * bounds.w + x + col] = ink;
        }
    }
}

static void dialog_glyphs(unsigned char *pixels, SDL_Rect bounds, struct dialog_line line,
    int x, int y, unsigned ink, int inset, struct dialog_font font) {
    for (size_t index = 0; index < line.length; index++, x += font.width) {
        const char16_t glyph = line.text[index];
        const unsigned char *narrow = NULL;
        if (font.height == 5 && glyph >= ' ' && glyph <= '~') {
            narrow = arcade_font5[glyph - ' '];
        } else if (font.height == HUD_CHARACTER_HEIGHT) {
            if (glyph >= ' ' && glyph <= '~') narrow = arcade_font8[glyph - ' '];
            else if (glyph >= 0x00a0 && glyph <= 0x017f) narrow = arcade_latin_font8[glyph - 0x00a0];
        }
        const uint16_t *columns = narrow ? NULL : find_dialog_glyph(glyph, font.height);
        if (!narrow && !columns) continue;
        for (int col = 0; col < font.width; col++) {
            if (x + col < inset || x + col >= bounds.w - inset) continue;
            const unsigned bits = narrow ? narrow[col] : columns[col];
            for (int row = 0; row < font.height && row + y < bounds.h; row++) {
                if (y + row >= 0 && (bits & (1u << row))) {
                    pixels[(y + row) * bounds.w + x + col] = ink;
                }
            }
        }
    }
}

static int splash_text_x(int width, int text_width, int inset, int offset) {
    const int limit = text_width - width + 2 * inset;
    if (limit < 0) return width / 2 - text_width / 2;
    return inset - (offset < limit ? offset : limit);
}

static void draw_splash_text(struct arcade_dialog *overlay, unsigned char *pixels, SDL_Rect bounds, int inset, bool advance) {
    const size_t title_length = dialog_length(overlay->text);
    const size_t subtitle_length = dialog_length(overlay->subtitle);
    const struct dialog_font title_font = dialog_font_for(overlay->text);
    const struct dialog_font subtitle_font = dialog_font_for(overlay->subtitle);
    const struct dialog_font font = title_font.width >= subtitle_font.width ? title_font : subtitle_font;
    const int title_width = (int)title_length * font.width;
    const int subtitle_width = (int)subtitle_length * font.width;
    // The SDK measures the title before the subtitle can select a wider font.
    const int measured_title = (int)title_length * title_font.width;
    const int longest = measured_title > subtitle_width ? measured_title : subtitle_width;
    const int scroll_limit = longest - bounds.w + 2 * inset;
    const uint64_t elapsed = clock_millis - overlay->splash_updated_at;
    if (advance) overlay->splash_updated_at = clock_millis;
    if (advance && scroll_limit > 0) {
        if (overlay->splash_hold_ms) {
            if (elapsed < overlay->splash_hold_ms) overlay->splash_hold_ms -= (unsigned)elapsed;
            else {
                overlay->splash_hold_ms = overlay->splash_offset ? 2000 : 0;
                overlay->splash_offset = 0;
            }
        } else if (++overlay->splash_offset == scroll_limit) {
            overlay->splash_hold_ms = 2000;
        }
    }

    const int title_x = measured_title >= bounds.w - 2 * inset ?
        inset - overlay->splash_offset : bounds.w / 2 - title_width / 2;
    dialog_glyphs(pixels, bounds, (struct dialog_line){overlay->text, title_length},
        title_x, 10, overlay->ink, inset, font);
    if (subtitle_length) {
        const int subtitle_x = splash_text_x(bounds.w, subtitle_width, inset, overlay->splash_offset);
        dialog_glyphs(pixels, bounds, (struct dialog_line){overlay->subtitle, subtitle_length},
            subtitle_x, 10 + font.height + 2, overlay->ink, inset, font);
    }
}

/* Nonanimated SpriteSayRenderer and RenderText from pinned Arcade.
   Copyright (c) Microsoft Corporation. MIT, see the Arcade text notice above. */
static bool speech_break_character(char16_t ch) {
    return ch <= 32 || (ch >= ':' && ch <= '@') || (ch >= '[' && ch <= '`') || (ch >= '{' && ch <= '~');
}

static bool speech_escape(const char16_t *text, size_t index, size_t length) {
    return index + 1 < length && text[index] == '\\' && text[index + 1] == 'n';
}

static void layout_sprite_speech(struct arcade_sprite_speech *speech) {
    const size_t length = dialog_length(speech->text);
    const struct dialog_font font = dialog_font_for(speech->text);
    const size_t columns = (size_t)(100 / font.width);
    size_t breaks[ARCADE_TEXT_LIMIT], count = 0, last = 0, candidate = 0;
    for (size_t i = 0; i < length; i++) {
        if (speech->text[i] == '\n') {
            breaks[count++] = i++;
            last = i;
        } else if (speech_escape(speech->text, i, length)) {
            breaks[count++] = i;
            last = i;
            i += 2;
        } else if (speech_break_character(speech->text[i])) {
            candidate = i;
        }
        if (i - last == columns) {
            last = candidate > last && candidate < i ? candidate : i;
            breaks[count++] = last;
        }
    }

    speech->font_width = font.width;
    speech->font_height = font.height;
    speech->lines = (unsigned)count + 1;
    speech->height = (int)speech->lines * font.height;
    for (unsigned line = 0; line < speech->lines; line++) {
        const size_t previous = line ? breaks[line - 1] : 0;
        size_t start = previous, end = line < count ? breaks[line] : length;
        while (start < length) {
            if (speech->text[start] <= 32) start++;
            else if (speech_escape(speech->text, start, length)) start += 2;
            else break;
        }
        const size_t original_end = end;
        while (end > previous && end < length) {
            if (speech->text[end] <= 32) end--;
            else if (speech->text[end] == 'n' && end - 1 > previous && speech->text[end - 1] == '\\') end -= 2;
            else break;
        }
        if (end != original_end) end++;
        speech->starts[line] = start;
        speech->ends[line] = end;
        if (end > start) {
            const int width = (int)(end - start) * font.width;
            if (width > speech->width) speech->width = width;
        }
    }
}

static int speech_line_length(const struct arcade_sprite_speech *speech, unsigned line) {
    return (int)speech->ends[line] - (int)speech->starts[line];
}

static unsigned speech_page_lines(const struct arcade_sprite_speech *speech) {
    return (unsigned)(40 / speech->font_height + 1);
}

static void start_speech_animation(struct arcade_sprite_speech *speech, int32_t duration) {
    speech->animation = SPEECH_PRINTING;
    speech->started_at = clock_millis;
    speech->pause_length = 1000;
    speech->tick_period = 1000 / 30;
    if (duration < 0) return;

    int characters = 0;
    for (unsigned line = 0; line < speech->lines; line++) characters += speech_line_length(speech, line);
    const int pauses = (int)(speech->lines / speech_page_lines(speech)) + 1;
    speech->pause_length = (int32_t)smaller64(duration / (2 * pauses), 1000);
    const int printing_time = duration - speech->pause_length * pauses;
    // The pinned simulator's Math.idiv coerces both operands to int32
    // before dividing. Preserve that rounding at the character boundary.
    speech->tick_period = printing_time && characters ?
        game_to_int32(1000.0 / (characters * 1000.0 / printing_time)) : 0;
}

void game_sprite_say_text_with_animation(unsigned slot, const char16_t *value, int32_t duration,
        bool animated, int32_t foreground, int32_t background) {
    if (slot >= MAX_SPRITES || !sprites[slot].alive) return;
    if (foreground < 0 || foreground > 15 || background < 0 || background > 15) {
        SDL_SetError("Arcade speech colors must be palette indices 0 through 15");
        fail("Set Arcade sprite speech");
    }
    struct arcade_sprite *sprite = &sprites[slot];
    clear_legacy_speech(sprite);
    free(sprite->speech);
    sprite->speech = NULL;
    if (!value || !*value) return;
    const size_t length = dialog_length(value);
    if (length > ARCADE_TEXT_LIMIT) {
        SDL_SetError("Arcade sprite speech is longer than its text limit");
        fail("Set Arcade sprite speech");
    }
    struct arcade_sprite_speech *speech = calloc(1, sizeof(*speech));
    if (!speech) {
        SDL_OutOfMemory();
        fail("Set Arcade sprite speech");
    }
    memcpy(speech->text, value, (length + 1) * sizeof(*value));
    speech->foreground = (unsigned)foreground;
    speech->background = (unsigned)background;
    layout_sprite_speech(speech);
    if (animated) start_speech_animation(speech, duration);
    sprite->speech = speech;
    if (duration >= 0) sprite->speech_deadline = clock_millis + (uint64_t)duration + 1;
}

void game_sprite_say_text(unsigned slot, const char16_t *value, int32_t duration, int32_t foreground, int32_t background) {
    game_sprite_say_text_with_animation(slot, value, duration, false, foreground, background);
}

/* LegacySpriteSayRenderer from pinned Arcade (Microsoft, MIT, see above)
   puts an independent ghost sprite into the scene instead of an overlay. */
static void raster_legacy_speech(const struct arcade_legacy_speech *speech, struct arcade_sprite *bubble) {
    unsigned char *pixels = bubble->effect_image;
    const int width = bubble->width, height = bubble->height;
    memset(pixels, speech->background, width * height);
    int x = (int)(2 - speech->offset);
    for (size_t i = 0; i < speech->length; i++) {
        const char16_t ch = speech->text[i] == '\n' ? ' ' : speech->text[i];
        if (ch < 32) continue;
        for (int col = 0; col < speech->font_width; col++) {
            if (x + col < 2 || x + col >= width - 2) continue;
            const unsigned bits = arcade_text_column(ch, speech->font_height, col);
            for (int row = 0; row < speech->font_height; row++) {
                if (bits & (1u << row)) pixels[(row + 2) * width + x + col] = speech->foreground ? speech->foreground : 1;
            }
        }
        x += speech->font_width;
    }
    pixels[0] = pixels[width - 1] = pixels[(height - 1) * width] = pixels[height * width - 1] = 0;
}

static void position_legacy_speech(struct arcade_sprite *owner, struct arcade_legacy_speech *speech,
        const struct arcade_camera *view) {
    struct arcade_sprite *bubble = &sprites[speech->bubble.slot];
    const int64_t owner_left = owner->x_fp - owner->width * HALF_PIXEL;
    const int64_t owner_top = owner->y_fp - owner->height * HALF_PIXEL;
    const bool relative = (owner->flags & ARCADE_RELATIVE_TO_CAMERA) != 0;
    const int64_t x = relative ? 0 : view->draw_x * SUBPIXELS;
    const int64_t y = relative ? 0 : view->draw_y * SUBPIXELS;
    const int64_t half_width = bubble->width * HALF_PIXEL;
    bubble->z = game_to_int32((double)owner->z + 1);
    bubble->x_fp = owner->x_fp;
    bubble->y_fp = owner_top + (speech->owner_ink_top - bubble->height / 2 - 2) * SUBPIXELS;
    if (owner->x_fp + owner->width * HALF_PIXEL >= x && owner->y_fp + owner->height * HALF_PIXEL >= y &&
        owner_left <= x + WIDTH * SUBPIXELS && owner_top <= y + HEIGHT * SUBPIXELS) {
        if (bubble->x_fp - half_width < view->x * SUBPIXELS) bubble->x_fp = half_width;
        if (bubble->x_fp + half_width > (view->x + WIDTH) * SUBPIXELS) bubble->x_fp = WIDTH * SUBPIXELS - half_width;
        if (bubble->y_fp - bubble->height * HALF_PIXEL < view->y * SUBPIXELS) {
            bubble->y_fp = 2 * owner->y_fp - bubble->y_fp;
        }
    }
    game_flag(speech->bubble.slot, ARCADE_RELATIVE_TO_CAMERA, relative);
}

void game_sprite_say_legacy(unsigned slot, const char16_t *value, int32_t duration, int32_t foreground, int32_t background) {
    if (slot >= MAX_SPRITES || !sprites[slot].alive) return;
    struct arcade_sprite *owner = &sprites[slot];
    if (foreground < 0 || foreground > 15 || background < 0 || background > 15) {
        SDL_SetError("Arcade speech colors must be palette indices 0 through 15");
        fail("Set Arcade legacy sprite speech");
    }
    const size_t length = value ? dialog_length(value) : 0;
    struct arcade_legacy_speech *old = owner->legacy_speech;
    if (length && old && old->length == length && !owner->speech_deadline && duration == INT32_MIN &&
        foreground == old->foreground && background == old->background &&
        memcmp(value, old->text, length * sizeof(*value)) == 0) return;

    clear_legacy_speech(owner);
    free(owner->speech);
    owner->speech = NULL;
    if (!length) return;
    if (length > ARCADE_TEXT_LIMIT) {
        SDL_SetError("Arcade sprite speech is longer than its text limit");
        fail("Set Arcade legacy sprite speech");
    }
    if (duration >= 0) owner->speech_deadline = clock_millis + (uint64_t)duration + 1;

    const struct dialog_font font = dialog_font_for(value);
    const int width = (int)smaller64((int64_t)length * font.width, 100) + 4;
    const int height = font.height + 4;
    struct arcade_legacy_speech *speech = calloc(1, sizeof(*speech));
    unsigned char *pixels = calloc(width * height, 1);
    if (!speech || !pixels) {
        SDL_OutOfMemory();
        fail("Set Arcade legacy sprite speech");
    }
    const bool timed = duration != INT32_MIN && duration != 0;
    *speech = (struct arcade_legacy_speech){
        .length = length, .font_width = font.width, .font_height = font.height,
        .foreground = foreground, .background = background, .owner_ink_top = owner->ink_top,
        .max_offset = width == (int)length * font.width + 4 ? -1 : (int)length * font.width - 100,
        .speed = 45, .hold = 1.5, .timed = timed, .end = (int64_t)clock_millis + duration
    };
    if (timed && speech->max_offset > 0) {
        speech->speed = fmax(45, (speech->max_offset + 200) / (duration / 1000.0));
        speech->hold = fmin(1.5, 100 / speech->speed);
    }
    memcpy(speech->text, value, length * sizeof(*value));
    const struct arcade_sprite_ref bubble = reserve_sprite_slot(__FILE__, __LINE__);
    speech->bubble = bubble;
    create_sprite(bubble.slot, width, height, pixels, -1, false);
    sprites[bubble.slot].effect_image = pixels;
    game_flag(bubble.slot, ARCADE_GHOST_THROUGH_SPRITES | ARCADE_GHOST_THROUGH_WALLS | ARCADE_GHOST_THROUGH_TILES, true);
    owner->legacy_speech = speech;
    position_legacy_speech(owner, speech, current_camera());
    raster_legacy_speech(speech, &sprites[bubble.slot]);
}

static bool legacy_speech_draw_expired(const struct arcade_sprite *owner) {
    return owner->legacy_speech && !(owner->flags & ARCADE_INVISIBLE) && owner->speech_deadline &&
        clock_millis >= owner->speech_deadline - 1;
}

static void expire_legacy_speech_for_draw(unsigned depth) {
    for (unsigned index = draw_count; index > 0; index--) {
        struct arcade_sprite *owner = &sprites[creation_order[index - 1]];
        if (owner->dialog_depth == depth && legacy_speech_draw_expired(owner)) {
            struct arcade_legacy_speech *speech = owner->legacy_speech;
            if (live_sprite_ref(speech->bubble) && sprites[speech->bubble.slot].dialog_depth != current_dialog_depth()) {
                // PXT destroys in the active scene. A covered ghost stays
                // attached to the scene that actually owns its render object.
                destroy_sprite_in_scene(speech->bubble.slot);
                speech->bubble = (struct arcade_sprite_ref){0};
            }
            clear_legacy_speech(owner);
            owner->speech_deadline = 0;
        }
    }
}

static void update_legacy_speech(unsigned depth, const struct arcade_camera *view, uint64_t delta) {
    for (unsigned index = draw_count; index > 0; index--) {
        struct arcade_sprite *owner = &sprites[creation_order[index - 1]];
        struct arcade_legacy_speech *speech = owner->legacy_speech;
        if (!speech || owner->dialog_depth != depth) continue;
        if (!live_sprite_ref(speech->bubble) || owner->destroyed || owner->destroying) {
            clear_legacy_speech(owner);
            continue;
        }
        const bool draw_expired = legacy_speech_draw_expired(owner);
        if (draw_expired || (speech->timed && (int64_t)clock_millis >= speech->end)) {
            clear_legacy_speech(owner);
            if (draw_expired) owner->speech_deadline = 0;
            continue;
        }
        position_legacy_speech(owner, speech, view);
        if (speech->max_offset < 0) continue;
        const double seconds = delta / 1000.0;
        const double old_offset = speech->offset;
        if (speech->hold > 0) {
            speech->hold -= seconds;
            if (speech->hold <= 0 && speech->offset > 0) {
                speech->offset = 0;
                speech->hold = 100 / speech->speed;
            }
        } else {
            speech->offset = fmin(speech->max_offset, speech->offset + seconds * speech->speed);
            if (speech->offset >= speech->max_offset) speech->hold = 100 / speech->speed;
        }
        if ((int)(2 - old_offset) != (int)(2 - speech->offset)) raster_legacy_speech(speech, &sprites[speech->bubble.slot]);
    }
}

static void draw_speech_frame(SDL_Renderer *renderer, int x, int y, int w, int h,
        double speaker_x, double speaker_y, unsigned color_index) {
    hud_box(renderer, x, y, w, h, color_index);
    hud_box(renderer, x - 1, y + 1, 1, h - 2, color_index);
    hud_box(renderer, x + w, y + 1, 1, h - 2, color_index);
    if (w >= 2) {
        hud_box(renderer, x + 1, y - 1, w - 2, 1, color_index);
        hud_box(renderer, x + 1, y + h, w - 2, 1, color_index);
    }
    const int horizontal = speaker_x < x ? -1 : speaker_x > x + w ? 1 : 0;
    const int vertical = speaker_y < y ? -1 : speaker_y > y + h ? 1 : 0;
    const double x_diff = fmax(fabs(speaker_x - x), fabs(speaker_x - (x + w)));
    // The pinned renderer compares against the height itself for this axis.
    const double y_diff = fmax(fabs(speaker_y - h), fabs(speaker_y - 2 * h));
    if (horizontal && (!vertical || x_diff > y_diff)) {
        const int tip_y = (int)fmax(fmin(speaker_y, y + h - 4), y + 5);
        const int edge = horizontal < 0 ? x - 1 : x + w;
        hud_box(renderer, edge + horizontal, tip_y - 2, 1, 3, color_index);
        hud_box(renderer, edge + 2 * horizontal, tip_y - 1, 1, 1, color_index);
    } else if (vertical) {
        const int tip_x = (int)fmax(fmin(speaker_x, x + w - 4), x + 5);
        const int edge = vertical < 0 ? y - 1 : y + h;
        hud_box(renderer, tip_x - 2, edge + vertical, 3, 1, color_index);
        hud_box(renderer, tip_x - 1, edge + 2 * vertical, 1, 1, color_index);
    }
}

struct speech_frame {
    unsigned first, end;
    int width, height, reveal;
    bool partial;
};

static struct speech_frame speech_layout_for_frame(const struct arcade_sprite_speech *speech) {
    struct speech_frame frame = {.end = speech->lines, .width = speech->width, .height = speech->height};
    if (speech->animation == SPEECH_STATIC) return frame;

    frame.first = speech->page_line;
    frame.end = (unsigned)smaller64(frame.first + speech_page_lines(speech), speech->lines);
    frame.partial = speech->animation == SPEECH_PRINTING;
    if (frame.partial && speech->tick_period) {
        const int32_t elapsed = game_to_int32((double)(clock_millis - speech->started_at));
        frame.reveal = game_to_int32((double)elapsed / speech->tick_period);
    }
    unsigned height_lines = frame.end - frame.first;
    if (frame.partial) {
        int visible = 0;
        for (unsigned line = frame.first; line < frame.end; line++) {
            visible += speech_line_length(speech, line);
            if (visible > frame.reveal) {
                height_lines = line - frame.first + 1;
                break;
            }
        }
    }
    const unsigned width_end = (unsigned)smaller64(speech->lines, frame.first + height_lines + 1);
    int width_chars = 0;
    int64_t remaining = frame.reveal;
    for (unsigned line = frame.first; line < width_end; line++) {
        const int length = speech_line_length(speech, line);
        if (frame.partial && remaining < 0) break;
        const int visible = frame.partial ? (int)smaller64(length, remaining + 1) : length;
        if (visible > width_chars) width_chars = visible;
        remaining -= length;
    }
    frame.width = width_chars * speech->font_width;
    frame.height = (int)height_lines * speech->font_height;
    return frame;
}

static void advance_speech_animation(struct arcade_sprite_speech *speech, struct speech_frame frame,
        int characters_drawn, uint64_t delta) {
    if (frame.partial) {
        if (characters_drawn < frame.reveal) {
            speech->animation = SPEECH_PAUSING;
            speech->pause_left = speech->pause_length;
        }
    } else if (speech->animation == SPEECH_PAUSING) {
        speech->pause_left -= (int64_t)smaller64(delta, INT32_MAX);
        if (speech->pause_left < 0) {
            speech->page_line = frame.end;
            speech->animation = frame.end == speech->lines ? SPEECH_IDLE : SPEECH_PRINTING;
            speech->started_at = clock_millis;
        }
    }
}

static void draw_sprite_speech(SDL_Renderer *renderer, struct arcade_sprite *sprite, int64_t x, int64_t y,
        int64_t camera_x, int64_t camera_y, uint64_t delta) {
    struct arcade_sprite_speech *speech = sprite->speech;
    if (!speech) return;
    if (sprite->speech_deadline && clock_millis >= sprite->speech_deadline - 1) {
        free(sprite->speech);
        sprite->speech = NULL;
        sprite->speech_deadline = 0;
        return;
    }
    if (speech->animation == SPEECH_IDLE) return;
    const struct speech_frame frame = speech_layout_for_frame(speech);
    x += sprite->width / 2 - frame.width / 2;
    y -= frame.height + 4;
    if (x + frame.width < 0 || y + frame.height < 0 || x > WIDTH || y > HEIGHT) return;
    const double speaker_x = sprite->x_fp / (double)SUBPIXELS - camera_x;
    const double speaker_y = sprite->y_fp / (double)SUBPIXELS - camera_y;
    draw_speech_frame(renderer, (int)x, (int)y, frame.width, frame.height,
        speaker_x, speaker_y, speech->background);
    color(renderer, speech->foreground);
    int printed = 0;
    for (unsigned line = frame.first; line < frame.end; line++, y += speech->font_height) {
        int glyph_x = (int)x;
        for (size_t i = speech->starts[line]; i < speech->ends[line]; i++, glyph_x += speech->font_width) {
            for (int col = 0; col < speech->font_width; col++) {
                const unsigned bits = arcade_text_column(speech->text[i], speech->font_height, col);
                for (int row = 0; row < speech->font_height; row++) {
                    if (bits & (1u << row)) SDL_RenderDrawPoint(renderer, glyph_x + col, (int)y + row);
                }
            }
            if (frame.partial && printed >= frame.reveal) return;
            printed++;
        }
        // The SDK starts a line after leading whitespace, even if that crosses
        // the end of a blank line. Its pagination counter uses the signed span.
        if (frame.partial) {
            const int length = speech_line_length(speech, line);
            if (length < 0) printed += length;
            if (printed >= frame.reveal) return;
        }
    }
    advance_speech_animation(speech, frame, printed, delta);
}

static void draw_sprite(SDL_Renderer *renderer, struct arcade_sprite *sprite, int64_t camera_x, int64_t camera_y,
        uint64_t delta) {
    const bool relative = (sprite->flags & ARCADE_RELATIVE_TO_CAMERA) != 0;
    const int64_t x = floor_divide(sprite->x_fp - sprite->width * HALF_PIXEL, SUBPIXELS) - (relative ? 0 : camera_x);
    const int64_t y = floor_divide(sprite->y_fp - sprite->height * HALF_PIXEL, SUBPIXELS) - (relative ? 0 : camera_y);
    draw_sprite_speech(renderer, sprite, x, y, relative ? 0 : camera_x, relative ? 0 : camera_y, delta);
    draw_image(renderer, sprite->width, sprite->height, sprite->pixels, x, y, true);
}

#include "number-prompt-host.inc"

static void draw_dialog_overlay(SDL_Renderer *renderer, struct arcade_dialog *overlay, unsigned page, bool advance) {
    if (overlay->number_prompt) {
        draw_number_prompt(renderer, overlay);
        return;
    }
    if (overlay->text_prompt) {
        draw_text_prompt(renderer, overlay);
        return;
    }
    if (overlay->confirm_prompt) {
        draw_confirm_prompt(renderer, overlay);
        return;
    }
    const struct dialog_area area = dialog_text_area(overlay);
    const SDL_Rect bounds = area.bounds;
    const int unit = area.unit, columns = bounds.w / unit, rows = bounds.h / unit;
    unsigned char pixels[WIDTH * HEIGHT] = {0};
    for (int row = 0; row < rows * unit; row++) {
        const int tile_y = row < unit ? 0 : row >= (rows - 1) * unit ? 2 : 1;
        const int art_y = tile_y * unit + row % unit;
        for (int col = 0; col < columns * unit; col++) {
            const int tile_x = col < unit ? 0 : col >= (columns - 1) * unit ? 2 : 1;
            const int art_x = tile_x * unit + col % unit;
            pixels[(row + area.top) * bounds.w + col + area.left] =
                overlay->frame->pixels[art_y * overlay->frame->width + art_x];
        }
    }
    if (overlay->splash) {
        draw_splash_text(overlay, pixels, bounds, unit, advance);
    } else {
        struct dialog_line lines[DIALOG_LINES];
        bool next;
        const unsigned count = dialog_page(overlay, area, page, lines, &next);
        const struct dialog_font font = dialog_font_for(overlay->text);
        const int row_height = font.height + 1;
        const int x = 1 + area.left + unit + area.width % font.width / 2;
        const int y = 1 + bounds.h / 2 - (int)(count * row_height) / 2;
        for (unsigned row = 0; row < count; row++) {
            dialog_glyphs(pixels, bounds, lines[row], x, y + (int)row * row_height, overlay->ink, 0, font);
        }
    }
    if (advance) {
        overlay->drawn_page = page;
        overlay->drawn_cursor_tick = overlay->cursor_tick;
        overlay->cursor_tick = (overlay->cursor_tick + 1) % 40;
    }
    const int cursor_x = area.left + area.width + unit + (overlay->drawn_cursor_tick > 20) - overlay->cursor->width;
    const int cursor_y = area.top + unit + area.height - overlay->cursor->height;
    dialog_pixels(overlay->cursor, pixels, bounds, cursor_x, cursor_y, true);
    draw_image(renderer, bounds.w, bounds.h, pixels,
        bounds.x - overlay->camera.draw_x, bounds.y - overlay->camera.draw_y, true);
}

static void draw_dialog(SDL_Renderer *renderer, struct arcade_dialog *overlay, unsigned depth, unsigned page, bool advance,
        uint64_t delta) {
    expire_legacy_speech_for_draw(depth);
    draw_dialog_overlay(renderer, overlay, page, advance);
    for (unsigned index = 0; index < draw_count; index++) {
        struct arcade_sprite *sprite = &sprites[creation_order[index]];
        if (sprite->dialog_depth == depth && !(sprite->flags & ARCADE_INVISIBLE)) {
            draw_sprite(renderer, sprite, overlay->camera.draw_x, overlay->camera.draw_y, delta);
        }
    }
}

static void update_dialog_input(void);
static void dispatch_button_repeats(uint64_t delta);


static void end_arcade_run(void) {
    hud.game_over = true;
    if (audio) SDL_ClearQueuedAudio(audio);
}

static void dispatch_life_zero(SDL_Renderer *renderer) {
    if (dialog.active || hud.game_over) return;
    const bool multiplayer = hud.multiplayer;
    const unsigned players = multiplayer ? ARCADE_PLAYERS : 1;
    for (unsigned index = 0; index < players && !hud.game_over && !dialog.active; index++) {
        struct arcade_player_hud *status = &hud.players[index];
        if (status->life_state != ARCADE_LIFE_ACTIVE || status->life > 0) continue;
        status->life_state = ARCADE_LIFE_EXPIRED;
        if (status->life_zero || !multiplayer) {
            remember_frame(renderer);
            if (status->life_zero) status->life_zero();
            else finish_after_hud_loss();
        }
    }
}

static void draw_hud(SDL_Renderer *renderer) {
    if (hud.multiplayer) draw_multiplayer_hud(renderer);
    else {
        if (hud.players[0].score_set && hud.visible[ARCADE_INFO_SCORE]) draw_score(renderer);
        if (hud.players[0].life_state == ARCADE_LIFE_ACTIVE && hud.visible[ARCADE_INFO_LIFE]) draw_lives(renderer);
    }
    dispatch_life_zero(renderer);
    if (hud.timer_active && hud.visible[ARCADE_INFO_COUNTDOWN]) {
        const uint64_t display_time = hud.game_over ? frame_millis : clock_millis;
        const int64_t remaining = hud.deadline - (int64_t)display_time;
        draw_countdown(renderer, remaining > 0 ? (int32_t)remaining : 0);
        if (!dialog.active && !hud.game_over && remaining <= 0) {
            remember_frame(renderer);
            hud.timer_active = false;
            if (hud.countdown_end) hud.countdown_end();
            else finish_after_hud_loss();
        }
    }
}

#include "particle-host.inc"
#include "status-bar-host.inc"
#include "finish-host.inc"

enum { MAX_RENDER_CALLBACKS = 16, ON_PAINT_Z = -20, ON_SHADE_Z = 80 };
static struct render_callback {
    void (*run)(void *);
    uint64_t generation;
    int32_t z;
} render_callbacks[MAX_RENDER_CALLBACKS];
static unsigned render_callback_count;

void game_register_render_callback(void (*run)(void *), bool shade) {
    if (render_callback_count == MAX_RENDER_CALLBACKS) {
        SDL_SetError("Too many Arcade render callbacks");
        fail("Register Arcade render callback");
    }
    render_callbacks[render_callback_count++] = (struct render_callback){
        run, ++sprite_generation, shade ? ON_SHADE_Z : ON_PAINT_Z
    };
}

static int32_t clamp_paint_coordinate(int32_t value) {
    // Pinned screen.fillRect uses the same clamped signed coordinate packing as Image.fillRect.
    return smaller64(larger64(value, -30000), 30000);
}

void game_render_fill(void *target, int32_t x, int32_t y, int32_t width, int32_t height, int32_t ink) {
    x = clamp_paint_coordinate(x);
    y = clamp_paint_coordinate(y);
    width = clamp_paint_coordinate(width);
    height = clamp_paint_coordinate(height);
    const int32_t left = larger64(x, 0), top = larger64(y, 0);
    const int32_t right = smaller64(x + width, WIDTH), bottom = smaller64(y + height, HEIGHT);
    if (left >= right || top >= bottom) return;
    const SDL_Rect region = {left, top, right - left, bottom - top};
    color(target, (unsigned)ink & 15);
    if (SDL_RenderFillRect(target, &region) < 0) fail("Fill Arcade paint rectangle");
}

void game_render_print(void *target, const char16_t *text, int32_t x, int32_t y, int32_t ink) {
    int height = 8, width = HUD_CHARACTER_WIDTH;
    for (const char16_t *glyph = text; *glyph; glyph++) {
        if (*glyph > 0x2000) {
            height = 12;
            width = 12;
            break;
        }
    }
    int64_t column = x, row = y;
    color(target, (unsigned)(ink ? ink : 1) & 15);
    for (; *text; text++) {
        if (*text == '\n') {
            row += height + 2;
            column = x;
        }
        if (*text < 32) continue;
        for (int dx = 0; dx < width; dx++) {
            if (column + dx < 0 || column + dx >= WIDTH) continue;
            const unsigned bits = arcade_text_column(*text, height, dx);
            for (int dy = 0; dy < height; dy++) {
                if ((bits & (1u << dy)) && row + dy >= 0 && row + dy < HEIGHT &&
                    SDL_RenderDrawPoint(target, column + dx, row + dy) < 0) fail("Print Arcade paint text");
            }
        }
        column += width;
    }
}

static void draw(SDL_Renderer *renderer, uint64_t delta) {
    expire_legacy_speech_for_draw(0);
    // Dialog scenes are see-through. They own their background values,
    // but presentation keeps the original scene visible underneath.
    color(renderer, (unsigned)root_background.color);
    if (SDL_RenderClear(renderer) < 0) fail("Clear Arcade screen");
    const struct arcade_image *backdrop = &root_background.backdrop;
    if (backdrop->pixels) draw_image(renderer, backdrop->width, backdrop->height, backdrop->pixels, 0, 0, true);
    for (unsigned index = 0; index < root_background.layer_count; index++) {
        draw_parallax(renderer, &root_background.layers[index]);
    }

    // Keep creation order intact for contact checks. Sort the visible subset by depth.
    enum render_kind { RENDER_SPRITE, RENDER_PARTICLE, RENDER_CALLBACK };
    struct render_entry {unsigned slot; int32_t z; uint64_t generation; enum render_kind kind;};
    struct render_entry items[MAX_SPRITES + MAX_EFFECT_SOURCES + MAX_RENDER_CALLBACKS];
    unsigned visible = 0;
    for (unsigned index = 0; index < draw_count; index++) {
        const unsigned slot = creation_order[index];
        const struct arcade_sprite *sprite = &sprites[slot];
        if (sprite->dialog_depth || (sprite->flags & ARCADE_INVISIBLE)) continue;
        items[visible++] = (struct render_entry){slot, sprite->z, sprite->generation, RENDER_SPRITE};
    }
    for (unsigned index = 0; index < MAX_EFFECT_SOURCES; index++) {
        const struct effect_source *source = &effect_sources[index];
        if (!source->particles) continue;
        items[visible++] = (struct render_entry){index, effect_definitions[source->kind].z, source->generation, RENDER_PARTICLE};
    }
    for (unsigned index = 0; index < render_callback_count; index++) {
        const struct render_callback callback = render_callbacks[index];
        items[visible++] = (struct render_entry){index, callback.z, callback.generation, RENDER_CALLBACK};
    }
    for (unsigned index = 1; index < visible; index++) {
        const struct render_entry entry = items[index];
        unsigned position = index;
        while (position && (items[position - 1].z > entry.z ||
            (items[position - 1].z == entry.z && items[position - 1].generation > entry.generation))) {
            items[position] = items[position - 1];
            position--;
        }
        items[position] = entry;
    }
    bool draw_map = tilemap != NULL;
    // The modal scene shows the previous scene's backdrop and sprites.
    // The scene-local info renderer draws only while its scene is active.
    bool draw_info = hud.generation != 0 && !dialog.active;
    for (unsigned index = 0; index < visible; index++) {
        const struct render_entry entry = items[index];
        if (draw_map && (entry.z > TILEMAP_Z ||
            (entry.z == TILEMAP_Z && entry.generation > tilemap_generation))) {
            draw_tilemap(renderer);
            draw_map = false;
        }
        if (draw_info && (entry.z > HUD_Z || (entry.z == HUD_Z && entry.generation > hud.generation))) {
            draw_hud(renderer);
            draw_info = false;
        }
        if (entry.kind == RENDER_CALLBACK) {
            render_callbacks[entry.slot].run(renderer);
            continue;
        }
        if (entry.kind == RENDER_PARTICLE) {
            struct effect_source *source = &effect_sources[entry.slot];
            if (source->generation == entry.generation) draw_effect(renderer, source);
            continue;
        }
        struct arcade_sprite *sprite = &sprites[entry.slot];
        if (!sprite->alive || sprite->generation != entry.generation) continue;
        draw_sprite(renderer, sprite, camera.rendered_x, camera.rendered_y, delta);
    }
    if (draw_map) draw_tilemap(renderer);
    if (draw_info) draw_hud(renderer);
}

uint64_t game_runtime_ms(void) {
    return scene_millis;
}

static void expire_sprites(uint64_t delta) {
    for (unsigned index = 0; index < draw_count;) {
        const unsigned slot = creation_order[index];
        struct arcade_sprite *sprite = &sprites[slot];
        if (sprite->has_lifespan) {
            if (sprite->lifespan_ms <= 0 || delta >= (uint64_t)sprite->lifespan_ms) {
                const uint64_t generation = sprite->generation;
                sprite->has_lifespan = sprite->destroying = false;
                destroy_sprite_in_scene(slot);
                if (sprite->alive && sprite->generation == generation) index++;
                continue;
            }
            sprite->lifespan_ms -= (int32_t)delta;
        }
        index++;
    }
}

static void destroy_offscreen_sprites(unsigned depth, int64_t camera_x, int64_t camera_y) {
    for (unsigned index = 0; index < draw_count; index++) {
        const unsigned slot = creation_order[index];
        const struct arcade_sprite *sprite = &sprites[slot];
        if (sprite->dialog_depth != depth || !(sprite->flags & ARCADE_AUTO_DESTROY) || sprite->destroying) continue;
        const bool relative = (sprite->flags & ARCADE_RELATIVE_TO_CAMERA) != 0;
        const int64_t x = sprite->x_fp - (relative ? 0 : camera_x * SUBPIXELS);
        const int64_t y = sprite->y_fp - (relative ? 0 : camera_y * SUBPIXELS);
        const int half_width = sprite->width * HALF_PIXEL, half_height = sprite->height * HALF_PIXEL;
        if (x + half_width < 0 || y + half_height < 0 ||
            x - half_width > WIDTH * SUBPIXELS || y - half_height > HEIGHT * SUBPIXELS) {
            game_destroy(slot);
        }
    }
}

static void advance_dialog_motion(unsigned depth, int millis) {
    const int steps = motion_steps(millis);
    if (!steps) return;
    for (unsigned index = 0; index < draw_count; index++) {
        const unsigned slot = creation_order[index];
        const struct arcade_sprite *sprite = &sprites[slot];
        if (sprite->dialog_depth != depth || (!sprite->vx_fp && !sprite->vy_fp)) continue;

        // Dialog scenes have no tilemap or collision handlers. Use the same
        // fixed-point step and stopping rules as the main scene.
        struct moving_sprite motion = sprite_motion(slot, millis);
        int64_t x = sprite->x_fp, y = sprite->y_fp;
        for (int step = 0; step < steps; step++) {
            const int dx = motion_step(motion.dx, motion.sx), dy = motion_step(motion.dy, motion.sy);
            x += dx;
            y += dy;
            motion.dx -= dx;
            motion.dy -= dy;
            if (!motion_remaining(&motion)) break;
        }
        move_sprite(slot, x, y);
    }
}

static uint64_t advance_dialog_frame(void) {
    const uint64_t delta = clock_millis - dialog.frame_at;
    dialog.frame_at = clock_millis;
    const unsigned depth = current_dialog_depth();
    struct follow_frame follow = {0};
    begin_follow_frame(&follow, depth, delta);
    if (follow.active) resume_follow_frame(&follow, depth);
    advance_dialog_motion(depth, (int)smaller64(delta, MAX_TIME_STEP));
    struct animation_frame frame = {0};
    update_animations(&frame, depth, delta);
    return delta;
}

static void draw_dialog_frame(SDL_Renderer *renderer, unsigned page, uint64_t delta) {
    const unsigned depth = current_dialog_depth();
    update_camera(&dialog.camera);
    destroy_offscreen_sprites(depth, dialog.camera.draw_x, dialog.camera.draw_y);
    update_legacy_speech(depth, &dialog.camera, delta);
    // Animations in the active dialog may change a covered sprite's image.
    draw(renderer, delta);
    for (unsigned index = 0; index < dialog_parent_count; index++) {
        struct arcade_dialog *parent = &dialog_parents[index];
        draw_dialog(renderer, parent, index + 1, parent->drawn_page, false, delta);
    }
    draw_dialog(renderer, &dialog, depth, page, true, delta);
}

enum { MAX_FIBERS = 64, MAX_QUEUED_CONTROLLER_EVENTS = 6 };
bool game_button_event_enter(struct arcade_button_queue *queue) {
    if (hud.game_over) return false;
    if (queue->active) {
        if (queue->pending < MAX_QUEUED_CONTROLLER_EVENTS) queue->pending++;
        return false;
    }
    queue->active = true;
    return true;
}

bool game_button_event_continue(struct arcade_button_queue *queue) {
    if (!hud.game_over && queue->pending) {
        queue->pending--;
        return true;
    }
    *queue = (struct arcade_button_queue){0};
    return false;
}

struct arcade_fiber {
    void (*run)(struct arcade_fiber *);
    void (*continuation)(void);
    bool (*condition)(const struct arcade_fiber *);
    void *locals, *callback_locals;
    struct tile_contact_chain *tile_chain;
    struct arcade_fiber **pending_timer;
    struct arcade_sprite_ref overlap[2];
    size_t local_size;
    double number_answer;
    struct arcade_text_value text_answer;
    const size_t *sprite_offsets, *image_offsets, *list_offsets, *worker_offsets;
    size_t sprite_offset_count, image_offset_count, list_offset_count, worker_offset_count;
    const size_t *context_offsets;
    size_t context_offset_count;
    uint64_t due, order, timeout;
    unsigned step;
    struct arcade_button_queue queue;
    bool repeat, after_frame, controller, continue_under_dialog, timer;
};
static struct arcade_fiber fibers[MAX_FIBERS], frame_script, startup_script;
static void mark_callback_images(void);

#include "mutable-image-host.inc"

static bool frame_callbacks_pending, frame_music_ready;
static void (*blocked_startup_resume)(void);
static uint64_t fiber_order;

static bool overlap_script_busy(unsigned first, unsigned second) {
    const struct arcade_sprite_ref a = game_capture_sprite(first), b = game_capture_sprite(second);
    for (unsigned index = 0; index < MAX_FIBERS; index++) {
        const struct arcade_sprite_ref *pair = fibers[index].overlap;
        if ((same_sprite(pair[0], a) && same_sprite(pair[1], b)) ||
                (same_sprite(pair[0], b) && same_sprite(pair[1], a))) return true;
    }
    return false;
}

static bool overlap_script_keeps_slot(unsigned slot) {
    for (unsigned index = 0; index < MAX_FIBERS; index++) {
        const struct arcade_sprite_ref *pair = fibers[index].overlap;
        if (pair[0].generation && (pair[0].slot == slot || pair[1].slot == slot)) return true;
    }
    return false;
}

static bool fiber_keeps_sprite(const struct arcade_fiber *fiber, struct arcade_sprite_ref ref) {
    if (same_sprite(fiber->overlap[0], ref) || same_sprite(fiber->overlap[1], ref)) return true;
    // The compiler records offsets of sprite fields in this fiber's local struct.
    const unsigned char *locals = fiber->locals;
    for (size_t index = 0; index < fiber->sprite_offset_count; index++) {
        const struct arcade_sprite_ref *binding = (const void *)(locals + fiber->sprite_offsets[index]);
        if (same_sprite(*binding, ref)) return true;
    }
    return false;
}

static bool sprite_is_retained(unsigned slot, bool closing_dialog) {
    if (slot < ARCADE_NAMED_SPRITES || camera.follow == (int)slot) return true;
    if (!closing_dialog && dialog.active && dialog.camera.follow == (int)slot) return true;
    for (unsigned index = 0; index < dialog_parent_count; index++) {
        if (dialog_parents[index].camera.follow == (int)slot) return true;
    }
    const struct arcade_sprite_ref ref = game_capture_sprite(slot);
    for (unsigned depth = 0; depth <= MAX_DIALOG_DEPTH; depth++) {
        const struct scene_kinds *scene = &sprite_kinds[depth];
        for (unsigned index = 0; index < scene->count; index++) {
            if (scene->entries[index].slot == slot) return true;
        }
    }
    for (size_t index = 0; index < global_sprite_binding_count; index++) {
        if (same_sprite(*global_sprite_bindings[index], ref)) return true;
    }
    if (callback_keeps_sprite(ref) || list_keeps_sprite(ref)) return true;
    if (fiber_keeps_sprite(&frame_script, ref) || fiber_keeps_sprite(&startup_script, ref)) return true;
    for (unsigned index = 0; index < MAX_FIBERS; index++) {
        if (fiber_keeps_sprite(&fibers[index], ref)) return true;
    }
    for (unsigned depth = 0; depth <= MAX_DIALOG_DEPTH; depth++) {
        if (image_animation_active(&sprites[slot].animations[depth]) || sprites[slot].movements[depth].path) return true;
    }
    for (unsigned index = 0; index < MAX_EFFECT_SOURCES; index++) {
        const struct effect_source *source = &effect_sources[index];
        if (source->particles && !source->screen && source->slot == slot && source->anchor_generation == ref.generation) {
            return true;
        }
    }
    for (unsigned index = 0; index < MAX_SPRITES; index++) {
        if (status_bars[index].generation && same_sprite(status_bars[index].anchor, ref)) return true;
    }
    return false;
}

static struct arcade_fiber *reserve_fiber(void) {
    for (unsigned index = 0; index < MAX_FIBERS; index++) {
        struct arcade_fiber *fiber = &fibers[index];
        if (!fiber->run && !fiber->continuation) return fiber;
    }
    SDL_SetError("The Arcade game has more than 64 live cooperative fibers");
    fail("Schedule Arcade fiber");
    return NULL;
}

static void schedule_fiber(struct arcade_fiber *fiber, uint64_t due, bool after_frame) {
    fiber->due = due;
    fiber->after_frame = after_frame;
    fiber->order = ++fiber_order;
}

static void resume_tile_handler(struct arcade_fiber *fiber);

static void suspend_tile_handler(struct arcade_fiber *fiber, bool for_dialog) {
    for (struct tile_contact_chain *chain = fiber->tile_chain; chain; chain = chain->parent) {
        chain->suspended = true;
        chain->waiting_for_dialog = for_dialog;
    }
}

void game_play_score_fiber(const struct arcade_score *score, bool shared, int volume,
        struct arcade_fiber *fiber, unsigned step, bool under_dialog) {
    fiber->step = step;
    suspend_tile_handler(fiber, false);
    play_score(score, false, shared, volume, (struct arcade_music_waiter){.fiber = fiber, .under_dialog = under_dialog}, false);
}

static void run_resumed_fiber(struct arcade_fiber *fiber) {
    fiber->run(fiber);
    if (fiber == &frame_script && !frame_script.run && dialog.active) {
        // A later pop can restart the already-finished parent worker directly.
        frame_callbacks_pending = false;
        physics.restored = false;
        finish_frame_state(physics.delta);
    }
}

static void detach_pending_timer(struct arcade_fiber *fiber) {
    if (!fiber->pending_timer) return;
    *fiber->pending_timer = NULL;
    fiber->pending_timer = NULL;
}

static void release_fiber(struct arcade_fiber *fiber) {
    detach_pending_timer(fiber);
    if (fiber->overlap[0].generation) waiting_overlap_scripts--;
    free(fiber->locals);
    *fiber = (struct arcade_fiber){0};
}

static struct tile_contact_chain *available_tile_chain(void) {
    for (size_t index = 0; index < sizeof other_tile_chains / sizeof *other_tile_chains; index++) {
        struct tile_contact_chain *chain = &other_tile_chains[index];
        if (chain->suspended || chain->in_use) continue;
        *chain = (struct tile_contact_chain){.in_use = true};
        return chain;
    }
    SDL_SetError("Arcade reached its limit of suspended tile contact chains");
    fail("Resume Arcade script");
    return NULL;
}

static void run_independent_fiber(struct arcade_fiber *fiber) {
    detach_pending_timer(fiber);
    // A controller or background move can pause independently of the scene's frame.
    struct tile_contact_chain *previous = tile_chain;
    tile_chain = available_tile_chain();
    if (fiber->run) fiber->run(fiber);
    else {
        void (*resume)(void) = fiber->continuation;
        release_fiber(fiber);
        resume();
    }
    tile_chain->in_use = false;
    tile_chain = previous;
}

static void resume_music_fiber(struct arcade_fiber *fiber, bool under_dialog) {
    if (fiber->tile_chain) {
        resume_tile_handler(fiber);
        return;
    }
    if (root_frame_in_progress() || (dialog_busy() && !under_dialog)) {
        if (fiber == &frame_script) frame_music_ready = true;
        else schedule_fiber(fiber, clock_millis, false);
        return;
    }
    if (fiber == &frame_script) run_resumed_fiber(fiber);
    else run_independent_fiber(fiber);
}

void game_start_startup_script(void (*run)(struct arcade_fiber *), void *locals, void (*resume)(void),
        bool continue_under_dialog) {
    if (hud.game_over) return;
    startup_script = (struct arcade_fiber){.run = run, .continuation = resume, .locals = locals,
        .continue_under_dialog = continue_under_dialog};
    run(&startup_script);
}

enum { MAX_CALLBACKS_PER_PRIORITY = 64 };
struct arcade_frame_callback {
    double due, period;
    unsigned site;
    void *locals;
};
static struct arcade_frame_callback frame_callbacks[MAX_CALLBACKS_PER_PRIORITY * 2];
static unsigned frame_callback_count, periodic_count;

struct arcade_callback_context {
    struct arcade_callback_context *next, *mark_next;
    const struct arcade_callback_roots *roots;
    bool marked;
    _Alignas(max_align_t) unsigned char locals[];
};
static struct arcade_callback_context *callback_contexts, *pending_callback_marks;
static uint64_t callback_context_allocations;
static unsigned callback_context_count;

void *game_promote_callback_locals(void *locals, size_t size, const struct arcade_callback_roots *roots) {
    struct arcade_callback_context *context = malloc(sizeof(*context) + size);
    if (!context) fail("Retain Arcade callback locals");
    *context = (struct arcade_callback_context){.next = callback_contexts, .roots = roots};
    memcpy(context->locals, locals, size);
    callback_contexts = context;
    callback_context_allocations++;
    callback_context_count++;
    return context->locals;
}

static void mark_callback_locals(void *locals) {
    if (!locals) return;
    struct arcade_callback_context *context = (void *)((unsigned char *)locals -
        offsetof(struct arcade_callback_context, locals));
    if (context->marked) return;
    context->marked = true;
    context->mark_next = pending_callback_marks;
    pending_callback_marks = context;
}

static void mark_worker_bindings(const void *storage, const size_t *offsets, size_t count) {
    const unsigned char *locals = storage;
    for (size_t field = 0; field < count; field++) {
        const struct arcade_worker *worker = (const void *)(locals + offsets[field]);
        mark_callback_locals(worker->capture);
    }
}

static void mark_fiber_callbacks(const struct arcade_fiber *fiber) {
    mark_callback_locals(fiber->callback_locals);
    mark_worker_bindings(fiber->locals, fiber->worker_offsets, fiber->worker_offset_count);
    const unsigned char *locals = fiber->locals;
    for (size_t field = 0; field < fiber->context_offset_count; field++) {
        void *const *context = (const void *)(locals + fiber->context_offsets[field]);
        mark_callback_locals(*context);
    }
}

static void collect_callback_contexts(void) {
    if (!callback_contexts) return;
    for (unsigned index = 0; index < frame_callback_count; index++) mark_callback_locals(frame_callbacks[index].locals);
    for (unsigned index = 0; index < MAX_FIBERS; index++) mark_fiber_callbacks(&fibers[index]);
    mark_fiber_callbacks(&startup_script);
    mark_fiber_callbacks(&frame_script);
    while (pending_callback_marks) {
        struct arcade_callback_context *context = pending_callback_marks;
        pending_callback_marks = context->mark_next;
        // A loop context stores its promoted parent in its first field.
        if (context->roots->has_parent) mark_callback_locals(*(void *const *)context->locals);
        mark_worker_bindings(context->locals, context->roots->worker_offsets, context->roots->worker_count);
    }
    for (struct arcade_callback_context **link = &callback_contexts; *link;) {
        struct arcade_callback_context *context = *link;
        if (context->marked) {
            context->marked = false;
            link = &context->next;
        } else {
            *link = context->next;
            free(context);
            callback_context_count--;
        }
    }
}

static bool callback_keeps_sprite(struct arcade_sprite_ref ref) {
    for (const struct arcade_callback_context *context = callback_contexts; context; context = context->next) {
        const unsigned char *locals = (const void *)context->locals;
        for (size_t field = 0; field < context->roots->sprite_count; field++) {
            const struct arcade_sprite_ref *binding = (const void *)(locals + context->roots->sprite_offsets[field]);
            if (same_sprite(*binding, ref)) return true;
        }
    }
    return false;
}

static void mark_callback_images(void) {
    for (const struct arcade_callback_context *context = callback_contexts; context; context = context->next) {
        const unsigned char *locals = (const void *)context->locals;
        for (size_t field = 0; field < context->roots->image_count; field++) {
            const struct arcade_image *const *binding = (const void *)(locals + context->roots->image_offsets[field]);
            mark_image(*binding);
        }
    }
}

#include "list-host.inc"

static void *register_frame_context(double period, unsigned site, void *locals, bool promote, size_t size,
        const struct arcade_callback_roots *roots, const char *source, int line) {
    const bool periodic = period != -1;
    const unsigned count = periodic ? periodic_count : frame_callback_count - periodic_count;
    if (current_dialog_depth() || count == MAX_CALLBACKS_PER_PRIORITY) {
        fprintf(stderr, "%s:%d: Use up to %u %s registrations in the root Arcade scene.\n",
            source, line, MAX_CALLBACKS_PER_PRIORITY, periodic ? "periodic" : "frame callback");
        exit(EXIT_FAILURE);
    }
    if (promote) locals = game_promote_callback_locals(locals, size, roots);
    // PXT inserts by priority and appends after any handlers with that
    // priority. Its active frame iterator continues through the live list.
    const unsigned index = periodic ? periodic_count++ : frame_callback_count;
    memmove(&frame_callbacks[index + 1], &frame_callbacks[index],
        (frame_callback_count - index) * sizeof(*frame_callbacks));
    frame_callbacks[index] = (struct arcade_frame_callback){.period = period, .site = site, .locals = locals};
    frame_callback_count++;
    return locals;
}

void *game_register_interval_context(double period, unsigned site, void *locals, bool promote, size_t size,
        const struct arcade_callback_roots *roots, const char *source, int line) {
    if (period < 0) return locals;
    return register_frame_context(period, site, locals, promote, size, roots, source, line);
}

void game_register_interval(double period, unsigned site, const char *source, int line) {
    game_register_interval_context(period, site, NULL, false, 0, NULL, source, line);
}

void *game_register_frame_context(unsigned site, void *locals, bool promote, size_t size,
        const struct arcade_callback_roots *roots, const char *source, int line) {
    return register_frame_context(-1, site, locals, promote, size, roots, source, line);
}

void game_register_frame(unsigned site, const char *source, int line) {
    game_register_frame_context(site, NULL, false, 0, NULL, source, line);
}

void *game_frame_callback_locals(unsigned cursor) {
    return frame_callbacks[cursor - 1].locals;
}

unsigned game_next_frame_callback(unsigned *cursor, uint64_t millis) {
    while (*cursor < frame_callback_count) {
        struct arcade_frame_callback *callback = &frame_callbacks[(*cursor)++];
        if (callback->period == -1) return callback->site;
        if (millis >= callback->due) {
            callback->due = millis + callback->period;
            return callback->site;
        }
    }
    return 0;
}

void game_start_frame_script(void (*run)(struct arcade_fiber *), void *locals) {
    if (hud.game_over) return;
    frame_script = (struct arcade_fiber){.run = run, .locals = locals};
    run(&frame_script);
}

void game_start_tile_script(void (*run)(struct arcade_fiber *), const void *locals, size_t size) {
    if (hud.game_over) return;
    if (tile_chain->handler) {
        SDL_SetError("Arcade tile callback was entered before the previous contact finished");
        fail("Start Arcade tile callback");
    }
    struct arcade_fiber *fiber = reserve_fiber();
    void *copy = malloc(size);
    if (!copy) {
        SDL_OutOfMemory();
        fail("Start Arcade tile callback");
    }
    memcpy(copy, locals, size);
    *fiber = (struct arcade_fiber){.run = run, .locals = copy, .tile_chain = tile_chain};
    tile_chain->handler = fiber;
    run(fiber);
}

static void start_fiber(void (*run)(struct arcade_fiber *), size_t local_size, bool repeat, bool immediate, void *capture) {
    if (hud.game_over) return;
    if (immediate) {
        for (unsigned index = 0; index < MAX_FIBERS; index++) {
            struct arcade_fiber *active = &fibers[index];
            if (active->controller && active->run == run) {
                game_button_event_enter(&active->queue);
                return;
            }
        }
    }
    struct arcade_fiber *fiber = reserve_fiber();
    *fiber = (struct arcade_fiber){.run = run, .local_size = local_size, .repeat = repeat, .controller = immediate,
        .callback_locals = capture};
    if (local_size && !(fiber->locals = calloc(1, local_size))) {
        fputs("Unable to allocate Arcade fiber locals.\n", stderr);
        exit(EXIT_FAILURE);
    }
    if (immediate) {
        game_button_event_enter(&fiber->queue);
        run_independent_fiber(fiber);
    } else schedule_fiber(fiber, clock_millis, true);
}

void game_start_fiber(void (*run)(struct arcade_fiber *), size_t local_size, bool repeat, bool immediate) {
    start_fiber(run, local_size, repeat, immediate, NULL);
}

void game_start_captured_fiber(void (*run)(struct arcade_fiber *), size_t local_size, bool repeat, void *capture) {
    start_fiber(run, local_size, repeat, false, capture);
}

void *game_fiber_callback_locals(const struct arcade_fiber *fiber) {
    return fiber->callback_locals;
}

void game_start_worker(struct arcade_worker worker, bool repeat, const char *source, int line) {
    if (!worker.run) {
        SDL_SetError("%s:%d: Expected an Arcade background callback", source, line);
        fail("Start Arcade background callback");
    }
    start_fiber(worker.run, worker.local_size, repeat, false, worker.capture);
}

void game_track_fiber_workers(struct arcade_fiber *fiber, const size_t *offsets, size_t count) {
    fiber->worker_offsets = offsets;
    fiber->worker_offset_count = count;
}

void game_track_fiber_contexts(struct arcade_fiber *fiber, const size_t *offsets, size_t count) {
    fiber->context_offsets = offsets;
    fiber->context_offset_count = count;
}

static struct arcade_fiber *new_timer(void (*run)(struct arcade_fiber *), size_t size) {
    struct arcade_fiber *fiber = reserve_fiber();
    *fiber = (struct arcade_fiber){.run = run, .timer = true};
    if (size && !(fiber->locals = calloc(1, size))) {
        SDL_OutOfMemory();
        fail("Allocate Arcade timer callback");
    }
    return fiber;
}

void game_schedule_timeout(void (*run)(struct arcade_fiber *), size_t local_size, double delay,
        void *captures, size_t capture_size, const struct arcade_callback_roots *roots) {
    if (hud.game_over || !(delay >= 0)) return;
    if (!isfinite(delay) || delay > INT32_MAX) {
        SDL_SetError("Arcade timeout is outside the guarded millisecond range");
        fail("Schedule Arcade timeout");
    }
    struct arcade_fiber *fiber = new_timer(run, local_size);
    if (capture_size) fiber->callback_locals = game_promote_callback_locals(captures, capture_size, roots);
    // A zero timeout runs asynchronously, but may still update the next draw.
    schedule_fiber(fiber, clock_millis + (uint32_t)ceil(delay), false);
}

void game_schedule_timer(void (*run)(struct arcade_fiber *), size_t size, int32_t delay,
        struct arcade_fiber **pending) {
    if (hud.game_over) return;
    if (pending && *pending) release_fiber(*pending);
    if (delay < 0) return;
    struct arcade_fiber *fiber = new_timer(run, size);
    fiber->pending_timer = pending;
    if (pending) *pending = fiber;
    schedule_fiber(fiber, clock_millis + (uint32_t)delay, delay == 0);
}

void game_throttle_timer(void (*run)(struct arcade_fiber *), size_t size, int32_t delay, uint64_t *until) {
    if (hud.game_over || clock_millis < *until) return;
    run_independent_fiber(new_timer(run, size));
    if (delay >= 0) *until = clock_millis + (delay > 0 ? (uint32_t)delay : 1);
}

void game_start_overlap_script(void (*run)(struct arcade_fiber *), size_t local_size, unsigned first, unsigned second) {
    if (hud.game_over) return;
    struct arcade_fiber *fiber = reserve_fiber();
    *fiber = (struct arcade_fiber){.run = run, .overlap = {game_capture_sprite(first), game_capture_sprite(second)}};
    if (local_size && !(fiber->locals = calloc(1, local_size))) {
        SDL_OutOfMemory();
        fail("Start Arcade overlap callback");
    }
    waiting_overlap_scripts++;
    run_independent_fiber(fiber);
}

unsigned game_overlap_actor(const struct arcade_fiber *fiber, unsigned index) {
    const struct arcade_sprite_ref ref = fiber->overlap[index];
    if (sprites[ref.slot].generation != ref.generation) {
        SDL_SetError("Arcade overlap sprite slot changed while its handler was waiting");
        fail("Read Arcade overlap sprite");
    }
    return ref.slot;
}

void *game_fiber_locals(const struct arcade_fiber *fiber) {
    return fiber->locals;
}

void game_track_fiber_images(struct arcade_fiber *fiber, const size_t *offsets, size_t count) {
    fiber->image_offsets = offsets;
    fiber->image_offset_count = count;
}

void game_track_fiber_lists(struct arcade_fiber *fiber, const size_t *offsets, size_t count) {
    fiber->list_offsets = offsets;
    fiber->list_offset_count = count;
}

void game_track_fiber_sprites(struct arcade_fiber *fiber, const size_t *offsets, size_t count) {
    fiber->sprite_offsets = offsets;
    fiber->sprite_offset_count = count;
}

unsigned game_fiber_step(const struct arcade_fiber *fiber) {
    return fiber->step;
}

bool game_fiber_wait_for_tile(struct arcade_fiber *fiber, unsigned step) {
    // A tile handler waits for its nested move. The script that entered
    // this contact still waits for the entire current chain.
    struct tile_contact_chain *pending = tile_chain->handler == fiber && tile_chain->child ?
        tile_chain->child : tile_chain;
    if (!pending->suspended || pending->move_fiber) return false;
    fiber->step = step;
    pending->move_fiber = fiber;
    if (pending != tile_chain) suspend_tile_handler(fiber, pending->waiting_for_dialog);
    return true;
}

static void resume_modal_fiber(struct arcade_fiber **pending) {
    struct arcade_fiber *fiber = *pending;
    *pending = NULL;
    if (fiber && !hud.game_over) {
        if (fiber->tile_chain && fiber->tile_chain != tile_chain) resume_tile_handler(fiber);
        else fiber->run(fiber);
    }
}

bool game_fiber_wait_for_dialog(struct arcade_fiber *fiber, unsigned step) {
    if (!dialog.active) return false;
    fiber->step = step;
    dialog.fiber = fiber;
    suspend_tile_handler(fiber, true);
    dialog.tile_chain = fiber->tile_chain;
    return true;
}

double game_fiber_number_answer(const struct arcade_fiber *fiber) {
    return fiber->number_answer;
}

struct arcade_text_value game_fiber_text_answer(const struct arcade_fiber *fiber) {
    return fiber->text_answer;
}

int32_t game_fiber_integer_answer(const struct arcade_fiber *fiber, const char *source, int line) {
    const double answer = fiber->number_answer;
    if (!isfinite(answer) || trunc(answer) != answer || answer < INT32_MIN || answer > INT32_MAX) {
        SDL_SetError("%s:%d: Arcade prompt answer requires a signed 32-bit integer", source, line);
        fail("Read Arcade number prompt");
    }
    return (int32_t)answer;
}

void game_fiber_pause(struct arcade_fiber *fiber, int32_t millis, unsigned step) {
    fiber->step = step;
    suspend_tile_handler(fiber, false);
    schedule_fiber(fiber, clock_millis + (millis > 0 ? (uint64_t)millis : 1), false);
}

void game_fiber_complete(struct arcade_fiber *fiber) {
    if (fiber == &startup_script) {
        void (*resume)(void) = fiber->continuation;
        const bool wait_for_dialog = dialog_busy() && !fiber->continue_under_dialog;
        startup_script = (struct arcade_fiber){0};
        if (!hud.game_over) {
            if (wait_for_dialog) blocked_startup_resume = resume;
            else resume();
        }
        return;
    }
    if (fiber == &frame_script) {
        frame_script = (struct arcade_fiber){0};
        return;
    }
    if (fiber == tile_chain->handler) {
        tile_chain->handler = NULL;
        release_fiber(fiber);
        return;
    }
    if (hud.game_over || (!fiber->repeat && (!fiber->controller || !game_button_event_continue(&fiber->queue)))) {
        release_fiber(fiber);
        return;
    }
    fiber->step = 0;
    if (fiber->locals) memset(fiber->locals, 0, fiber->local_size);
    if (fiber->controller) fiber->run(fiber);
    else schedule_fiber(fiber, clock_millis + (fiber->after_frame ? FRAME_PERIOD_MS : 0), true);
}

void game_pause_then(int32_t millis, void (*resume)(void)) {
    struct arcade_fiber *fiber = reserve_fiber();
    *fiber = (struct arcade_fiber){.continuation = resume};
    schedule_fiber(fiber, clock_millis + (millis > 0 ? (uint64_t)millis : 1), false);
}

void game_after_frame_then(void (*resume)(void)) {
    struct arcade_fiber *fiber = reserve_fiber();
    *fiber = (struct arcade_fiber){.continuation = resume};
    schedule_fiber(fiber, clock_millis, true);
}

bool game_fiber_wait_until(struct arcade_fiber *fiber, bool (*condition)(const struct arcade_fiber *),
        int32_t timeout, unsigned step) {
    if (condition(fiber)) return false;
    fiber->condition = condition;
    fiber->timeout = timeout > 0 ? clock_millis + (uint64_t)timeout : 0;
    fiber->step = step;
    suspend_tile_handler(fiber, false);
    // A tile handler can suspend the frame before the after-frame queue runs.
    if (fiber->tile_chain) schedule_fiber(fiber, clock_millis + CONDITION_POLL_MS, false);
    else schedule_fiber(fiber, clock_millis, true);
    return true;
}

void game_wait_until(bool (*condition)(const struct arcade_fiber *), int32_t timeout, void (*resume)(void)) {
    if (condition(NULL)) {
        resume();
        return;
    }
    struct arcade_fiber *fiber = reserve_fiber();
    *fiber = (struct arcade_fiber){.continuation = resume, .condition = condition,
        .timeout = timeout > 0 ? clock_millis + (uint64_t)timeout : 0};
    schedule_fiber(fiber, clock_millis, true);
}

static void tick_fibers(uint64_t millis, bool after_frame) {
    const uint64_t ready_through = fiber_order;
    while (!hud.game_over) {
        struct arcade_fiber *next = NULL;
        struct arcade_fiber *fixed_fibers[] = {&startup_script, &frame_script};
        for (unsigned index = 0; index < MAX_FIBERS + sizeof fixed_fibers / sizeof *fixed_fibers; index++) {
            struct arcade_fiber *fiber = index < MAX_FIBERS ? &fibers[index] : fixed_fibers[index - MAX_FIBERS];
            if (dialog.active && !fiber->timer && (after_frame || (!fiber->tile_chain && !fiber->overlap[0].generation))) {
                continue;
            }
            // Sequencer promises queued by startup continuations can settle in the same scene frame.
            const bool ready = fiber->order <= ready_through || (after_frame && fiber->continuation && !fiber->condition);
            if (fiber->after_frame == after_frame && fiber->order && ready && fiber->due <= millis &&
                (!next || fiber->due < next->due || (fiber->due == next->due && fiber->order < next->order))) {
                next = fiber;
            }
        }
        if (!next) return;
        next->order = 0;
        if (next->condition && !next->condition(next) && (!next->timeout || millis <= next->timeout)) {
            const uint64_t until_poll = CONDITION_POLL_MS - (millis - next->due) % CONDITION_POLL_MS;
            schedule_fiber(next, millis + until_poll, false);
            continue;
        }
        next->condition = NULL;
        if (next->tile_chain) resume_tile_handler(next);
        else if (next == &frame_script) run_resumed_fiber(next);
        else run_independent_fiber(next);
    }
}

static void finish_frame_state(uint64_t delta) {
    update_camera(&camera);
    camera.rendered_x = camera.draw_x;
    camera.rendered_y = camera.draw_y;
    expire_sprites(delta);
    destroy_offscreen_sprites(0, camera.rendered_x, camera.rendered_y);
    update_legacy_speech(0, &camera, delta);
    update_status_bars();
    if (!hud.game_over) update_effects(clock_millis);
}

static void finish_frame(SDL_Renderer *renderer, uint64_t millis, uint64_t delta) {
    if (physics.restored) {
        // The restored EventContext polls until the old worker has left
        // its frame callbacks before starting a fresh frame worker.
        const uint64_t elapsed = millis - physics.restart_poll_origin;
        physics.restart_at = millis + CONDITION_POLL_MS - elapsed % CONDITION_POLL_MS;
        physics.restored = false;
    }
    if (hud.game_over) return;
    finish_frame_state(delta);
    draw(renderer, delta);
    // PXT queues overlap effects after the frame. The next draw presents them.
    if (!hud.game_over) dispatch_overlaps();
    if (!hud.game_over && !dialog_busy()) dispatch_button_repeats(delta);
    if (fiber_order) tick_fibers(millis, true);
}

static void resume_tile_handler(struct arcade_fiber *fiber) {
    struct tile_contact_chain *previous = tile_chain;
    tile_chain = fiber->tile_chain;
    tile_chain->in_use = true;
    tile_chain->suspended = false;
    tile_chain->waiting_for_dialog = false;
    tile_chain->inside_callback = true;
    const struct sprite_slots previous_borrows = borrowed_overlap_slots;
    add_slot(&borrowed_overlap_slots, tile_chain->sprite.slot);
    fiber->run(fiber);
    borrowed_overlap_slots = previous_borrows;
    if (tile_chain->child && !tile_chain->suspended) {
        SDL_SetError("Arcade tile callback has a suspended move without a continuation");
        fail("Resume Arcade tile callback");
    }
    tile_chain->inside_callback = false;
    if (!tile_chain->handler) {
        tile_chain->suspended = false;
        if (!hud.game_over && current_sprite_ref(tile_chain->sprite)) {
            const struct tile_contact contact = tile_chain->current;
            run_tile_handlers(tile_chain->handlers, tile_chain->sprite.slot, contact.column, contact.row);
            if (!tile_chain->suspended) continue_tile_contacts();
        }
        if (!tile_chain->suspended) {
            // Clear the link before the waiting parent runs another move.
            if (tile_chain->parent) tile_chain->parent->child = NULL;
            tile_chain->parent = NULL;
            resume_modal_fiber(&tile_chain->move_fiber);
        }
        if (!tile_chain->suspended && tile_chain->startup_resume) {
            void (*continue_startup)(void) = tile_chain->startup_resume;
            tile_chain->startup_resume = NULL;
            if (!hud.game_over) continue_startup();
        }
    }
    tile_chain->in_use = false;
    tile_chain = previous;
}

static void resume_dialog_waiter(unsigned index) {
    const struct arcade_dialog_waiter waiter = dialog_waiters[index];
    dialog_waiter_count--;
    memmove(&dialog_waiters[index], &dialog_waiters[index + 1],
        (dialog_waiter_count - index) * sizeof(*dialog_waiters));
    last_dialog_poll = waiter.due;
    if (waiter.fiber) {
        waiter.fiber->number_answer = waiter.number_answer;
        waiter.fiber->text_answer = waiter.text_answer;
    }
    if (waiter.tile_chain) resume_tile_handler(waiter.fiber);
    else if (waiter.fiber == &frame_script) run_resumed_fiber(waiter.fiber);
    else if (waiter.fiber) run_independent_fiber(waiter.fiber);
    else if (waiter.resume) {
        dialog_continuation_at = waiter.due;
        waiter.resume();
        dialog_continuation_at = 0;
    }
}

static void resume_dialog_waiters(uint64_t millis) {
    while (!hud.game_over) {
        unsigned index = dialog_waiter_count;
        for (unsigned candidate = 0; candidate < dialog_waiter_count; candidate++) {
            const struct arcade_dialog_waiter *waiter = &dialog_waiters[candidate];
            if (waiter->due <= dialog_frame_time(millis, waiter->frame_phase) &&
                    (index == dialog_waiter_count || waiter->due < dialog_waiters[index].due)) {
                index = candidate;
            }
        }
        if (index == dialog_waiter_count) return;
        resume_dialog_waiter(index);
    }
}

static uint64_t next_startup_dialog_poll(void) {
    if (hud.game_over || dialog.active || tile_chain->suspended || frame_callbacks_pending ||
            root_frame_in_progress() || dialog_waiter_count != 1 || !dialog_waiters[0].resume ||
            dialog_waiters[0].fiber || dialog_waiters[0].tile_chain) return 0;
    return dialog_waiters[0].due;
}

static bool resume_startup_dialog_between_frames(SDL_Renderer *renderer) {
    const uint64_t due = next_startup_dialog_poll(), sample_at = clock_millis;
    if (!due || due > sample_at) return false;

    // The condition worker can run between scene frames. Its continuation
    // may create a new dialog with a first draw at the poll time. The root
    // scene has already rendered and must only move on its next frame.
    clock_millis = due;
    resume_dialog_waiter(0);
    if (dialog.active) {
        const uint64_t delta = advance_dialog_frame();
        update_dialog_input();
        draw_dialog_frame(renderer, dialog.page, delta);
    } else if (show_finish) {
        draw_ending(renderer);
    }
    clock_millis = sample_at;
    return dialog.active || show_finish;
}

static void update(SDL_Renderer *renderer, uint64_t millis) {
    if (hud.game_over) return;
    tick_music(millis);
    resume_dialog_waiters(millis);
    if (blocked_startup_resume && !dialog_busy() && !hud.game_over) {
        void (*resume)(void) = blocked_startup_resume;
        blocked_startup_resume = NULL;
        resume();
    }
    if (frame_music_ready && !dialog_busy() && !root_frame_in_progress() && !hud.game_over) {
        frame_music_ready = false;
        frame_script.run(&frame_script);
    }
    // Timed resumes can affect the next draw. During a frame's music wait,
    // independent scripts still run while the frame retains its state.
    if (fiber_order && (dialog.active || tile_chain->suspended || (!root_frame_in_progress() &&
            (!frame_callbacks_pending || (frame_script.run && !dialog_busy()))))) tick_fibers(millis, false);
    if (dialog.active) {
        // The text bitmap is updated before the controller changes the selected page.
        const unsigned page = dialog.page, parent_count = dialog_parent_count;
        uint64_t delta = advance_dialog_frame();
        update_dialog_input();
        frame_millis = millis;
        if (dialog.active) {
            if (parent_count != dialog_parent_count) delta = advance_dialog_frame();
            draw_dialog_frame(renderer, parent_count == dialog_parent_count ? page : dialog.page, delta);
            if (fiber_order) tick_fibers(millis, true);
            return;
        }
        // The restored scene renders immediately with zero scene-time delta.
    }
    if (hud.game_over) return;
    if (tile_chain->suspended || (frame_callbacks_pending && dialog_busy())) {
        frame_millis = millis;
        if (tile_chain->suspended && !tile_chain->waiting_for_dialog) return;
        draw(renderer, 0);
        // Keep the last dialog image until the suspended animation frame resumes.
        if (tile_chain->suspended && root_animation_frame.active) {
            draw_dialog(renderer, &dialog, 1, dialog.drawn_page, false, 0);
        }
        return;
    }
    if (frame_callbacks_pending) {
        if (frame_script.run) {
            if (fiber_order) tick_fibers(millis, true);
            return;
        }
        frame_callbacks_pending = false;
        if (physics.restored) frame_millis = millis;
        finish_frame(renderer, millis, physics.delta);
        return;
    }
    if (!root_frame_in_progress() && physics.restart_at) {
        frame_millis = millis;
        if (millis < physics.restart_at) {
            draw(renderer, 0);
            return;
        }
        // The registered EventContext begins with a zero-delta frame.
        physics.restart_at = 0;
    }
    if (!root_frame_in_progress()) {
        const uint64_t delta = millis - frame_millis;
        scene_millis += delta;
        if (tilemap) {
            for (unsigned index = 0; index < draw_count; index++) {
                struct arcade_sprite *sprite = &sprites[creation_order[index]];
                if (sprite->clipping && !is_on_wall(sprite, tilemap)) sprite->clipping = false;
            }
        }
        update_controlled_sprites();
        begin_follow_frame(&root_follow_frame, 0, delta);
        if (!root_follow_frame.active) {
            begin_overlap_grid();
            begin_physics(delta);
        }
    }
    frame_millis = millis;
    if (root_follow_frame.active) {
        resume_follow_frame(&root_follow_frame, 0);
        if (tile_chain->suspended) {
            if (dialog.active) {
                const uint64_t modal_delta = advance_dialog_frame();
                draw_dialog_frame(renderer, dialog.page, modal_delta);
            }
            return;
        }
        begin_overlap_grid();
        begin_physics(root_follow_frame.physics_delta);
    }
    if (physics.active) resume_physics();
    const uint64_t delta = physics.delta;
    if (tile_chain->suspended) {
        if (dialog.active) {
            const uint64_t modal_delta = advance_dialog_frame();
            draw_dialog_frame(renderer, dialog.page, modal_delta);
        }
        return;
    }
    // Probe inputs can advance the frame without advancing physics time.
    if (!root_animation_frame.active && !overlap_grid.count && overlap_count) {
        for (unsigned index = 0; index < draw_count; index++) {
            const unsigned slot = creation_order[index];
            insert_overlap_sprite(slot, sprites[slot].x_fp, sprites[slot].y_fp);
        }
        observe_overlaps();
    }
    update_animations(&root_animation_frame, 0, delta);
    if (tile_chain->suspended) {
        if (dialog.active) {
            const uint64_t modal_delta = advance_dialog_frame();
            draw_dialog_frame(renderer, dialog.page, modal_delta);
        }
        return;
    }
    arcade_tick(scene_millis);
    if (dialog.active || frame_script.run) {
        frame_callbacks_pending = true;
        if (dialog.active) {
            const uint64_t modal_delta = advance_dialog_frame();
            draw_dialog_frame(renderer, dialog.page, modal_delta);
        } else if (fiber_order) tick_fibers(millis, true);
        return;
    }
    finish_frame(renderer, millis, delta);
}

static const struct controller_button {
    const char *name;
    SDL_Keycode key;
    SDL_GameControllerButton pad;
    void (*pressed)(void);
    void (*released)(void);
} buttons[ARCADE_BUTTON_COUNT] = {
    [ARCADE_BUTTON_LEFT] = {"left", SDLK_LEFT, SDL_CONTROLLER_BUTTON_DPAD_LEFT, arcade_left, arcade_left_released},
    [ARCADE_BUTTON_RIGHT] = {"right", SDLK_RIGHT, SDL_CONTROLLER_BUTTON_DPAD_RIGHT, arcade_right, arcade_right_released},
    [ARCADE_BUTTON_A] = {"a", SDLK_SPACE, SDL_CONTROLLER_BUTTON_A, arcade_a, arcade_a_released},
    [ARCADE_BUTTON_UP] = {"up", SDLK_UP, SDL_CONTROLLER_BUTTON_DPAD_UP, arcade_up, arcade_up_released},
    [ARCADE_BUTTON_DOWN] = {"down", SDLK_DOWN, SDL_CONTROLLER_BUTTON_DPAD_DOWN, arcade_down, arcade_down_released},
    [ARCADE_BUTTON_B] = {"b", SDLK_x, SDL_CONTROLLER_BUTTON_B, arcade_b, arcade_b_released}
};
static unsigned keyboard_buttons;
static struct button_repeat {
    uint64_t elapsed, count;
} button_repeats[ARCADE_PLAYERS][ARCADE_BUTTON_COUNT];
static struct arcade_gamepad {
    SDL_GameController *device;
    SDL_JoystickID id;
    unsigned buttons, stick;
} gamepads[ARCADE_PLAYERS];
static SDL_Joystick *probe_gamepads[ARCADE_PLAYERS];

static unsigned input_mask(unsigned index) {
    return gamepads[index].buttons | gamepads[index].stick | (index == 0 ? keyboard_buttons : 0);
}

static void dispatch_button_repeats(uint64_t delta) {
    enum { REPEAT_DELAY_MS = 500, REPEAT_INTERVAL_MS = 30 };
    static const enum arcade_button order[] = {
        ARCADE_BUTTON_LEFT, ARCADE_BUTTON_UP, ARCADE_BUTTON_RIGHT,
        ARCADE_BUTTON_DOWN, ARCADE_BUTTON_A, ARCADE_BUTTON_B
    };
    void (*wildcard)(void) = arcade_player_inputs[0].any_repeated;
    void (*callbacks[ARCADE_PLAYERS * ARCADE_BUTTON_COUNT])(void);
    unsigned occurrences = 0;
    for (unsigned player = 0; player < ARCADE_PLAYERS; player++) {
        const unsigned held = input_mask(player);
        for (unsigned index = 0; index < ARCADE_BUTTON_COUNT; index++) {
            const enum arcade_button button = order[index];
            void (*callback)(void) = arcade_player_inputs[player].repeated[button];
            if ((!callback && !wildcard) || !(held & (1u << button))) continue;
            struct button_repeat *state = &button_repeats[player][button];
            state->elapsed += delta;
            if (state->elapsed < REPEAT_DELAY_MS) continue;
            // PXT sends one event when the elapsed-time bucket changes.
            const uint64_t count = 1 + (state->elapsed - REPEAT_DELAY_MS) / REPEAT_INTERVAL_MS;
            if (count == state->count) continue;
            state->count = count;
            callbacks[occurrences++] = callback;
        }
    }
    // The pinned event bus wakes the wildcard queue before the named queues.
    if (wildcard) {
        for (unsigned index = 0; index < occurrences; index++) {
            wildcard();
            if (hud.game_over || dialog_busy()) return;
        }
    }
    for (unsigned index = 0; index < occurrences; index++) {
        if (callbacks[index]) callbacks[index]();
        if (hud.game_over || dialog_busy()) return;
    }
}

bool game_player_button_pressed(unsigned player, enum arcade_button button) {
    return (input_mask(player - 1) & (1u << button)) != 0;
}

bool game_player_connected(unsigned player) {
    return gamepads[player - 1].device != NULL;
}

bool game_button_pressed(enum arcade_button button) {
    return game_player_button_pressed(1, button);
}

bool game_any_button_pressed(void) {
    return input_mask(0) != 0;
}

static void close_dialog(void) {
    const uint64_t frame_time = dialog_frame_time(clock_millis, dialog.frame_phase);
    const uint64_t poll_elapsed = frame_time >= dialog.poll_origin ? frame_time - dialog.poll_origin : 0;
    const uint64_t next_poll = dialog.poll_origin + (poll_elapsed / CONDITION_POLL_MS + 1) * CONDITION_POLL_MS;
    if (dialog_waiter_count == MAX_DIALOG_WAITERS) {
        SDL_SetError("Arcade reached its limit of waiting dialog callbacks");
        fail("Close Arcade dialog");
    }
    dialog_waiters[dialog_waiter_count++] = (struct arcade_dialog_waiter){
        .resume = dialog.resume, .fiber = dialog.fiber, .tile_chain = dialog.tile_chain,
        .frame_phase = dialog.frame_phase, .poll_origin = dialog.poll_origin,
        .due = next_poll, .number_answer = dialog.number_prompt ? number_prompt_answer(&dialog) : dialog.confirm_answer
    };
    if (dialog.text_prompt) {
        memcpy(dialog_waiters[dialog_waiter_count - 1].text_answer.data, dialog.prompt_text, sizeof(dialog.prompt_text));
    }
    release_dialog_scene();
    if (dialog_parent_count) {
        dialog = dialog_parents[--dialog_parent_count];
        dialog.splash_updated_at = clock_millis;
        dialog.frame_at = clock_millis;
        // The restored dialog sees the same held buttons on its first update.
        update_dialog_input();
    } else {
        if (frame_callbacks_pending || (tile_chain->suspended && root_frame_in_progress())) {
            physics.restored = true;
            // The dialog continuation and the replacement worker share PXT's
            // condition queue. Popping another dialog does not reset its phase.
            physics.restart_poll_origin = dialog.poll_origin;
        }
        // Only the outer dialog owns the countdown and particle suspension.
        if (hud.timer_active) hud.deadline += (int64_t)(clock_millis - dialog.opened_at);
        dialog.active = false;
        game_particle_control(ARCADE_PARTICLES_ENABLE);
    }
}

static void update_dialog_input(void) {
    if (dialog.confirm_prompt) {
        if (clock_millis - dialog.opened_at < 500) return;
        const bool a = game_button_pressed(ARCADE_BUTTON_A);
        const bool b = game_button_pressed(ARCADE_BUTTON_B);
        dialog.confirm_a_released |= !a;
        dialog.confirm_b_released |= !b;
        const bool accept = dialog.confirm_a_released && a;
        if (accept || (dialog.confirm_b_released && b)) {
            dialog.confirm_answer = accept;
            close_dialog();
        }
        return;
    }
    if (dialog.number_prompt || dialog.text_prompt) {
        if (dialog.prompt_confirmed) close_dialog();
        return;
    }
    const bool advance = game_button_pressed(ARCADE_BUTTON_A) ||
        (!dialog.splash && game_button_pressed(ARCADE_BUTTON_DOWN));
    if (advance && !dialog.advance_latched) {
        bool next = false;
        if (!dialog.splash) {
            struct dialog_line lines[DIALOG_LINES];
            dialog_page(&dialog, dialog_text_area(&dialog), dialog.page, lines, &next);
        }
        if (next) dialog.page++;
        else {
            close_dialog();
            return;
        }
    }
    dialog.advance_latched = advance;
    const bool back = game_button_pressed(ARCADE_BUTTON_UP);
    if (!dialog.splash && back && !dialog.back_latched && dialog.page) dialog.page--;
    dialog.back_latched = back;
}

static void dispatch_input_changes(unsigned index, unsigned before) {
    const unsigned after = input_mask(index);
    const unsigned changes = before ^ after;
    for (unsigned button = 0; button < ARCADE_BUTTON_COUNT; button++) {
        const unsigned bit = 1u << button;
        if (!(changes & bit)) continue;
        const bool down = (after & bit) != 0;
        button_repeats[index][button] = (struct button_repeat){0};
        if (hud.game_over) {
            if (down && show_finish && clock_millis - finish_opened_at >= ENDING_INPUT_MS) restart_requested = true;
            continue;
        }
        if (dialog_busy()) {
            if (index == 0 && down && dialog.active) {
                if (dialog.number_prompt) number_prompt_button(&dialog, button);
                if (dialog.text_prompt) text_prompt_button(&dialog, button);
            }
            continue;
        }
        // The Arcade event bus delivers the wildcard before the named button.
        if (down) arcade_any_button();
        else arcade_any_button_released();
        void (*callback)(void) = index == 0 ?
            (down ? buttons[button].pressed : buttons[button].released) :
            (down ? arcade_player_inputs[index].pressed[button] : arcade_player_inputs[index].released[button]);
        if (callback) callback();
    }
}

static void set_button(unsigned index, unsigned *mask, unsigned button, bool down) {
    const unsigned before = input_mask(index);
    const unsigned bit = 1u << button;
    if (down) *mask |= bit;
    else *mask &= ~bit;
    dispatch_input_changes(index, before);
}

static void set_stick_axis(unsigned index, SDL_GameControllerAxis axis, Sint16 value) {
    enum { STICK_PRESS = 16000, STICK_RELEASE = 12000 };
    if (axis != SDL_CONTROLLER_AXIS_LEFTX && axis != SDL_CONTROLLER_AXIS_LEFTY) return;
    const unsigned negative = 1u << (axis == SDL_CONTROLLER_AXIS_LEFTX ? ARCADE_BUTTON_LEFT : ARCADE_BUTTON_UP);
    const unsigned positive = 1u << (axis == SDL_CONTROLLER_AXIS_LEFTX ? ARCADE_BUTTON_RIGHT : ARCADE_BUTTON_DOWN);
    const unsigned before = input_mask(index);
    unsigned *stick = &gamepads[index].stick;
    const int low = *stick & negative ? -STICK_RELEASE : -STICK_PRESS;
    const int high = *stick & positive ? STICK_RELEASE : STICK_PRESS;
    *stick &= ~(negative | positive);
    if (value <= low) *stick |= negative;
    else if (value >= high) *stick |= positive;
    dispatch_input_changes(index, before);
}

static unsigned gamepad_slot(SDL_JoystickID id) {
    for (unsigned index = 0; index < ARCADE_PLAYERS; index++) {
        if (gamepads[index].device && gamepads[index].id == id) return index;
    }
    return ARCADE_PLAYERS;
}

static unsigned available_gamepad_slot(SDL_JoystickID id) {
    for (unsigned index = 0; index < ARCADE_PLAYERS; index++) {
        if (probe_input) {
            if (probe_gamepads[index] && SDL_JoystickInstanceID(probe_gamepads[index]) == id) return index;
        } else if (!gamepads[index].device) return index;
    }
    return ARCADE_PLAYERS;
}

static void open_gamepad(int device) {
    if (!SDL_IsGameController(device)) return;
    const SDL_JoystickID id = SDL_JoystickGetDeviceInstanceID(device);
    if (id < 0 || gamepad_slot(id) < ARCADE_PLAYERS) return;
    const unsigned index = available_gamepad_slot(id);
    if (index >= ARCADE_PLAYERS || gamepads[index].device) return;
    SDL_GameController *controller = SDL_GameControllerOpen(device);
    if (!controller) return;
    gamepads[index] = (struct arcade_gamepad){.device = controller, .id = id};
    if (!hud.game_over && !dialog_busy() && arcade_player_inputs[index].connected) {
        arcade_player_inputs[index].connected();
    }
    for (unsigned button = 0; button < ARCADE_BUTTON_COUNT; button++) {
        set_button(index, &gamepads[index].buttons, button, SDL_GameControllerGetButton(controller, buttons[button].pad) != 0);
    }
    set_stick_axis(index, SDL_CONTROLLER_AXIS_LEFTX, SDL_GameControllerGetAxis(controller, SDL_CONTROLLER_AXIS_LEFTX));
    set_stick_axis(index, SDL_CONTROLLER_AXIS_LEFTY, SDL_GameControllerGetAxis(controller, SDL_CONTROLLER_AXIS_LEFTY));
}

static void remove_gamepad(unsigned index) {
    const unsigned before = input_mask(index);
    SDL_GameControllerClose(gamepads[index].device);
    gamepads[index] = (struct arcade_gamepad){0};
    dispatch_input_changes(index, before);
    if (!hud.game_over && !dialog_busy() && arcade_player_inputs[index].disconnected) {
        arcade_player_inputs[index].disconnected();
    }
    for (int device = 0; device < SDL_NumJoysticks(); device++) open_gamepad(device);
}

void game_poll_startup_quit(void) {
    // Pump window events while leaving queued input for the first normal dispatch.
    SDL_PumpEvents();
    if (SDL_HasEvent(SDL_QUIT)) exit(EXIT_SUCCESS);
}

static bool dispatch(void) {
    SDL_Event event;
    while (SDL_PollEvent(&event)) {
        switch (event.type) {
            case SDL_QUIT:
                return false;
            case SDL_WINDOWEVENT:
                if (event.window.event == SDL_WINDOWEVENT_FOCUS_LOST) {
                    const unsigned before = input_mask(0);
                    keyboard_buttons = 0;
                    dispatch_input_changes(0, before);
                }
                break;
            case SDL_CONTROLLERDEVICEADDED:
                open_gamepad(event.cdevice.which);
                break;
            case SDL_CONTROLLERDEVICEREMOVED: {
                const unsigned index = gamepad_slot(event.cdevice.which);
                if (index < ARCADE_PLAYERS) remove_gamepad(index);
                break;
            }
            case SDL_CONTROLLERBUTTONDOWN:
            case SDL_CONTROLLERBUTTONUP: {
                const unsigned index = gamepad_slot(event.cbutton.which);
                if (index >= ARCADE_PLAYERS) break;
                for (unsigned button = 0; button < ARCADE_BUTTON_COUNT; button++) {
                    if (event.cbutton.button == buttons[button].pad) {
                        set_button(index, &gamepads[index].buttons, button, event.type == SDL_CONTROLLERBUTTONDOWN);
                        break;
                    }
                }
                break;
            }
            case SDL_CONTROLLERAXISMOTION: {
                const unsigned index = gamepad_slot(event.caxis.which);
                if (index < ARCADE_PLAYERS) set_stick_axis(index, event.caxis.axis, event.caxis.value);
                break;
            }
            case SDL_KEYDOWN:
            case SDL_KEYUP:
                if (event.type == SDL_KEYDOWN && dialog.active && dialog.text_prompt &&
                    text_prompt_key(&dialog, event.key.keysym.sym, event.key.keysym.mod)) break;
                if (event.type == SDL_KEYDOWN && dialog.active && dialog.number_prompt &&
                    number_prompt_key(&dialog, event.key.keysym.sym)) break;
                if (event.type == SDL_KEYDOWN && event.key.keysym.sym == SDLK_ESCAPE) return false;
                if (event.key.repeat) break;
                for (unsigned index = 0; index < ARCADE_BUTTON_COUNT; index++) {
                    if (event.key.keysym.sym == buttons[index].key) {
                        set_button(0, &keyboard_buttons, index, event.type == SDL_KEYDOWN);
                        break;
                    }
                }
                break;
            default:
                break;
        }
    }
    return true;
}

static void queue_probe_key(SDL_Keycode key, bool down) {
    SDL_Event edge = {.type = down ? SDL_KEYDOWN : SDL_KEYUP};
    edge.key.keysym.sym = key;
    if (SDL_PushEvent(&edge) != 1) fail("Queue probe key edge");
}

static void disconnect_probe_gamepad(unsigned index) {
    SDL_Joystick *pad = probe_gamepads[index];
    if (!pad) return;
    const SDL_JoystickID instance = SDL_JoystickInstanceID(pad);
    for (int device = 0; device < SDL_NumJoysticks(); device++) {
        if (SDL_JoystickGetDeviceInstanceID(device) != instance) continue;
        if (SDL_JoystickDetachVirtual(device) < 0) fail("Detach Arcade probe gamepad");
        break;
    }
    SDL_JoystickClose(pad);
    probe_gamepads[index] = NULL;
}

static SDL_Joystick *connect_probe_gamepad(unsigned index) {
    if (!probe_gamepads[index]) {
        const int device = SDL_JoystickAttachVirtual(SDL_JOYSTICK_TYPE_GAMECONTROLLER,
            SDL_CONTROLLER_AXIS_MAX, SDL_CONTROLLER_BUTTON_MAX, 0);
        if (device < 0 || !(probe_gamepads[index] = SDL_JoystickOpen(device))) fail("Attach Arcade probe gamepad");
        if (!dispatch() || !gamepads[index].device) fail("Activate Arcade probe gamepad");
    }
    return probe_gamepads[index];
}

static void queue_probe_pad(unsigned index, SDL_GameControllerButton button, bool down) {
    SDL_Joystick *pad = connect_probe_gamepad(index);
    if (SDL_JoystickSetVirtualButton(pad, button, down) < 0) fail("Queue Arcade probe gamepad edge");
    SDL_JoystickUpdate();
}

static void present_arcade_frame(SDL_Renderer *renderer) {
    if (SDL_SetRenderTarget(renderer, NULL) < 0) fail("Present Arcade frame");
    color(renderer, 15);
    if (SDL_RenderClear(renderer) < 0 || SDL_RenderCopy(renderer, canvas, NULL, NULL) < 0) fail("Present Arcade frame");
    SDL_RenderPresent(renderer);
    if (SDL_SetRenderTarget(renderer, canvas) < 0) fail("Render Arcade frame");
}

static void probe_frame(SDL_Renderer *renderer, const char *directory, unsigned frame, uint64_t millis, bool poll_only) {
    clock_millis = millis;
    if (poll_only) {
        resume_startup_dialog_between_frames(renderer);
    } else {
        if (!dispatch()) fail("Probe window closed");
        update(renderer, millis);
        if (show_finish) draw_ending(renderer);
    }
    render_music(millis);
    unsigned char rgb[WIDTH * HEIGHT * 3];
    if (SDL_RenderReadPixels(renderer, NULL, SDL_PIXELFORMAT_RGB24, rgb, WIDTH * 3) < 0) fail("Read Arcade frame");
    char path[4096];
    const int length = snprintf(path, sizeof(path), "%s/frame-%u.rgb", directory, frame);
    if (length < 0 || (size_t)length >= sizeof(path)) fail("Frame path is too long");
    FILE *file = fopen(path, "wb");
    if (!file) fail("Open Arcade frame");
    if (fwrite(rgb, 1, sizeof(rgb), file) != sizeof(rgb) || fclose(file) != 0) fail("Write Arcade frame");
    if (!hud.game_over) memcpy(last_frame, rgb, sizeof(rgb));
    present_arcade_frame(renderer);
    collect_callback_contexts();
    collect_lists();
    collect_images();
    printf("{\"frame\":%u,\"ms\":%llu,\"x\":%.8f,\"y\":%.8f,\"tones\":%u,"
        "\"pitch\":%d,\"samples\":%u,\"crossings\":%u,\"peak\":%u,\"queuedBytes\":%u,"
        "\"cameraX\":%lld,\"cameraY\":%lld,\"sprites\":[",
        frame, (unsigned long long)millis, sprites[0].x_fp / (double)SUBPIXELS, sprites[0].y_fp / (double)SUBPIXELS, tone_count, last_hz,
        last_samples, last_crossings, last_peak, (unsigned)SDL_GetQueuedAudioSize(audio),
        (long long)camera.rendered_x, (long long)camera.rendered_y);
    bool first_sprite = true;
    for (unsigned index = 0; index < draw_count; index++) {
        const unsigned slot = creation_order[index];
        const struct arcade_sprite *sprite = &sprites[slot];
        if (sprite->dialog_depth) continue;
        printf("%s{\"slot\":%u,\"generation\":%" PRIu64 ",\"x\":%.8f,\"y\":%.8f,\"width\":%d,\"height\":%d,\"z\":%d,"
            "\"visible\":%s,\"ghost\":%s,\"relative\":%s}", first_sprite ? "" : ",", slot, sprite->generation,
            sprite->x_fp / (double)SUBPIXELS, sprite->y_fp / (double)SUBPIXELS, sprite->width, sprite->height, sprite->z, sprite->flags & ARCADE_INVISIBLE ? "false" : "true",
            sprite->flags & ARCADE_GHOST_THROUGH_SPRITES ? "true" : "false",
            sprite->flags & ARCADE_RELATIVE_TO_CAMERA ? "true" : "false");
        first_sprite = false;
    }
    fputs("]", stdout);
    if (hud.game_over) fputs(",\"gameOver\":true", stdout);
    if (show_finish) {
        printf(",\"win\":%s", finish_win ? "true" : "false");
        if (finish_score_count == 1) printf(",\"score\":%" PRId32, finish_scores[0].value);
        if (finish_multiplayer) {
            printf(",\"winner\":%u,\"playerScores\":[", finish_winner);
            for (unsigned i = 0; i < finish_score_count; i++) {
                printf("%s{\"player\":%u,\"score\":%" PRId32 "}", i ? "," : "",
                    finish_scores[i].player, finish_scores[i].value);
            }
            fputs("]", stdout);
        }
        if (finish_show_best) printf(",\"bestScore\":%" PRId32 ",\"newBest\":%s",
            best_score, finish_new_best ? "true" : "false");
        if (restart_requested) fputs(",\"restartRequested\":true", stdout);
    }
    if (callback_context_allocations) {
        printf(",\"callbackContexts\":{\"allocated\":%" PRIu64 ",\"live\":%u}",
            callback_context_allocations, callback_context_count);
    }
    if (owned_image_allocations) {
        printf(",\"images\":{\"allocated\":%" PRIu64 ",\"live\":%u,\"peak\":%u}",
            owned_image_allocations, owned_image_count, owned_image_peak);
    }
    if (music_used) {
        printf(",\"music\":{\"starts\":%u,\"completions\":%u,\"stops\":%u,\"peak\":%u,"
            "\"frames\":%llu,\"hash\":%u,\"volume\":%d}", music_starts, music_completions, music_stops,
            music_peak, (unsigned long long)music_pcm_frames, music_pcm_hash, music_volume);
    }
    if (dialog.active) {
        const SDL_Rect bounds = dialog_bounds(&dialog);
        printf(",\"dialog\":\"%s\",\"page\":%u,\"dialogBounds\":{\"x\":%d,\"y\":%d,\"width\":%d,\"height\":%d}",
            dialog.number_prompt ? "number" : dialog.text_prompt ? "string" : dialog.confirm_prompt ? "confirm" : dialog.splash ? "splash" : "text", dialog.page, bounds.x, bounds.y, bounds.w, bounds.h);
        fputs(",\"dialogSprites\":[", stdout);
        const unsigned depth = current_dialog_depth();
        first_sprite = true;
        for (unsigned index = 0; index < draw_count; index++) {
            const struct arcade_sprite *sprite = &sprites[creation_order[index]];
            if (sprite->dialog_depth != depth) continue;
            printf("%s[%.8f,%.8f]", first_sprite ? "" : ",",
                sprite->x_fp / (double)SUBPIXELS, sprite->y_fp / (double)SUBPIXELS);
            first_sprite = false;
        }
        fputs("]", stdout);
    }
    puts("}");
}

static unsigned long parse_probe_wait(const char *wait, const char *command) {
    const size_t digits = strspn(wait, "0123456789");
    const unsigned long duration = digits > 0 && digits <= 5 && !wait[digits] ? strtoul(wait, NULL, 10) : 0;
    if (!duration || duration > 60000) {
        SDL_SetError("Expected a wait of 1 to 60000 milliseconds; received %s", command);
        fail("Read Arcade probe input");
    }
    return duration;
}

static void release_overlap_storage(void) {
    free(overlap_grid.lookup);
    free(overlap_grid.buckets);
    free(overlap_queue);
}

int main(int argc, char **argv) {
    const bool probe = argc >= 3 && strcmp(argv[1], "--probe") == 0;
    if (argc != 1 && !probe) {
        fprintf(stderr, "Usage: %s [--probe output-directory [BUTTON|+BUTTON|-BUTTON|wait=MILLISECONDS|poll=MILLISECONDS ...]]\n", argv[0]);
        return EXIT_FAILURE;
    }
    if (SDL_Init(SDL_INIT_VIDEO | SDL_INIT_AUDIO) < 0) fail("Initialize SDL");
    atexit(SDL_Quit);
    atexit(release_overlap_storage);
    atexit(release_sprite_kind_storage);
    probe_input = probe;
    if (probe) SDL_SetHint(SDL_HINT_JOYSTICK_ALLOW_BACKGROUND_EVENTS, "1");
    SDL_InitSubSystem(SDL_INIT_GAMECONTROLLER);
    SDL_Window *window = SDL_CreateWindow("Arcade AOT probe", SDL_WINDOWPOS_CENTERED, SDL_WINDOWPOS_CENTERED,
        probe ? WIDTH : WIDTH * 4, probe ? HEIGHT : HEIGHT * 4, probe ? SDL_WINDOW_HIDDEN : SDL_WINDOW_RESIZABLE);
    if (!window) fail("Open SDL window");
    SDL_Renderer *renderer = SDL_CreateRenderer(window, -1, SDL_RENDERER_SOFTWARE);
    if (!renderer) fail("Open SDL renderer");
    if (SDL_RenderSetLogicalSize(renderer, WIDTH, HEIGHT) < 0) fail("Set Arcade logical size");
    canvas = SDL_CreateTexture(renderer, SDL_PIXELFORMAT_ARGB8888, SDL_TEXTUREACCESS_TARGET, WIDTH, HEIGHT);
    if (!canvas || SDL_SetRenderTarget(renderer, canvas) < 0) fail("Create Arcade framebuffer");
    color(renderer, 15);
    if (SDL_RenderClear(renderer) < 0) fail("Clear Arcade framebuffer");
    SDL_AudioSpec format = {.freq = AUDIO_RATE, .format = AUDIO_S16SYS, .channels = 1, .samples = 512};
    audio = SDL_OpenAudioDevice(NULL, 0, &format, NULL, 0);
    if (!audio) fail("Open SDL audio");
    if (!probe) SDL_PauseAudioDevice(audio, 0);

    random_state = probe ? 1u : (uint32_t)SDL_GetPerformanceCounter();
    uint32_t effect_state = random_state ^ UINT32_C(0x85ebca6b);
    effect_seed = (uint16_t)(1 + (unsigned)(65535 * random_from_state(&effect_state)));
    spray_random = effect_seed;
    dissolve_random = effect_seed;
    const char *inherited_score = SDL_getenv("BW_ARCADE_RESTART_BEST");
    if (inherited_score && *inherited_score) {
        char *end;
        const long value = strtol(inherited_score, &end, 10);
        if (!*end && value >= INT32_MIN && value <= INT32_MAX) {
            best_score_set = true;
            score_needs_session = true;
            best_score = (int32_t)value;
        }
    }
    char **restart_args = NULL;
    arcade_start();
    if (probe) {
        uint64_t millis = 0;
        probe_frame(renderer, argv[2], 0, millis, false);
        const SDL_Keycode defaults[] = {SDLK_RIGHT, SDLK_SPACE, SDLK_LEFT};
        if (argc == 3) {
            for (unsigned index = 0; index < 3; index++) {
                queue_probe_key(defaults[index], true);
                queue_probe_key(defaults[index], false);
                probe_frame(renderer, argv[2], index + 1, millis, false);
            }
        }
        for (int index = 3; index < argc; index++) {
            const char *command = argv[index];
            if (strncmp(command, "restart:", 8) == 0) {
                if (!restart_requested || !command[8]) fail("Restart Arcade probe before the ending accepts input");
                argv[index - 2] = argv[0];
                argv[index - 1] = "--probe";
                argv[index] = (char *)command + 8;
                restart_args = argv + index - 2;
                break;
            }
            const bool poll_only = strncmp(command, "poll=", 5) == 0;
            if (poll_only || strncmp(command, "wait=", 5) == 0) {
                millis += parse_probe_wait(command + 5, command);
            } else {
                const bool pad = strncmp(command, "pad:", 4) == 0 ||
                    (strncmp(command, "pad", 3) == 0 && command[3] >= '1' && command[3] <= '4' && command[4] == ':');
                unsigned player = 0;
                if (pad) {
                    if (command[3] != ':') player = (unsigned)(command[3] - '1');
                    command += command[3] == ':' ? 4 : 5;
                }
                const char *suffix = strchr(command, '@');
                const size_t width = suffix ? (size_t)(suffix - command) : strlen(command);
                if (suffix) millis += parse_probe_wait(suffix + 1, command);
                clock_millis = millis;
                if (!pad && width >= 5 && strncmp(command, "key=", 4) == 0) {
                    const char *key_name = command + 4;
                    const size_t key_length = width - 4;
                    SDL_Keycode key = SDLK_UNKNOWN;
                    if (key_length == 1 && strchr("abcdefghijklmnopqrstuvwxyz0123456789.-", key_name[0])) key = (SDL_Keycode)key_name[0];
                    else if (key_length == 5 && strncmp(key_name, "enter", 5) == 0) key = SDLK_RETURN;
                    else if (key_length == 9 && strncmp(key_name, "backspace", 9) == 0) key = SDLK_BACKSPACE;
                    else if (key_length == 6 && strncmp(key_name, "escape", 6) == 0) key = SDLK_ESCAPE;
                    if (key == SDLK_UNKNOWN) fail("Read Arcade prompt test key");
                    queue_probe_key(key, true);
                    queue_probe_key(key, false);
                } else if (pad && width == 10 && strncmp(command, "disconnect", width) == 0) {
                    disconnect_probe_gamepad(player);
                } else if (pad && width == 7 && strncmp(command, "connect", width) == 0) {
                    connect_probe_gamepad(player);
                } else if (pad && (strncmp(command, "x=", 2) == 0 || strncmp(command, "y=", 2) == 0)) {
                    const char *number = command + 2;
                    char *end;
                    const long value = strtol(number, &end, 10);
                    if (end == number || end != command + width || value < INT16_MIN || value > INT16_MAX) {
                        SDL_SetError("Expected an SDL axis value from -32768 through 32767");
                        fail("Read Arcade probe input");
                    }
                    const int axis = command[0] == 'x' ? SDL_CONTROLLER_AXIS_LEFTX : SDL_CONTROLLER_AXIS_LEFTY;
                    if (SDL_JoystickSetVirtualAxis(connect_probe_gamepad(player), axis, (Sint16)value) < 0) {
                        fail("Queue Arcade probe gamepad axis");
                    }
                    SDL_JoystickUpdate();
                } else {
                    const bool down = command[0] == '+';
                    const bool up = command[0] == '-';
                    const char *name = command + (down || up);
                    const size_t length = width - (down || up);
                    unsigned button = 0;
                    while (button < ARCADE_BUTTON_COUNT) {
                        const char *candidate = buttons[button].name;
                        if (strlen(candidate) == length && strncmp(name, candidate, length) == 0) break;
                        button++;
                    }
                    if (button == ARCADE_BUTTON_COUNT) {
                        SDL_SetError("Expected an Arcade button or wait=MILLISECONDS; received %s", command);
                        fail("Read Arcade probe input");
                    }
                    if (pad) {
                        if (!up) queue_probe_pad(player, buttons[button].pad, true);
                        if (!down) queue_probe_pad(player, buttons[button].pad, false);
                    } else {
                        if (!up) queue_probe_key(buttons[button].key, true);
                        if (!down) queue_probe_key(buttons[button].key, false);
                    }
                }
            }
            probe_frame(renderer, argv[2], (unsigned)(index - 2), millis, poll_only);
        }

    } else {
        const uint64_t start = SDL_GetTicks64();
        for (;;) {
            const uint64_t frame_start = SDL_GetTicks64();
            clock_millis = frame_start - start;
            if (!dispatch()) break;
            if (restart_requested) {
                restart_args = argv;
                break;
            }
            update(renderer, clock_millis);
            if (show_finish) draw_ending(renderer);
            else remember_frame(renderer);
            render_music(clock_millis);
            present_arcade_frame(renderer);
            collect_callback_contexts();
            collect_lists();
            collect_images();
            const uint64_t poll = next_startup_dialog_poll();
            if (poll && start + poll < frame_start + FRAME_PERIOD_MS) {
                const uint64_t now = SDL_GetTicks64();
                if (start + poll > now) SDL_Delay((Uint32)(start + poll - now));
                clock_millis = SDL_GetTicks64() - start;
                if (resume_startup_dialog_between_frames(renderer)) {
                    if (!hud.game_over) remember_frame(renderer);
                    present_arcade_frame(renderer);
                }
            }
            const uint64_t spent = SDL_GetTicks64() - frame_start;
            SDL_Delay(spent < FRAME_PERIOD_MS ? (Uint32)(FRAME_PERIOD_MS - spent) : 1);
        }
    }

    for (unsigned index = 0; index < MAX_FIBERS; index++) release_fiber(&fibers[index]);
    while (callback_contexts) {
        struct arcade_callback_context *context = callback_contexts;
        callback_contexts = context->next;
        free(context);
    }
    while (lists) release_list(&lists);
    while (owned_images) {
        struct owned_image *image = owned_images;
        owned_images = image->next;
        free(image);
    }
    for (unsigned index = 0; index < ARCADE_PLAYERS; index++) {
        disconnect_probe_gamepad(index);
        if (gamepads[index].device) SDL_GameControllerClose(gamepads[index].device);
    }
    SDL_CloseAudioDevice(audio);
    SDL_DestroyRenderer(renderer);
    SDL_DestroyWindow(window);
    if (restart_args) {
        char saved_score[32] = "";
        if (best_score_set && score_needs_session) {
            snprintf(saved_score, sizeof(saved_score), "%" PRId32, best_score);
        }
        if (SDL_setenv("BW_ARCADE_RESTART_BEST", saved_score, 1) != 0) fail("Keep Arcade session best score");
        fflush(stdout);
        SDL_Quit();
        execv("/proc/self/exe", restart_args);
        perror("Restart Arcade application");
        return EXIT_FAILURE;
    }
    return EXIT_SUCCESS;
}
