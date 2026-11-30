/* Original CrispBASIC transport instrumentation, BSD-3-Clause.
 * The interpreter writes once; the browser reads the committed byte count.
 * SDL still receives every VDU byte through its unchanged event queue.
 */
#include <stdint.h>
#include <stdlib.h>
#include <string.h>
#include <emscripten/emscripten.h>
#include <emscripten/html5.h>
#include <SDL.h>
#include "vdu-stream.h"
extern int putkey(char);
extern int crisp_sdl_main(int, char **);
extern void crisp_sdl_shutdown(void);
extern void oswrch(unsigned char);

/* SDL 2.28.4 uses the literal selector #canvas. Bind that selector inside this
 * modularized Emscripten instance so the caller's canvas is authoritative,
 * including custom IDs and multiple independent displays on the same page.
 * The SDK documents specialHTMLTargets for exactly these local mappings. */
EM_JS_DEPS(crisp_canvas_target, "$specialHTMLTargets");
EM_JS(void, crisp_sdl_bind_canvas, (void), {
    specialHTMLTargets['#canvas'] = Module['canvas'];
});

#define CRISP_SDL_CAPTURE_LIMIT (16u * 1024u * 1024u)
static unsigned char crisp_capture[CRISP_SDL_CAPTURE_LIMIT];
static uint32_t crisp_capture_length;
static uint32_t crisp_capture_overflow;
static uint32_t crisp_finished;
static uint32_t crisp_ready_for_input;
static int32_t crisp_exit_code;
static int crisp_capture_enabled;
static int crisp_startup_failed;
static int crisp_disposed;

void crisp_sdl_capture(unsigned char byte) {
    if (!crisp_capture_enabled) return;
    uint32_t length = __atomic_load_n(&crisp_capture_length, __ATOMIC_RELAXED);
    if (length == CRISP_SDL_CAPTURE_LIMIT) {
        __atomic_store_n(&crisp_capture_overflow, 1, __ATOMIC_RELEASE);
        return;
    }
    crisp_capture[length] = byte;
    __atomic_store_n(&crisp_capture_length, length + 1, __ATOMIC_RELEASE);
}

void crisp_sdl_complete(int32_t code) {
    crisp_exit_code = code;
    __atomic_store_n(&crisp_finished, 1, __ATOMIC_RELEASE);
}

void crisp_sdl_input_ready(void) {
    const char *capture = getenv("CRISP_BASIC_CAPTURE_VDU");
    crisp_capture_enabled = capture && strcmp(capture, "1") == 0;
    __atomic_store_n(&crisp_ready_for_input, 1, __ATOMIC_RELEASE);
}

EMSCRIPTEN_KEEPALIVE unsigned char *crisp_sdl_output(void) { return crisp_capture; }
EMSCRIPTEN_KEEPALIVE uint32_t crisp_sdl_output_length(void) {
    return __atomic_load_n(&crisp_capture_length, __ATOMIC_ACQUIRE);
}
EMSCRIPTEN_KEEPALIVE uint32_t crisp_sdl_output_overflow(void) {
    return __atomic_load_n(&crisp_capture_overflow, __ATOMIC_ACQUIRE);
}
EMSCRIPTEN_KEEPALIVE uint32_t crisp_sdl_finished(void) {
    return __atomic_load_n(&crisp_finished, __ATOMIC_ACQUIRE);
}
EMSCRIPTEN_KEEPALIVE int32_t crisp_sdl_exit_code(void) { return crisp_exit_code; }
EMSCRIPTEN_KEEPALIVE int crisp_sdl_startup_failed(void) { return crisp_startup_failed; }
EMSCRIPTEN_KEEPALIVE int crisp_sdl_write_key(int value) {
    if (!__atomic_load_n(&crisp_ready_for_input, __ATOMIC_ACQUIRE)) return 0;
    return putkey((char)value);
}
int crisp_sdl_stream_enabled(void) {
    const char *stream = getenv("CRISP_BASIC_VDU_STREAM");
    return stream && strcmp(stream, "1") == 0;
}

/* This runs on the interpreter worker after the full SDL host initializes.
 * It shares oswrch and its display event queue with ordinary source execution.
 * It does not interpret producer bytes as BASIC, keys, strings or UTF-8. */
int crisp_sdl_stream_run(void) {
    __atomic_store_n(&crisp_stream_ready, 1, __ATOMIC_RELEASE);
    for (;;) {
        const int byte = crisp_stream_read();
        if (byte >= 0) oswrch((unsigned char)byte);
        else if (byte == -1) SDL_Delay(1);
        else return byte == -2 ? 0 : 130;
    }
}

EMSCRIPTEN_KEEPALIVE unsigned char *crisp_sdl_stream_buffer(void) { return crisp_stream_staging; }
EMSCRIPTEN_KEEPALIVE uint32_t crisp_sdl_stream_capacity(void) { return CRISP_SDL_STREAM_CAPACITY; }
EMSCRIPTEN_KEEPALIVE uint32_t crisp_sdl_stream_is_ready(void) {
    return __atomic_load_n(&crisp_stream_ready, __ATOMIC_ACQUIRE);
}
EMSCRIPTEN_KEEPALIVE uint32_t crisp_sdl_stream_write(uint32_t length) { return crisp_stream_write(length); }
EMSCRIPTEN_KEEPALIVE void crisp_sdl_stream_close(void) {
    __atomic_store_n(&crisp_stream_closed, 1, __ATOMIC_RELEASE);
}
EMSCRIPTEN_KEEPALIVE void crisp_sdl_stop(void) {
    __atomic_store_n(&crisp_stream_cancelled, 1, __ATOMIC_RELEASE);
    emscripten_cancel_main_loop();
    SDL_PauseAudio(1);
}

/* Run before PThread.terminateAllThreads: SDL owns joinable interpreter and
 * timer threads. The upstream shutdown releases its queue/semaphore waits,
 * joins those threads, and destroys its renderer, timers and audio devices.
 * Joining them after forcibly destroying the JS workers is invalid. */
EMSCRIPTEN_KEEPALIVE void crisp_sdl_dispose(void) {
    if (crisp_disposed) return;
    crisp_disposed = 1;
    crisp_sdl_stop();
    crisp_sdl_shutdown();
    /* BBCSDL adds a window fullscreen handler outside SDL's window handler
     * table. Remove every handler belonging to this Emscripten module. */
    emscripten_html5_remove_all_event_listeners();
}

int main(int argc, char **argv) {
    crisp_sdl_bind_canvas();
    /* Successful startup enters emscripten_set_main_loop and unwinds.
     * Early return must publish failure despite noExitRuntime=true. */
    int code = crisp_disposed ? 130 : crisp_sdl_main(argc, argv);
    crisp_startup_failed = 1;
    crisp_sdl_complete(code);
    return code;
}
