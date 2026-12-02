/* Original CrispBASIC transport instrumentation, BSD-3-Clause.
 * The interpreter writes once; the browser reads the committed byte count.
 * SDL still receives every VDU byte through its unchanged event queue.
 */
#include <stdint.h>
#include <stdlib.h>
#include <string.h>
#include <setjmp.h>
#include <emscripten/emscripten.h>
#include <emscripten/html5.h>
#include <SDL.h>
#include "vdu-stream.h"
extern int putkey(char);
extern int crisp_sdl_main(int, char **);
extern void crisp_sdl_shutdown(void);
extern void oswrch(unsigned char);
extern int vpoint(int, int), vtint(int, int), vgetc(int, int), widths(unsigned char *, int), oskey(int);
extern void getcsr(int *, int *), mouse(int *, int *, int *);
extern void mouseon(int), mouseoff(void), mouseto(int, int);
extern void sound(short, signed char, unsigned char, unsigned char), quiet(void);
extern void envel(signed char *);
extern void trap(void), crisp_sdl_stream_notify_exit(int);
extern jmp_buf env;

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

/* A single request mailbox is ordered against the byte ring's published
 * position. Only the main thread submits; only the SDL interpreter worker
 * executes. Release/acquire publication protects every argument and result. */
static int32_t crisp_request_buffer[20];
/* WIDTH's byte payload is separate from the fixed integer mailbox. Include
 * trailing zero bytes for the pinned renderer's bounded UTF-8 conversion. */
#define CRISP_SDL_REQUEST_TEXT_CAPACITY 65536u
static unsigned char crisp_request_bytes[CRISP_SDL_REQUEST_TEXT_CAPACITY + 4];
static uint32_t crisp_request_length;
static uint32_t crisp_request_state, crisp_request_operation, crisp_request_boundary;
static uint32_t crisp_dispatch_active;
static SDL_threadID crisp_dispatch_thread;
static const unsigned char crisp_request_counts[16][2] = {
    {2,1}, {2,1}, {1,1}, {0,1}, {0,3}, {1,0},
    {4,0}, {14,0}, {0,0}, {1,0}, {0,0}, {2,0},
    {0,1}, {0,1}, {2,1}, {0,1}
};

static int crisp_request_cancelled(void) {
    return __atomic_load_n(&crisp_stream_cancelled, __ATOMIC_ACQUIRE) != 0;
}

/* Called by the pinned event-queue adapter, including its bounded semaphore
 * waits. A shutdown wake must never be lost to a later synchronous request.
 * Only the owning worker may jump to the frame established by stream_run. */
void crisp_sdl_stream_check_cancelled(void) {
    if (__atomic_load_n(&crisp_dispatch_active, __ATOMIC_ACQUIRE) &&
        SDL_ThreadID() == crisp_dispatch_thread && crisp_request_cancelled()) longjmp(env, 130);
}

static int crisp_request_key(int32_t wait, int indefinitely) {
    if (!indefinitely && wait < 0) return oskey(wait);
    const uint64_t start = SDL_GetTicks64();
    for (;;) {
        /* Poll through the original queue reader; avoid its internal trap
         * loop so cancellation also works while a compiled GET waits. */
        const int key = oskey(0);
        if (key >= 0) return key;
        if (crisp_request_cancelled()) return -1;
        if (!indefinitely && SDL_GetTicks64() - start >= (uint64_t)(uint32_t)wait * 10u) return -1;
        SDL_Delay(5);
        crisp_sdl_stream_check_cancelled();
        trap();
    }
}

static void crisp_request_run(void) {
    int32_t *a = crisp_request_buffer, *r = crisp_request_buffer + 16;
    /* A display event is also a fence for earlier queued oswrch commands.
     * Input/timing/audio must observe preceding drawing just like readback. */
    if (crisp_request_operation != 1 && crisp_request_operation != 2 &&
        crisp_request_operation != 5 && crisp_request_operation != 12 &&
        crisp_request_operation != 13 && crisp_request_operation != 14 &&
        crisp_request_operation != 15) getcsr(NULL, NULL);
    crisp_sdl_stream_check_cancelled();
    switch (crisp_request_operation) {
        case 1: r[0] = vpoint(a[0], a[1]); break;
        case 2: r[0] = vtint(a[0], a[1]); break;
        case 3: r[0] = crisp_request_key(a[0], 0); break;
        case 4: r[0] = crisp_request_key(0, 1); break;
        case 5: mouse(&r[0], &r[1], &r[2]); break;
        case 6: {
            if (a[0] < 0) SDL_Delay(0);
            else {
                const uint64_t start = SDL_GetTicks64(), duration = (uint64_t)(uint32_t)a[0] * 10u;
                do { crisp_sdl_stream_check_cancelled(); trap(); SDL_Delay(1); }
                while (SDL_GetTicks64() - start < duration);
            }
            break;
        }
        case 7: sound((short)a[0], (signed char)a[1], (unsigned char)a[2], (unsigned char)a[3]); break;
        case 8: {
            signed char envelope[14];
            for (int i = 0; i < 14; ++i) envelope[i] = (signed char)a[i];
            envel(envelope); break;
        }
        case 9: quiet(); break;
        case 10: mouseon(a[0]); break;
        case 11: mouseoff(); break;
        case 12: mouseto(a[0], a[1]); break;
        case 13: getcsr(&r[0], NULL); break;
        case 14: getcsr(NULL, &r[0]); break;
        case 15: r[0] = vgetc(a[0], a[1]); break;
        case 16: r[0] = widths(crisp_request_bytes, (int)crisp_request_length); break;
    }
    __atomic_store_n(&crisp_request_state, 2, __ATOMIC_RELEASE);
}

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
static int crisp_sdl_stream_finish(int code) {
    /* Keep the owning jump frame live through the final queue push. Shutdown
     * may cancel the main loop while that queue is full, just as for a query. */
    if (!crisp_request_cancelled()) crisp_sdl_stream_notify_exit(code);
    __atomic_store_n(&crisp_dispatch_active, 0, __ATOMIC_RELEASE);
    return code;
}

int crisp_sdl_stream_run(void) {
    /* Upstream SOUND and display calls can trap during shutdown. The normal
     * BASIC evaluator owns this jump target in source mode; the compiled
     * bridge establishes its own target without running a BASIC program. */
    const int trapped = setjmp(env);
    if (trapped) {
        return crisp_sdl_stream_finish(crisp_request_cancelled() ? 130 :
            trapped > 0 && trapped < 256 ? trapped : 1);
    }
    crisp_dispatch_thread = SDL_ThreadID();
    __atomic_store_n(&crisp_dispatch_active, 1, __ATOMIC_RELEASE);
    __atomic_store_n(&crisp_stream_ready, 1, __ATOMIC_RELEASE);
    for (;;) {
        if (crisp_request_cancelled()) {
            return crisp_sdl_stream_finish(130);
        }
        trap();
        if (__atomic_load_n(&crisp_request_state, __ATOMIC_ACQUIRE) == 1 &&
            __atomic_load_n(&crisp_stream_tail, __ATOMIC_RELAXED) == crisp_request_boundary)
            crisp_request_run();
        const int byte = crisp_stream_read();
        if (byte >= 0) oswrch((unsigned char)byte);
        else if (byte == -1) SDL_Delay(1);
        else {
            return crisp_sdl_stream_finish(byte == -2 ? 0 : 130);
        }
    }
}

EMSCRIPTEN_KEEPALIVE int32_t *crisp_sdl_request_buffer(void) { return crisp_request_buffer; }
EMSCRIPTEN_KEEPALIVE uint32_t crisp_sdl_request_revision(void) { return 2; }
EMSCRIPTEN_KEEPALIVE unsigned char *crisp_sdl_request_bytes_buffer(void) { return crisp_request_bytes; }
EMSCRIPTEN_KEEPALIVE uint32_t crisp_sdl_request_bytes_capacity(void) { return CRISP_SDL_REQUEST_TEXT_CAPACITY; }
EMSCRIPTEN_KEEPALIVE uint32_t crisp_sdl_request_state(void) {
    return __atomic_load_n(&crisp_request_state, __ATOMIC_ACQUIRE);
}
EMSCRIPTEN_KEEPALIVE int crisp_sdl_request_submit(int operation, int arguments, int results) {
    if (operation < 1 || operation > 16 || (operation == 16
        ? arguments < 0 || (uint32_t)arguments > CRISP_SDL_REQUEST_TEXT_CAPACITY
        : arguments != crisp_request_counts[operation - 1][0]) ||
        results != crisp_request_counts[operation - 1][1]) return -1;
    if (!__atomic_load_n(&crisp_stream_ready, __ATOMIC_ACQUIRE) ||
        __atomic_load_n(&crisp_request_state, __ATOMIC_ACQUIRE) == 1 ||
        __atomic_load_n(&crisp_stream_closed, __ATOMIC_ACQUIRE) || crisp_request_cancelled()) return 0;
    crisp_request_operation = (uint32_t)operation;
    if (operation == 16) {
        crisp_request_length = (uint32_t)arguments;
        memset(crisp_request_bytes + crisp_request_length, 0, 4);
    }
    crisp_request_boundary = __atomic_load_n(&crisp_stream_head, __ATOMIC_ACQUIRE);
    __atomic_store_n(&crisp_request_state, 1, __ATOMIC_RELEASE);
    return 1;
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
