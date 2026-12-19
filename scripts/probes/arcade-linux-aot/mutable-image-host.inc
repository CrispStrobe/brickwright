// SPDX-License-Identifier: BSD-3-Clause

// The frame boundary runs with no generated C expressions on the stack.
// Only program bindings, resumable locals and host-owned references can
// keep an image across that boundary.
enum { MAX_OWNED_IMAGES = 256 };
struct owned_image {
    struct arcade_image image;
    struct owned_image *next;
    bool marked;
    unsigned char pixels[];
};

static struct owned_image *owned_images;
static unsigned owned_image_count, owned_image_peak;
static uint64_t owned_image_allocations;
static const struct arcade_image *const *const *global_image_bindings;
static size_t global_image_binding_count;

void game_track_image_bindings(const struct arcade_image *const *const *bindings, size_t count) {
    global_image_bindings = bindings;
    global_image_binding_count = count;
}

static struct owned_image *find_owned_image(const struct arcade_image *image) {
    for (struct owned_image *item = owned_images; item; item = item->next) {
        if (&item->image == image) return item;
    }
    return NULL;
}

static struct owned_image *allocate_image(int32_t width, int32_t height, const char *source, int line) {
    if (width < 0 || height < 0 || width > ARCADE_MAX_SPRITE_IMAGE || height > ARCADE_MAX_SPRITE_IMAGE) {
        SDL_SetError("%s:%d: Arcade runtime image dimensions must be from 0 to %d",
            source, line, ARCADE_MAX_SPRITE_IMAGE);
        fail("Allocate Arcade image");
    }
    if (owned_image_count >= MAX_OWNED_IMAGES) {
        SDL_SetError("%s:%d: Arcade runtime image limit reached before the next frame boundary", source, line);
        fail("Allocate Arcade image");
    }
    const size_t area = (size_t)width * height;
    struct owned_image *item = calloc(1, sizeof(*item) + (area ? area : 1));
    if (!item) fail("Allocate Arcade image");
    item->image = (struct arcade_image){width, height, item->pixels};
    item->next = owned_images;
    owned_images = item;
    owned_image_count++;
    owned_image_allocations++;
    if (owned_image_count > owned_image_peak) owned_image_peak = owned_image_count;
    return item;
}

const struct arcade_image *game_create_image(int32_t width, int32_t height, const char *source, int line) {
    return &allocate_image(width, height, source, line)->image;
}

const struct arcade_image *game_clone_image(const struct arcade_image *image, const char *source, int line) {
    image = arcade_checked_image(image, ARCADE_MAX_SPRITE_IMAGE, ARCADE_MAX_SPRITE_IMAGE, source, line);
    struct owned_image *copy = allocate_image(image->width, image->height, source, line);
    memcpy(copy->pixels, image->pixels, (size_t)image->width * image->height);
    return &copy->image;
}

const struct arcade_image *game_sprite_image(unsigned slot, const char *source, int line) {
    if (slot >= MAX_SPRITES || !sprites[slot].alive) {
        SDL_SetError("%s:%d: Arcade sprite image belongs to an expired binding", source, line);
        fail("Read Arcade sprite image");
    }
    struct arcade_sprite *sprite = &sprites[slot];
    for (struct owned_image *item = owned_images; item; item = item->next) {
        if (item->pixels == sprite->pixels) return &item->image;
    }
    // Generated graphics such as text and status bars may still supply a raw bitmap.
    struct owned_image *item = allocate_image(sprite->width, sprite->height, source, line);
    const size_t area = (size_t)sprite->width * sprite->height;
    if (area) memcpy(item->pixels, sprite->pixels, area);
    sprite->pixels = item->pixels;
    return &item->image;
}

static struct owned_image *writable_image(const struct arcade_image *image, const char *source, int line) {
    image = arcade_checked_image(image, ARCADE_MAX_SPRITE_IMAGE, ARCADE_MAX_SPRITE_IMAGE, source, line);
    struct owned_image *item = find_owned_image(image);
    if (!item) {
        SDL_SetError("%s:%d: Clone the read-only Arcade image before changing its pixels", source, line);
        fail("Write Arcade image");
    }
    return item;
}

static unsigned char palette_color(int32_t value, const char *source, int line) {
    if (value < 0 || value > 15) {
        SDL_SetError("%s:%d: Arcade image color must be between 0 and 15", source, line);
        fail("Write Arcade image");
    }
    return (unsigned char)value;
}

static void refresh_image_sprites(const struct owned_image *image) {
    for (unsigned slot = 0; slot < MAX_SPRITES; slot++) {
        const struct arcade_sprite *sprite = &sprites[slot];
        if (sprite->alive && sprite->pixels == image->pixels) {
            game_image(slot, image->image.width, image->image.height, image->pixels);
        }
    }
}

void game_fill_image(const struct arcade_image *image, int32_t color, const char *source, int line) {
    struct owned_image *item = writable_image(image, source, line);
    memset(item->pixels, palette_color(color, source, line), (size_t)image->width * image->height);
    refresh_image_sprites(item);
}

void game_replace_image_color(const struct arcade_image *image, int32_t from, int32_t to,
        const char *source, int line) {
    struct owned_image *item = writable_image(image, source, line);
    const unsigned char old = palette_color(from, source, line);
    const unsigned char replacement = palette_color(to, source, line);
    if (old == replacement) return;
    const size_t area = (size_t)image->width * image->height;
    for (size_t index = 0; index < area; index++) {
        if (item->pixels[index] == old) item->pixels[index] = replacement;
    }
    refresh_image_sprites(item);
}

void game_flip_image(const struct arcade_image *image, bool horizontal, const char *source, int line) {
    struct owned_image *item = writable_image(image, source, line);
    const int rows = horizontal ? image->height : image->height / 2;
    const int columns = horizontal ? image->width / 2 : image->width;
    for (int y = 0; y < rows; y++) {
        const int other_y = horizontal ? y : image->height - 1 - y;
        for (int x = 0; x < columns; x++) {
            const int other_x = horizontal ? image->width - 1 - x : x;
            unsigned char *first = item->pixels + y * image->width + x;
            unsigned char *second = item->pixels + other_y * image->width + other_x;
            const unsigned char color = *first;
            *first = *second;
            *second = color;
        }
    }
    refresh_image_sprites(item);
}

void game_set_image_pixel(const struct arcade_image *image, int32_t x, int32_t y, int32_t color,
        const char *source, int line) {
    struct owned_image *item = writable_image(image, source, line);
    if (x < 0 || y < 0 || x >= image->width || y >= image->height) return;
    item->pixels[y * image->width + x] = palette_color(color, source, line);
    refresh_image_sprites(item);
}

static bool fill_image_region(struct owned_image *item, int32_t x, int32_t y, int32_t width,
        int32_t height, int32_t color, const char *source, int line) {
    if (width <= 0 || height <= 0) return false;
    const struct arcade_image *image = &item->image;
    const int64_t right = (int64_t)x + width;
    const int64_t bottom = (int64_t)y + height;
    const int left = x < 0 ? 0 : x;
    const int top = y < 0 ? 0 : y;
    const int end_x = right > image->width ? image->width : (int)right;
    const int end_y = bottom > image->height ? image->height : (int)bottom;
    if (left >= end_x || top >= end_y) return false;
    const unsigned char ink = palette_color(color, source, line);
    for (int row = top; row < end_y; row++) {
        memset(item->pixels + row * image->width + left, ink, (size_t)(end_x - left));
    }
    return true;
}

void game_fill_image_rect(const struct arcade_image *image, int32_t x, int32_t y, int32_t width,
        int32_t height, int32_t color, const char *source, int line) {
    struct owned_image *item = writable_image(image, source, line);
    if (fill_image_region(item, x, y, width, height, color, source, line)) refresh_image_sprites(item);
}

struct polygon_point { int32_t x, y; };

static void polygon_edge_span(struct polygon_point a, struct polygon_point b, int32_t x,
        int32_t *top, int32_t *bottom) {
    if (a.x > b.x) {
        const struct polygon_point swap = a;
        a = b;
        b = swap;
    }
    if (x < a.x || x > b.x) return;
    const int64_t dx = b.x - a.x;
    const int64_t dy = llabs((int64_t)b.y - a.y);
    const int direction = b.y < a.y ? -1 : 1;
    const int64_t column = x - a.x;
    int64_t first = 0, last = dy;
    // The pinned rasterizer's Bresenham edges advance on a strict midpoint
    // comparison. Invert that comparison for steep edges so clipped columns
    // and offscreen rows can be skipped without changing the boundary pixels.
    if (dx > dy) {
        first = last = (2 * column * dy + dx - 1) / (2 * dx);
    } else if (dx) {
        const int64_t divisor = 2 * dx;
        const int64_t lower = 2 * column * dy - dy + 1;
        const int64_t upper = 2 * (column + 1) * dy - dy;
        first = lower <= 0 ? 0 : (lower + divisor - 1) / divisor;
        last = smaller64(dy, upper / divisor);
    }
    const int32_t start = a.y + direction * (direction > 0 ? first : last);
    const int32_t end = a.y + direction * (direction > 0 ? last : first);
    if (start < *top) *top = start;
    if (end > *bottom) *bottom = end;
}

void game_fill_image_polygon4(const struct arcade_image *image, const int32_t points[8], int32_t color,
        const char *source, int line) {
    struct owned_image *target = writable_image(image, source, line);
    struct polygon_point vertices[4];
    int32_t left = image->width, right = -1;
    for (unsigned index = 0; index < 4; index++) {
        const int32_t x = points[index * 2], y = points[index * 2 + 1];
        if (x < -POSITION_LIMIT || x > POSITION_LIMIT || y < -POSITION_LIMIT || y > POSITION_LIMIT) {
            SDL_SetError("%s:%d: Arcade polygon vertices are outside the guarded coordinate range", source, line);
            fail("Fill Arcade polygon");
        }
        vertices[index] = (struct polygon_point){x, y};
        if (x < left) left = x;
        if (x > right) right = x;
    }
    if (left < 0) left = 0;
    if (right >= image->width) right = image->width - 1;
    bool changed = false;
    for (int32_t x = left; x <= right; x++) {
        int32_t top = image->height, bottom = -1;
        for (unsigned edge = 0; edge < 4; edge++) {
            polygon_edge_span(vertices[edge], vertices[(edge + 1) % 4], x, &top, &bottom);
        }
        changed |= fill_image_region(target, x, top, 1, bottom - top + 1, color, source, line);
    }
    if (changed) refresh_image_sprites(target);
}

void game_draw_image_rect(const struct arcade_image *image, int32_t x, int32_t y, int32_t width,
        int32_t height, int32_t color, const char *source, int line) {
    struct owned_image *item = writable_image(image, source, line);
    if (!width || !height) return;
    // MakeCode's rectangle helper packs and clamps each line endpoint.
    const int x0 = arcade_clamp(-30000, 30000, x);
    const int y0 = arcade_clamp(-30000, 30000, y);
    const int x1 = arcade_clamp(-30000, 30000, game_to_int32((double)x + width - 1));
    const int y1 = arcade_clamp(-30000, 30000, game_to_int32((double)y + height - 1));
    const int left = x0 < x1 ? x0 : x1, right = x0 < x1 ? x1 : x0;
    const int top = y0 < y1 ? y0 : y1, bottom = y0 < y1 ? y1 : y0;
    bool changed = fill_image_region(item, left, top, right - left + 1, 1, color, source, line);
    changed |= fill_image_region(item, left, bottom, right - left + 1, 1, color, source, line);
    changed |= fill_image_region(item, left, top, 1, bottom - top + 1, color, source, line);
    changed |= fill_image_region(item, right, top, 1, bottom - top + 1, color, source, line);
    if (changed) refresh_image_sprites(item);
}

void game_draw_image(const struct arcade_image *image, const struct arcade_image *from,
        int32_t x, int32_t y, bool opaque, const char *source, int line) {
    from = arcade_checked_image(from, ARCADE_MAX_SPRITE_IMAGE, ARCADE_MAX_SPRITE_IMAGE, source, line);
    struct owned_image *target = writable_image(image, source, line);
    const int64_t right = (int64_t)x + from->width, bottom = (int64_t)y + from->height;
    const int left = x < 0 ? 0 : x, top = y < 0 ? 0 : y;
    const int end_x = right < image->width ? (int)right : image->width;
    const int end_y = bottom < image->height ? (int)bottom : image->height;
    if (left >= end_x || top >= end_y) return;

    // The pinned simulator clears the destination before an opaque copy
    // and reads source pixels in row order, including for self-blits.
    if (opaque) {
        for (int row = top; row < end_y; row++) {
            memset(target->pixels + row * image->width + left, 0, (size_t)(end_x - left));
        }
    }
    for (int row = top; row < end_y; row++) {
        const unsigned char *read = from->pixels + ((int64_t)row - y) * from->width + ((int64_t)left - x);
        unsigned char *write = target->pixels + row * image->width + left;
        for (int column = left; column < end_x; column++, read++, write++) {
            if (*read) *write = *read;
        }
    }
    refresh_image_sprites(target);
}

struct blit_axis {
    int32_t start;
    int64_t end, source_start, source_end, step;
};

static struct blit_axis blit_axis(int32_t origin, int32_t size, int32_t bound,
        int32_t from_origin, int32_t from_size, int32_t from_bound) {
    const int64_t ratio = size ? (int64_t)arcade_shift_left(from_size, 16) / size : 0;
    const int32_t step = arcade_signed_bits((uint32_t)ratio);
    const int32_t start = origin < 0 ? 0 : origin;
    const int64_t first = arcade_shift_left(from_origin, 16) + ((int64_t)start - origin) * step;
    const int64_t last = smaller64(from_bound, (int64_t)from_origin + from_size);
    return (struct blit_axis){start, smaller64(bound, (int64_t)origin + size), first < 0 ? 0 : first,
        arcade_shift_left(arcade_signed_bits((uint32_t)last), 16), step};
}

bool game_image_blit(const struct arcade_image *image, const struct arcade_image *from,
        int32_t x, int32_t y, int32_t width, int32_t height,
        int32_t from_x, int32_t from_y, int32_t from_width, int32_t from_height,
        bool transparent, bool check, const char *source, int line) {
    image = arcade_checked_image(image, ARCADE_MAX_SPRITE_IMAGE, ARCADE_MAX_SPRITE_IMAGE, source, line);
    from = arcade_checked_image(from, ARCADE_MAX_SPRITE_IMAGE, ARCADE_MAX_SPRITE_IMAGE, source, line);
    const struct blit_axis x_axis = blit_axis(x, width, image->width, from_x, from_width, from->width);
    const struct blit_axis y_axis = blit_axis(y, height, image->height, from_y, from_height, from->height);
    struct owned_image *target = check ? NULL : writable_image(image, source, line);
    int64_t read_y = y_axis.source_start;
    for (int32_t row = y_axis.start; row < y_axis.end && read_y < y_axis.source_end; row++, read_y += y_axis.step) {
        const int32_t sy = arcade_shift_right(arcade_signed_bits((uint32_t)read_y), 16);
        int64_t read_x = x_axis.source_start;
        for (int32_t col = x_axis.start; col < x_axis.end && read_x < x_axis.source_end; col++, read_x += x_axis.step) {
            const int32_t sx = arcade_shift_right(arcade_signed_bits((uint32_t)read_x), 16);
            const int32_t pixel = arcade_image_pixel(from, sx, sy);
            const size_t index = (size_t)row * image->width + col;
            if (check && pixel) {
                if (image->pixels[index]) {
                    if (target) refresh_image_sprites(target);
                    return true;
                }
                continue;
            }
            // The simulator clears a zero source pixel even while checking for
            // an overlap if the caller chose the opaque path.
            if (!transparent || pixel) {
                if (!target) target = writable_image(image, source, line);
                target->pixels[index] = (uint8_t)pixel;
            }
        }
    }
    if (target) refresh_image_sprites(target);
    return false;
}

static void mark_image(const struct arcade_image *image) {
    struct owned_image *item = find_owned_image(image);
    if (item) item->marked = true;
}

static void mark_image_pixels(const unsigned char *pixels) {
    if (!pixels) return;
    for (struct owned_image *item = owned_images; item; item = item->next) {
        if (item->pixels == pixels) {
            item->marked = true;
            return;
        }
    }
}

static void mark_image_fiber(const struct arcade_fiber *fiber) {
    const unsigned char *locals = fiber->locals;
    if (!locals) return;
    for (size_t index = 0; index < fiber->image_offset_count; index++) {
        const struct arcade_image *const *binding = (const void *)(locals + fiber->image_offsets[index]);
        mark_image(*binding);
    }
}

static void mark_background_images(const struct arcade_scene_background *background) {
    mark_image_pixels(background->backdrop.pixels);
    for (unsigned index = 0; index < background->layer_count; index++) {
        mark_image_pixels(background->layers[index].pixels);
    }
}

static void collect_images(void) {
    if (!owned_images) return;

    for (size_t index = 0; index < global_image_binding_count; index++) mark_image(*global_image_bindings[index]);
    mark_callback_images();
    mark_image(legacy_map_image);
    for (unsigned index = 0; index < 16; index++) mark_image(legacy_tiles[index].original);
    mark_image_fiber(&startup_script);
    mark_image_fiber(&frame_script);
    for (unsigned index = 0; index < MAX_FIBERS; index++) mark_image_fiber(&fibers[index]);

    for (unsigned slot = 0; slot < MAX_SPRITES; slot++) {
        const struct arcade_sprite *sprite = &sprites[slot];
        if (!sprite->alive) continue;
        mark_image_pixels(sprite->pixels);
        if (sprite->text) mark_image(sprite->text->icon);
    }

    mark_background_images(&root_background);
    if (dialog.active) mark_background_images(&dialog.background);
    for (unsigned index = 0; index < dialog_parent_count; index++) mark_background_images(&dialog_parents[index].background);
    mark_image(hud.heart);
    for (unsigned index = 0; index < ARCADE_LEGACY_ANIMATION_LIMIT; index++) {
        const struct action_animation *animation = &action_animations[index];
        for (unsigned frame = 0; frame < animation->count; frame++) mark_image(animation->frames[frame]);
    }

    struct owned_image **link = &owned_images;
    while (*link) {
        struct owned_image *item = *link;
        if (item->marked) {
            item->marked = false;
            link = &item->next;
        } else {
            *link = item->next;
            free(item);
            owned_image_count--;
        }
    }
}
