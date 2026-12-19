// SPDX-License-Identifier: BSD-3-Clause

enum { MAX_LISTS = 4096, MAX_LIST_ITEMS = 4096 };

struct arcade_list {
    struct arcade_list *next;
    struct arcade_list_item *items;
    size_t length, capacity;
    bool marked;
};

static struct arcade_list *lists;
static size_t list_count;
static struct arcade_list *const *const *global_lists;
static size_t global_list_count;

static void reserve_list_items(struct arcade_list *list, size_t needed, const char *source, int line) {
    if (needed <= list->capacity) return;
    if (needed > MAX_LIST_ITEMS) {
        SDL_SetError("%s:%d: Arcade list exceeds %u entries", source, line, MAX_LIST_ITEMS);
        fail("Grow Arcade list");
    }
    const size_t doubled = list->capacity ? list->capacity * 2 : 4;
    const size_t grown = needed > doubled ? needed : doubled;
    const size_t capacity = grown < MAX_LIST_ITEMS ? grown : MAX_LIST_ITEMS;
    struct arcade_list_item *items = realloc(list->items, capacity * sizeof(*items));
    if (!items) fail("Grow Arcade list");
    list->items = items;
    list->capacity = capacity;
}

struct arcade_list *game_create_list(size_t count, const struct arcade_list_item *items,
        const char *source, int line) {
    if (list_count >= MAX_LISTS) {
        SDL_SetError("%s:%d: Arcade list limit reached before the next frame boundary", source, line);
        fail("Create Arcade list");
    }
    struct arcade_list *list = calloc(1, sizeof(*list));
    if (!list) fail("Create Arcade list");
    reserve_list_items(list, count, source, line);
    if (count) memcpy(list->items, items, count * sizeof(*items));
    list->length = count;
    list->next = lists;
    lists = list;
    list_count++;
    return list;
}

struct arcade_list *game_sprites_of_kind(int32_t kind, const char *source, int line) {
    struct arcade_list_item items[MAX_SPRITES];
    if (kind < 0) return game_create_list(0, NULL, source, line);
    size_t count = 0;
    const struct scene_kinds *scene = &sprite_kinds[current_dialog_depth()];
    for (unsigned index = 0; index < scene->count; index++) {
        const struct kind_membership member = scene->entries[index];
        if (in_kind_set(member, kind)) items[count++] = (struct arcade_list_item){.sprite = game_capture_sprite(member.slot)};
    }
    return game_create_list(count, items, source, line);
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
    const int64_t start = from < 0 ? (int64_t)list->length + from : from;
    for (size_t index = start < 0 ? 0 : (size_t)start; index < list->length; ++index) {
        if (list->items[index].number == number) return (int32_t)index;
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
    return list->items[index];
}

const struct arcade_image *game_list_image_at(const struct arcade_list *list, int32_t index,
        const char *source, int line) {
    // An initialized array returns undefined for a missing image. A missing
    // array is still an invalid receiver.
    if (!list) require_list_index(list, index, source, line);
    return index >= 0 && (size_t)index < list->length ? list->items[index].image : NULL;
}

struct arcade_list_item game_list_pick_random(const struct arcade_list *list, bool allow_empty,
        const char *source, int line) {
    if (allow_empty && list && !list->length) {
        // The pinned array helper evaluates randomRange(0, length - 1) before indexing.
        (void)game_randint(0, -1);
        return (struct arcade_list_item){0};
    }
    require_list_index(list, 0, source, line);
    return list->items[game_randint(0, (int32_t)list->length - 1)];
}

void game_list_set(struct arcade_list *list, int32_t index, struct arcade_list_item value,
        const char *source, int line) {
    require_list_index(list, index, source, line);
    list->items[index] = value;
}

void game_list_push(struct arcade_list *list, struct arcade_list_item value,
        const char *source, int line) {
    if (!list) {
        SDL_SetError("%s:%d: Cannot append to an uninitialized Arcade list", source, line);
        fail("Update Arcade list");
    }
    reserve_list_items(list, list->length + 1, source, line);
    list->items[list->length++] = value;
}

struct arcade_list_item game_list_shift(struct arcade_list *list, bool allow_empty, const char *source, int line) {
    if (allow_empty && list && !list->length) return (struct arcade_list_item){0};
    require_list_index(list, 0, source, line);
    const struct arcade_list_item first = list->items[0];
    list->length--;
    memmove(list->items, list->items + 1, list->length * sizeof(*list->items));
    return first;
}

void game_track_lists(struct arcade_list *const *const *bindings, size_t count) {
    global_lists = bindings;
    global_list_count = count;
}

static bool list_keeps_sprite(struct arcade_sprite_ref ref) {
    for (const struct arcade_list *list = lists; list; list = list->next) {
        for (size_t index = 0; index < list->length; index++) {
            if (same_sprite(list->items[index].sprite, ref)) return true;
        }
    }
    return false;
}

static void mark_list(struct arcade_list *list) {
    if (!list || list->marked) return;
    list->marked = true;
    // A numeric table keeps its referenced rows alive.
    for (size_t index = 0; index < list->length; index++) mark_list(list->items[index].list);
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
            for (size_t index = 0; index < list->length; index++) mark_image(list->items[index].image);
            list->marked = false;
            link = &list->next;
        } else {
            release_list(link);
        }
    }
}
