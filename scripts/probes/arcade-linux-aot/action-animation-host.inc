// SPDX-License-Identifier: BSD-3-Clause

static struct action_animation {
    const struct arcade_image *frames[ARCADE_LEGACY_FRAME_LIMIT];
    struct arcade_sprite_ref attached[MAX_SPRITES];
    uint64_t last_time;
    int32_t action, interval;
    int index;
    unsigned count, attached_count, depth;
    bool created, registered;
} action_animations[ARCADE_LEGACY_ANIMATION_LIMIT];

static uint64_t legacy_animation_registration[MAX_DIALOG_DEPTH + 1];

static struct action_animation *action_animation(unsigned id, const char *source, int line) {
    if (id >= ARCADE_LEGACY_ANIMATION_LIMIT || !action_animations[id].created) {
        SDL_SetError("%s:%d: Arcade action animation has not been created", source, line);
        fail("Read Arcade action animation");
    }
    return &action_animations[id];
}

void game_create_action_animation(unsigned id, int32_t action, int32_t interval) {
    if (id >= ARCADE_LEGACY_ANIMATION_LIMIT || action_animations[id].created) {
        SDL_SetError("Arcade action animation slot is invalid or already used");
        fail("Create Arcade action animation");
    }
    const unsigned depth = current_dialog_depth();
    action_animations[id] = (struct action_animation){
        .created = true, .registered = true, .depth = depth, .index = -1,
        .action = action, .interval = interval, .last_time = clock_millis
    };
    if (!legacy_animation_registration[depth]) legacy_animation_registration[depth] = ++animation_order;
}

void game_add_action_frame(unsigned id, const struct arcade_image *frame, const char *source, int line) {
    struct action_animation *animation = action_animation(id, source, line);
    // The legacy API writes at the next index, including when that index
    // already exists because the animation has advanced since configuration.
    const int next = animation->index + 1;
    if (next >= ARCADE_LEGACY_FRAME_LIMIT) {
        SDL_SetError("%s:%d: Arcade action animation exceeds %u frames", source, line, ARCADE_LEGACY_FRAME_LIMIT);
        fail("Add Arcade action frame");
    }
    animation->index = next;
    animation->frames[next] = frame;
    if ((unsigned)next == animation->count) animation->count++;
}

static void prune_action_sprites(struct action_animation *animation) {
    unsigned retained = 0;
    for (unsigned index = 0; index < animation->attached_count; index++) {
        const struct arcade_sprite_ref ref = animation->attached[index];
        if (live_sprite_ref(ref) && !sprites[ref.slot].destroyed) animation->attached[retained++] = ref;
    }
    animation->attached_count = retained;
}

void game_attach_action_animation(struct arcade_sprite_ref sprite, unsigned id, const char *source, int line) {
    struct action_animation *animation = action_animation(id, source, line);
    if (!sprite.generation) game_resolve_sprite(sprite, source, line);
    if (!live_sprite_ref(sprite) || sprites[sprite.slot].destroyed) return;
    prune_action_sprites(animation);
    for (unsigned index = 0; index < animation->attached_count; index++) {
        if (same_sprite(animation->attached[index], sprite)) return;
    }
    animation->attached[animation->attached_count++] = sprite;
}

void game_set_sprite_action(struct arcade_sprite_ref sprite, int32_t action, const char *source, int line) {
    if (!sprite.generation) game_resolve_sprite(sprite, source, line);
    if (live_sprite_ref(sprite)) {
        sprites[sprite.slot].action = action;
        sprites[sprite.slot].has_action = true;
    }
}

void game_set_action_interval(unsigned id, int32_t interval, const char *source, int line) {
    action_animation(id, source, line)->interval = interval;
}

int32_t game_action_animation_value(unsigned id, bool interval, const char *source, int line) {
    const struct action_animation *animation = action_animation(id, source, line);
    return interval ? animation->interval : animation->action;
}

const struct arcade_image *game_action_animation_frame(unsigned id, const char *source, int line) {
    const struct action_animation *animation = action_animation(id, source, line);
    return animation->index < 0 ? NULL : animation->frames[animation->index];
}

static void update_action_animations(unsigned depth) {
    for (unsigned id = 0; id < ARCADE_LEGACY_ANIMATION_LIMIT; id++) {
        struct action_animation *animation = &action_animations[id];
        if (!animation->registered || animation->depth != depth) continue;
        if (animation->count &&
                (animation->interval <= 0 || clock_millis - animation->last_time >= (uint64_t)animation->interval)) {
            animation->index = (animation->index + 1) % (int)animation->count;
            animation->last_time = clock_millis;
        }
        prune_action_sprites(animation);
        const struct arcade_image *frame = animation->index < 0 ? NULL : animation->frames[animation->index];
        if (!frame) continue;
        for (unsigned index = 0; index < animation->attached_count; index++) {
            const unsigned slot = animation->attached[index].slot;
            const struct arcade_sprite *sprite = &sprites[slot];
            if (sprite->has_action && sprite->action == animation->action && sprite->pixels != frame->pixels) {
                game_image(slot, frame->width, frame->height, frame->pixels);
            }
        }
    }
}

static void release_action_animation_scene(unsigned depth) {
    for (unsigned id = 0; id < ARCADE_LEGACY_ANIMATION_LIMIT; id++) {
        if (action_animations[id].registered && action_animations[id].depth == depth) {
            action_animations[id].registered = false;
        }
    }
    legacy_animation_registration[depth] = 0;
}
