// SPDX-License-Identifier: MIT
// Copyright (c) 2020 Joey Wunderlich
// Port of the pinned pxt-status-bar layout, events and transitions.
enum { MAX_STATUS_EVENTS = 32 };
struct status_bar {
    uint64_t generation, last_update;
    struct arcade_sprite_ref anchor;
    int32_t value, maximum, offset, padding;
    double display;
    const char *label;
    unsigned char *pixels;
    int width, height, kind, direction, border;
    unsigned fill, background, drain, border_ink, label_ink, flags;
    bool zeroed;
};
static struct status_bar status_bars[MAX_SPRITES];
static struct status_event {
    void (*callback)(unsigned);
    int kind, comparison;
    int32_t threshold;
    bool percentage;
} status_events[MAX_STATUS_EVENTS];
static unsigned status_event_count;

static int status_dimension(int value, int limit) {
    if (value >= 0 && value <= limit) return value;
    SDL_SetError("Arcade status bars must fit within 160 × 120 pixels before adding a label");
    fail("Resize Arcade status bar");
    return 0;
}

static struct status_bar *require_status(unsigned slot) {
    if (slot < MAX_SPRITES && sprites[slot].alive && status_bars[slot].generation == sprites[slot].generation) {
        return &status_bars[slot];
    }
    SDL_SetError("Arcade status bar is missing or has expired");
    fail("Access Arcade status bar");
    return NULL;
}

static void status_rect(unsigned char *pixels, int width, int height,
        int x, int y, int w, int h, unsigned ink) {
    const int left = x < 0 ? 0 : x, top = y < 0 ? 0 : y;
    const int right = x + w < width ? x + w : width, bottom = y + h < height ? y + h : height;
    if (right <= left || bottom <= top) return;
    for (int row = top; row < bottom; row++) memset(pixels + row * width + left, (int)ink, (size_t)(right - left));
}

static int status_fill_extent(int size, double value, int32_t maximum) {
    if (!size) return 0;
    const double ratio = value / maximum;
    if (isnan(ratio) || ratio <= 0) return 0;
    return ratio >= 1 ? size : (int)(size * ratio + 0.5);
}

static void status_fill(unsigned char *pixels, int width, int height, const struct status_bar *bar,
        int x, int y, int w, int h, double value, unsigned ink) {
    const bool vertical = bar->height > bar->width;
    const bool invert = (bar->flags & ARCADE_STATUS_INVERT) != 0;
    const int filled_width = vertical ? w : status_fill_extent(w, value, bar->maximum);
    const int filled_height = vertical ? status_fill_extent(h, value, bar->maximum) : h;
    if (!vertical && invert) x += w - filled_width;
    if (vertical && !invert) y += h - filled_height;
    status_rect(pixels, width, height, x, y, filled_width, filled_height, ink);
}

static void draw_status_label(unsigned char *pixels, int width, int height, int x, int y,
        const char *label, unsigned ink) {
    for (; *label; label++, x += HUD_CHARACTER_WIDTH) {
        const unsigned char *glyph = arcade_font5[(unsigned char)*label - ' '];
        for (int column = 0; column < HUD_CHARACTER_WIDTH; column++) {
            for (int row = 0; row < 5; row++) {
                if (glyph[column] & (1u << row)) {
                    status_rect(pixels, width, height, x + column, y + row, 1, 1, ink);
                }
            }
        }
    }
}

static void redraw_status(unsigned slot) {
    struct status_bar *bar = &status_bars[slot];
    const bool vertical = bar->height > bar->width;
    int width = bar->width, height = bar->height;
    int x = 0, y = 0, text_x = 0, text_y = 0;
    if (bar->label && *bar->label) {
        const int text_width = (int)strlen(bar->label) * HUD_CHARACTER_WIDTH;
        const bool at_end = (bar->flags & ARCADE_STATUS_LABEL_AT_END) != 0;
        if (vertical) {
            if (at_end) text_y = bar->height + 1;
            else y = 6;
            if (width > text_width) text_x = (width - text_width) / 2;
            if (width < text_width) { x = (text_width - width - 1) / 2; width = text_width; }
            height += 6;
        } else {
            if (at_end) text_x = bar->width + 1;
            else x = text_width;
            if (height > 5) text_y = (height - 5) / 2;
            if (height < 5) { y = (5 - height) / 2; height = 5; }
            width += text_width;
        }
    }
    const size_t count = (size_t)width * height;
    unsigned char *pixels = realloc(bar->pixels, count ? count : 1);
    if (!pixels) { fputs("Unable to allocate Arcade status bar pixels.\n", stderr); exit(EXIT_FAILURE); }
    memset(pixels, 0, count);
    bar->pixels = pixels;
    if (bar->label) draw_status_label(pixels, width, height, text_x, text_y, bar->label, bar->label_ink);
    status_rect(pixels, width, height, x, y, bar->width, bar->height, bar->border_ink);
    x += bar->border;
    y += bar->border;
    const int fill_width = bar->width - bar->border * 2, fill_height = bar->height - bar->border * 2;
    status_rect(pixels, width, height, x, y, fill_width, fill_height, bar->background);
    if (bar->display > 0 && fill_width > 0 && fill_height > 0) {
        if (!(bar->flags & ARCADE_STATUS_HIDE_PREVIEW)) {
            status_fill(pixels, width, height, bar, x, y, fill_width, fill_height, bar->display, bar->drain);
        }
        status_fill(pixels, width, height, bar, x, y, fill_width, fill_height, bar->value, bar->fill);
    }
    game_image(slot, width, height, pixels);
}

static unsigned char *retire_status(unsigned slot) {
    unsigned char *pixels = status_bars[slot].pixels;
    status_bars[slot] = (struct status_bar){0};
    return pixels;
}

void game_create_status(unsigned slot, int32_t width, int32_t height, int32_t kind) {
    const int w = status_dimension(width, WIDTH), h = status_dimension(height, HEIGHT);
    // Initial placement uses the same fixed-point rules as other Arcade sprites.
    static const unsigned char transparent[WIDTH * HEIGHT] = {0};
    game_sprite(slot, w, h, transparent, -1);
    game_z(slot, HUD_Z - 5);
    sprites[slot].flags |= ARCADE_GHOST_THROUGH_SPRITES | ARCADE_GHOST_THROUGH_TILES |
        ARCADE_GHOST_THROUGH_WALLS | ARCADE_RELATIVE_TO_CAMERA;
    const bool energy = kind == 2, magic = kind == 3;
    status_bars[slot] = (struct status_bar){
        .generation = sprites[slot].generation, .last_update = frame_millis, .value = 100, .maximum = 100,
        .display = 100, .kind = kind, .direction = -1, .width = w, .height = h,
        .fill = energy ? 5 : magic ? 8 : 7, .background = energy || magic ? 11 : 2,
        .drain = energy ? 4 : magic ? 9 : 3, .label_ink = 1, .flags = ARCADE_STATUS_CLAMP
    };
    status_bars[slot].border_ink = status_bars[slot].background;
    redraw_status(slot);
}

struct arcade_sprite_ref game_spawn_status(int32_t width, int32_t height, int32_t kind, const char *source, int line) {
    const struct arcade_sprite_ref ref = reserve_sprite_slot(source, line);
    game_create_status(ref.slot, width, height, kind);
    return ref;
}

static void position_status(unsigned slot, bool place_on_screen) {
    struct status_bar *bar = &status_bars[slot];
    const struct arcade_sprite *sprite = &sprites[slot];
    const int direction = bar->direction >= 0 ? bar->direction :
        bar->height > bar->width ? ARCADE_EDGE_LEFT : ARCADE_EDGE_TOP;
    const int64_t offset = (int64_t)bar->offset * SUBPIXELS, padding = (int64_t)bar->padding * SUBPIXELS;
    if (!bar->anchor.generation) {
        if (!place_on_screen) return;
        const int64_t half_width = sprite->width * HALF_PIXEL, half_height = sprite->height * HALF_PIXEL;
        if (direction == ARCADE_EDGE_LEFT || direction == ARCADE_EDGE_RIGHT) {
            move_sprite(slot, direction == ARCADE_EDGE_LEFT ? padding + half_width : WIDTH * SUBPIXELS - padding - half_width,
                HEIGHT * HALF_PIXEL + offset);
        } else {
            move_sprite(slot, WIDTH * HALF_PIXEL + offset,
                direction == ARCADE_EDGE_TOP ? padding + half_height : HEIGHT * SUBPIXELS - padding - half_height);
        }
        return;
    }
    if (!live_sprite_ref(bar->anchor) || sprites[bar->anchor.slot].destroying) {
        if (!(bar->flags & ARCADE_STATUS_KEEP)) {
            game_destroy(slot);
            return;
        }
        if (!live_sprite_ref(bar->anchor)) return;
    }
    const struct arcade_sprite *anchor = &sprites[bar->anchor.slot];
    game_flag(slot, ARCADE_RELATIVE_TO_CAMERA, (anchor->flags & ARCADE_RELATIVE_TO_CAMERA) != 0);
    if (direction == ARCADE_EDGE_LEFT || direction == ARCADE_EDGE_RIGHT) {
        const int64_t gap = (anchor->width + sprite->width) * HALF_PIXEL + padding;
        move_sprite(slot, anchor->x_fp + (direction == ARCADE_EDGE_LEFT ? -gap : gap), anchor->y_fp + offset);
    } else {
        const int64_t gap = (anchor->height + sprite->height) * HALF_PIXEL + padding;
        move_sprite(slot, anchor->x_fp + offset, anchor->y_fp + (direction == ARCADE_EDGE_TOP ? -gap : gap));
    }
}

void game_attach_status(unsigned slot, int target, bool has_padding, int32_t padding, int32_t offset) {
    struct status_bar *bar = require_status(slot);
    game_flag(slot, ARCADE_RELATIVE_TO_CAMERA, true);
    bar->anchor = target >= 0 && (unsigned)target < MAX_SPRITES && sprites[target].alive ?
        (struct arcade_sprite_ref){.slot = (unsigned)target, .generation = sprites[target].generation} :
        (struct arcade_sprite_ref){0};
    if (has_padding) { bar->padding = padding; bar->offset = offset; }
    position_status(slot, false);
}

struct arcade_sprite_ref game_find_status(int32_t kind, unsigned anchor) {
    for (unsigned index = 0; index < draw_count; index++) {
        const unsigned slot = creation_order[index];
        const struct status_bar *bar = &status_bars[slot];
        if (bar->generation && bar->kind == kind && bar->anchor.slot == anchor && live_sprite_ref(bar->anchor)) {
            return (struct arcade_sprite_ref){slot, bar->generation};
        }
    }
    return (struct arcade_sprite_ref){0};
}

void game_status_colors(unsigned slot, int32_t fill, int32_t background, bool has_drain, int32_t drain) {
    struct status_bar *bar = require_status(slot);
    bar->fill = (unsigned)fill & 15;
    bar->background = (unsigned)background & 15;
    if (has_drain) bar->drain = (unsigned)drain & 15;
    redraw_status(slot);
}

void game_status_border(unsigned slot, int32_t width, int32_t ink) {
    struct status_bar *bar = require_status(slot);
    bar->border = status_dimension(width, WIDTH);
    bar->border_ink = (unsigned)ink & 15;
    redraw_status(slot);
}

void game_status_size(unsigned slot, int32_t width, int32_t height) {
    struct status_bar *bar = require_status(slot);
    bar->width = status_dimension(width, WIDTH);
    bar->height = status_dimension(height, HEIGHT);
    redraw_status(slot);
}

void game_status_label(unsigned slot, const char *label, int32_t ink) {
    struct status_bar *bar = require_status(slot);
    bar->label = label;
    if (ink) bar->label_ink = (unsigned)ink & 15;
    redraw_status(slot);
}

void game_status_direction(unsigned slot, enum arcade_edge direction) {
    require_status(slot)->direction = direction;
    position_status(slot, true);
}

void game_status_padding(unsigned slot, int32_t offset, int32_t padding) {
    struct status_bar *bar = require_status(slot);
    if (!bar->anchor.generation && bar->direction >= 0) {
        const int64_t parallel = (int64_t)offset - bar->offset, normal = (int64_t)padding + bar->padding;
        switch (bar->direction) {
        case ARCADE_EDGE_LEFT: game_move(slot, normal, parallel); break;
        case ARCADE_EDGE_RIGHT: game_move(slot, -normal, parallel); break;
        case ARCADE_EDGE_TOP: game_move(slot, parallel, normal); break;
        case ARCADE_EDGE_BOTTOM: game_move(slot, parallel, -normal); break;
        }
    }
    bar->offset = offset;
    bar->padding = padding;
    position_status(slot, false);
}

void game_status_flag(unsigned slot, unsigned flag, bool enabled) {
    struct status_bar *bar = require_status(slot);
    if (enabled) bar->flags |= flag;
    else bar->flags &= ~flag;
    redraw_status(slot);
}

int32_t game_status_value(unsigned slot, bool maximum) {
    const struct status_bar *bar = require_status(slot);
    return maximum ? bar->maximum : bar->value;
}

void game_register_status(int32_t kind, int comparison, bool percentage, int32_t threshold,
        void (*callback)(unsigned)) {
    if (comparison == ARCADE_STATUS_ZERO) {
        for (unsigned index = 0; index < status_event_count; index++) {
            if (status_events[index].kind == kind && status_events[index].comparison == comparison) {
                status_events[index].callback = callback;
                return;
            }
        }
    }
    if (status_event_count == MAX_STATUS_EVENTS) {
        SDL_SetError("Too many Arcade status bar registrations");
        fail("Register Arcade status bar event");
    }
    status_events[status_event_count++] = (struct status_event){callback, kind, comparison, threshold, percentage};
}

static bool status_condition(const struct status_event *event, int32_t value, int32_t maximum) {
    const double subject = event->percentage ? ((double)value / maximum) * 100 : value;
    switch (event->comparison) {
    case ARCADE_STATUS_EQ: return subject == event->threshold;
    case ARCADE_STATUS_NEQ: return subject != event->threshold;
    case ARCADE_STATUS_LT: return subject < event->threshold;
    case ARCADE_STATUS_LTE: return subject <= event->threshold;
    case ARCADE_STATUS_GT: return subject > event->threshold;
    case ARCADE_STATUS_GTE: return subject >= event->threshold;
    default: return false;
    }
}

static bool update_status_value(struct status_bar *bar) {
    const double previous = bar->display;
    if (bar->flags & ARCADE_STATUS_CLAMP) {
        const int32_t value = bar->value < 0 ? 0 : bar->value;
        bar->value = value > bar->maximum ? bar->maximum : value;
        bar->display = fmin(fmax(bar->display, 0), bar->maximum);
    }
    if (frame_millis - bar->last_update >= 100 && bar->display != bar->value) {
        const int extent = (bar->width > bar->height ? bar->width : bar->height) - bar->border * 2;
        if (extent > 0 && bar->maximum > 0) {
            const double step = (double)bar->maximum / extent;
            bar->display = bar->display < bar->value ? fmin(bar->display + step, bar->value) :
                fmax(bar->display - step, bar->value);
            bar->last_update = frame_millis;
        }
    }
    return previous != bar->display;
}

void game_write_status(unsigned slot, bool maximum, int32_t value, int adjustment) {
    struct status_bar *bar = require_status(slot);
    const struct arcade_sprite_ref ref = {slot, bar->generation};
    const int32_t prior = maximum ? bar->maximum : bar->value;
    if (adjustment) value = arcade_checked_number((int64_t)prior + (int64_t)value * adjustment, __FILE__, __LINE__);
    const int32_t new_value = maximum ? bar->value : value, new_maximum = maximum ? value : bar->maximum;
    void (*zero)(unsigned) = NULL;
    void (*crossings[MAX_STATUS_EVENTS])(unsigned);
    unsigned count = 0;
    if (!(bar->flags & ARCADE_STATUS_IGNORE_EVENTS)) {
        for (unsigned index = 0; index < status_event_count; index++) {
            const struct status_event *event = &status_events[index];
            if (event->kind != bar->kind) continue;
            if (event->comparison == ARCADE_STATUS_ZERO) zero = event->callback;
            else if (status_condition(event, new_value, new_maximum) && !status_condition(event, bar->value, bar->maximum)) {
                crossings[count++] = event->callback;
            }
        }
    }
    bar->value = new_value;
    bar->maximum = new_maximum;
    if (new_value <= 0 && !bar->zeroed && !(bar->flags & ARCADE_STATUS_IGNORE_EVENTS)) {
        bar->zeroed = true;
        if (zero) zero(slot);
    } else if (new_value > 0) bar->zeroed = false;
    for (unsigned index = 0; index < count && live_sprite_ref(ref) && !game_has_ended(); index++) crossings[index](slot);
    if (!live_sprite_ref(ref)) return;
    if (!maximum && !(bar->flags & ARCADE_STATUS_SMOOTH)) bar->display = value;
    update_status_value(bar);
    redraw_status(slot);
}

static void update_status_bars(void) {
    // Update newest first, matching the package's backward managed-sprite iteration.
    struct arcade_sprite_ref ordered[MAX_SPRITES];
    unsigned count = 0;
    for (unsigned index = draw_count; index > 0; index--) {
        const unsigned slot = creation_order[index - 1];
        if (status_bars[slot].generation) ordered[count++] = (struct arcade_sprite_ref){slot, status_bars[slot].generation};
    }
    for (unsigned index = 0; index < count; index++) {
        const unsigned slot = ordered[index].slot;
        if (!live_sprite_ref(ordered[index])) continue;
        if (update_status_value(&status_bars[slot])) redraw_status(slot);
        position_status(slot, false);
    }
}
