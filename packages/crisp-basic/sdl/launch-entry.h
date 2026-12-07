/* SPDX-License-Identifier: BSD-3-Clause
 * Bounded, explicit native-program entry descriptor. An absent descriptor
 * keeps the original text application contract; malformed data never falls
 * back to another program. */
#ifndef CRISP_SDL_LAUNCH_ENTRY_H
#define CRISP_SDL_LAUNCH_ENTRY_H
#include <stdio.h>
#include <string.h>

#define CRISP_SDL_ENTRY_CAPACITY 1025
static int crisp_sdl_read_entry(FILE *file, char *path, size_t capacity) {
    static const char header[] = "CRISPBASIC-SDL-ENTRY-1\nbinary\n";
    char prefix[sizeof(header) - 1];
    size_t length = 0;
    int byte;
    if (fread(prefix, 1, sizeof(prefix), file) != sizeof(prefix) ||
        memcmp(prefix, header, sizeof(prefix))) return 0;
    while ((byte = fgetc(file)) != EOF && byte != '\n') {
        if (byte < 32 || byte == 127 || byte == '\\' || byte == ':' ||
            length + 1 >= capacity || length >= 1000) return 0;
        path[length++] = (char)byte;
    }
    if (byte != '\n' || !length || fgetc(file) != EOF || ferror(file)) return 0;
    path[length] = 0;
    const char *part = path;
    for (const char *cursor = path;; ++cursor) {
        if (!*cursor || *cursor == '/') {
            size_t count = (size_t)(cursor - part);
            if (!count || (count == 1 && part[0] == '.') ||
                (count == 2 && part[0] == '.' && part[1] == '.')) return 0;
            if (!*cursor) break;
            part = cursor + 1;
        }
    }
    /* Descriptors select a program in the authenticated runtime closure,
     * never an unrelated file alongside the extracted application. */
    return !strncmp(path, "runtime/", 8) && path[8] != 0;
}
#endif
