/* SPDX-License-Identifier: BSD-3-Clause
 * Test-only Linux SDL event driver. It calls public SDL2 APIs and never
 * modifies BASIC source, interpreter memory, or a distributed runtime.
 * Activation requires an exact original IDE argv entry in /proc/self/cmdline;
 * child BASIC programs inherit the environment but cannot consume commands.
 */
#define _GNU_SOURCE
#include <SDL.h>
#include <dlfcn.h>
#include <errno.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>
#include <unistd.h>

static int eligible = -1, title_seen, ready;
static unsigned frames, last_command_frame;
static unsigned long long titled_at, last_command;
static long command_offset;
static char capture_name[40];
static char pending_title[4096];
static int title_pending;

static unsigned long long milliseconds(void) {
    struct timespec time;
    if (clock_gettime(CLOCK_MONOTONIC, &time)) return 0;
    return (unsigned long long)time.tv_sec * 1000 + (unsigned long long)time.tv_nsec / 1000000;
}
static int has_argument(const char *path) {
    if (!path || !*path) return 0;
    FILE *file = fopen("/proc/self/cmdline", "rb");
    if (!file) return 0;
    char command[65536];
    size_t count = fread(command, 1, sizeof(command), file);
    fclose(file);
    int found = 0;
    for (size_t offset = 0; offset < count;) {
        char *end = memchr(command + offset, 0, count - offset);
        if (!end) break;
        if (!strcmp(command + offset, path)) found = 1;
        offset = (size_t)(end - command) + 1;
    }
    return found;
}
static int active(void) {
    if (eligible >= 0) return eligible;
    const char *gate = getenv("CRISP_IDE_TEST_PROCESS_GATE");
    if (!gate) {
        eligible = has_argument(getenv("CRISP_IDE_TEST_ORIGINAL"));
        return eligible;
    }
    /* A package extracts to an unpredictable private directory. The verifier
     * first proves descendant PID, executable identity and every extracted
     * resource hash, then atomically publishes this exact PID/argv gate.
     * Before that proof the helper may only remember a title, never inject
     * input or capture pixels. Descendant BASIC programs cannot use the gate. */
    FILE *file = fopen(gate, "rb");
    if (!file) return 0;
    char content[8192];
    size_t count = fread(content, 1, sizeof(content) - 1, file);
    int extra = fgetc(file);
    fclose(file);
    content[count] = 0;
    const char header[] = "CRISP_IDE_TEST_PROCESS_V1\n";
    if (extra != EOF || count < sizeof(header) || strncmp(content, header, sizeof(header) - 1)) {
        eligible = 0; return 0;
    }
    errno = 0;
    char *end;
    long selected = strtol(content + sizeof(header) - 1, &end, 10);
    if (errno || selected <= 0 || *end != '\n') { eligible = 0; return 0; }
    char *path = end + 1, *newline = strchr(path, '\n');
    if (!newline || newline[1] || !*path) { eligible = 0; return 0; }
    *newline = 0;
    eligible = selected == (long)getpid() && has_argument(path);
    return eligible;
}
static void record_at(const char *environment, const char *kind, const char *detail) {
    const char *path = getenv(environment);
    if (!path) return;
    FILE *file = fopen(path, "a");
    if (!file) return;
    fprintf(file, "%llu\t%ld\t%s\t%s\n", milliseconds(), (long)getpid(), kind, detail);
    fclose(file);
}
static void record(const char *kind, const char *detail) {
    record_at("CRISP_IDE_TEST_LOG", kind, detail);
}
static void publish_title(void) {
    if (!title_pending) return;
    title_pending = 0;
    record("TITLE", pending_title);
    const char *expected = getenv("CRISP_IDE_TEST_DOCUMENT");
    if (expected && strstr(pending_title, expected) && strstr(pending_title, " - SDLIDE version ")) {
        title_seen = 1;
        titled_at = milliseconds();
    }
}
/* Passive exit observer for exactly the generated child file. No child
 * event injection, memory changes, output rewriting, or status replacement.
 * GNU on_exit observes the actual status when main returns normally. */
static void child_exit(int status, void *unused) {
    (void)unused;
    char value[32];
    snprintf(value, sizeof(value), "%d", status);
    record_at("CRISP_IDE_TEST_CHILD_LOG", "EXIT", value);
}
__attribute__((constructor)) static void observe_child(void) {
    if (has_argument(getenv("CRISP_IDE_TEST_CHILD"))) on_exit(child_exit, NULL);
}
void SDL_SetWindowTitle(SDL_Window *window, const char *title) {
    static void (*original)(SDL_Window *, const char *);
    if (!original) original = dlsym(RTLD_NEXT, "SDL_SetWindowTitle");
    original(window, title);
    if (snprintf(pending_title, sizeof(pending_title), "%s", title) < (int)sizeof(pending_title)) title_pending = 1;
    if (!active()) return;
    publish_title();
}
static int hexadecimal(int character) {
    if (character >= '0' && character <= '9') return character - '0';
    if (character >= 'a' && character <= 'f') return character - 'a' + 10;
    return -1;
}
static void command(const char *line) {
    SDL_Event event;
    memset(&event, 0, sizeof(event));
    if (!strncmp(line, "TEXT ", 5)) {
        size_t length = strlen(line + 5);
        if (!length || length > 62 || length % 2) { record("ERROR", "Invalid text length"); return; }
        event.type = SDL_TEXTINPUT;
        for (size_t index = 0; index < length; index += 2) {
            int high = hexadecimal(line[index + 5]), low = hexadecimal(line[index + 6]);
            if (high < 0 || low < 0 || (high == 0 && low == 0)) { record("ERROR", "Invalid text byte"); return; }
            event.text.text[index / 2] = (char)(high * 16 + low);
        }
    } else if (!strncmp(line, "KEY ", 4)) {
        event.type = SDL_KEYDOWN;
        event.key.state = SDL_PRESSED;
        if (!strcmp(line + 4, "CTRL_A")) { event.key.keysym.sym = SDLK_a; event.key.keysym.mod = KMOD_CTRL; }
        else if (!strcmp(line + 4, "CTRL_S")) { event.key.keysym.sym = SDLK_s; event.key.keysym.mod = KMOD_CTRL; }
        else if (!strcmp(line + 4, "RETURN")) event.key.keysym.sym = SDLK_RETURN;
        else if (!strcmp(line + 4, "F9")) event.key.keysym.sym = SDLK_F9;
        else { record("ERROR", "Unknown key"); return; }
    } else if (!strcmp(line, "QUIT")) {
        event.type = SDL_QUIT;
    } else if (!strncmp(line, "CAPTURE ", 8)) {
        const char *name = line + 8;
        if (!*name || strlen(name) >= sizeof(capture_name) || strspn(name, "abcdefghijklmnopqrstuvwxyz0123456789-") != strlen(name)) {
            record("ERROR", "Invalid capture name"); return;
        }
        strcpy(capture_name, name);
        record("COMMAND", line);
        return;
    } else { record("ERROR", "Unknown command"); return; }
    if (SDL_PushEvent(&event) != 1) record("ERROR", SDL_GetError());
    else record("COMMAND", line);
}
void SDL_PumpEvents(void) {
    static void (*original)(void);
    if (!original) original = dlsym(RTLD_NEXT, "SDL_PumpEvents");
    original();
    if (!active()) return;
    publish_title();
    unsigned long long now = milliseconds();
    if (!ready && title_seen && frames >= 2 && now - titled_at >= 300) {
        ready = 1;
        record("READY", "Original document title and rendered frames observed");
    }
    /* Return/selection handlers intentionally flush queued keyboard bytes.
     * Wait for a later rendered frame and a human-scale interval before the
     * next input, rather than flooding SDL's queue ahead of BASIC's handler. */
    if (!ready || now - last_command < 500 || (last_command && frames == last_command_frame)) return;
    const char *path = getenv("CRISP_IDE_TEST_COMMANDS");
    if (!path) return;
    FILE *file = fopen(path, "r");
    if (!file) return;
    if (fseek(file, command_offset, SEEK_SET)) { fclose(file); return; }
    char line[256];
    if (fgets(line, sizeof(line), file) && strchr(line, '\n')) {
        command_offset = ftell(file);
        line[strcspn(line, "\r\n")] = 0;
        command(line);
        last_command = now;
        last_command_frame = frames;
    }
    fclose(file);
}
void SDL_RenderPresent(SDL_Renderer *renderer) {
    static void (*original)(SDL_Renderer *);
    if (!original) original = dlsym(RTLD_NEXT, "SDL_RenderPresent");
    if (active()) {
        frames++;
        if (*capture_name) {
            const char *directory = getenv("CRISP_IDE_TEST_CAPTURES");
            int width = 0, height = 0;
            char path[4096];
            if (directory && !SDL_GetRendererOutputSize(renderer, &width, &height) &&
                width > 0 && height > 0 && width <= 4096 && height <= 4096 &&
                snprintf(path, sizeof(path), "%s/%s.ppm", directory, capture_name) < (int)sizeof(path)) {
                unsigned char *pixels = malloc((size_t)width * height * 4);
                if (pixels && !SDL_RenderReadPixels(renderer, NULL, SDL_PIXELFORMAT_ARGB8888, pixels, width * 4)) {
                    FILE *file = fopen(path, "wb");
                    if (file) {
                        fprintf(file, "P6\n%d %d\n255\n", width, height);
                        for (int index = 0; index < width * height; index++) {
                            fputc(pixels[index * 4 + 2], file);
                            fputc(pixels[index * 4 + 1], file);
                            fputc(pixels[index * 4], file);
                        }
                        fclose(file);
                        record("CAPTURED", capture_name);
                        *capture_name = 0;
                    }
                }
                free(pixels);
            }
        }
    }
    original(renderer);
}
