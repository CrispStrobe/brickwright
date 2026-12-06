/* Original CrispBASIC transport instrumentation, BSD-3-Clause.
 * The interpreter writes once; the browser reads the committed byte count.
 * SDL still receives every VDU byte through its unchanged event queue.
 */
#include <stdint.h>
#include <stdlib.h>
#include <string.h>
#include <setjmp.h>
#include <unistd.h>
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
extern void trap(void), crisp_sdl_stream_notify_exit(int), error(int, const char *);
extern void oscli(char *);
extern char *szLibrary, *szLoadDir, *szUserDir, *szTempDir, *szCmdLine;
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
/* Words 0-15 arguments, 16-19 results, 20 status (revision 5; revision 4
 * kept the status in word 19 and had at most three results). */
static int32_t crisp_request_buffer[21];
/* WIDTH's byte payload is separate from the fixed integer mailbox. Include
 * trailing zero bytes for the pinned renderer's bounded UTF-8 conversion. */
#define CRISP_SDL_REQUEST_TEXT_CAPACITY 65536u
static unsigned char crisp_request_bytes[CRISP_SDL_REQUEST_TEXT_CAPACITY + 4];
static uint32_t crisp_request_length;
static uint32_t crisp_request_state, crisp_request_operation, crisp_request_boundary;
/* Revision 4 Escape reporting. While the compiled program has an error
 * handler it turns report mode on (operation 21). Upstream trap() still
 * detects and acknowledges Escape exactly as the reference does (clear the
 * flag, flush the keyboard queue, quiet(), close *EXEC) and raises error 17;
 * crisp_sdl_stream_run catches that jump and completes the current or next
 * request with status 17 (crisp_request_buffer[20]) instead of ending. */
static int crisp_escape_report, crisp_escape_pending;
static volatile int crisp_request_running;
static uint32_t crisp_dispatch_active;
static SDL_threadID crisp_dispatch_thread;
static const unsigned char crisp_request_counts[24][2] = {
    {2,1}, {2,1}, {1,1}, {0,1}, {0,3}, {1,0},
    {4,0}, {14,0}, {0,0}, {1,0}, {0,0}, {2,0},
    {0,1}, {0,1}, {2,1}, {0,1}, {1,0}, {1,0}, {0,1}, {0,0}, {1,0},
    {0,0} /* 22: SYS, defined by its own slice */, {2,0}, {0,4}
};
/* The pinned interpreter's Boolean flags byte. Its ESCDIS bit is the state
 * that *ESC ON/OFF changes; putkey() then queues byte 27 instead of setting
 * the Escape condition. Revision 3 changes only that bit. */
/* In the pinned WASM headers (bin/wasm/BBC.h) this byte is not a separate
 * object: @flags% lives in the system-variable list at byte offset 183. */
extern int sysvar[];
#define CRISP_SDL_FLAGS ((unsigned char *)((char *)sysvar + 183))
#define CRISP_SDL_ESCDIS 0x40
/* *KEY strings: (char ***)(stavar + 424) in bin/wasm/bbcsdl.h. */
extern int stavar[];
#define CRISP_SDL_KEYSTR (*(char ***)((char *)stavar + 424))
/* *SYS stores its value in the char at sysvar+181 (bin/wasm/bbcsdl.h). */
#define CRISP_SDL_SYSFLG ((volatile char *)((char *)sysvar + 181))
/* Revision 5 host OS services. errtxt (stavar+364, bin/wasm/BBC.h) is the
 * message the reference's error() stored; platform is sysvar+348. */
#define CRISP_SDL_ERRTXT (*(const char **)((char *)stavar + 364))
#define CRISP_SDL_PLATFORM (*(unsigned int *)((char *)sysvar + 348))
static unsigned char crisp_os_error[256];
static uint32_t crisp_os_error_length;
static char crisp_os_cwd[4100];
/* Revision 5 events (bin/wasm/bbcsdl.h): timtrp, clotrp, siztrp, systrp and
 * moutrp are consecutive heapptrs at stavar+388..404; eventq is the int ring
 * at stavar+432; evtqw/evtqr are the bytes at vduvar+205/206. The upstream
 * SDL thread queues events with putevt() only while the matching trap is
 * nonzero, so operation 23 stores the compiled handler id there in place of
 * a BASIC text address, and the unchanged event code does the rest. */
extern int vduvar[];
#define CRISP_SDL_TRAP(kind) (*(volatile int *)((char *)stavar + 384 + 4 * (kind)))
#define CRISP_SDL_EVENTQ (*(int **)((char *)stavar + 432))
#define CRISP_SDL_EVTQW (*(volatile unsigned char *)((char *)vduvar + 205))
#define CRISP_SDL_EVTQR (*(volatile unsigned char *)((char *)vduvar + 206))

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
    r[0] = r[1] = r[2] = r[3] = r[4] = 0;
    if (crisp_request_operation == 21 && !a[0] && crisp_escape_pending) {
        /* The handler is gone: an Escape still pending ends the program as
         * an untrapped error 17, exactly as without report mode. */
        crisp_escape_report = crisp_escape_pending = 0;
        error(17, NULL);
    }
    if (crisp_request_operation == 21) crisp_escape_report = a[0] != 0;
    if (crisp_request_operation == 41) {
        /* Host text needs no display fence and never raises an error. */
        const unsigned char *text = NULL;
        uint32_t length = 0, platform;
        char cwd[4100];
        switch (a[0]) {
            case 0: text = crisp_os_error; length = crisp_os_error_length; break;
            case 1: text = (const unsigned char *)szLibrary; break;
            case 2: text = (const unsigned char *)szLoadDir; break;
            case 3: text = (const unsigned char *)szUserDir; break;
            case 4: text = (const unsigned char *)szTempDir; break;
            case 5: text = (const unsigned char *)szCmdLine; break;
            case 6: platform = CRISP_SDL_PLATFORM; text = (const unsigned char *)&platform; length = 4; break;
            case 7: if (getcwd(cwd, sizeof cwd)) text = (const unsigned char *)cwd; break;
        }
        if (text && a[0] >= 1 && a[0] != 6) length = (uint32_t)strlen((const char *)text);
        if (length > 65536u) length = 0;
        r[0] = (int32_t)length;
        for (uint32_t i = 0; i < 8; ++i) {
            const uint32_t at = (uint32_t)a[1] + i;
            if (a[1] >= 0 && at < length) r[1 + i / 4] |= (int32_t)((uint32_t)text[at] << (8 * (i % 4)));
        }
        __atomic_store_n(&crisp_request_state, 2, __ATOMIC_RELEASE);
        return;
    }
    /* Operation 23 only changes trap state and never reports Escape; a
     * pending Escape stays pending for the next other request. */
    if (crisp_escape_report && crisp_escape_pending && crisp_request_operation != 23) {
        /* An Escape that arrived between requests interrupts the statement
         * that issues the next request, before it takes effect. */
        crisp_escape_pending = 0;
        r[4] = 17;
        __atomic_store_n(&crisp_request_state, 2, __ATOMIC_RELEASE);
        return;
    }
    crisp_request_running = 1;
    /* A display event is also a fence for earlier queued oswrch commands.
     * Input/timing/audio must observe preceding drawing just like readback. */
    if (crisp_request_operation != 1 && crisp_request_operation != 2 &&
        crisp_request_operation != 5 && crisp_request_operation != 12 &&
        crisp_request_operation != 13 && crisp_request_operation != 14 &&
        crisp_request_operation != 15 && crisp_request_operation != 23 &&
        crisp_request_operation != 24) getcsr(NULL, NULL);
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
        case 17:
            if (a[0]) __atomic_or_fetch(CRISP_SDL_FLAGS, CRISP_SDL_ESCDIS, __ATOMIC_SEQ_CST);
            else __atomic_and_fetch(CRISP_SDL_FLAGS, (unsigned char)~CRISP_SDL_ESCDIS, __ATOMIC_SEQ_CST);
            break;
        case 18: *CRISP_SDL_SYSFLG = (char)a[0]; break;
        /* @flags% is the int at sysvar+180: tempo, *SYS, *REFRESH, flags. */
        case 19: memcpy(&r[0], (char *)sysvar + 180, sizeof r[0]); break;
        case 20: {
            /* As bbccli.c *KEY: replace slot n with malloc'd parsed bytes
             * plus a NUL, or leave it empty for an empty definition. */
            if (crisp_request_bytes[0] < 1 || crisp_request_bytes[0] > 24) break;
            char **slot = CRISP_SDL_KEYSTR + crisp_request_bytes[0];
            free(*slot); *slot = NULL;
            if (crisp_request_length > 1) {
                *slot = malloc(crisp_request_length);
                if (*slot) {
                    memcpy(*slot, crisp_request_bytes + 1, crisp_request_length - 1);
                    (*slot)[crisp_request_length - 1] = 0;
                }
            }
            break;
        }
        case 21: break;
        case 40: {
            /* The reference oscli() on the exact command text. Its BASIC
             * errors complete this request with the error number; the text
             * stays for operation 41. Escape, cancellation and QUIT jumps
             * continue to the outer handler. */
            jmp_buf saved;
            int code;
            crisp_request_bytes[crisp_request_length] = 13;
            crisp_os_error_length = 0;
            memcpy(&saved, &env, sizeof env);
            code = setjmp(env);
            if (code == 0) oscli((char *)crisp_request_bytes);
            memcpy(&env, &saved, sizeof env);
            if (code != 0) {
                if (code < 0 || code > 255 || code == 17 || crisp_request_cancelled()) longjmp(env, code);
                const char *text = CRISP_SDL_ERRTXT;
                uint32_t n = 0;
                while (text && text[n] && n < sizeof crisp_os_error) { crisp_os_error[n] = (unsigned char)text[n]; ++n; }
                crisp_os_error_length = n;
                r[0] = code;
            }
            break;
        }
        case 42:
            memcpy(crisp_os_cwd, crisp_request_bytes, crisp_request_length);
            crisp_os_cwd[crisp_request_length] = 0;
            r[0] = chdir(crisp_os_cwd) != 0;
            break;
        case 23:
            if (a[0] >= 1 && a[0] <= 5) __atomic_store_n(&CRISP_SDL_TRAP(a[0]), a[1], __ATOMIC_SEQ_CST);
            break;
        case 24: {
            /* getevt() in bbcmos.c, which is static: dequeue one (handler,
             * @msg%, @wparam%, @lparam%) entry from the 32-slot ring. */
            unsigned char al = CRISP_SDL_EVTQR;
            int *queue = CRISP_SDL_EVENTQ;
            if (al == CRISP_SDL_EVTQW || queue == NULL) break;
            const int index = al >> 2;
            r[3] = queue[index];
            r[1] = queue[index + 1];
            r[2] = queue[index + 64];
            r[0] = queue[index + 65];
            CRISP_SDL_EVTQR = (unsigned char)(al + 8);
            break;
        }
    }
    crisp_request_running = 0;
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
    if (trapped == 17 && crisp_escape_report && !crisp_request_cancelled()) {
        /* trap() has acknowledged the Escape. Report it to the compiled
         * program and keep dispatching, as a trapped BASIC error would. */
        if (crisp_request_running) {
            crisp_request_running = 0;
            crisp_request_buffer[16] = crisp_request_buffer[17] = crisp_request_buffer[18] = 0;
            crisp_request_buffer[19] = 0;
            crisp_request_buffer[20] = 17;
            __atomic_store_n(&crisp_request_state, 2, __ATOMIC_RELEASE);
        } else crisp_escape_pending = 1;
    } else if (trapped) {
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
EMSCRIPTEN_KEEPALIVE uint32_t crisp_sdl_request_revision(void) { return 5; }
/* Test hook: post an SDL event that the browser cannot produce itself into
 * the upstream event loop. The reference interpreter and compiled programs
 * then see it through the same unchanged bbcsdl.c code. 1: SDL_QUIT (window
 * close; Emscripten turns a page close into SDL_APP_TERMINATING instead).
 * 2: SDL_WINDOWEVENT a with data1 b, data2 c. 3: SDL_MULTIGESTURE with
 * dDist a/65536 at normalized (b, c)/65536. */
EMSCRIPTEN_KEEPALIVE int crisp_sdl_test_push_event(int kind, int a, int b, int c) {
    SDL_Event event;
    memset(&event, 0, sizeof event);
    if (kind == 1) event.type = SDL_QUIT;
    else if (kind == 2) {
        event.type = SDL_WINDOWEVENT;
        event.window.event = (Uint8)a;
        event.window.data1 = b;
        event.window.data2 = c;
        SDL_Window *window = *(SDL_Window **)((char *)sysvar + 60);
        event.window.windowID = window ? SDL_GetWindowID(window) : 0;
    } else if (kind == 3) {
        event.type = SDL_MULTIGESTURE;
        event.mgesture.dDist = (float)a / 65536.0f;
        event.mgesture.x = (float)b / 65536.0f;
        event.mgesture.y = (float)c / 65536.0f;
        event.mgesture.numFingers = 2;
    } else return -1;
    event.common.timestamp = SDL_GetTicks();
    return SDL_PushEvent(&event);
}
EMSCRIPTEN_KEEPALIVE unsigned char *crisp_sdl_request_bytes_buffer(void) { return crisp_request_bytes; }
EMSCRIPTEN_KEEPALIVE uint32_t crisp_sdl_request_bytes_capacity(void) { return CRISP_SDL_REQUEST_TEXT_CAPACITY; }
EMSCRIPTEN_KEEPALIVE uint32_t crisp_sdl_request_state(void) {
    return __atomic_load_n(&crisp_request_state, __ATOMIC_ACQUIRE);
}
EMSCRIPTEN_KEEPALIVE int crisp_sdl_request_submit(int operation, int arguments, int results) {
    if (operation >= 40 && operation <= 42) {
        /* Revision 5: 40 and 42 carry bytes, 41 two integers. */
        if (operation == 41 ? arguments != 2 || results != 3
            : arguments < 0 || (uint32_t)arguments > (operation == 42 ? 4096u : CRISP_SDL_REQUEST_TEXT_CAPACITY) || results != 1)
            return -1;
    } else if (operation < 1 || operation > 24 || operation == 22 || (operation == 16 || operation == 20
        ? arguments < (operation == 20) || (uint32_t)arguments > (operation == 20 ? 1024u : CRISP_SDL_REQUEST_TEXT_CAPACITY)
        : arguments != crisp_request_counts[operation - 1][0]) ||
        results != crisp_request_counts[operation - 1][1]) return -1;
    if (!__atomic_load_n(&crisp_stream_ready, __ATOMIC_ACQUIRE) ||
        __atomic_load_n(&crisp_request_state, __ATOMIC_ACQUIRE) == 1 ||
        __atomic_load_n(&crisp_stream_closed, __ATOMIC_ACQUIRE) || crisp_request_cancelled()) return 0;
    crisp_request_operation = (uint32_t)operation;
    if (operation == 16 || operation == 20 || operation == 40 || operation == 42) {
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
