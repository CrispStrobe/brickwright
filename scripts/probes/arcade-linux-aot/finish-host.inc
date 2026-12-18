// SPDX-License-Identifier: BSD-3-Clause
// Icons and image effects from PXT Arcade 4.2.1 textDialogs.ts and effects.ts (Microsoft Corporation, MIT).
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

static void ending_text_ascii(unsigned char *pixels, SDL_Rect bounds, const char *text, int x, int y,
        unsigned ink, struct dialog_font font) {
    char16_t glyphs[32];
    size_t index = 0;
    for (; text[index]; index++) glyphs[index] = (unsigned char)text[index];
    dialog_glyphs(pixels, bounds, (struct dialog_line){glyphs, index}, x, y, ink, 0, font);
}

static void ending_center_number(unsigned char *pixels, SDL_Rect bounds, const char *label, int32_t number,
        int y, unsigned ink) {
    char text[32];
    const int length = snprintf(text, sizeof(text), "%s%" PRId32, label, number);
    ending_text_ascii(pixels, bounds, text, (bounds.w - length * HUD_CHARACTER_WIDTH) / 2, y, ink, narrow_dialog_font);
}

static void resolve_ending_title(char16_t *out, const char16_t *message) {
    static const struct { const char16_t *token, *text; } variants[] = {
        {u"${WINNER}", u"PLAYER "}, {u"${Winner}", u"Player "},
        {u"${winner}", u"player "}, {u"${winner_short}", u"P"}
    };
    while (*message) {
        bool replaced = false;
        if (*message == '$' && finish_title_player) {
            for (unsigned index = 0; index < sizeof(variants) / sizeof(*variants); index++) {
                const char16_t *token = variants[index].token;
                size_t match = 0;
                while (token[match] && token[match] == message[match]) match++;
                if (token[match]) continue;
                for (const char16_t *text = variants[index].text; *text; text++) *out++ = *text;
                *out++ = (char16_t)('0' + finish_title_player);
                message += match;
                replaced = true;
                break;
            }
        }
        if (!replaced) *out++ = *message++;
    }
    *out = 0;
}

static void draw_multiplayer_scores(unsigned char *pixels, SDL_Rect bounds) {
    const struct dialog_font font = {HUD_CHARACTER_WIDTH, 5};
    char lines[ARCADE_PLAYERS][16];
    int widths[ARCADE_PLAYERS], left_width = 0;
    for (unsigned i = 0; i < finish_score_count; i++) {
        const struct arcade_result_score *score = &finish_scores[i];
        widths[i] = snprintf(lines[i], sizeof(lines[i]), "P%u:%" PRId32, score->player, score->value) * font.width;
        if (!(i % 2) && widths[i] > left_width) left_width = widths[i];
    }
    for (unsigned i = 0; i < finish_score_count; i++) {
        const bool right = i % 2;
        const int center = bounds.w / 2;
        const int x = finish_score_count == 1 ? center - widths[i] / 2 :
            right ? center + 3 : center - left_width - 3;
        const int y = font.height + 16 + (int)(i / 2) * (font.height + 2);
        if (finish_scores[i].player == finish_winner) {
            const int trophy_x = right ? x + widths[i] + 2 : x - ending_trophy_sm.width - 3;
            dialog_pixels(&ending_trophy_sm, pixels, bounds, trophy_x, y - 2, true);
        }
        ending_text_ascii(pixels, bounds, lines[i], x, y, 1, font);
    }
}

static void draw_ending_panel(SDL_Renderer *renderer, uint64_t elapsed) {
    enum { RESULT_HEIGHT = 47, EXTRA_SCORE_ROW = 5 };
    const int height = RESULT_HEIGHT + (finish_score_count > 2 ? EXTRA_SCORE_ROW : 0);
    const SDL_Rect bounds = {0, (HEIGHT - height) / 2, WIDTH, height};
    unsigned char pixels[WIDTH * (RESULT_HEIGHT + EXTRA_SCORE_ROW)];
    memset(pixels, 15, (size_t)WIDTH * height);
    memset(pixels, 1, WIDTH);
    memset(pixels + WIDTH * (bounds.h - 1), 1, WIDTH);
    const char16_t *win_title = finish_multiplayer_message ? u"${WINNER} WINS!" : u"YOU WIN!";
    const char16_t *message = finish_message_set[finish_win] ? finish_messages[finish_win] :
        finish_win ? win_title : u"GAME OVER";
    char16_t title[MAX_FINISH_TEXT + 1];
    resolve_ending_title(title, message);
    ending_center_text(pixels, bounds, title, 5, 5);
    if (finish_score_count && finish_multiplayer) {
        draw_multiplayer_scores(pixels, bounds);
    } else if (finish_score_count) {
        ending_center_number(pixels, bounds, "Score:", finish_scores[0].value, 20, 1);
    } else {
        const struct arcade_image *icon = finish_win ? &ending_trophy_lg : &ending_sleepy_sim;
        dialog_pixels(icon, pixels, bounds, (WIDTH - icon->width) / 2, 19, true);
    }
    if (finish_show_best) {
        const int row = bounds.h - HUD_CHARACTER_HEIGHT - 5;
        if (finish_panel_new_best) {
            const char16_t *label = u"New Best Score!";
            const int half = (int)dialog_length(label) * HUD_CHARACTER_WIDTH / 2;
            ending_center_text(pixels, bounds, label, row, 9);
            if (!finish_multiplayer) {
                dialog_pixels(&ending_trophy_sm, pixels, bounds, WIDTH / 2 - half - ending_trophy_sm.width - 2, row, true);
                dialog_pixels(&ending_trophy_sm, pixels, bounds, WIDTH / 2 + half, row, true);
            }
        } else {
            ending_center_number(pixels, bounds, "Best:", finish_panel_best, row, 9);
        }
    }
    if (elapsed >= ENDING_INPUT_MS) {
        const struct arcade_image *cursor = dialog_cursor ? dialog_cursor : &default_dialog_cursor;
        const int x = WIDTH - 3 - cursor->width + (finish_cursor_frame > 20);
        const int y = bounds.h - 2 - cursor->height;
        dialog_pixels(cursor, pixels, bounds, x, y, true);
        finish_cursor_frame = (finish_cursor_frame + 1) % 40;
    }
    draw_image(renderer, bounds.w, bounds.h, pixels, bounds.x, bounds.y, true);
}

enum { ENDING_IMAGE_STEPS = 15, ENDING_IMAGE_INTERVAL_MS = 125, RGB_PIXEL_SIZE = 3 };
static unsigned ending_image_steps;
static uint16_t ending_image_random;

static bool ending_image_effect(enum arcade_effect effect) {
    return effect == ARCADE_EFFECT_MELT || effect == ARCADE_EFFECT_SPLATTER ||
        effect == ARCADE_EFFECT_DISSOLVE || effect == ARCADE_EFFECT_SLASH;
}

static void begin_ending_effect(enum arcade_effect effect) {
    for (unsigned index = 0; index < MAX_EFFECT_SOURCES; index++) {
        clear_effect_source(&effect_sources[index]);
        effect_sources[index] = (struct effect_source){0};
    }
    effect_clock_started = false;
    if (ending_image_effect(effect)) {
        ending_image_random = effect_seed;
    } else {
        game_start_effect(effect, 0, 0, 0, true);
        next_effect_prune = 0;
    }
}

static void melt_ending_frame(void) {
    for (unsigned index = 0; index < (WIDTH * HEIGHT) / 32; index++) {
        const int x = effect_range(&ending_image_random, 0, WIDTH - 1);
        const int y = effect_range(&ending_image_random, 0, HEIGHT - 3);
        unsigned char *pixel = last_frame + (y * WIDTH + x) * RGB_PIXEL_SIZE;
        memcpy(pixel + WIDTH * RGB_PIXEL_SIZE, pixel, RGB_PIXEL_SIZE);
        memcpy(pixel + 2 * WIDTH * RGB_PIXEL_SIZE, pixel, RGB_PIXEL_SIZE);
    }
}

// Row masks from the pinned MakeCode Arcade splatter effect (Microsoft MIT).
static const struct { unsigned width, height; unsigned rows[9]; } splatter_masks[] = {
    {3, 3, {0x002, 0x007, 0x006}},
    {4, 3, {0x006, 0x00f, 0x006}},
    {5, 5, {0x00e, 0x01f, 0x01f, 0x01f, 0x00e}},
    {6, 6, {0x00c, 0x01e, 0x03f, 0x03f, 0x01e, 0x00c}},
    {7, 7, {0x01c, 0x03e, 0x07f, 0x07f, 0x07f, 0x03e, 0x01c}},
    {8, 8, {0x03c, 0x07e, 0x0ff, 0x0ff, 0x0ff, 0x0ff, 0x07e, 0x03c}},
    {9, 9, {0x038, 0x07c, 0x0fe, 0x1ff, 0x1ff, 0x1ff, 0x0fe, 0x07c, 0x038}}
};

static void splatter_ending_frame(void) {
    const unsigned masks = sizeof splatter_masks / sizeof splatter_masks[0];
    const uint32_t ink = palette[1];
    const unsigned char color_bytes[] = {ink >> 16, ink >> 8, ink};
    for (unsigned index = 0; index < 12; index++) {
        const unsigned mask = (unsigned)effect_range(&ending_image_random, 0, (int)masks - 1);
        // Keep the half-pixel bound in the random modulus. The image blit
        // truncates the result to integer pixel coordinates.
        const unsigned x = 2 * effect_random(&ending_image_random) %
            (2 * (WIDTH + 1) - splatter_masks[mask].width) / 2;
        const unsigned y = 2 * effect_random(&ending_image_random) %
            (2 * (HEIGHT + 1) - splatter_masks[mask].height) / 2;
        for (unsigned row = 0; row < splatter_masks[mask].height && y + row < HEIGHT; row++) {
            for (unsigned col = 0; col < splatter_masks[mask].width && x + col < WIDTH; col++) {
                if (splatter_masks[mask].rows[row] & (1u << col)) {
                    memcpy(last_frame + ((y + row) * WIDTH + x + col) * RGB_PIXEL_SIZE, color_bytes, sizeof color_bytes);
                }
            }
        }
    }
}

static void slash_ending_frame(void) {
    const uint32_t ink = palette[1];
    const unsigned char color_bytes[] = {ink >> 16, ink >> 8, ink};
    for (unsigned index = 0; index < 12; index++) {
        const bool horizontal = !(effect_random(&ending_image_random) & 1);
        const int length = effect_range(&ending_image_random, 5, 50);
        int x = effect_range(&ending_image_random, 0, WIDTH - (horizontal ? length : 1));
        int y = effect_range(&ending_image_random, 0, HEIGHT - (horizontal ? 3 : length));
        for (int step = 0; step <= length && x < WIDTH && y < HEIGHT; step++) {
            memcpy(last_frame + (y * WIDTH + x) * RGB_PIXEL_SIZE, color_bytes, sizeof color_bytes);
            x += horizontal;
            y += !horizontal;
        }
    }
}

static void draw_ending(SDL_Renderer *renderer) {
    const uint64_t elapsed = clock_millis - finish_opened_at;
    // The replacement scene presents its first effect step before its first draw.
    const uint64_t effect_clock = clock_millis + FRAME_PERIOD_MS;
    bool refresh = !ending_background;
    const enum arcade_effect effect = finish_effects[finish_win];
    // Tile callbacks replace the scene during a frame. That frame still
    // displays the captured background. Subsequent frames present the
    // image worker's steps on its cadence from the scene transition.
    const uint64_t image_elapsed = finish_in_tile_callback ? elapsed : effect_clock - finish_opened_at;
    if (ending_image_effect(effect) && (!finish_in_tile_callback || elapsed >= FRAME_PERIOD_MS)) {
        const unsigned interval = effect == ARCADE_EFFECT_DISSOLVE ? 100 : ENDING_IMAGE_INTERVAL_MS;
        while (ending_image_steps < ENDING_IMAGE_STEPS && image_elapsed >= ending_image_steps * interval) {
            if (effect == ARCADE_EFFECT_MELT) melt_ending_frame();
            else if (effect == ARCADE_EFFECT_DISSOLVE) {
                dissolve_pixels(last_frame, WIDTH, HEIGHT, RGB_PIXEL_SIZE, &ending_image_random);
            } else if (effect == ARCADE_EFFECT_SLASH) slash_ending_frame();
            else splatter_ending_frame();
            ending_image_steps++;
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
