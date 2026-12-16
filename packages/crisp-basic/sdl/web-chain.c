/* SPDX-License-Identifier: BSD-3-Clause
 * Transfer a compiled producer to BBCSDL on the same renderer worker.
 */
#include <stdint.h>
#include <stdlib.h>
#include <string.h>
#include <SDL.h>
#include "BBC.h"
#include "version.h"

extern void *userTOP;
extern char *setup(char *, char *, char *, char, unsigned char *);
extern heapptr oshwm(void *, int);
extern void clrtrp(void);
extern int basic(void *, void *, void *);

struct crisp_chain_state {
    uint32_t statics[27];
    unsigned int error;
    char report[256];
    unsigned char strings;
    uint32_t lengths[5];
    char slots[5][256];
    void *top;
};
static struct crisp_chain_state chained;
static int restoring;

static uint32_t read_word(const unsigned char *bytes) {
    return (uint32_t)bytes[0] | (uint32_t)bytes[1] << 8 |
        (uint32_t)bytes[2] << 16 | (uint32_t)bytes[3] << 24;
}

/* Check record framing before BASIC searches the program for DATA and DEFs.
 * Exact EOF after a record is accepted and a zero terminator is added. */
static int program_end(const unsigned char *bytes, size_t length, size_t *end) {
    size_t offset = 0;
    while (offset < length && bytes[offset]) {
        const unsigned int size = bytes[offset];
        if (size < 4 || size > length - offset || bytes[offset + size - 1] != 13) return 0;
        offset += size;
    }
    *end = offset;
    return 1;
}

int crisp_web_chain_stage(const unsigned char *bytes, size_t length, const char **message) {
    struct crisp_chain_state next = {0};
    char name[257], path_buffer[257] = {0}, *path = path_buffer + 1;
    size_t offset, report_length, end;
    uint32_t layout_flags, difference;
    SDL_RWops *file;
    Sint64 size;
    unsigned char *program;

    *message = "Invalid CHAIN request";
    if (length < 125) return 254;
    layout_flags = read_word(bytes);
    difference = read_word(bytes + 4);
    if (layout_flags > 1 || (layout_flags && (difference & 3))) return 254;
    offset = 8;
    for (size_t i = 0; i < 27; i++, offset += 4) next.statics[i] = read_word(bytes + offset);
    next.error = read_word(bytes + offset);
    report_length = read_word(bytes + offset + 4);
    offset += 8;
    if (next.error > 255 || report_length > 255 || report_length >= length - offset) return 254;
    memcpy(next.report, bytes + offset, report_length);
    offset += report_length;
    next.strings = bytes[offset++];
    if (next.strings & ~18u) return 254; /* @dir$ and @cmd$ */
    for (size_t i = 0; i < 5; i++) {
        if (!(next.strings & (1u << i))) continue;
        if (length - offset < 260) return 254;
        next.lengths[i] = read_word(bytes + offset);
        if (next.lengths[i] > 255) return 254;
        memcpy(next.slots[i], bytes + offset + 4, sizeof next.slots[i]);
        offset += 260;
    }
    if (length - offset > sizeof name - 2) { *message = "Bad name"; return 204; }
    if (memchr(bytes + offset, 0, length - offset)) { *message = "Bad string"; return 253; }
    memcpy(name, bytes + offset, length - offset);
    name[length - offset] = 13;
    name[length - offset + 1] = 0;
    if (setup(path, name, ".bbc", 0, NULL) == NULL) { *message = "Bad string"; return 253; }

    const size_t page_offset = (char *)progRAM - (char *)userRAM;
    if (!layout_flags) difference = (char *)userTOP - (char *)progRAM;
    if (page_offset >= MAXIMUM_RAM || difference < STACK_NEEDED + 3 ||
            difference > MAXIMUM_RAM - page_offset) {
        *message = "No room for CHAIN";
        return 254;
    }
    next.top = (char *)progRAM + difference;
    /* BBCSDL may have reserved less than the maximum during startup. */
    if ((char *)next.top > (char *)userTOP && !oshwm(next.top, 0)) {
        *message = "No room for CHAIN";
        return 254;
    }
    file = SDL_RWFromFile(path, "rb");
    if (!file) { *message = "File or path not found"; return 214; }
    size = SDL_RWsize(file);
    if (size <= 0 || size > difference - STACK_NEEDED - 3) {
        SDL_RWclose(file);
        *message = size == 0 ? "Empty BASIC program" : "No room for CHAIN";
        return size == 0 ? 189 : 254;
    }
    program = malloc((size_t)size);
    if (!program) { SDL_RWclose(file); *message = "No room for CHAIN"; return 254; }
    const size_t read = SDL_RWread(file, program, 1, (size_t)size);
    SDL_RWclose(file);
    if (read != (size_t)size || !program_end(program, read, &end)) {
        free(program);
        *message = "Bad program";
        return 189;
    }
    memcpy(progRAM, program, end);
    memset((unsigned char *)progRAM + end, 0, 3);
    free(program);
    chained = next;
    return 0;
}

/* Called after basic() initialized the registers and cleared variables. */
void crisp_web_chain_restore(void) {
    if (!restoring) return;
    restoring = 0;
    memcpy(stavar, chained.statics, sizeof chained.statics);
    errnum = (unsigned char)chained.error;
    if (errnum) errtxt = chained.report;
    errlin = 0;
    if (chained.strings & 2) {
        memcpy(szLoadDir, chained.slots[1], sizeof chained.slots[1]);
        dirlen = (int)chained.lengths[1];
    }
    if (chained.strings & 16) {
        memcpy(szCmdLine, chained.slots[4], sizeof chained.slots[4]);
        cmdlen = (int)chained.lengths[4];
    }
}

int crisp_web_chain_run(void) {
    clrtrp();
    if (!*(const unsigned char *)progRAM) return 256;
    restoring = 1;
    return basic(progRAM, chained.top, (void *)-1);
}
