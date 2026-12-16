// SPDX-License-Identifier: BSD-3-Clause

static void move_along_path(unsigned slot, double x, double y);

static struct path_point sprite_path_point(unsigned slot) {
    return (struct path_point){sprites[slot].x_fp / (double)SUBPIXELS, sprites[slot].y_fp / (double)SUBPIXELS};
}

void game_start_movement_animation(unsigned slot, const struct arcade_path_node *path,
        unsigned count, double duration, bool loop) {
    const double interval = count ? duration / count : 0;
    if (!isfinite(interval) || interval <= 0) {
        SDL_SetError("Arcade movement animation needs a nonempty path and a positive finite duration");
        fail("Start Arcade movement animation");
    }
    sprites[slot].movements[current_dialog_depth()] = (struct movement_animation){
        .path = path, .count = count, .interval = interval, .loop = loop,
        .origin = sprite_path_point(slot), .order = ++animation_order
    };
}

void game_start_ref_movement_animation(struct arcade_sprite_ref ref, const struct arcade_path_node *path,
        unsigned count, double duration, bool loop, const char *source, int line) {
    if (!ref.generation) game_resolve_sprite(ref, source, line);
    if (live_sprite_ref(ref)) game_start_movement_animation(ref.slot, path, count, duration, loop);
}

void game_stop_movement_animation(unsigned slot) {
    sprites[slot].movements[current_dialog_depth()].path = NULL;
}

void game_stop_ref_movement_animation(struct arcade_sprite_ref ref, const char *source, int line) {
    if (!ref.generation) game_resolve_sprite(ref, source, line);
    if (live_sprite_ref(ref)) game_stop_movement_animation(ref.slot);
}

static double path_round(double value) {
    const double lower = floor(value);
    return lower + (value - lower >= 0.5);
}

static struct path_point path_control(const double *args, struct path_point base) {
    return (struct path_point){base.x + args[0], base.y + args[1]};
}

static struct path_point reflected_control(const struct movement_animation *animation) {
    const struct path_point last = animation->last, control = animation->control;
    return (struct path_point){last.x + last.x - control.x, last.y + last.y - control.y};
}

static struct path_point curve_point(struct path_point from, struct path_point first,
        struct path_point second, struct path_point to, bool cubic, double progress) {
    const double remaining = 1 - progress;
    if (cubic) {
        const double a = remaining * remaining * remaining, b = 3 * remaining * remaining * progress;
        const double c = 3 * remaining * progress * progress, d = progress * progress * progress;
        return (struct path_point){path_round(a * from.x + b * first.x + c * second.x + d * to.x),
            path_round(a * from.y + b * first.y + c * second.y + d * to.y)};
    }
    const double a = remaining * remaining, b = 2 * remaining * progress, c = progress * progress;
    return (struct path_point){path_round(a * from.x + b * first.x + c * to.x),
        path_round(a * from.y + b * first.y + c * to.y)};
}

static void apply_path_node(unsigned slot, struct movement_animation *animation, double time) {
    const struct arcade_path_node *node = &animation->path[animation->index];
    const struct path_point from = animation->last;
    const struct path_point base = node->relative ? from : (struct path_point){0};
    struct path_point target = from, first = {0}, second = {0};
    const double interval = animation->interval;
    const bool complete = time == interval;
    switch (node->command) {
    case 'A':
        // Pinned MakeCode keeps the arc's time slot and does not move the sprite.
        return;
    case 'M':
        if (complete) {
            target = path_control(node->args, base);
            move_along_path(slot, target.x, target.y);
        }
        return;
    case 'L':
        target = path_control(node->args, base);
        break;
    case 'H':
        target.x = base.x + node->args[0];
        break;
    case 'V':
        target.y = base.y + node->args[0];
        break;
    case 'Z':
        target = animation->start;
        break;
    case 'Q':
        first = animation->control = path_control(node->args, base);
        target = path_control(node->args + 2, base);
        break;
    case 'T':
        first = reflected_control(animation);
        if (complete) animation->control = first;
        target = path_control(node->args, base);
        break;
    case 'C':
        first = path_control(node->args, base);
        second = animation->control = path_control(node->args + 2, base);
        target = path_control(node->args + 4, base);
        break;
    case 'S':
        first = reflected_control(animation);
        second = path_control(node->args, base);
        if (complete) animation->control = second;
        target = path_control(node->args + 2, base);
        break;
    }
    const bool cubic = node->command == 'C' || node->command == 'S';
    if (cubic || node->command == 'Q' || node->command == 'T') {
        target = curve_point(from, first, second, target, cubic, time / interval);
    } else {
        target.x = from.x + path_round(((target.x - from.x) / interval) * time);
        target.y = from.y + path_round(((target.y - from.y) / interval) * time);
    }
    move_along_path(slot, target.x, target.y);
}

static void update_movement_animation(unsigned slot, struct movement_animation *animation,
        uint64_t delta, unsigned depth) {
    if (animation->phase == PATH_IDLE) {
        if (!animation->initialized) {
            animation->start = animation->last = sprite_path_point(slot);
            animation->initialized = true;
        }
        animation->elapsed += delta;
        animation->phase = PATH_ADVANCE;
    }
    const uint64_t order = animation->order;
    const double index = floor(animation->elapsed / animation->interval);
    const unsigned next = index < animation->count ? (unsigned)index : animation->count;
    // A tile handler can suspend after any position write. Resume with
    // the post-write work and keep this frame's path time.
    while (sprites[slot].alive && animation->path && animation->order == order && !hud.game_over) {
        switch (animation->phase) {
        case PATH_ADVANCE:
            if (animation->index < next) {
                animation->phase = PATH_FINISH_NODE;
                apply_path_node(slot, animation, animation->interval);
            } else if (animation->index < animation->count) {
                animation->phase = PATH_FINISH_FRAME;
                apply_path_node(slot, animation, fmod((double)animation->elapsed, animation->interval));
            } else if (animation->loop) {
                animation->elapsed = 0;
                animation->index = 0;
                animation->initialized = false;
                animation->control = (struct path_point){0};
                animation->phase = PATH_RESET_Y;
                game_write_coordinate(slot, ARCADE_COORD_X, animation->origin.x, 0);
            } else {
                animation->path = NULL;
            }
            break;
        case PATH_FINISH_NODE:
            animation->last = sprite_path_point(slot);
            animation->index++;
            animation->phase = PATH_ADVANCE;
            break;
        case PATH_RESET_Y:
            animation->phase = PATH_FINISH_FRAME;
            game_write_coordinate(slot, ARCADE_COORD_Y, animation->origin.y, 0);
            break;
        case PATH_FINISH_FRAME:
            animation->phase = PATH_IDLE;
            return;
        case PATH_IDLE:
            return;
        }
        if (!depth && tile_chain->suspended) return;
    }
}
