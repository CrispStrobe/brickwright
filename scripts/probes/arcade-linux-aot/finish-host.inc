// SPDX-License-Identifier: BSD-3-Clause
// Icons and melt algorithm from PXT Arcade 4.2.1 textDialogs.ts and effects.ts (Microsoft Corporation, MIT).
// The pinned MIT notice is reproduced in host.c.

static const unsigned char ending_trophy_sm_pixels[] = {
    0, 0, 0, 0, 0, 0, 0,
    0, 4, 5, 5, 5, 1, 0,
    0, 4, 5, 5, 5, 1, 0,
    0, 4, 5, 5, 5, 1, 0,
    0, 0, 4, 5, 1, 0, 0,
    0, 0, 0, 5, 0, 0, 0,
    0, 0, 4, 5, 1, 0, 0,
    0, 0, 0, 0, 0, 0, 0,
};
static const struct arcade_image ending_trophy_sm = {7, 8, ending_trophy_sm_pixels};

static const unsigned char ending_trophy_lg_pixels[] = {
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    0, 0, 0, 0, 0, 5, 5, 5, 5, 5, 5, 0, 0, 0, 0, 0,
    0, 0, 0, 0, 5, 4, 4, 4, 4, 4, 4, 5, 0, 0, 0, 0,
    0, 0, 0, 0, 5, 5, 5, 5, 5, 5, 5, 5, 0, 0, 0, 0,
    0, 0, 0, 0, 4, 5, 5, 5, 5, 5, 5, 1, 0, 0, 0, 0,
    0, 0, 0, 5, 4, 4, 5, 5, 5, 5, 1, 1, 5, 0, 0, 0,
    0, 0, 5, 0, 4, 4, 5, 5, 5, 5, 1, 1, 0, 5, 0, 0,
    0, 0, 5, 0, 4, 4, 5, 5, 5, 5, 1, 1, 0, 5, 0, 0,
    0, 0, 0, 5, 4, 4, 5, 5, 5, 5, 1, 1, 5, 0, 0, 0,
    0, 0, 0, 0, 4, 4, 5, 5, 5, 5, 1, 1, 0, 0, 0, 0,
    0, 0, 0, 0, 0, 4, 5, 5, 5, 1, 1, 0, 0, 0, 0, 0,
    0, 0, 0, 0, 0, 0, 4, 5, 1, 1, 0, 0, 0, 0, 0, 0,
    0, 0, 0, 0, 0, 0, 0, 4, 1, 0, 0, 0, 0, 0, 0, 0,
    0, 0, 0, 0, 0, 4, 4, 5, 5, 1, 1, 0, 0, 0, 0, 0,
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
};
static const struct arcade_image ending_trophy_lg = {16, 16, ending_trophy_lg_pixels};

static const unsigned char ending_sleepy_sim_pixels[] = {
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    0, 0, 0, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 0, 0, 0,
    0, 0, 6, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 6, 0, 0,
    0, 0, 6, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 6, 0, 0,
    0, 0, 6, 15, 15, 1, 1, 15, 15, 1, 1, 15, 15, 6, 0, 0,
    0, 0, 6, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 6, 0, 0,
    0, 0, 6, 15, 15, 15, 15, 1, 1, 15, 15, 15, 15, 6, 0, 0,
    0, 0, 6, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 6, 0, 0,
    0, 0, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 0, 0,
    0, 0, 6, 6, 15, 6, 6, 6, 6, 6, 6, 6, 15, 6, 0, 0,
    0, 0, 6, 15, 15, 15, 6, 6, 6, 6, 6, 6, 6, 6, 0, 0,
    0, 0, 6, 6, 15, 6, 6, 6, 6, 6, 15, 6, 6, 6, 0, 0,
    0, 0, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 0, 0,
    0, 0, 0, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 0, 0, 0,
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
};
static const struct arcade_image ending_sleepy_sim = {16, 16, ending_sleepy_sim_pixels};
static void ending_center_text(unsigned char *pixels, SDL_Rect bounds, const char16_t *value, int y, unsigned ink) {
    const size_t length = dialog_length(value);
    const int x = (bounds.w - (int)length * HUD_CHARACTER_WIDTH) / 2;
    dialog_glyphs(pixels, bounds, (struct dialog_line){value, length}, x, y, ink, 0, narrow_dialog_font);
}

static void ending_center_number(unsigned char *pixels, SDL_Rect bounds, const char *label, int32_t number, int y) {
    char text[32];
    snprintf(text, sizeof(text), "%s%" PRId32, label, number);
    char16_t glyphs[sizeof(text)];
    size_t index = 0;
    for (; text[index]; index++) glyphs[index] = (unsigned char)text[index];
    glyphs[index] = 0;
    ending_center_text(pixels, bounds, glyphs, y, 1);
}

static void draw_ending_panel(SDL_Renderer *renderer, uint64_t elapsed) {
    const SDL_Rect bounds = {0, (HEIGHT - 47) / 2, WIDTH, 47};
    unsigned char pixels[WIDTH * 47];
    memset(pixels, 15, sizeof(pixels));
    memset(pixels, 1, WIDTH);
    memset(pixels + WIDTH * (bounds.h - 1), 1, WIDTH);
    const char16_t *message = finish_message_set[finish_win] ? finish_messages[finish_win] :
        finish_win ? u"YOU WIN!" : u"GAME OVER";
    ending_center_text(pixels, bounds, message, 5, 5);
    if (finish_score_set) {
        ending_center_number(pixels, bounds, "Score:", finish_score, 20);
    } else {
        const struct arcade_image *icon = finish_win ? &ending_trophy_lg : &ending_sleepy_sim;
        dialog_pixels(icon, pixels, bounds, (WIDTH - icon->width) / 2, 19, true);
    }
    if (finish_show_best) {
        const int row = bounds.h - HUD_CHARACTER_HEIGHT - 5;
        if (finish_new_best) {
            const char16_t *label = u"New Best Score!";
            const int half = (int)dialog_length(label) * HUD_CHARACTER_WIDTH / 2;
            ending_center_text(pixels, bounds, label, row, 9);
            dialog_pixels(&ending_trophy_sm, pixels, bounds, WIDTH / 2 - half - ending_trophy_sm.width - 2, row, true);
            dialog_pixels(&ending_trophy_sm, pixels, bounds, WIDTH / 2 + half, row, true);
        } else {
            ending_center_number(pixels, bounds, "Best:", best_score, row);
        }
    }
    if (elapsed >= ENDING_INPUT_MS) {
        const int x = WIDTH - 3 - default_dialog_cursor.width + (finish_cursor_frame > 20);
        const int y = bounds.h - 2 - default_dialog_cursor.height;
        dialog_pixels(&default_dialog_cursor, pixels, bounds, x, y, true);
        finish_cursor_frame = (finish_cursor_frame + 1) % 40;
    }
    draw_image(renderer, bounds.w, bounds.h, pixels, bounds.x, bounds.y, true);
}

enum { MELT_STEPS = 15, MELT_INTERVAL_MS = 125, RGB_PIXEL_SIZE = 3 };
static unsigned melt_steps;
static uint16_t melt_random;

static void begin_ending_effect(enum arcade_effect effect) {
    for (unsigned index = 0; index < MAX_EFFECT_SOURCES; index++) {
        clear_effect_source(&effect_sources[index]);
        effect_sources[index] = (struct effect_source){0};
    }
    effect_clock_started = false;
    if (effect == ARCADE_EFFECT_MELT) {
        melt_random = effect_seed;
    } else {
        game_start_effect(effect, 0, 0, 0, true);
        next_effect_prune = 0;
    }
}

static void melt_ending_frame(void) {
    for (unsigned index = 0; index < (WIDTH * HEIGHT) / 32; index++) {
        const int x = effect_range(&melt_random, 0, WIDTH - 1);
        const int y = effect_range(&melt_random, 0, HEIGHT - 3);
        unsigned char *pixel = last_frame + (y * WIDTH + x) * RGB_PIXEL_SIZE;
        memcpy(pixel + WIDTH * RGB_PIXEL_SIZE, pixel, RGB_PIXEL_SIZE);
        memcpy(pixel + 2 * WIDTH * RGB_PIXEL_SIZE, pixel, RGB_PIXEL_SIZE);
    }
}

static void draw_ending(SDL_Renderer *renderer) {
    const uint64_t elapsed = clock_millis - finish_opened_at;
    // The replacement scene presents its first effect step before its first draw.
    const uint64_t effect_clock = clock_millis + FRAME_PERIOD_MS;
    bool refresh = !ending_background;
    if (finish_effects[finish_win] == ARCADE_EFFECT_MELT) {
        while (melt_steps < MELT_STEPS && effect_clock - finish_opened_at >= melt_steps * MELT_INTERVAL_MS) {
            melt_ending_frame();
            melt_steps++;
            refresh = true;
        }
    }
    if (!ending_background) {
        ending_background = SDL_CreateTexture(renderer, SDL_PIXELFORMAT_RGB24, SDL_TEXTUREACCESS_STATIC, WIDTH, HEIGHT);
        if (!ending_background) fail("Create Arcade ending background");
    }
    if (refresh && SDL_UpdateTexture(ending_background, NULL, last_frame, WIDTH * RGB_PIXEL_SIZE) < 0) {
        fail("Update Arcade ending background");
    }
    if (SDL_RenderCopy(renderer, ending_background, NULL, NULL) < 0) fail("Draw Arcade ending background");
    update_effects(effect_clock);
    for (unsigned index = 0; index < MAX_EFFECT_SOURCES; index++) {
        struct effect_source *source = &effect_sources[index];
        if (source->generation) draw_effect(renderer, source);
    }
    if (elapsed >= ENDING_PANEL_MS) draw_ending_panel(renderer, elapsed);
}
