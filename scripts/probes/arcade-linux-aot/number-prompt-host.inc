// SPDX-License-Identifier: BSD-3-Clause

static const char number_keys[] = "789456123-0.";

static void number_prompt_append(struct arcade_dialog *prompt, char symbol) {
    if (prompt->prompt_size == prompt->prompt_length) return;
    if (symbol == '-' && prompt->prompt_size) return;
    if (symbol == '.' && strchr(prompt->number_text, '.')) return;
    prompt->number_text[prompt->prompt_size++] = symbol;
    prompt->number_text[prompt->prompt_size] = '\0';
}

static void number_prompt_delete(struct arcade_dialog *prompt) {
    if (prompt->prompt_size) prompt->number_text[--prompt->prompt_size] = '\0';
}

static double number_prompt_answer(const struct arcade_dialog *prompt) {
    char *end;
    const double answer = strtod(prompt->number_text, &end);
    return end == prompt->number_text ? NAN : answer;
}

static void number_prompt_button(struct arcade_dialog *prompt, unsigned button) {
    if (prompt->prompt_confirmed) return;
    switch (button) {
        case ARCADE_BUTTON_UP:
            if (prompt->prompt_row) {
                prompt->prompt_row--;
                if (prompt->prompt_row == 3) prompt->prompt_column = 2;
            }
            break;
        case ARCADE_BUTTON_DOWN:
            if (prompt->prompt_row < 4) prompt->prompt_row++;
            if (prompt->prompt_row == 4) prompt->prompt_column = 0;
            break;
        case ARCADE_BUTTON_LEFT:
            prompt->prompt_column = (prompt->prompt_column + 2) % 3;
            break;
        case ARCADE_BUTTON_RIGHT:
            prompt->prompt_column = (prompt->prompt_column + 1) % 3;
            break;
        case ARCADE_BUTTON_A:
            if (prompt->prompt_row == 4) prompt->prompt_confirmed = true;
            else number_prompt_append(prompt, number_keys[prompt->prompt_row * 3 + prompt->prompt_column]);
            break;
        case ARCADE_BUTTON_B:
            number_prompt_delete(prompt);
            break;
    }
}

static bool number_prompt_key(struct arcade_dialog *prompt, SDL_Keycode key) {
    if (!prompt->prompt_keyboard || prompt->prompt_confirmed) return false;
    if (key >= SDLK_0 && key <= SDLK_9) number_prompt_append(prompt, (char)key);
    else if (key >= SDLK_KP_1 && key <= SDLK_KP_9) number_prompt_append(prompt, (char)('1' + key - SDLK_KP_1));
    else if (key == SDLK_KP_0) number_prompt_append(prompt, '0');
    else if (key == SDLK_MINUS || key == SDLK_KP_MINUS) number_prompt_append(prompt, '-');
    else if (key == SDLK_PERIOD || key == SDLK_KP_PERIOD) number_prompt_append(prompt, '.');
    else if (key == SDLK_BACKSPACE) number_prompt_delete(prompt);
    else if (key == SDLK_RETURN || key == SDLK_KP_ENTER) prompt->prompt_confirmed = true;
    else if (key == SDLK_ESCAPE) prompt->prompt_keyboard = false;
    else return false;
    return true;
}

static void prompt_rectangle(unsigned char *pixels, int x, int y, int width, int height, unsigned char ink) {
    for (int row = y; row < y + height; row++) memset(pixels + row * WIDTH + x, ink, (size_t)width);
}

static void prompt_text(unsigned char *pixels, const char16_t *text, size_t length, int x, int y) {
    const SDL_Rect bounds = {0, 0, WIDTH, HEIGHT};
    dialog_glyphs(pixels, bounds, (struct dialog_line){.text = text, .length = length}, x, y, 1, 0, narrow_dialog_font);
}

static void draw_prompt_title(unsigned char *pixels, const char16_t *text) {
    const struct dialog_font font = dialog_font_for(text);
    const size_t limit = (WIDTH - 8) / font.width;
    struct dialog_line first_lines[2] = {0};
    unsigned stored = 0;
    size_t widest = 0;
    while (*text) {
        size_t length = 0, last_break = 0;
        while (length < limit && text[length] && text[length] != '\n' &&
                !(text[length] == '\\' && text[length + 1] == 'n')) {
            if (is_dialog_break(text[length])) last_break = length;
            length++;
        }
        if (length == limit && text[length] && !is_dialog_break(text[length]) && last_break) length = last_break;
        size_t visible = length;
        while (visible && text[visible - 1] <= ' ') visible--;
        if (stored < 2) first_lines[stored++] = (struct dialog_line){text, visible};
        if (visible > widest) widest = visible;
        text += length;
        if (*text == '\\' && text[1] == 'n') text += 2;
        else if (*text == '\n') text++;
        while (*text == ' ') text++;
    }
    const int x = WIDTH / 2 - (int)(widest * font.width) / 2;
    for (unsigned row = 0; row < stored; row++) {
        dialog_glyphs(pixels, (SDL_Rect){0, 0, WIDTH, HEIGHT}, first_lines[row],
            x, 4 + (int)row * font.height, 1, 0, font);
    }
}

static void draw_number_prompt(SDL_Renderer *renderer, const struct arcade_dialog *prompt) {
    enum { CELL = 12, INPUT_Y = 26, KEY_X = 62, KEY_Y = 48, BAR_Y = 100 };
    unsigned char pixels[WIDTH * HEIGHT];
    memset(pixels, 15, sizeof(pixels));
    draw_prompt_title(pixels, prompt->text);
    const int left = (WIDTH - (int)prompt->prompt_length * CELL) / 2;
    const bool blink = (clock_millis / 500) % 2;
    for (unsigned index = 0; index < prompt->prompt_length; index++) {
        const int x = left + (int)index * CELL;
        const unsigned char ink = !blink && index == prompt->prompt_size ? 5 : 3;
        prompt_rectangle(pixels, x + 1, INPUT_Y + CELL - 1, CELL - 2, 1, ink);
        if (index < prompt->prompt_size) {
            const char16_t character = (unsigned char)prompt->number_text[index];
            prompt_text(pixels, &character, 1, x + 3, INPUT_Y + 2);
        }
    }
    for (unsigned index = 0; index < sizeof(number_keys) - 1; index++) {
        const unsigned col = index % 3, row = index / 3;
        const int x = KEY_X + (int)col * CELL, y = KEY_Y + (int)row * CELL;
        if (col == prompt->prompt_column && row == prompt->prompt_row) {
            prompt_rectangle(pixels, x, y, CELL, CELL, 7);
        }
        const char16_t character = (unsigned char)number_keys[index];
        prompt_text(pixels, &character, 1, x + 3, y + 2);
    }
    prompt_rectangle(pixels, 0, BAR_Y, WIDTH, HEIGHT - BAR_Y, 3);
    if (prompt->prompt_row == 4) prompt_rectangle(pixels, WIDTH - 26, BAR_Y, 26, HEIGHT - BAR_Y, 7);
    prompt_text(pixels, u"OK", 2, 141, 106);
    draw_image(renderer, WIDTH, HEIGHT, pixels, 0, 0, false);
}

enum { TEXT_PROMPT_COLUMNS = 12, TEXT_PROMPT_ROWS = 3 };

static char16_t text_prompt_symbol(unsigned index, bool upper) {
    if (index < 26) return (char16_t)((upper ? 'A' : 'a') + index);
    return upper ? u" ,.?!:;\"()"[index - 26] : (char16_t)('0' + index - 26);
}

static void text_prompt_append(struct arcade_dialog *prompt, char16_t symbol) {
    if (prompt->prompt_size < prompt->prompt_length) {
        prompt->prompt_text[prompt->prompt_size++] = symbol;
        prompt->prompt_changed_at = clock_millis;
    }
}

static void text_prompt_delete(struct arcade_dialog *prompt) {
    if (prompt->prompt_size) prompt->prompt_text[--prompt->prompt_size] = 0;
}

static void text_prompt_button(struct arcade_dialog *prompt, unsigned button) {
    if (prompt->prompt_confirmed) return;
    switch (button) {
        case ARCADE_BUTTON_UP:
            if (prompt->prompt_row == TEXT_PROMPT_ROWS)
                prompt->prompt_column = prompt->prompt_column % 2 ? TEXT_PROMPT_COLUMNS - 1 : 0;
            if (prompt->prompt_row) prompt->prompt_row--;
            break;
        case ARCADE_BUTTON_DOWN:
            if (prompt->prompt_row < TEXT_PROMPT_ROWS && ++prompt->prompt_row == TEXT_PROMPT_ROWS)
                prompt->prompt_column = prompt->prompt_column >= TEXT_PROMPT_COLUMNS / 2;
            break;
        case ARCADE_BUTTON_LEFT:
            prompt->prompt_column = (prompt->prompt_column + TEXT_PROMPT_COLUMNS - 1) % TEXT_PROMPT_COLUMNS;
            break;
        case ARCADE_BUTTON_RIGHT:
            prompt->prompt_column = (prompt->prompt_column + 1) % TEXT_PROMPT_COLUMNS;
            break;
        case ARCADE_BUTTON_A:
            if (prompt->prompt_row == TEXT_PROMPT_ROWS) {
                if (prompt->prompt_column % 2) prompt->prompt_confirmed = true;
                else prompt->prompt_upper = !prompt->prompt_upper;
            } else {
                const unsigned index = prompt->prompt_row * TEXT_PROMPT_COLUMNS + prompt->prompt_column;
                text_prompt_append(prompt, text_prompt_symbol(index, prompt->prompt_upper));
            }
            break;
        case ARCADE_BUTTON_B:
            text_prompt_delete(prompt);
            break;
    }
}

static bool text_prompt_key(struct arcade_dialog *prompt, SDL_Keycode key, Uint16 modifiers) {
    if (!prompt->prompt_keyboard || prompt->prompt_confirmed || (modifiers & (KMOD_CTRL | KMOD_ALT | KMOD_GUI))) return false;
    if (key == SDLK_RETURN || key == SDLK_KP_ENTER) prompt->prompt_confirmed = true;
    else if (key == SDLK_ESCAPE) prompt->prompt_keyboard = false;
    else if (key == SDLK_BACKSPACE) text_prompt_delete(prompt);
    else if (key >= SDLK_a && key <= SDLK_z)
        text_prompt_append(prompt, (char16_t)(key - ((modifiers & KMOD_SHIFT) ? 'a' - 'A' : 0)));
    else if (key >= SDLK_SPACE && key <= SDLK_AT)
        text_prompt_append(prompt, (char16_t)key);
    else return false;
    return true;
}

static void draw_text_prompt(SDL_Renderer *renderer, const struct arcade_dialog *prompt) {
    enum { CELL = 12, INPUT_Y = 26, KEY_X = 8, KEY_Y = 60, BAR_Y = 100, BAR_BUTTON = 26 };
    unsigned char pixels[WIDTH * HEIGHT];
    memset(pixels, 15, sizeof(pixels));
    draw_prompt_title(pixels, prompt->text);
    const unsigned columns = prompt->prompt_length > TEXT_PROMPT_COLUMNS ? TEXT_PROMPT_COLUMNS : prompt->prompt_length;
    const int left = (WIDTH - (int)columns * CELL) / 2;
    const bool blink = ((clock_millis - prompt->prompt_changed_at) / 500) % 2;
    for (unsigned index = 0; index < prompt->prompt_length; index++) {
        const int x = left + (int)(index % TEXT_PROMPT_COLUMNS) * CELL;
        const int y = INPUT_Y + (int)(index / TEXT_PROMPT_COLUMNS) * CELL;
        prompt_rectangle(pixels, x + 1, y + CELL - 1, CELL - 2, 1, !blink && index == prompt->prompt_size ? 5 : 3);
        if (index < prompt->prompt_size) prompt_text(pixels, &prompt->prompt_text[index], 1, x + 3, y + 2);
    }
    for (unsigned row = 0; row < TEXT_PROMPT_ROWS; row++) {
        for (unsigned col = 0; col < TEXT_PROMPT_COLUMNS; col++) {
            const int x = KEY_X + (int)col * CELL, y = KEY_Y + (int)row * CELL;
            if (row == prompt->prompt_row && col == prompt->prompt_column) prompt_rectangle(pixels, x, y, CELL, CELL, 7);
            const char16_t character = text_prompt_symbol(row * TEXT_PROMPT_COLUMNS + col, prompt->prompt_upper);
            prompt_text(pixels, &character, 1, x + 3, y + 2);
        }
    }
    prompt_rectangle(pixels, 0, BAR_Y, WIDTH, HEIGHT - BAR_Y, 3);
    if (prompt->prompt_row == TEXT_PROMPT_ROWS) {
        const int x = prompt->prompt_column % 2 ? WIDTH - BAR_BUTTON : 0;
        prompt_rectangle(pixels, x, BAR_Y, BAR_BUTTON, HEIGHT - BAR_Y, 7);
    }
    prompt_text(pixels, prompt->prompt_upper ? u"abc" : u"ABC", 3, 4, 106);
    prompt_text(pixels, u"OK", 2, 141, 106);
    draw_image(renderer, WIDTH, HEIGHT, pixels, 0, 0, false);
}

static void draw_confirm_prompt(SDL_Renderer *renderer, const struct arcade_dialog *prompt) {
    static const char16_t footer[] = u"A = OK, B = CANCEL";
    const struct dialog_font title_font = dialog_font_for(prompt->text);
    const struct dialog_font subtitle_font = dialog_font_for(prompt->subtitle);
    const struct dialog_font footer_font = dialog_font_for(footer);
    const int height = 16 + (*prompt->text ? title_font.height : 0) +
        (*prompt->subtitle ? 2 + subtitle_font.height : 0);
    const int top = (HEIGHT - height) / 2;
    const int footer_top = HEIGHT - footer_font.height - 4;
    unsigned char pixels[WIDTH * HEIGHT] = {0};
    prompt_rectangle(pixels, 0, top, WIDTH, 1, 1);
    prompt_rectangle(pixels, 0, top + height - 1, WIDTH, 1, 1);
    prompt_rectangle(pixels, 0, footer_top, WIDTH, 1, 1);
    const SDL_Rect screen = {0, 0, WIDTH, HEIGHT};
    const size_t footer_length = sizeof(footer) / sizeof(*footer) - 1;
    int y = top + 8;
    if (*prompt->text) {
        dialog_glyphs(pixels, screen, (struct dialog_line){prompt->text, dialog_length(prompt->text)},
            8, y, 7, 0, title_font);
        y += title_font.height + 2;
    }
    if (*prompt->subtitle)
        dialog_glyphs(pixels, screen, (struct dialog_line){prompt->subtitle, dialog_length(prompt->subtitle)},
            8, y, 6, 0, subtitle_font);
    dialog_glyphs(pixels, screen, (struct dialog_line){footer, footer_length},
        WIDTH - (int)footer_length * footer_font.width - 8, HEIGHT - footer_font.height - 2, 1, 0, footer_font);
    draw_image(renderer, WIDTH, height, pixels + top * WIDTH, 0, top, false);
    draw_image(renderer, WIDTH, HEIGHT - footer_top, pixels + footer_top * WIDTH, 0, footer_top, false);
}
