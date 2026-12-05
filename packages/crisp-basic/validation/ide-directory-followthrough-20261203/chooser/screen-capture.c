/* Local diagnostic: capture the real offscreen SDL renderer, without changing
 * the BASIC source or the runtime. Never included in a distributed runtime. */
#define _GNU_SOURCE
#include <dlfcn.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>

void SDL_RenderPresent(void *renderer) {
    static void (*present)(void *);
    static int (*size)(void *, int *, int *);
    static int (*pixels)(void *, const void *, uint32_t, void *, int);
    static unsigned frames;
    if (!present) {
        present = dlsym(RTLD_NEXT, "SDL_RenderPresent");
        size = dlsym(RTLD_NEXT, "SDL_GetRendererOutputSize");
        pixels = dlsym(RTLD_NEXT, "SDL_RenderReadPixels");
    }
    const char *path = getenv("CRISP_IDE_SCREENSHOT");
    if (path && size && pixels && (++frames <= 20 || frames % 100 == 0)) {
        int width = 0, height = 0;
        if (!size(renderer, &width, &height) && width > 0 && height > 0 && width <= 4096 && height <= 4096) {
            unsigned char *data = malloc((size_t)width * height * 4);
            /* SDL_PIXELFORMAT_ARGB8888, SDL2's public pixel format value. */
            if (data && !pixels(renderer, NULL, 0x16362004u, data, width * 4)) {
                FILE *file = fopen(path, "wb");
                if (file) {
                    fprintf(file, "P6\n%d %d\n255\n", width, height);
                    for (int i = 0; i < width * height; i++) {
                        fputc(data[i * 4 + 2], file);
                        fputc(data[i * 4 + 1], file);
                        fputc(data[i * 4], file);
                    }
                    fclose(file);
                }
            }
            free(data);
        }
    }
    present(renderer);
}
