/* SPDX-License-Identifier: BSD-3-Clause
 * GUI-thread resources for the compiled SDL text path. */
#ifndef CRISPBASIC_WEB_TEXT_H
#define CRISPBASIC_WEB_TEXT_H

enum {
    CRISP_TEXT_SURFACE = 1, CRISP_TEXT_TEXTURE = 2, CRISP_TEXT_BACKDROP = 3,
    CRISP_TEXT_CREATE = 0, CRISP_TEXT_FREE = 1, CRISP_TEXT_QUERY = 2,
    CRISP_TEXT_BLEND = 3, CRISP_TEXT_COPY = 4, CRISP_TEXT_COPY_CROP = 5, CRISP_TEXT_DESTROY = 6,
    CRISP_TEXT_SLOTS = 32, CRISP_TEXT_PIXELS = 16 * 1024 * 1024
};

struct crisp_text_resource {
    void *object;
    int32_t ticket;
    int width, height, kind;
};

static struct crisp_text_resource crisp_text_resources[CRISP_TEXT_SLOTS];
static int32_t crisp_text_ticket;
static unsigned crisp_text_pixels;

static struct crisp_text_resource *crisp_text_reserve(int width, int height) {
    if (crisp_text_ticket == INT32_MAX || width <= 0 || width > 8192 || height <= 0 || height > 8192 ||
            (unsigned)width * (unsigned)height > CRISP_TEXT_PIXELS - crisp_text_pixels) return NULL;
    for (unsigned i = 0; i < CRISP_TEXT_SLOTS; ++i)
        if (!crisp_text_resources[i].object) return &crisp_text_resources[i];
    return NULL;
}

static int32_t crisp_text_register(struct crisp_text_resource *slot, void *object,
        int width, int height, int kind) {
    *slot = (struct crisp_text_resource){object, ++crisp_text_ticket, width, height, kind};
    crisp_text_pixels += (unsigned)width * (unsigned)height;
    return slot->ticket;
}

static void crisp_text_release(struct crisp_text_resource *slot) {
    if (slot->kind == CRISP_TEXT_SURFACE) SDL_FreeSurface(slot->object);
    else SDL_DestroyTexture(slot->object);
    crisp_text_pixels -= (unsigned)slot->width * (unsigned)slot->height;
    *slot = (struct crisp_text_resource){0};
}

static struct crisp_text_resource *crisp_text_lookup(int32_t ticket, int kind) {
    if (ticket <= 0) return NULL;
    for (unsigned i = 0; i < CRISP_TEXT_SLOTS; ++i)
        if (crisp_text_resources[i].ticket == ticket && crisp_text_resources[i].kind == kind)
            return &crisp_text_resources[i];
    return NULL;
}

static void crisp_text_dispose(void) {
    for (unsigned i = 0; i < CRISP_TEXT_SLOTS; ++i)
        if (crisp_text_resources[i].object) crisp_text_release(&crisp_text_resources[i]);
}

static int32_t crisp_text_render(TTF_Font *font, const unsigned char *request) {
    const char *text = (const char *)request + 9;
    int width, height;
    if (!font || TTF_SizeUTF8(font, text, &width, &height) != 0) return 0;
    struct crisp_text_resource *slot = crisp_text_reserve(width, height);
    if (!slot) return 0;
    const SDL_Color fg = {request[1], request[2], request[3], request[4]};
    const SDL_Color bg = {request[5], request[6], request[7], request[8]};
    SDL_Surface *surface = request[0] ? TTF_RenderUTF8_Shaded(font, text, fg, bg)
        : TTF_RenderUTF8_Blended(font, text, fg);
    if (!surface) return 0;
    if (!crisp_text_reserve(surface->w, surface->h)) {
        SDL_FreeSurface(surface);
        return 0;
    }
    return crisp_text_register(slot, surface, surface->w, surface->h, CRISP_TEXT_SURFACE);
}

static int crisp_text_rect(const int32_t *words, SDL_Rect *rect) {
    /* SDL adds rectangle edges in int arithmetic. Bound the transport
     * coordinates before it intersects or scales a rectangle. */
    for (unsigned i = 0; i < 4; ++i)
        if (words[i] < -1048576 || words[i] > 1048576) return 0;
    if (words[2] < 0 || words[3] < 0) return 0;
    *rect = (SDL_Rect){words[0], words[1], words[2], words[3]};
    return 1;
}

static void crisp_text_operation(SDL_Renderer *renderer, const int32_t *a, int32_t *r) {
    const int action = a[0], ticket = a[1];
    struct crisp_text_resource *entry = crisp_text_lookup(ticket,
        action == CRISP_TEXT_CREATE || action == CRISP_TEXT_FREE ? CRISP_TEXT_SURFACE : CRISP_TEXT_TEXTURE);
    if (!entry) {
        r[0] = action == CRISP_TEXT_CREATE || (!ticket && (action == CRISP_TEXT_FREE || action == CRISP_TEXT_DESTROY)) ? 0 : -1;
        return;
    }
    switch (action) {
        case CRISP_TEXT_CREATE: {
            struct crisp_text_resource *slot = crisp_text_reserve(entry->width, entry->height);
            SDL_Texture *texture = slot && renderer ? SDL_CreateTextureFromSurface(renderer, entry->object) : NULL;
            if (texture) r[0] = crisp_text_register(slot, texture, entry->width, entry->height, CRISP_TEXT_TEXTURE);
            break;
        }
        case CRISP_TEXT_FREE:
        case CRISP_TEXT_DESTROY:
            crisp_text_release(entry);
            break;
        case CRISP_TEXT_QUERY:
            r[1] = entry->width;
            r[2] = entry->height;
            break;
        case CRISP_TEXT_BLEND:
            r[0] = SDL_SetTextureBlendMode(entry->object, (SDL_BlendMode)(uint32_t)a[2]);
            break;
        case CRISP_TEXT_COPY:
        case CRISP_TEXT_COPY_CROP: {
            SDL_Rect dest, source;
            const int crop = action == CRISP_TEXT_COPY_CROP;
            r[0] = -1;
            if (renderer && crisp_text_rect(a + 2, &dest) && (!crop || crisp_text_rect(a + 6, &source)))
                r[0] = SDL_RenderCopy(renderer, entry->object, crop ? &source : NULL, &dest);
            break;
        }
    }
}

#endif
