// SPDX-License-Identifier: BSD-3-Clause

static const char number_keys[] = "789456123-0.";

static void number_prompt_append(struct arcade_dialog *prompt, char symbol) {
    if (prompt->number_size == prompt->number_length) return;
    if (symbol == '-' && prompt->number_size) return;
    if (symbol == '.' && strchr(prompt->number_text, '.')) return;
    prompt->number_text[prompt->number_size++] = symbol;
    prompt->number_text[prompt->number_size] = '\0';
}

static void number_prompt_delete(struct arcade_dialog *prompt) {
    if (prompt->number_size) prompt->number_text[--prompt->number_size] = '\0';
}

static double number_prompt_answer(const struct arcade_dialog *prompt) {
    char *end;
    const double answer = strtod(prompt->number_text, &end);
    return end == prompt->number_text ? NAN : answer;
}

static void number_prompt_button(struct arcade_dialog *prompt, unsigned button) {
    if (prompt->number_confirmed) return;
    switch (button) {
        case ARCADE_BUTTON_UP:
            if (prompt->number_row) {
                prompt->number_row--;
                if (prompt->number_row == 3) prompt->number_column = 2;
            }
            break;
        case ARCADE_BUTTON_DOWN:
            if (prompt->number_row < 4) prompt->number_row++;
            if (prompt->number_row == 4) prompt->number_column = 0;
            break;
        case ARCADE_BUTTON_LEFT:
            prompt->number_column = (prompt->number_column + 2) % 3;
            break;
        case ARCADE_BUTTON_RIGHT:
            prompt->number_column = (prompt->number_column + 1) % 3;
            break;
        case ARCADE_BUTTON_A:
            if (prompt->number_row == 4) prompt->number_confirmed = true;
            else number_prompt_append(prompt, number_keys[prompt->number_row * 3 + prompt->number_column]);
            break;
        case ARCADE_BUTTON_B:
            number_prompt_delete(prompt);
            break;
    }
}

static bool number_prompt_key(struct arcade_dialog *prompt, SDL_Keycode key) {
    if (!prompt->number_keyboard || prompt->number_confirmed) return false;
    if (key >= SDLK_0 && key <= SDLK_9) number_prompt_append(prompt, (char)key);
    else if (key >= SDLK_KP_1 && key <= SDLK_KP_9) number_prompt_append(prompt, (char)('1' + key - SDLK_KP_1));
    else if (key == SDLK_KP_0) number_prompt_append(prompt, '0');
    else if (key == SDLK_MINUS || key == SDLK_KP_MINUS) number_prompt_append(prompt, '-');
    else if (key == SDLK_PERIOD || key == SDLK_KP_PERIOD) number_prompt_append(prompt, '.');
    else if (key == SDLK_BACKSPACE) number_prompt_delete(prompt);
    else if (key == SDLK_RETURN || key == SDLK_KP_ENTER) prompt->number_confirmed = true;
    else if (key == SDLK_ESCAPE) prompt->number_keyboard = false;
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
    const int left = (WIDTH - (int)prompt->number_length * CELL) / 2;
    const bool blink = (clock_millis / 500) % 2;
    for (unsigned index = 0; index < prompt->number_length; index++) {
        const int x = left + (int)index * CELL;
        const unsigned char ink = !blink && index == prompt->number_size ? 5 : 3;
        prompt_rectangle(pixels, x + 1, INPUT_Y + CELL - 1, CELL - 2, 1, ink);
        if (index < prompt->number_size) {
            const char16_t character = (unsigned char)prompt->number_text[index];
            prompt_text(pixels, &character, 1, x + 3, INPUT_Y + 2);
        }
    }
    for (unsigned index = 0; index < sizeof(number_keys) - 1; index++) {
        const unsigned col = index % 3, row = index / 3;
        const int x = KEY_X + (int)col * CELL, y = KEY_Y + (int)row * CELL;
        if (col == prompt->number_column && row == prompt->number_row) {
            prompt_rectangle(pixels, x, y, CELL, CELL, 7);
        }
        const char16_t character = (unsigned char)number_keys[index];
        prompt_text(pixels, &character, 1, x + 3, y + 2);
    }
    prompt_rectangle(pixels, 0, BAR_Y, WIDTH, HEIGHT - BAR_Y, 3);
    if (prompt->number_row == 4) prompt_rectangle(pixels, WIDTH - 26, BAR_Y, 26, HEIGHT - BAR_Y, 7);
    prompt_text(pixels, u"OK", 2, 141, 106);
    draw_image(renderer, WIDTH, HEIGHT, pixels, 0, 0, false);
}
