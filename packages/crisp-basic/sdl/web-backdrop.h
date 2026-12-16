/* SPDX-License-Identifier: BSD-3-Clause */
/* GUI-thread copies of the renderer's backing texture. */
#ifndef CRISPBASIC_WEB_BACKDROP_H
#define CRISPBASIC_WEB_BACKDROP_H

static int32_t crisp_backdrop_capture(SDL_Renderer *renderer, const SDL_Rect *region) {
    struct crisp_text_resource *slot = crisp_text_reserve(region->w, region->h);
    SDL_Texture *screen = SDL_GetRenderTarget(renderer);
    int width, height, logical_width, logical_height;
    Uint32 format;
    if (!slot || !screen || SDL_QueryTexture(screen, &format, NULL, &width, &height) != 0 ||
            region->x < 0 || region->y < 0 || region->x > width - region->w || region->y > height - region->h)
        return 0;

    /* Only switch targets when restoring the screen will reproduce its
     * viewport, logical size and scale. Preserve its clip independently. */
    SDL_Rect viewport, clip;
    float scale_x, scale_y;
    SDL_RenderGetViewport(renderer, &viewport);
    SDL_RenderGetLogicalSize(renderer, &logical_width, &logical_height);
    SDL_RenderGetScale(renderer, &scale_x, &scale_y);
    if (viewport.x || viewport.y || viewport.w != width || viewport.h != height ||
            logical_width != width || logical_height != height || scale_x != 1.0f || scale_y != 1.0f)
        return 0;
    const SDL_bool clipped = SDL_RenderIsClipEnabled(renderer);
    SDL_RenderGetClipRect(renderer, &clip);

    SDL_BlendMode blend;
    Uint8 red, green, blue, alpha;
    if (SDL_GetTextureBlendMode(screen, &blend) != 0 ||
            SDL_GetTextureColorMod(screen, &red, &green, &blue) != 0 ||
            SDL_GetTextureAlphaMod(screen, &alpha) != 0)
        return 0;
    SDL_Texture *copy = SDL_CreateTexture(renderer, format, SDL_TEXTUREACCESS_TARGET, region->w, region->h);
    if (!copy) return 0;

    const int copied = SDL_SetTextureBlendMode(copy, SDL_BLENDMODE_NONE) == 0 &&
        SDL_SetTextureBlendMode(screen, SDL_BLENDMODE_NONE) == 0 &&
        SDL_SetTextureColorMod(screen, 255, 255, 255) == 0 &&
        SDL_SetTextureAlphaMod(screen, 255) == 0 &&
        SDL_SetRenderTarget(renderer, copy) == 0 &&
        SDL_RenderCopy(renderer, screen, region, NULL) == 0;
    const int screen_restored = SDL_SetRenderTarget(renderer, screen) == 0;
    const int clip_restored = screen_restored && SDL_RenderSetClipRect(renderer, clipped ? &clip : NULL) == 0;
    SDL_SetTextureBlendMode(screen, blend);
    SDL_SetTextureColorMod(screen, red, green, blue);
    SDL_SetTextureAlphaMod(screen, alpha);
    if (copied && clip_restored)
        return crisp_text_register(slot, copy, region->w, region->h, CRISP_TEXT_BACKDROP);
    SDL_DestroyTexture(copy);
    return 0;
}

static void crisp_backdrop_request_on_gui(void) {
    const int32_t *a = crisp_request_buffer;
    int32_t *r = crisp_request_buffer + 16;
    const int restoring = a[0] == 1;
    struct crisp_text_resource *slot = restoring ? crisp_text_lookup(a[1], CRISP_TEXT_BACKDROP) : NULL;
    r[0] = restoring ? -1 : 0;
    if (restoring && !slot) return;

    SDL_Renderer *renderer;
    memcpy(&renderer, (unsigned char *)sysvar + 12, sizeof renderer);
    const int width = restoring ? slot->width : a[4] / 2;
    const int height = restoring ? slot->height : a[5] / 2;
    if (renderer && !crisp_disposed && width > 0 && height > 0) {
        // Match *GSAVE and *DISPLAY, whose BASIC coordinates specify the bottom edge.
        const int64_t x = ((int64_t)a[2] + crisp_vdu_field_read(0)) >> 1;
        const int64_t y = (int64_t)crisp_vdu_field_read(212) - height -
            (((int64_t)a[3] + crisp_vdu_field_read(4)) >> 1);
        if (x >= -1048576 && x <= 1048576 && y >= -1048576 && y <= 1048576) {
            const SDL_Rect region = {(int)x, (int)y, width, height};
            if (restoring) {
                if (SDL_GetRenderTarget(renderer) && SDL_RenderCopy(renderer, slot->object, NULL, &region) == 0) {
                    r[0] = 0;
                    bChanged = 1;
                }
            } else r[0] = crisp_backdrop_capture(renderer, &region);
        }
    }
    if (slot) crisp_text_release(slot);
}

void crisp_sdl_discard_backdrops(void) {
    for (unsigned index = 0; index < CRISP_TEXT_SLOTS; ++index)
        if (crisp_text_resources[index].kind == CRISP_TEXT_BACKDROP)
            crisp_text_release(&crisp_text_resources[index]);
}
#endif
