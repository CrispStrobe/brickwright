// SPDX-License-Identifier: MIT
// Copyright (c) Microsoft Corporation
// Port of the pinned MakeCode Arcade particle factories.
// See overlay/scratch-vm/src/extensions/crispstrobe/arcade/particles-pxt.js.
enum { MAX_EFFECT_SOURCES = 50, MAX_EFFECT_PARTICLES = 32768 };
struct effect_definition {
    int attached_rate, screen_rate, lifespan, ax, ay, z;
};
static const struct effect_definition effect_definitions[] = {
    [ARCADE_EFFECT_NONE] = {0, 0, 0, 0, 0, 0},
    [ARCADE_EFFECT_SPRAY] = {20, 0, 2000, 0, 0, 0},
    [ARCADE_EFFECT_TRAIL] = {20, 0, 4000, 0, 0, 0},
    [ARCADE_EFFECT_FOUNTAIN] = {20, 0, 3000, 0, 40, 0},
    [ARCADE_EFFECT_FIRE] = {50, 0, 5000, 0, -20, 20},
    [ARCADE_EFFECT_WARM_RADIAL] = {30, 0, 2500, 0, 0, 0},
    [ARCADE_EFFECT_COOL_RADIAL] = {30, 0, 2000, 0, 0, 0},
    [ARCADE_EFFECT_HALO] = {70, 0, 3000, 0, 0, 0},
    [ARCADE_EFFECT_ASHES] = {60, 0, 2000, 0, 500, 0},
    [ARCADE_EFFECT_DISINTEGRATE] = {60, 0, 1250, 0, 750, 0},
    [ARCADE_EFFECT_RINGS] = {5, 0, 1000, 0, 0, 0},
    [ARCADE_EFFECT_CONFETTI] = {10, 40, 4000, 0, 0, 0},
    [ARCADE_EFFECT_HEARTS] = {5, 20, 2000, 0, 0, 0},
    [ARCADE_EFFECT_SMILES] = {5, 25, 1500, 0, 0, 0},
    [ARCADE_EFFECT_BLIZZARD] = {15, 50, 3000, -300, -100, 0},
    [ARCADE_EFFECT_STARS] = {2, 5, 5000, 0, 0, 0},
    [ARCADE_EFFECT_BUBBLES] = {15, 40, 5000, 0, 0, 0},
    [ARCADE_EFFECT_CLOUDS] = {0, 0, 5000, 0, 0, -2}
};
struct effect_particle {
    struct effect_particle *next;
    int64_t x, y;
    int vx, vy, lifespan;
    unsigned ink, shape;
};
struct effect_source {
    struct effect_particle *particles;
    uint64_t generation, anchor_generation;
    int64_t timer, lifespan, x_fp, y_fp;
    unsigned slot, angle, colors[16];
    int x, y, width, height, vx, period;
    uint16_t random, motion_random;
    enum arcade_effect kind;
    bool enabled, ended, timed, relative, screen, anchor_destroyed;
};
static struct effect_source effect_sources[MAX_EFFECT_SOURCES];
static uint16_t effect_seed, spray_random, dissolve_random;
static unsigned effect_particles;
static bool effect_clock_started;
static uint64_t last_effect_update, next_effect_prune;

static unsigned effect_random(uint16_t *state) {
    *state = (*state >> 1) ^ (-(*state & 1) & 0xb400);
    return *state;
}

static int effect_range(uint16_t *state, int min, int max) {
    return max > min ? min + (int)(effect_random(state) % (unsigned)(max - min + 1)) : min;
}

static bool effect_chance(uint16_t *state, int percent) {
    return effect_range(state, 0, 100) < percent;
}

static void clear_effect_source(struct effect_source *source) {
    while (source->particles) {
        struct effect_particle *particle = source->particles;
        source->particles = particle->next;
        free(particle);
        effect_particles--;
    }
}

static void end_effect_source(struct effect_source *source) {
    source->enabled = false;
    source->timer = 0;
    source->ended = true;
}

static bool earlier_effect(const struct effect_source *a, const struct effect_source *b) {
    if (a->screen != b->screen) return !a->screen;
    return a->generation < b->generation;
}

static void refresh_effect_anchor(struct effect_source *source) {
    if (source->screen) {
        source->x = (show_finish ? 0 : (int)camera.x) + WIDTH / 2;
        source->y = (show_finish ? 0 : (int)camera.y) + HEIGHT / 2;
        source->x_fp = source->x * (int64_t)SUBPIXELS;
        source->y_fp = source->y * (int64_t)SUBPIXELS;
        return;
    }
    const struct arcade_sprite *sprite = &sprites[source->slot];
    if (sprite->generation != source->anchor_generation || !sprite->alive) {
        source->anchor_destroyed = true;
        return;
    }
    source->x_fp = sprite->x_fp;
    source->y_fp = sprite->y_fp;
    source->width = sprite->width;
    source->height = sprite->height;
    source->x = (int)floor_divide(sprite->x_fp, SUBPIXELS);
    source->y = (int)floor_divide(sprite->y_fp, SUBPIXELS);
    source->vx = (int)floor_divide(sprite->vx_fp, SUBPIXELS);
    source->anchor_destroyed = sprite->destroying;
}

static unsigned char *copy_effect_image(const struct arcade_sprite *sprite) {
    size_t size = (size_t)sprite->width * (size_t)sprite->height;
    unsigned char *pixels = malloc(size);
    if (!pixels) { fputs("Unable to copy Arcade effect image.\n", stderr); exit(EXIT_FAILURE); }
    return memcpy(pixels, sprite->pixels, size);
}

static void apply_effect_image(unsigned slot, unsigned char *pixels) {
    struct arcade_sprite *sprite = &sprites[slot];
    game_image(slot, sprite->width, sprite->height, pixels);
    free(sprite->effect_image);
    sprite->effect_image = pixels;
}

void game_start_effect(enum arcade_effect kind, unsigned slot, int32_t duration, int32_t rate, bool screen) {
    if (kind == ARCADE_EFFECT_NONE || (!screen && (slot >= MAX_SPRITES || !sprites[slot].alive))) return;
    if (!effect_clock_started) {
        effect_clock_started = true;
        last_effect_update = clock_millis;
        next_effect_prune = scene_millis;
    }
    const struct effect_definition *definition = &effect_definitions[kind];
    struct effect_source *available = NULL, *oldest = NULL;
    for (unsigned index = 0; index < MAX_EFFECT_SOURCES; index++) {
        struct effect_source *source = &effect_sources[index];
        if (!source->generation || (source->ended && !source->particles)) {
            available = source;
            continue;
        }
        if (screen && source->screen && source->kind == kind && !source->ended) {
            if (source->enabled) {
                if (duration) {
                    source->timed = true;
                    source->lifespan = duration;
                }
                return;
            }
            end_effect_source(source);
        }
        if (!oldest || earlier_effect(source, oldest)) oldest = source;
    }
    if (!available) available = oldest;
    clear_effect_source(available);
    const int32_t frequency = screen ? definition->screen_rate : definition->attached_rate;
    // Cloud rates are fractional in the pinned API (0.5 or 1.5 per second).
    const int period = rate > 0 ? 999 / rate + 1 : frequency ? 999 / frequency + 1 : screen ? 667 : 2000;
    *available = (struct effect_source){
        .generation = ++sprite_generation, .anchor_generation = screen ? 0 : sprites[slot].generation,
        .lifespan = duration < 0 && !screen ? definition->lifespan : duration, .slot = slot,
        .width = screen ? WIDTH : 0, .height = screen ? HEIGHT : 0,
        .period = period, .random = kind == ARCADE_EFFECT_FOUNTAIN ? 1234 : effect_seed,
        .motion_random = effect_seed, .kind = kind, .enabled = true, .screen = screen,
        .timed = duration != 0, .relative = !screen && (sprites[slot].flags & ARCADE_RELATIVE_TO_CAMERA)
    };
    refresh_effect_anchor(available);
    if (kind == ARCADE_EFFECT_ASHES || kind == ARCADE_EFFECT_DISINTEGRATE) {
        const bool remove = kind == ARCADE_EFFECT_DISINTEGRATE;
        unsigned char *pixels = copy_effect_image(&sprites[slot]);
        for (int x = 0; x < available->width; x++) {
            for (int y = 0; y < available->height; y++) {
                const int index = y * available->width + x;
                if (pixels[index] && effect_chance(&available->random, remove ? 30 : 20)) {
                    available->colors[pixels[index]]++;
                    pixels[index] = 0;
                }
            }
        }
        if (remove) apply_effect_image(slot, pixels);
        else free(pixels);
    }
}

void game_end_screen_effect(enum arcade_effect kind) {
    for (unsigned index = 0; index < MAX_EFFECT_SOURCES; index++) {
        struct effect_source *source = &effect_sources[index];
        if (source->screen && source->kind == kind) end_effect_source(source);
    }
}

void game_clear_sprite_effects(unsigned slot) {
    if (slot >= MAX_SPRITES || !sprites[slot].alive) return;
    for (unsigned index = 0; index < MAX_EFFECT_SOURCES; index++) {
        struct effect_source *source = &effect_sources[index];
        if (!source->screen && source->slot == slot && source->anchor_generation == sprites[slot].generation) {
            end_effect_source(source);
        }
    }
}

void game_particle_control(enum arcade_particle_action action) {
    for (unsigned index = 0; index < MAX_EFFECT_SOURCES; index++) {
        struct effect_source *source = &effect_sources[index];
        if (!source->generation || (source->ended && !source->particles)) continue;
        if (action == ARCADE_PARTICLES_CLEAR) clear_effect_source(source);
        else if (source->enabled != (action == ARCADE_PARTICLES_ENABLE)) {
            source->enabled = action == ARCADE_PARTICLES_ENABLE;
            source->timer = 0;
        }
    }
}

static void dissolve_pixels(unsigned char *pixels, int width, int height, unsigned channels, uint16_t *random) {
    for (int repeats = (width * height) >> 5; repeats > 0; repeats--) {
        const int x = effect_range(random, 0, width);
        const int y = effect_range(random, 0, height);
        const int w = effect_range(random, 1, 3);
        const int h = effect_range(random, 1, 3);
        for (int row = 0; row < h && y + row < height; row++) {
            for (int column = 0; column < w && x + column < width; column++) {
                if (!row || row == h - 1 || !column || column == w - 1) {
                    memset(pixels + ((y + row) * width + x + column) * channels, 0, channels);
                }
            }
        }
    }
}

void game_destroy_effect(unsigned slot, enum arcade_effect kind, int32_t duration) {
    if (slot >= MAX_SPRITES || !sprites[slot].alive || sprites[slot].destroying || sprites[slot].destroyed) return;
    struct arcade_sprite *sprite = &sprites[slot];
    sprite->destroying = true;
    sprite->flags |= ARCADE_GHOST_THROUGH_SPRITES | ARCADE_GHOST_THROUGH_WALLS | ARCADE_GHOST_THROUGH_TILES;
    game_start_effect(kind, slot, 0, 0, false);
    game_set_lifespan(slot, duration ? duration : effect_definitions[kind].lifespan / 4);
    unsigned char *pixels = copy_effect_image(sprite);
    dissolve_pixels(pixels, sprite->width, sprite->height, 1, &dissolve_random);
    apply_effect_image(slot, pixels);
}

static int effect_trig(unsigned angle, bool sine) {
    if (angle >= 100) return 0;
    const double radians = angle * (6.283185307179586 / 100);
    return (int)((sine ? sin(radians) : cos(radians)) * SUBPIXELS);
}

static void particle_spray(struct effect_particle *particle, int minimum, int spread, int speed) {
    const unsigned angle = (unsigned)(minimum + effect_range(&spray_random, 0, spread)) % 100;
    particle->vx = effect_trig(angle, true) * speed;
    particle->vy = effect_trig(angle, false) * speed;
}

static void particle_area(struct effect_source *source, struct effect_particle *particle,
        int width, int height, int min_life, int max_life, int speed) {
    particle_spray(particle, 87, 24, speed);
    particle->lifespan = effect_range(&source->random, min_life, max_life);
    particle->x += (effect_range(&source->random, 0, width) - (width >> 1)) * SUBPIXELS;
    particle->y += (effect_range(&source->random, 0, height) - (source->height >> 1)) * SUBPIXELS;
}

static const struct cloud_shape {int width, height; const char *pixels;} cloud_shapes[] = {
    {16, 10,
        "..........fff.../.........ff9ff../.fff.fff.f999ff./ff1fff1fff1119ff/f19199199111199f/f91991911911111f/ff1111111111111f/.f1111991fff111f/.f1fff9fff.ff1ff/.fff.fff....fff."},
    {12, 8,
        ".....fffff../..ff.f111ff./fff1ff9911f./f991111199ff/.f199191111f/f1fff111199f/fff.ffff9fff/.......fff.."},
    {13, 11,
        "........fff../.......ff1f../.fff...f19ff./ff1ff.ff111ff/f191fff19111f/ff1911191111f/.ff91199111ff/..f1199111ff./..ff11111ff../...ff1ffff.../....fff......"},
    {5, 5,
        ".fff./f191f/f911f/ff1ff/.fff."},
    {12, 8,
        ".....ffffff./...fff1111ff/.fff1911911f/ff119111911f/f1191119111f/ff191111111f/.ff1111111ff/..fffffffff."},
    {6, 8,
        ".fff../ff1f../f11fff/f1991f/f9111f/ff111f/.f111f/.fffff"},
    {15, 12,
        "............fff/..........fff1f/fffff.fff.f111f/f111fff1f.f111f/ff111f11fff111f/.ff19119111111f/..f9111911111ff/..f1119911111f./..f119911111ff./..fff1111ffff../....ff1fff...../.....fff......."},
};

static bool create_effect_particle(struct effect_source *source, struct effect_particle *particle) {
    uint16_t *random = &source->random;
    const int width = source->width ? source->width : 16;
    const int height = source->height ? source->height : 16;
    const enum arcade_effect kind = source->kind;
    *particle = (struct effect_particle){.x = source->x_fp, .y = source->y_fp,
        .lifespan = 500, .ink = 1};
    switch (kind) {
    case ARCADE_EFFECT_BUBBLES: {
        const int life = width > 50 ? 2000 : 500;
        particle->lifespan = effect_range(random, life, life * 5 / 2);
        particle->x += (effect_range(random, 0, width) - (width >> 1)) * SUBPIXELS;
        particle->y += (effect_range(random, -8, 0) + (source->height >> 1)) * SUBPIXELS;
        particle->vy = game_randint(-30, -5) * SUBPIXELS;
        particle->vx = game_randint(-10, 10) * SUBPIXELS;
        particle->shape = effect_chance(random, 80) ? 0 : 2;
        particle->ink = effect_chance(random, 90) ? 9 : effect_chance(random, 50) ? 6 : 8;
        break;
    }
    case ARCADE_EFFECT_CLOUDS: {
        const int radius_y = source->height ? source->height >> 1 : 8;
        particle->shape = (unsigned)game_randint(0, 6);
        particle->x += (source->width >> 1) * SUBPIXELS;
        particle->y = (game_randint(source->y - radius_y, source->y + radius_y) +
            (cloud_shapes[particle->shape].width >> 1)) * (int64_t)SUBPIXELS;
        const int speed = game_randint(8, 12);
        particle->vx = -speed * SUBPIXELS;
        particle->ink = 0;
        if (game_randint(0, 99) < 30) {
            particle->ink = 1u;
            particle->ink |= (unsigned)game_randint(0, 1) << 1;
            particle->ink |= (unsigned)game_randint(0, 1) << 2;
            particle->ink |= (unsigned)game_randint(0, 6) << 3;
        }
        particle->lifespan = (((WIDTH + 30) * SUBPIXELS / speed) * 1000 + HALF_PIXEL) / SUBPIXELS;
        break;
    }
    case ARCADE_EFFECT_STARS: {
        static const unsigned inks[] = {1, 3, 5, 9, 12};
        const int x = effect_range(random, source->x - width / 2, source->x + width / 2);
        particle->x = (int64_t)x * SUBPIXELS;
        particle->y = (source->y_fp - (source->height >> 1) * SUBPIXELS);
        const int speed = effect_range(random, 15, 25);
        particle->vy = speed * SUBPIXELS;
        particle->lifespan = (((HEIGHT + 20) * SUBPIXELS / speed) * 1000 + HALF_PIXEL) / SUBPIXELS;
        particle->ink = inks[4];
        for (unsigned index = 0; index < 4; index++) {
            if (effect_chance(random, 80 - (int)index * 10)) { particle->ink = inks[index]; break; }
        }
        if (effect_chance(random, 15)) particle->shape = (unsigned)effect_range(random, 1, 2);
        break;
    }
    case ARCADE_EFFECT_CONFETTI:
    case ARCADE_EFFECT_HEARTS:
    case ARCADE_EFFECT_SMILES:
    case ARCADE_EFFECT_BLIZZARD:
    case ARCADE_EFFECT_RINGS: {
        const bool snow = kind == ARCADE_EFFECT_BLIZZARD;
        int min = 150, max = 850, speed = 40;
        if (kind == ARCADE_EFFECT_CONFETTI) { min = 1000; max = 4500; speed = 30; }
        if (kind == ARCADE_EFFECT_HEARTS) {
            speed = 90;
            if (width > 50) { min = 1000; max = 2000; }
        }
        if (kind == ARCADE_EFFECT_SMILES) {
            speed = 50;
            if (width > 50) { min = 1250; max = 2500; }
        }
        if (snow) { min = 200; max = width > 50 ? 1200 : 700; }
        particle_area(source, particle, kind == ARCADE_EFFECT_RINGS ? 16 : width,
            snow ? height : 16, min, max, speed);
        particle->ink = (unsigned)effect_range(random, 1, 14);
        if (snow) particle->ink = effect_chance(random, 80) ? 1 : 9;
        break;
    }
    case ARCADE_EFFECT_SPRAY:
        particle_spray(particle, 83, 33, 100);
        break;
    case ARCADE_EFFECT_FOUNTAIN:
        particle_spray(particle, 37, 24, 40);
        particle->ink = (effect_random(random) & 1) ? 9 : 8;
        particle->lifespan = 1500;
        break;
    case ARCADE_EFFECT_TRAIL:
        particle->lifespan = effect_range(random, 250, 1000);
        particle->x += (effect_range(random, 0, width / 2) - width / 4) * SUBPIXELS;
        particle->y += (effect_range(random, 0, height / 2) - height / 4) * SUBPIXELS;
        particle->ink = (unsigned)effect_range(random, 1, 15);
        break;
    case ARCADE_EFFECT_FIRE: {
        particle->ink = !(effect_random(random) & 1) ? 2 : !(effect_random(random) & 1) ? 4 : 5;
        const unsigned angle = (unsigned)effect_range(random, 0, 100);
        const int radius = effect_range(random, 2, 5);
        particle->x = source->x * (int64_t)SUBPIXELS + radius * effect_trig(angle, false);
        particle->y = source->y * (int64_t)SUBPIXELS + radius * effect_trig(angle, true);
        particle->vy = game_randint(0, 10) * SUBPIXELS;
        particle->vx = game_randint(-5, 5) * SUBPIXELS;
        particle->lifespan = 1500;
        break;
    }
    case ARCADE_EFFECT_WARM_RADIAL:
    case ARCADE_EFFECT_COOL_RADIAL:
    case ARCADE_EFFECT_HALO: {
        static const unsigned warm[] = {2, 3, 4, 5}, cool[] = {6, 7, 8, 9, 10}, halo[] = {4, 4, 5};
        const bool ring = kind == ARCADE_EFFECT_HALO, cold = kind == ARCADE_EFFECT_COOL_RADIAL;
        source->angle = (source->angle + 1) % 100;
        const unsigned angle = (source->angle + (unsigned)effect_range(random, 0, 10)) % 100;
        const int speed = ring ? 40 : 30;
        const int radius = ring ? 15 : 0;
        particle->x = source->x * (int64_t)SUBPIXELS + radius * effect_trig(source->angle, false);
        particle->y = source->y * (int64_t)SUBPIXELS + radius * effect_trig(source->angle, true);
        particle->vx = speed * effect_trig(angle, true);
        particle->vy = -speed * effect_trig(angle, false);
        particle->lifespan = effect_range(random, 200, 1500);
        particle->ink = (ring ? halo : cold ? cool : warm)[effect_range(random, 0, ring ? 2 : cold ? 4 : 3)];
        if (ring) particle->lifespan = effect_range(random, 200, 350);
        break;
    }
    case ARCADE_EFFECT_ASHES:
    case ARCADE_EFFECT_DISINTEGRATE: {
        unsigned colors[15], count = 0;
        for (unsigned ink = 1; ink < 16; ink++) if (source->colors[ink]) colors[count++] = ink;
        if (!count) return false;
        const unsigned ink = colors[effect_range(random, 0, (int)count - 1)];
        const bool remove = kind == ARCADE_EFFECT_DISINTEGRATE;
        source->colors[ink]--;
        particle_area(source, particle, width, height / 2, remove ? 200 : 300, remove ? 500 : 700, 40);
        particle->ink = ink;
        particle->y += effect_range(random, height / 4, height / 2) * SUBPIXELS;
        particle->vx = -(int)floor_divide(source->vx, 4) * SUBPIXELS;
        particle->vy = effect_range(random, -150, -50) * SUBPIXELS;
        break;
    }
    default:
        return false;
    }
    return true;
}

static void update_effects(uint64_t millis) {
    if (!effect_clock_started) return;
    // The pinned particle updater samples the wall clock on active scene frames.
    const uint64_t delta = millis - last_effect_update;
    last_effect_update = millis;
    const int dt = delta > 1000 ? 1000 : (int)delta;
    const uint64_t effect_time = show_finish ? millis - finish_opened_at : scene_millis;
    const bool prune = effect_time >= next_effect_prune;
    if (prune) next_effect_prune = effect_time + 250;
    const int fixed_dt = dt / 4;
    struct effect_source *ordered[MAX_EFFECT_SOURCES];
    unsigned count = 0;
    for (unsigned index = 0; index < MAX_EFFECT_SOURCES; index++) {
        struct effect_source *source = &effect_sources[index];
        if (!source->generation || (source->ended && !source->particles)) continue;
        unsigned position = count++;
        while (position && earlier_effect(source, ordered[position - 1])) {
            ordered[position] = ordered[position - 1];
            position--;
        }
        ordered[position] = source;
    }
    for (unsigned index = 0; index < count; index++) {
        struct effect_source *source = ordered[index];
        refresh_effect_anchor(source);
        if (source->timed) {
            source->lifespan -= dt;
            if (source->lifespan <= 0) { source->timed = false; end_effect_source(source); }
        } else if (source->anchor_destroyed && !source->ended) {
            source->lifespan = 750;
            source->timed = true;
        }
        if (source->enabled) source->timer -= dt;
        while (source->timer < 0 && source->enabled) {
            source->timer += source->period;
            struct effect_particle particle;
            if (!create_effect_particle(source, &particle) || effect_particles >= MAX_EFFECT_PARTICLES) continue;
            struct effect_particle *entry = malloc(sizeof(*entry));
            if (!entry) { fputs("Unable to allocate Arcade particle.\n", stderr); exit(EXIT_FAILURE); }
            *entry = particle;
            entry->next = source->particles;
            source->particles = entry;
            effect_particles++;
        }
        const struct effect_definition *definition = &effect_definitions[source->kind];
        struct effect_particle **link = &source->particles;
        while (*link) {
            struct effect_particle *particle = *link;
            if (particle->lifespan > 0) {
                particle->lifespan -= dt;
                particle->vx += definition->ax * fixed_dt;
                particle->vy += definition->ay * fixed_dt;
                particle->x += floor_divide((int64_t)particle->vx * fixed_dt, SUBPIXELS);
                particle->y += floor_divide((int64_t)particle->vy * fixed_dt, SUBPIXELS);
                if (source->kind == ARCADE_EFFECT_FIRE && particle->next && effect_chance(&source->motion_random, 30)) {
                    particle->vx = particle->next->vx;
                    particle->vy = particle->next->vy;
                }
                if (source->kind == ARCADE_EFFECT_BUBBLES) {
                    if (effect_chance(&source->motion_random, 3)) {
                        if (particle->shape < 5) particle->shape++;
                        else particle->shape--;
                    }
                    if (effect_chance(&source->motion_random, 4)) particle->vx = -particle->vx;
                }
            }
            if (particle->lifespan <= 0 && prune) {
                *link = particle->next;
                free(particle);
                effect_particles--;
            } else {
                link = &particle->next;
            }
        }
    }
}

static void draw_effect_shape(SDL_Renderer *renderer, const char *pixels, int x, int y, unsigned ink, bool palette_pixels) {
    if (!palette_pixels) color(renderer, ink);
    int column = x;
    for (; *pixels; pixels++) {
        if (*pixels == '/') { column = x; y++; continue; }
        if (*pixels != '.') {
            if (palette_pixels) color(renderer, *pixels == 'f' ? 15 : (unsigned)(*pixels - '0'));
            if (SDL_RenderDrawPoint(renderer, column, y) < 0) fail("Draw Arcade particle");
        }
        column++;
    }
}

static void draw_effect(SDL_Renderer *renderer, struct effect_source *source) {
    static const char *const confetti[] = {"1", "1/1", "11", "11/1", "11/.1"};
    static const char *const bubbles[] = {"1", "11", "11/11", "111/1.1/111", ".11./1..1/1..1/.11.",
        ".111./1...1/1...1/.111."};
    static const char *const stars[] = {"1", "1.1/.1./1.1", ".1./111/.1."};
    for (struct effect_particle *particle = source->particles; particle; particle = particle->next) {
        if (particle->lifespan <= 0) continue;
        const bool absolute = !source->relative && !show_finish;
        int x = (int)floor_divide(particle->x + HALF_PIXEL, SUBPIXELS) - (absolute ? (int)camera.rendered_x : 0);
        int y = (int)floor_divide(particle->y + HALF_PIXEL, SUBPIXELS) - (absolute ? (int)camera.rendered_y : 0);
        const char *shape = "1";
        switch (source->kind) {
        case ARCADE_EFFECT_BUBBLES:
            shape = bubbles[particle->shape];
            break;
        case ARCADE_EFFECT_CLOUDS: {
            const struct cloud_shape *cloud = &cloud_shapes[particle->shape];
            draw_effect_shape(renderer, cloud->pixels, x, y, 0, true);
            if (particle->ink & 1) {
                if (particle->ink & 2) x += cloud->width >> 2;
                if (particle->ink & 4) y += cloud->height >> 2;
                draw_effect_shape(renderer, cloud_shapes[particle->ink >> 3].pixels, x, y, 0, true);
            }
            continue;
        }
        case ARCADE_EFFECT_CONFETTI:
            shape = confetti[effect_range(&source->random, 0, 4)];
            break;
        case ARCADE_EFFECT_BLIZZARD:
            if (effect_range(&source->random, 0, 1)) shape = "1/1";
            break;
        case ARCADE_EFFECT_HEARTS:
            shape = ".1.1./1.1.1/1...1/.1.1./..1..";
            x -= 2; y -= 2;
            break;
        case ARCADE_EFFECT_SMILES:
            shape = ".1.1./.1.1./...../1...1/.111.";
            x -= 2; y -= 2;
            break;
        case ARCADE_EFFECT_RINGS:
            shape = ".111./1...1/1...1/1...1/.111.";
            x -= 2; y -= 2;
            break;
        case ARCADE_EFFECT_STARS:
            if (particle->shape) {
                if (effect_chance(&source->random, 10)) { particle->ink = 1; particle->shape &= 0x7fff; }
            } else if (particle->ink == 1 && effect_chance(&source->random, 1)) {
                particle->ink = 5;
                particle->shape |= 0x8000;
            }
            shape = stars[particle->shape & 0x7fff];
            break;
        default:
            break;
        }
        draw_effect_shape(renderer, shape, x, y, particle->ink, false);
    }
}
