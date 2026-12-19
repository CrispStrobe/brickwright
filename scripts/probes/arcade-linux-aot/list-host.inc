// SPDX-License-Identifier: BSD-3-Clause

enum {
    MAX_LISTS = 4096, MAX_LIST_ITEMS = 4096,
    MAX_NUMERIC_LIST_ITEMS = 2 * 1024 * 1024,
    MAX_NUMERIC_LIST_BYTES = 64 * 1024 * 1024
};

struct arcade_list {
    struct arcade_list *next;
    void *items;
    enum arcade_list_kind kind;
    size_t length, capacity;
    bool marked;
};

static struct arcade_list *lists;
static size_t list_count, numeric_list_bytes;
static struct arcade_list *const *const *global_lists;
static size_t global_list_count;

static size_t list_item_size(const struct arcade_list *list) {
    if (list->kind == ARCADE_LIST_BYTES) return sizeof(uint8_t);
    return list->kind == ARCADE_LIST_NUMBER ? sizeof(int32_t) : sizeof(struct arcade_list_item);
}

static struct arcade_list_item load_list_item(const struct arcade_list *list, size_t index) {
    if (list->kind == ARCADE_LIST_NUMBER) {
        const int32_t *items = list->items;
        return (struct arcade_list_item){.number = items[index]};
    }
    const struct arcade_list_item *items = list->items;
    return items[index];
}

static void store_list_item(struct arcade_list *list, size_t index, struct arcade_list_item value) {
    if (list->kind == ARCADE_LIST_NUMBER) {
        int32_t *items = list->items;
        items[index] = value.number;
    } else {
        struct arcade_list_item *items = list->items;
        items[index] = value;
    }
}

static void reserve_list_items(struct arcade_list *list, size_t needed, const char *source, int line) {
    if (needed <= list->capacity) return;
    const bool numeric = list->kind == ARCADE_LIST_NUMBER;
    size_t limit = numeric ? MAX_NUMERIC_LIST_ITEMS : MAX_LIST_ITEMS;
    if (needed > limit) {
        SDL_SetError("%s:%d: Arcade list exceeds %zu entries", source, line, limit);
        fail("Grow Arcade list");
    }
    const size_t width = list_item_size(list);
    if (numeric) {
        const size_t available = list->capacity + (MAX_NUMERIC_LIST_BYTES - numeric_list_bytes) / width;
        if (needed > available) {
            SDL_SetError("%s:%d: Arcade numeric lists exceed %u bytes", source, line, MAX_NUMERIC_LIST_BYTES);
            fail("Grow Arcade list");
        }
        if (limit > available) limit = available;
    }
    const size_t doubled = list->capacity ? list->capacity * 2 : 4;
    const size_t grown = needed > doubled ? needed : doubled;
    const size_t capacity = grown < limit ? grown : limit;
    void *items = realloc(list->items, capacity * width);
    if (!items) fail("Grow Arcade list");
    if (numeric) numeric_list_bytes += (capacity - list->capacity) * width;
    list->items = items;
    list->capacity = capacity;
}

struct arcade_list *game_create_list(enum arcade_list_kind kind, size_t count, const void *items,
        const char *source, int line) {
    if (list_count >= MAX_LISTS) {
        SDL_SetError("%s:%d: Arcade list limit reached before the next frame boundary", source, line);
        fail("Create Arcade list");
    }
    struct arcade_list *list = calloc(1, sizeof(*list));
    if (!list) fail("Create Arcade list");
    list->kind = kind;
    reserve_list_items(list, count, source, line);
    if (count) {
        const size_t bytes = count * list_item_size(list);
        if (kind == ARCADE_LIST_BYTES) memset(list->items, 0, bytes);
        else memcpy(list->items, items, bytes);
    }
    list->length = count;
    list->next = lists;
    lists = list;
    list_count++;
    return list;
}

struct arcade_list *game_create_buffer(int32_t length, const char *source, int line) {
    if (length < 0 || length > MAX_LIST_ITEMS) {
        SDL_SetError("%s:%d: Arcade Buffer length must be from 0 to %d", source, line, MAX_LIST_ITEMS);
        fail("Create Arcade Buffer");
    }
    return game_create_list(ARCADE_LIST_BYTES, (size_t)length, NULL, source, line);
}

int32_t game_buffer_get(const struct arcade_list *buffer, int32_t index) {
    if (index < 0 || (size_t)index >= buffer->length) return 0;
    return ((const uint8_t *)buffer->items)[index];
}

void game_buffer_set(struct arcade_list *buffer, int32_t index, int32_t value) {
    if (index < 0 || (size_t)index >= buffer->length) return;
    ((uint8_t *)buffer->items)[index] = (uint8_t)value;
}

static size_t image_rows_length(const struct arcade_image *image, int32_t column, const struct arcade_list *buffer) {
    if (column < 0 || column >= image->width || !image->height) return 0;
    const size_t remaining = (size_t)(image->width - column) * image->height;
    return buffer->length < remaining ? buffer->length : remaining;
}

void game_image_get_rows(const struct arcade_image *image, int32_t column, struct arcade_list *buffer,
        const char *source, int line) {
    image = arcade_checked_image(image, ARCADE_MAX_SPRITE_IMAGE, ARCADE_MAX_SPRITE_IMAGE, source, line);
    const size_t count = image_rows_length(image, column, buffer);
    uint8_t *bytes = buffer->items;
    for (size_t index = 0; index < count; index++) {
        const size_t pixel = (index % image->height) * image->width + column + index / image->height;
        bytes[index] = image->pixels[pixel];
    }
}

void game_image_set_rows(const struct arcade_image *image, int32_t column, const struct arcade_list *buffer,
        const char *source, int line) {
    struct owned_image *target = writable_image(image, source, line);
    const size_t count = image_rows_length(image, column, buffer);
    const uint8_t *bytes = buffer->items;
    for (size_t index = 0; index < count; index++) {
        const size_t pixel = (index % image->height) * image->width + column + index / image->height;
        target->pixels[pixel] = palette_color(bytes[index], source, line);
    }
    if (count) refresh_image_sprites(target);
}

static struct arcade_list *snapshot_kind_set(const struct scene_kinds *scene, int32_t kind, const char *source, int line) {
    struct arcade_list_item items[MAX_SPRITES];
    if (kind < 0) return game_create_list(ARCADE_LIST_SPRITE, 0, NULL, source, line);
    size_t count = 0;
    for (unsigned index = 0; index < scene->count; index++) {
        const struct kind_membership member = scene->entries[index];
        if (in_kind_set(member, kind)) items[count++] = (struct arcade_list_item){.sprite = game_capture_sprite(member.slot)};
    }
    return game_create_list(ARCADE_LIST_SPRITE, count, items, source, line);
}

struct arcade_list *game_sprites_of_kind(int32_t kind, const char *source, int line) {
    return snapshot_kind_set(&sprite_kinds[current_dialog_depth()], kind, source, line);
}

struct arcade_list *game_snapshot_sprite_kind(struct arcade_scene_kind_index index, int32_t kind,
                                              const char *source, int line) {
    if (!game_has_sprite_kind(index, kind)) {
        SDL_SetError("%s:%d: Arcade sprite kind has no set in this scene.", source, line);
        fail("Read Arcade sprite set");
    }
    return snapshot_kind_set(&sprite_kinds[index.depth], kind, source, line);
}

int32_t game_list_length(const struct arcade_list *list) {
    return list ? (int32_t)list->length : 0;
}

int32_t game_list_number_index_of(const struct arcade_list *list, int32_t number, int32_t from,
                                  const char *source, int line) {
    if (!list) {
        SDL_SetError("%s:%d: Cannot search an uninitialized Arcade list", source, line);
        fail("Search Arcade list");
        return -1;
    }
    const int32_t *items = list->items;
    const int64_t start = from < 0 ? (int64_t)list->length + from : from;
    for (size_t index = start < 0 ? 0 : (size_t)start; index < list->length; ++index) {
        if (items[index] == number) return (int32_t)index;
    }
    return -1;
}

static void require_list_index(const struct arcade_list *list, int32_t index, const char *source, int line) {
    if (!list || index < 0 || (size_t)index >= list->length) {
        SDL_SetError("%s:%d: Arcade list index %d is out of bounds", source, line, index);
        fail("Access Arcade list");
    }
}

struct arcade_list_item game_list_get(const struct arcade_list *list, int32_t index, const char *source, int line) {
    require_list_index(list, index, source, line);
    return load_list_item(list, (size_t)index);
}

const struct arcade_image *game_list_image_at(const struct arcade_list *list, int32_t index,
        const char *source, int line) {
    // An initialized array returns undefined for a missing image. A missing
    // array is still an invalid receiver.
    if (!list) require_list_index(list, index, source, line);
    return index >= 0 && (size_t)index < list->length ? load_list_item(list, (size_t)index).image : NULL;
}

struct arcade_list_item game_list_pick_random(const struct arcade_list *list, bool allow_empty,
        const char *source, int line) {
    if (allow_empty && list && !list->length) {
        // The pinned array helper evaluates randomRange(0, length - 1) before indexing.
        (void)game_randint(0, -1);
        return (struct arcade_list_item){0};
    }
    require_list_index(list, 0, source, line);
    return load_list_item(list, (size_t)game_randint(0, (int32_t)list->length - 1));
}

void game_list_set(struct arcade_list *list, int32_t index, struct arcade_list_item value,
        const char *source, int line) {
    require_list_index(list, index, source, line);
    store_list_item(list, (size_t)index, value);
}

void game_list_push(struct arcade_list *list, struct arcade_list_item value,
        const char *source, int line) {
    if (!list) {
        SDL_SetError("%s:%d: Cannot append to an uninitialized Arcade list", source, line);
        fail("Update Arcade list");
    }
    reserve_list_items(list, list->length + 1, source, line);
    store_list_item(list, list->length++, value);
}

struct arcade_list_item game_list_shift(struct arcade_list *list, bool allow_empty, const char *source, int line) {
    if (allow_empty && list && !list->length) return (struct arcade_list_item){0};
    require_list_index(list, 0, source, line);
    const struct arcade_list_item first = load_list_item(list, 0);
    const size_t width = list_item_size(list);
    unsigned char *items = list->items;
    list->length--;
    memmove(items, items + width, list->length * width);
    return first;
}

void game_track_lists(struct arcade_list *const *const *bindings, size_t count) {
    global_lists = bindings;
    global_list_count = count;
}

static bool list_keeps_sprite(struct arcade_sprite_ref ref) {
    for (const struct arcade_list *list = lists; list; list = list->next) {
        if (list->kind != ARCADE_LIST_SPRITE) continue;
        const struct arcade_list_item *items = list->items;
        for (size_t index = 0; index < list->length; index++) {
            if (same_sprite(items[index].sprite, ref)) return true;
        }
    }
    return false;
}

static void mark_list(struct arcade_list *list) {
    if (!list || list->marked) return;
    list->marked = true;
    if (list->kind != ARCADE_LIST_ROWS) return;
    const struct arcade_list_item *items = list->items;
    for (size_t index = 0; index < list->length; index++) mark_list(items[index].list);
}

static void mark_lists(const void *storage, const size_t *offsets, size_t count) {
    const unsigned char *locals = storage;
    for (size_t index = 0; index < count; index++) {
        struct arcade_list *const *binding = (const void *)(locals + offsets[index]);
        mark_list(*binding);
    }
}

static void mark_fiber_lists(const struct arcade_fiber *fiber) {
    mark_lists(fiber->locals, fiber->list_offsets, fiber->list_offset_count);
}

static void release_list(struct arcade_list **link) {
    struct arcade_list *list = *link;
    *link = list->next;
    if (list->kind == ARCADE_LIST_NUMBER) numeric_list_bytes -= list->capacity * sizeof(int32_t);
    free(list->items);
    free(list);
    list_count--;
}

static void collect_lists(void) {
    if (!lists) return;
    for (size_t index = 0; index < global_list_count; index++) {
        mark_list(*global_lists[index]);
    }
    for (const struct arcade_callback_context *context = callback_contexts; context; context = context->next) {
        mark_lists(context->locals, context->roots->list_offsets, context->roots->list_count);
    }
    for (unsigned slot = 0; slot < MAX_SPRITES; slot++) {
        if (!sprites[slot].alive) continue;
        for (unsigned depth = 0; depth <= MAX_DIALOG_DEPTH; depth++) {
            struct arcade_list *frames = sprites[slot].animations[depth].list;
            mark_list(frames);
        }
    }
    mark_fiber_lists(&startup_script);
    mark_fiber_lists(&frame_script);
    for (unsigned index = 0; index < MAX_FIBERS; index++) mark_fiber_lists(&fibers[index]);

    for (struct arcade_list **link = &lists; *link;) {
        struct arcade_list *list = *link;
        if (list->marked) {
            if (list->kind == ARCADE_LIST_IMAGE) {
                const struct arcade_list_item *items = list->items;
                for (size_t index = 0; index < list->length; index++) mark_image(items[index].image);
            }
            list->marked = false;
            link = &list->next;
        } else {
            release_list(link);
        }
    }
}
