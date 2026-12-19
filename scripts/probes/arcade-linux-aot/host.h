// SPDX-License-Identifier: BSD-3-Clause
#ifndef ARCADE_AOT_PROBE_HOST_H
#define ARCADE_AOT_PROBE_HOST_H

#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>
#include <uchar.h>

#define ARCADE_MAX_TILE_OVERLAP_HANDLERS 64
#define ARCADE_MAX_WORLD_MAPS 32

void game_register_render_callback(void (*run)(void *), bool shade);
void game_render_fill(void *target, int32_t x, int32_t y, int32_t width, int32_t height, int32_t ink);
void game_render_print(void *target, const char16_t *text, int32_t x, int32_t y, int32_t ink);

enum arcade_dialog_layout {
    ARCADE_DIALOG_BOTTOM, ARCADE_DIALOG_LEFT, ARCADE_DIALOG_RIGHT,
    ARCADE_DIALOG_TOP, ARCADE_DIALOG_CENTER, ARCADE_DIALOG_FULL
};

enum arcade_sprite_flag {
    ARCADE_INVISIBLE = 1u << 0,
    ARCADE_GHOST_THROUGH_SPRITES = 1u << 1,
    ARCADE_RELATIVE_TO_CAMERA = 1u << 2,
    ARCADE_GHOST_THROUGH_WALLS = 1u << 3,
    ARCADE_GHOST_THROUGH_TILES = 1u << 4,
    ARCADE_STAY_IN_SCREEN = 1u << 5,
    ARCADE_BOUNCE_ON_WALL = 1u << 6,
    ARCADE_AUTO_DESTROY = 1u << 7,
    ARCADE_DESTROY_ON_WALL = 1u << 8
};

enum arcade_alignment {
    ARCADE_ALIGN_LEFT, ARCADE_ALIGN_RIGHT, ARCADE_ALIGN_TOP, ARCADE_ALIGN_BOTTOM, ARCADE_ALIGN_CENTER
};

struct arcade_image {
    int width, height;
    const unsigned char *pixels;
};

const struct arcade_image *game_create_image(int32_t width, int32_t height, const char *source, int line);
const struct arcade_image *game_clone_image(const struct arcade_image *image, const char *source, int line);
void game_fill_image(const struct arcade_image *image, int32_t color, const char *source, int line);
const struct arcade_image *game_sprite_image(unsigned slot, const char *source, int line);
void game_replace_image_color(const struct arcade_image *image, int32_t from, int32_t to,
    const char *source, int line);
void game_flip_image(const struct arcade_image *image, bool horizontal, const char *source, int line);
void game_draw_image_rect(const struct arcade_image *image, int32_t x, int32_t y, int32_t width,
    int32_t height, int32_t color, const char *source, int line);
void game_draw_image(const struct arcade_image *image, const struct arcade_image *from,
    int32_t x, int32_t y, bool opaque, const char *source, int line);
bool game_image_blit(const struct arcade_image *image, const struct arcade_image *from,
    int32_t x, int32_t y, int32_t width, int32_t height,
    int32_t from_x, int32_t from_y, int32_t from_width, int32_t from_height,
    bool transparent, bool check, const char *source, int line);
void game_set_image_pixel(const struct arcade_image *image, int32_t x, int32_t y, int32_t color,
    const char *source, int line);
void game_fill_image_rect(const struct arcade_image *image, int32_t x, int32_t y, int32_t width,
    int32_t height, int32_t color, const char *source, int line);
void game_fill_image_polygon4(const struct arcade_image *image, const int32_t points[8], int32_t color,
    const char *source, int line);
void game_track_image_bindings(const struct arcade_image *const *const *bindings, size_t count);

enum { ARCADE_TILE_LIMIT = 256, ARCADE_TILEMAP_CELLS = 16384 };

struct arcade_tilemap {
    int width, height, size;
    unsigned char *cells;
    struct arcade_image *images;
    unsigned char *walls;
    int image_count;
};

struct arcade_worldmap_list {
    struct arcade_tilemap *const *maps;
    size_t count;
};

void game_init_worldmap_list(struct arcade_worldmap_list *list, struct arcade_tilemap *const *maps,
        size_t count, const char *source, int line);
struct arcade_tilemap *game_worldmap_at(const struct arcade_worldmap_list *list,
        int32_t index, const char *source, int line);

typedef void (*arcade_location_callback)(unsigned slot, int32_t column, int32_t row);
void game_register_wall_hit(int32_t kind, arcade_location_callback callback);
void game_register_legacy_wall_hit(int32_t kind, int32_t color, arcade_location_callback callback);
int game_require_other_wall_sprite(int slot, const char *source, int line);
void game_set_tilemap(struct arcade_tilemap *map);
void game_set_legacy_tilemap(const struct arcade_image *image, int32_t size, const char *source, int line);
void game_define_legacy_tile(int32_t index, const struct arcade_image *image, bool wall);
void game_place_on_legacy_color(int32_t slot, int32_t index);
int32_t game_tilemap_data_scale(const struct arcade_tilemap *map);
int32_t game_tilemap_dimension(bool columns);
int32_t game_tilemap_width(void);
void game_set_fresh_tilemap(struct arcade_tilemap *map, const unsigned char *cells, const unsigned char *walls, int image_count);
void game_register_tile_overlap(int32_t kind, const struct arcade_image *tile,
        arcade_location_callback callback);
struct arcade_tile_location {
    double column, row;
    bool valid;
};

struct arcade_tile_selection {
    uint32_t cursor, cells, rows;
    uint8_t matches[ARCADE_TILEMAP_CELLS / 8];
};

void game_select_tiles(struct arcade_tile_selection *selection, const struct arcade_image *image);
void game_select_legacy_tiles(struct arcade_tile_selection *selection, int32_t color);
void game_place_on_legacy_tile(int32_t slot, struct arcade_tile_location location, const char *source, int line);
struct arcade_tile_location game_next_selected_tile(struct arcade_tile_selection *selection);
bool game_sprite_tile_kind_at(unsigned slot, int dx, int dy, const struct arcade_image *image);
struct arcade_tile_location game_tile_location(double column, double row);
double game_tile_location_axis(struct arcade_tile_location location, bool column, const char *source, int line);
int32_t game_tile_location_pixel(struct arcade_tile_location location, bool horizontal, const char *source, int line);
struct arcade_tile_location game_neighbor_tile(struct arcade_tile_location location, int dx, int dy,
        const char *source, int line);
struct arcade_tile_location game_sprite_tile(unsigned slot);
struct arcade_tile_location game_random_tile(const struct arcade_image *image);
unsigned game_tile_count(const struct arcade_image *image);
void game_place_on_random_tile(unsigned slot, const struct arcade_image *image);
void game_set_tile(struct arcade_tile_location location, const struct arcade_image *tile);
void game_set_wall(struct arcade_tile_location location, bool on);
bool game_tile_equals(struct arcade_tile_location location, const struct arcade_image *tile);
bool game_tile_is_wall(struct arcade_tile_location location);
void game_place_on_tile(unsigned slot, struct arcade_tile_location location);
void game_camera_at(int32_t x, int32_t y);
void game_camera_follow(int slot);
void game_camera_shake(int32_t amplitude, int32_t duration);
enum arcade_camera_property {
    ARCADE_CAMERA_X, ARCADE_CAMERA_Y, ARCADE_CAMERA_LEFT, ARCADE_CAMERA_RIGHT, ARCADE_CAMERA_TOP,
    ARCADE_CAMERA_BOTTOM, ARCADE_CAMERA_DRAW_LEFT, ARCADE_CAMERA_DRAW_TOP
};
int64_t game_camera_property(enum arcade_camera_property property);
void game_set_lifespan(unsigned slot, int32_t remaining);
void game_parallax(int width, int height, const unsigned char *pixels, int32_t distance,
    enum arcade_alignment alignment);
int32_t game_screen_dimension(bool horizontal);
int32_t game_randint(int32_t first, int32_t second);
void game_background(int color);
int32_t game_background_color(void);
void game_set_background_number(int32_t color, const char *source, int line);
void game_backdrop(int width, int height, const unsigned char *pixels);
enum { ARCADE_NAMED_SPRITES = 8, ARCADE_SPAWNED_SPRITES = 120 };
struct arcade_sprite_ref {
    unsigned slot;
    uint64_t generation;
};
void game_track_sprite_bindings(const struct arcade_sprite_ref *const *bindings, size_t count);
struct arcade_sprite_ref game_capture_sprite(unsigned slot);
bool game_same_sprite(struct arcade_sprite_ref first, struct arcade_sprite_ref second);
unsigned game_resolve_sprite(struct arcade_sprite_ref ref, const char *source, int line);
unsigned game_resolve_contact_sprite(struct arcade_sprite_ref ref, const char *source, int line);
int game_optional_sprite(struct arcade_sprite_ref ref);
void game_destroy_ref(struct arcade_sprite_ref ref, bool allow_null, const char *source, int line);
struct arcade_sprite_ref game_spawn_sprite(int width, int height, const unsigned char *pixels,
    int32_t kind, const char *source, int line);
struct arcade_sprite_ref game_spawn_projectile(int width, int height, const unsigned char *pixels,
    int32_t kind, double vx, double vy, int from, const char *source, int line);

enum { ARCADE_MAX_SPRITE_IMAGE = 200 };
void game_sprite(unsigned slot, int width, int height, const unsigned char *pixels, int32_t kind);
void game_projectile(unsigned slot, int width, int height, const unsigned char *pixels,
        int32_t kind, double vx, double vy, int from);
void game_register_sprite_event(int32_t kind, bool created, void (*callback)(unsigned));
void game_create_text_sprite(unsigned slot, const char16_t *value, int32_t bg, int32_t fg, int32_t kind);
struct arcade_sprite_ref game_spawn_text_sprite(const char16_t *value, int32_t bg, int32_t fg, int32_t kind,
    const char *source, int line);
void game_text_sprite_set_text(unsigned slot, const char16_t *value);
void game_text_sprite_set_height(unsigned slot, int32_t height);
void game_text_sprite_set_icon(unsigned slot, const struct arcade_image *icon);
void game_text_sprite_set_outline(unsigned slot, int32_t width, int32_t color);
void game_text_sprite_set_border(unsigned slot, int32_t width, int32_t color, int32_t padding);

int32_t game_sprite_kind(unsigned slot);
void game_set_sprite_kind(unsigned slot, int32_t kind);
enum arcade_effect {
    ARCADE_EFFECT_NONE, ARCADE_EFFECT_SPRAY, ARCADE_EFFECT_TRAIL, ARCADE_EFFECT_FOUNTAIN,
    ARCADE_EFFECT_FIRE, ARCADE_EFFECT_WARM_RADIAL, ARCADE_EFFECT_COOL_RADIAL, ARCADE_EFFECT_HALO,
    ARCADE_EFFECT_ASHES, ARCADE_EFFECT_DISINTEGRATE, ARCADE_EFFECT_RINGS, ARCADE_EFFECT_CONFETTI,
    ARCADE_EFFECT_HEARTS, ARCADE_EFFECT_SMILES, ARCADE_EFFECT_BLIZZARD, ARCADE_EFFECT_STARS,
    ARCADE_EFFECT_BUBBLES, ARCADE_EFFECT_CLOUDS, ARCADE_EFFECT_MELT, ARCADE_EFFECT_SPLATTER, ARCADE_EFFECT_DISSOLVE,
    ARCADE_EFFECT_SLASH
};
enum arcade_particle_action {ARCADE_PARTICLES_CLEAR, ARCADE_PARTICLES_DISABLE, ARCADE_PARTICLES_ENABLE};
void game_start_effect(enum arcade_effect kind, unsigned slot, int32_t duration, int32_t rate, bool screen);
void game_end_screen_effect(enum arcade_effect kind);
void game_clear_sprite_effects(unsigned slot);
void game_particle_control(enum arcade_particle_action action);
void game_destroy_effect(unsigned slot, enum arcade_effect kind, int32_t duration);
void game_destroy_sprites_effect(int32_t kind, enum arcade_effect effect, int32_t duration);
void game_destroy(unsigned slot);
unsigned game_count_sprites(int32_t kind);
void game_destroy_sprites(int32_t kind);
int32_t game_sprite_z(unsigned slot);
int32_t game_sprite_lifespan(unsigned slot, const char *source, int line);
void game_z(unsigned slot, int32_t z);
void game_flag(unsigned slot, enum arcade_sprite_flag flag, bool enabled);
void game_image(unsigned slot, int width, int height, const unsigned char *pixels);
enum { ARCADE_LEGACY_ANIMATION_LIMIT = 32, ARCADE_LEGACY_FRAME_LIMIT = 32 };
void game_create_action_animation(unsigned id, int32_t action, int32_t interval);
void game_add_action_frame(unsigned id, const struct arcade_image *frame, const char *source, int line);
void game_attach_action_animation(struct arcade_sprite_ref sprite, unsigned id, const char *source, int line);
void game_set_sprite_action(struct arcade_sprite_ref sprite, int32_t action, const char *source, int line);
void game_set_action_interval(unsigned id, int32_t interval, const char *source, int line);
int32_t game_action_animation_value(unsigned id, bool interval, const char *source, int line);
const struct arcade_image *game_action_animation_frame(unsigned id, const char *source, int line);

void game_start_ref_image_animation(struct arcade_sprite_ref ref, const struct arcade_image *const *frames,
    unsigned count, unsigned interval, bool loop, const char *source, int line);
struct arcade_list;
void game_start_list_image_animation(struct arcade_sprite_ref ref, struct arcade_list *frames, int32_t interval,
    bool loop, const char *source, int line);
void game_stop_ref_image_animation(struct arcade_sprite_ref ref, const char *source, int line);
void game_start_image_animation(unsigned slot, const struct arcade_image *const *frames,
    unsigned count, unsigned interval, bool loop);
void game_stop_image_animation(unsigned slot);

struct arcade_path_node {
    char command;
    bool relative;
    double args[7];
};
void game_start_movement_animation(unsigned slot, const struct arcade_path_node *path,
    unsigned count, double duration, bool loop);
void game_start_ref_movement_animation(struct arcade_sprite_ref ref, const struct arcade_path_node *path,
    unsigned count, double duration, bool loop, const char *source, int line);
void game_stop_movement_animation(unsigned slot);
void game_stop_ref_movement_animation(struct arcade_sprite_ref ref);
bool game_overlaps(unsigned first, unsigned second);
void game_register_overlap(int32_t first, int32_t second, void (*callback)(unsigned, unsigned));
enum arcade_rounding { ARCADE_FLOOR, ARCADE_CEIL, ARCADE_ROUND, ARCADE_EXACT, ARCADE_TRUNC };
int32_t game_sprite_center(unsigned slot, bool horizontal, enum arcade_rounding rounding);
enum arcade_edge { ARCADE_EDGE_LEFT, ARCADE_EDGE_RIGHT, ARCADE_EDGE_TOP, ARCADE_EDGE_BOTTOM };
enum arcade_status_flag {
    ARCADE_STATUS_SMOOTH = 1u << 0, ARCADE_STATUS_LABEL_AT_END = 1u << 1,
    ARCADE_STATUS_CLAMP = 1u << 2, ARCADE_STATUS_INVERT = 1u << 3,
    ARCADE_STATUS_HIDE_PREVIEW = 1u << 4, ARCADE_STATUS_KEEP = 1u << 5, ARCADE_STATUS_IGNORE_EVENTS = 1u << 6
};
enum arcade_status_comparison {
    ARCADE_STATUS_ZERO, ARCADE_STATUS_EQ, ARCADE_STATUS_NEQ, ARCADE_STATUS_LT,
    ARCADE_STATUS_LTE, ARCADE_STATUS_GT, ARCADE_STATUS_GTE
};
void game_create_status(unsigned slot, int32_t width, int32_t height, int32_t kind);
struct arcade_sprite_ref game_spawn_status(int32_t width, int32_t height, int32_t kind, const char *source, int line);
void game_attach_status(unsigned slot, int target, bool has_padding, int32_t padding, int32_t offset);
struct arcade_sprite_ref game_find_status(int32_t kind, unsigned anchor);
void game_status_colors(unsigned slot, int32_t fill, int32_t background, bool has_drain, int32_t drain);
void game_status_border(unsigned slot, int32_t width, int32_t ink);
void game_status_size(unsigned slot, int32_t width, int32_t height);
void game_status_label(unsigned slot, const char *label, int32_t ink);
void game_status_direction(unsigned slot, enum arcade_edge direction);
void game_status_padding(unsigned slot, int32_t offset, int32_t padding);
void game_status_flag(unsigned slot, unsigned flag, bool enabled);
int32_t game_status_value(unsigned slot, bool maximum);
void game_write_status(unsigned slot, bool maximum, int32_t value, int adjustment);
void game_register_status(int32_t kind, int comparison, bool percentage, int32_t threshold, void (*callback)(unsigned));
enum arcade_coordinate {
    ARCADE_COORD_X, ARCADE_COORD_Y, ARCADE_COORD_LEFT, ARCADE_COORD_RIGHT,
    ARCADE_COORD_TOP, ARCADE_COORD_BOTTOM, ARCADE_COORD_VX, ARCADE_COORD_VY
};
double game_sprite_coordinate(unsigned slot, enum arcade_coordinate coordinate);
void game_position_precise(unsigned slot, double x, double y);
void game_write_coordinate(unsigned slot, enum arcade_coordinate coordinate, double value, int adjustment);
void game_velocity_precise(unsigned slot, double x, double y);
void game_follow_sprite(unsigned slot, int target, double speed, double turn_rate);
void game_sprite_say_legacy(unsigned slot, const char16_t *value, int32_t duration, int32_t foreground, int32_t background);
void game_sprite_say_text(unsigned slot, const char16_t *value, int32_t duration, int32_t foreground, int32_t background);
void game_sprite_say_text_with_animation(unsigned slot, const char16_t *value, int32_t duration,
    bool animated, int32_t foreground, int32_t background);
void game_camera_precise(double x, double y);
bool game_is_hitting_tile(unsigned slot, enum arcade_edge edge);
bool game_percent_chance(double percentage);
int32_t game_number_round(double value, enum arcade_rounding rounding, const char *source, int line);
int32_t game_to_int32(double value);
int32_t game_sprite_edge(unsigned slot, enum arcade_edge edge, const char *source, int line);
int32_t game_sprite_edge_rounded(unsigned slot, enum arcade_edge edge, enum arcade_rounding rounding);
void game_set_edge(unsigned slot, enum arcade_edge edge, int32_t coordinate);
int32_t game_sprite_size(unsigned slot, bool horizontal);
void game_position(unsigned slot, int32_t x, int32_t y);
void game_set_axis(unsigned slot, bool horizontal, int32_t coordinate);
void game_set_velocity(unsigned slot, int32_t x, int32_t y);
void game_set_velocity_axis(unsigned slot, bool horizontal, int32_t speed);
void game_set_motion_rate(unsigned slot, bool horizontal, bool friction, int32_t rate);
int32_t game_sprite_motion_rate(unsigned slot, bool horizontal, bool friction);
int32_t game_sprite_velocity(unsigned slot, bool horizontal, const char *source, int line);
int32_t game_sprite_velocity_rounded(unsigned slot, bool horizontal, enum arcade_rounding rounding);
void game_control_sprite(unsigned slot, int32_t x, int32_t y);
void game_control_player_sprite(unsigned player, unsigned slot, int32_t x, int32_t y);
void game_stop_player_control(unsigned player, unsigned slot);
void game_mp_bind_sprite(unsigned player, struct arcade_sprite_ref sprite);
struct arcade_sprite_ref game_mp_player_sprite(unsigned player);
void game_mp_move_with_buttons(unsigned player, int32_t x, int32_t y);
void game_stop_control(unsigned slot);
void game_move(unsigned slot, int64_t dx, int64_t dy);
enum { ARCADE_AUDIO_RATE = 48000 };
struct arcade_audio_span {
    uint32_t first, length;
    unsigned wave;
    double frequency, end_frequency, gain, end_gain, phase;
};
struct arcade_music_stop_point { uint32_t poll, queued; };
struct arcade_score {
    uint32_t duration, end;
    unsigned count;
    const struct arcade_audio_span *spans;
    unsigned stop_count;
    const struct arcade_music_stop_point *stop_points;
    bool melody;
};
void game_play_score(const struct arcade_score *score, bool loop, bool shared, int volume, void (*resume)(void));
void game_set_music_volume(int32_t value);
int32_t game_music_volume(void);
void game_stop_music(void);

void game_tone(int hz, int milliseconds);
int32_t game_music_tempo(void);
int32_t game_music_beat(int32_t numerator, int32_t denominator);
void game_set_music_tempo(int32_t bpm, bool relative);
enum arcade_info_field { ARCADE_INFO_SCORE, ARCADE_INFO_LIFE, ARCADE_INFO_COUNTDOWN };
enum arcade_info_color { ARCADE_INFO_BORDER, ARCADE_INFO_BACKGROUND, ARCADE_INFO_FONT };
int32_t game_info_value(enum arcade_info_field field);
int32_t game_info_best_score(void);
bool game_info_has(enum arcade_info_field field);
bool game_has_ended(void);
extern const char arcade_score_id[65];
enum arcade_scoring { ARCADE_SCORE_HIGH, ARCADE_SCORE_LOW, ARCADE_SCORE_NONE };
void game_finish(bool win);
void game_finish_player(int32_t player);
void game_finish_legacy(bool win, enum arcade_effect effect);
void game_set_finish_effect(bool win, enum arcade_effect effect);
void game_set_finish_scoring(enum arcade_scoring scoring);
void game_set_default_finish_score(bool win, const struct arcade_score *score);
void game_set_finish_score(bool win, const struct arcade_score *score, int volume, bool loop);
void game_set_finish_message(bool win, const char16_t *message);
struct arcade_text_value {
    char16_t data[129];
};
struct arcade_text_value game_text_join(struct arcade_text_value left, struct arcade_text_value right,
    const char *source, int line);
struct arcade_text_value game_text_number(double value, const char *source, int line);
struct arcade_dialog_buffer {
    char16_t *data;
    size_t length, capacity;
};
void game_dialog_append_text(struct arcade_dialog_buffer *buffer, const char16_t *value, const char *source, int line);
void game_dialog_append_number(struct arcade_dialog_buffer *buffer, double value, const char *source, int line);
struct arcade_dialog_glyph {
    uint32_t key;
    uint16_t columns[12];
};
void game_set_dialog_glyphs(const struct arcade_dialog_glyph *glyphs, size_t count);
void game_set_dialog_text_color(int32_t ink);
void game_set_dialog_art(bool frame, const struct arcade_image *image);
void game_continue_after_tile_move(void (*resume)(void));
void game_dialog_splash(const char16_t *title, const char16_t *subtitle, void (*resume)(void));
void game_dialog_text(const char16_t *text, enum arcade_dialog_layout layout, void (*resume)(void));

void game_info_set(enum arcade_info_field field, int32_t amount, bool relative);
void game_info_on_score(int32_t threshold, void (*callback)(void));
int32_t game_player_score(unsigned player);
bool game_player_has_score(unsigned player);
void game_player_show(unsigned player, bool marker, bool visible);
void game_set_player_score(unsigned player, int32_t amount, bool relative);
void game_player_on_score(unsigned player, int32_t threshold, void (*callback)(void));
int32_t game_player_life(unsigned player);
bool game_player_has_life(unsigned player);
void game_set_player_life(unsigned player, int32_t amount, bool relative);
bool game_player_life_visible(unsigned player);
void game_player_show_life(unsigned player, bool visible);
void game_player_on_life_zero(unsigned player, void (*callback)(void));
void game_info_on_end(bool countdown, void (*callback)(void));
void game_info_show(enum arcade_info_field field, bool visible);
void game_info_color(enum arcade_info_color target, int32_t ink);
int32_t game_info_get_color(enum arcade_info_color target);
void game_info_heart(const struct arcade_image *heart);
void game_info_timer(int64_t milliseconds, bool relative);
void game_info_stop_timer(void);
int64_t game_info_countdown_ms(void);
int32_t game_info_countdown(enum arcade_rounding rounding, const char *source, int line);

struct arcade_button_queue { unsigned pending; bool active; };
bool game_button_event_enter(struct arcade_button_queue *queue);
bool game_button_event_continue(struct arcade_button_queue *queue);
struct arcade_fiber;
void game_play_score_fiber(const struct arcade_score *score, bool shared, int volume,
    struct arcade_fiber *fiber, unsigned step, bool under_dialog);
void game_start_startup_script(void (*run)(struct arcade_fiber *), void *locals, void (*resume)(void),
    bool continue_under_dialog);
void game_start_frame_script(void (*run)(struct arcade_fiber *), void *locals);
struct arcade_worker {
    void (*run)(struct arcade_fiber *);
    size_t local_size;
    void *capture;
};
struct arcade_callback_roots {
    const size_t *sprite_offsets, *image_offsets, *list_offsets, *worker_offsets;
    size_t sprite_count, image_count, list_count, worker_count;
    bool has_parent;
};
void game_register_interval(double period, unsigned site, const char *source, int line);
void *game_register_interval_context(double period, unsigned site, void *locals, bool promote, size_t size,
    const struct arcade_callback_roots *roots, const char *source, int line);
void game_register_frame(unsigned site, const char *source, int line);
void *game_register_frame_context(unsigned site, void *locals, bool promote, size_t size,
    const struct arcade_callback_roots *roots, const char *source, int line);
void *game_frame_callback_locals(unsigned cursor);
unsigned game_next_frame_callback(unsigned *cursor, uint64_t millis);
void game_start_overlap_script(void (*run)(struct arcade_fiber *), size_t local_size, unsigned first, unsigned second);
unsigned game_overlap_actor(const struct arcade_fiber *fiber, unsigned index);
void game_start_tile_script(void (*run)(struct arcade_fiber *), const void *locals, size_t size);
void game_start_fiber(void (*run)(struct arcade_fiber *), size_t local_size, bool repeat, bool immediate);
void *game_promote_callback_locals(void *locals, size_t size, const struct arcade_callback_roots *roots);
void game_start_captured_fiber(void (*run)(struct arcade_fiber *), size_t local_size, bool repeat, void *capture);
void *game_fiber_callback_locals(const struct arcade_fiber *fiber);
void game_start_worker(struct arcade_worker worker, bool repeat, const char *source, int line);
void game_track_fiber_workers(struct arcade_fiber *fiber, const size_t *offsets, size_t count);
void game_track_fiber_contexts(struct arcade_fiber *fiber, const size_t *offsets, size_t count);
void game_schedule_timeout(void (*run)(struct arcade_fiber *), size_t local_size, double delay,
    void *captures, size_t capture_size, const struct arcade_callback_roots *roots);
void game_schedule_timer(void (*run)(struct arcade_fiber *), size_t size, int32_t delay,
    struct arcade_fiber **pending);
void game_throttle_timer(void (*run)(struct arcade_fiber *), size_t size, int32_t delay, uint64_t *until);
void *game_fiber_locals(const struct arcade_fiber *fiber);
void game_track_fiber_images(struct arcade_fiber *fiber, const size_t *offsets, size_t count);
void game_track_fiber_sprites(struct arcade_fiber *fiber, const size_t *offsets, size_t count);
struct arcade_list_item {
    struct arcade_sprite_ref sprite;
    const struct arcade_image *image;
    int32_t number;
    struct arcade_list *list;
};
enum arcade_list_kind { ARCADE_LIST_NUMBER, ARCADE_LIST_SPRITE, ARCADE_LIST_IMAGE, ARCADE_LIST_ROWS, ARCADE_LIST_BYTES };
/* Numeric lists use int32_t; Buffer storage is zero-filled bytes. Other lists use arcade_list_item. */
struct arcade_list *game_create_list(enum arcade_list_kind kind, size_t count, const void *items,
    const char *source, int line);
struct arcade_list *game_create_buffer(int32_t length, const char *source, int line);
int32_t game_buffer_get(const struct arcade_list *buffer, int32_t index);
void game_buffer_set(struct arcade_list *buffer, int32_t index, int32_t value);
void game_image_get_rows(const struct arcade_image *image, int32_t column, struct arcade_list *buffer,
    const char *source, int line);
void game_image_set_rows(const struct arcade_image *image, int32_t column, const struct arcade_list *buffer,
    const char *source, int line);
struct arcade_scene_kind_index {
    unsigned depth;
    uint64_t generation;
};
struct arcade_scene_kind_index game_scene_kind_index(void);
bool game_has_sprite_kind(struct arcade_scene_kind_index index, int32_t kind);
struct arcade_list *game_snapshot_sprite_kind(struct arcade_scene_kind_index index, int32_t kind,
                                              const char *source, int line);
struct arcade_list *game_sprites_of_kind(int32_t kind, const char *source, int line);
int32_t game_list_length(const struct arcade_list *list);
int32_t game_list_number_index_of(const struct arcade_list *list, int32_t number, int32_t from,
                                  const char *source, int line);
struct arcade_list_item game_list_get(const struct arcade_list *list, int32_t index, const char *source, int line);
const struct arcade_image *game_list_image_at(const struct arcade_list *list, int32_t index,
    const char *source, int line);
struct arcade_list_item game_list_pick_random(const struct arcade_list *list, bool allow_empty, const char *source, int line);
void game_list_set(struct arcade_list *list, int32_t index, struct arcade_list_item value,
    const char *source, int line);
void game_list_push(struct arcade_list *list, struct arcade_list_item value, const char *source, int line);
struct arcade_list_item game_list_shift(struct arcade_list *list, bool allow_empty, const char *source, int line);
void game_track_lists(struct arcade_list *const *const *bindings, size_t count);
void game_track_fiber_lists(struct arcade_fiber *fiber, const size_t *offsets, size_t count);
unsigned game_fiber_step(const struct arcade_fiber *fiber);
bool game_fiber_wait_for_dialog(struct arcade_fiber *fiber, unsigned step);
void game_dialog_number(const char16_t *message, int32_t length, bool on_screen_keyboard);
void game_dialog_confirm(const char16_t *title, const char16_t *subtitle);
void game_dialog_string(const char16_t *message, int32_t length, bool on_screen_keyboard);
struct arcade_text_value game_fiber_text_answer(const struct arcade_fiber *fiber);
double game_fiber_number_answer(const struct arcade_fiber *fiber);
int32_t game_fiber_integer_answer(const struct arcade_fiber *fiber, const char *source, int line);
bool game_fiber_wait_for_tile(struct arcade_fiber *fiber, unsigned step);
bool game_fiber_wait_until(struct arcade_fiber *fiber, bool (*condition)(const struct arcade_fiber *),
    int32_t timeout, unsigned step);
void game_fiber_pause(struct arcade_fiber *fiber, int32_t millis, unsigned step);
void game_fiber_play_tone(struct arcade_fiber *fiber, int32_t hz, int32_t milliseconds, unsigned step,
    const char *source, int line);
void game_fiber_complete(struct arcade_fiber *fiber);
void game_pause_then(int32_t millis, void (*resume)(void));
void game_after_frame_then(void (*resume)(void));
void game_wait_until(bool (*condition)(const struct arcade_fiber *), int32_t timeout, void (*resume)(void));
uint64_t game_runtime_ms(void);

void game_poll_startup_quit(void);
void arcade_start(void);
void arcade_tick(uint64_t millis);
enum arcade_button {
    ARCADE_BUTTON_LEFT, ARCADE_BUTTON_RIGHT, ARCADE_BUTTON_A,
    ARCADE_BUTTON_UP, ARCADE_BUTTON_DOWN, ARCADE_BUTTON_B, ARCADE_BUTTON_COUNT
};

enum { ARCADE_PLAYERS = 4 };
struct arcade_player_input {
    void (*pressed[ARCADE_BUTTON_COUNT])(void);
    void (*released[ARCADE_BUTTON_COUNT])(void);
    void (*repeated[ARCADE_BUTTON_COUNT])(void);
    void (*any_repeated)(void);
    void (*connected)(void);
    void (*disconnected)(void);
};
extern const struct arcade_player_input arcade_player_inputs[ARCADE_PLAYERS];

bool game_button_pressed(enum arcade_button button);
bool game_player_button_pressed(unsigned player, enum arcade_button button);
bool game_player_connected(unsigned player);
bool game_any_button_pressed(void);
void arcade_any_button(void);
void arcade_any_button_released(void);

void arcade_left(void);
void arcade_left_released(void);
void arcade_right(void);
void arcade_right_released(void);
void arcade_a(void);
void arcade_a_released(void);
void arcade_up(void);
void arcade_up_released(void);
void arcade_down(void);
void arcade_down_released(void);
void arcade_b(void);
void arcade_b_released(void);

#endif
