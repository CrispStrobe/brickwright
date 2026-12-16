/* SPDX-License-Identifier: BSD-3-Clause
 * Compile the production dispatcher and event-queue patch against a controlled
 * SDL synchronization mock. Every interleaving is driven by thread barriers,
 * not a guessed sleep. This is native concurrency evidence, not SDL rendering. */
#define _POSIX_C_SOURCE 200809L
#include <assert.h>
#include <errno.h>
#include <math.h>
#include <pthread.h>
#include <setjmp.h>
#include <stdarg.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <time.h>
#include <unistd.h>
#include "vdu-stream.h"

#define EMSCRIPTEN_KEEPALIVE
#define SDL_MUTEX_TIMEDOUT 1
#define SDL_FIRSTEVENT 0
#define SDL_LASTEVENT 65535
#define MAX_EVENTS 8
#define EVT_QUIT 100
#define KILL 1
#define ESCFLG 2
typedef uintptr_t SDL_threadID;
typedef int SDL_atomic_t;
typedef struct SDL_Window SDL_Window;
typedef struct { int unused; } SDL_Renderer;
typedef struct { int w, h; } SDL_Surface;
typedef struct { int unused; } SDL_Texture;
typedef struct { unsigned char r, g, b, a; } SDL_Color;
typedef int SDL_BlendMode;
typedef struct { int x, y, w, h; } SDL_Rect;
typedef struct { int closes; } TTF_Font;
typedef int SDL_bool;
typedef uint32_t SDL_AudioDeviceID;
typedef struct { int code; void *first; void *second; } SDL_Event;
typedef struct {
    pthread_mutex_t mutex;
    pthread_cond_t changed;
    unsigned value;
} MockSemaphore;
static MockSemaphore semaphore;
static MockSemaphore *Sema4 = &semaphore;
static pthread_mutex_t control = PTHREAD_MUTEX_INITIALIZER;
static pthread_cond_t changed = PTHREAD_COND_INITIALIZER;
static pthread_mutex_t futex_lock = PTHREAD_MUTEX_INITIALIZER;
static pthread_cond_t futex_changed = PTHREAD_COND_INITIALIZER;
static uint32_t crisp_stream_signal, crisp_refresh_signal;
static uint32_t crisp_event_room_signal;
static uint32_t crisp_event_ack_signal;
static uint32_t crisp_foreground_signal;
static uint32_t debug_shutdown;
static uint32_t crisp_stream_space_waiter;
static uint32_t crisp_stream_lifecycle;
static uint32_t crisp_request_operation;
static volatile int crisp_request_running;
static unsigned refresh_wakes;
static void emscripten_current_thread_process_queued_calls(void) {}
static unsigned scenario, stage, released, operation, hook_used, drains;
static uint32_t worker_done;
static int worker_result, nUserEv;
static size_t iResult = 42;
static unsigned decoded, fences, queries, sound_calls;
static int pending_sdl_event;
static unsigned quiet_calls, exit_events;
static int flags, bBackground, published_exit;
int bChanged;
static unsigned freed_surfaces, destroyed_textures, copied_textures;
static int crisp_disposed;
static unsigned font_cache_clears;
static void *progRAM, *userTOP;
static const unsigned char expected_bytes[] = {5, 6, 7, 8};
jmp_buf env;
int sysvar[128], stavar[128], vduvar[64];
unsigned int palette[256];
char *szLibrary, *szLoadDir, *szUserDir, *szTempDir, *szCmdLine;

enum { EM_FUNC_SIG_I, EM_FUNC_SIG_VI, EM_FUNC_SIG_V, EM_FUNC_SIG_II, EM_FUNC_SIG_VII, EM_FUNC_SIG_III, EM_FUNC_SIG_IIII };
#define SDL_HINT_RENDER_SCALE_QUALITY "SDL_RENDER_SCALE_QUALITY"

static int putkey(char value) {
    (void)value;
    abort();
}

static uint32_t SDL_GetWindowFlags(SDL_Window *window) {
    (void)window;
    abort();
}
static void SDL_SetWindowTitle(SDL_Window *window, const char *title) {
    (void)window;
    (void)title;
    abort();
}
static int SDL_CaptureMouse(SDL_bool enabled) {
    (void)enabled;
    abort();
}

static int SDL_SetHint(const char *name, const char *value) {
    (void)name;
    (void)value;
    abort();
}
static int SDL_HasEvents(uint32_t first, uint32_t last) {
    assert(first == SDL_FIRSTEVENT && last == SDL_LASTEVENT);
    return pending_sdl_event;
}
static int getcsr_(void) {
    return (int32_t)0xfedcbabeu;
}
static int vtint_(int x, int y) {
    assert(y == 9);
    return x < 0 ? -1 : 0x563412;
}
static int getchar_(int x, int y) {
    assert(x == 6 && y == 9);
    return 0xA3;
}

static uint64_t SDL_GetPerformanceCounter(void) {
    abort();
}

static void SDL_CloseAudioDevice(SDL_AudioDeviceID device) {
    (void)device;
    abort();
}
static int SDL_ComposeCustomBlendMode(int source, int destination, int operation,
        int source_alpha, int destination_alpha, int alpha_operation) {
    (void)source; (void)destination; (void)operation;
    (void)source_alpha; (void)destination_alpha; (void)alpha_operation;
    abort();
}
static int TTF_SizeUTF8(TTF_Font *font, const char *text, int *width, int *height) {
    assert(font && text[0] == 'A');
    *width = 13;
    *height = 17;
    return 0;
}
static SDL_Surface *TTF_RenderUTF8_Blended(TTF_Font *font, const char *text, SDL_Color fg) {
    assert(font && text[0] == 'A' && fg.r == 99);
    SDL_Surface *surface = malloc(sizeof *surface);
    assert(surface);
    *surface = (SDL_Surface){13, 17};
    return surface;
}
static SDL_Surface *TTF_RenderUTF8_Shaded(TTF_Font *font, const char *text, SDL_Color fg, SDL_Color bg) {
    assert(bg.a == 255);
    return TTF_RenderUTF8_Blended(font, text, fg);
}
static void SDL_FreeSurface(SDL_Surface *surface) {
    ++freed_surfaces;
    free(surface);
}
static SDL_Texture *SDL_CreateTextureFromSurface(SDL_Renderer *renderer, SDL_Surface *surface) {
    assert(renderer && surface->w == 13 && surface->h == 17);
    return malloc(sizeof(SDL_Texture));
}
static void SDL_DestroyTexture(SDL_Texture *texture) {
    ++destroyed_textures;
    free(texture);
}
static int SDL_SetTextureBlendMode(SDL_Texture *texture, SDL_BlendMode mode) {
    assert(texture && mode == 1);
    return 0;
}
static int SDL_RenderCopy(SDL_Renderer *renderer, SDL_Texture *texture, const SDL_Rect *source, const SDL_Rect *dest) {
    assert(renderer && texture && source && source->w == 5 && dest->y == 7);
    ++copied_textures;
    return 0;
}
static void TTF_CloseFont(TTF_Font *font) {
    assert(font->closes == 0);
    ++font->closes;
}
void crisp_web_clear_vdu_font_cache(void) {
    ++font_cache_clears;
}

static int emscripten_sync_run_in_main_runtime_thread(int signature, void *target, ...) {
    if (signature == EM_FUNC_SIG_I) return ((int (*)(void))target)();
    va_list args;
    va_start(args, target);
    const int first = va_arg(args, int);
    if (signature == EM_FUNC_SIG_II) {
        va_end(args);
        return ((int (*)(int))target)(first);
    }
    const int second = va_arg(args, int);
    if (signature == EM_FUNC_SIG_IIII) {
        const int third = va_arg(args, int);
        va_end(args);
        return ((int (*)(int, int, int))target)(first, second, third);
    }
    assert(signature == EM_FUNC_SIG_III);
    va_end(args);
    return ((int (*)(int, int))target)(first, second);
}
static int emscripten_futex_wake(void *address, int count) {
    assert(count == 1);
    if (address == &crisp_stream_lifecycle) return 0;
    if (address == &crisp_stream_space_waiter) {
        assert(__atomic_load_n(&crisp_stream_space_waiter, __ATOMIC_ACQUIRE) == 0);
        return 0;
    }
    if (address != &crisp_stream_signal && address != &crisp_refresh_signal &&
        address != &crisp_event_room_signal && address != &crisp_event_ack_signal &&
        address != &crisp_foreground_signal) {
        assert(__atomic_load_n((uint32_t *)address, __ATOMIC_ACQUIRE) == 2);
        return 0;
    }
    if (address == &crisp_refresh_signal) ++refresh_wakes;
    assert(pthread_mutex_lock(&futex_lock) == 0);
    assert(pthread_cond_signal(&futex_changed) == 0);
    assert(pthread_mutex_unlock(&futex_lock) == 0);
    return 0;
}

static int crisp_web_set_fullscreen(int fullscreen) {
    (void)fullscreen;
    abort();
}

int crisp_web_chain_stage(const unsigned char *bytes, size_t length, const char **message) {
    (void)bytes;
    (void)length;
    (void)message;
    abort();
}

int crisp_web_chain_run(void) {
    abort();
}

enum { NORMAL, BLOCK_QUERY, BLOCK_FENCE, CONSUMED_WAKE, PUSH_FULL, EVENT_FULL,
    BACKGROUND, ESCAPE_GET, ESCAPE_INKEY, ESCAPE_WAIT, ESCAPE_IDLE,
    FINAL_PUSH_FULL, FINAL_EVENT_FULL, REFRESH_CANCEL, BEFORE_IDLE_WAIT, REFRESH_WAIT, EVENT_ROOM, EVENT_ROOM_RACE,
    ACK_WAIT, ACK_RACE, FOREGROUND_WAIT, FOREGROUND_RACE, REFRESH_STOP_RACE };

static struct timespec deadline(unsigned milliseconds) {
    struct timespec time;
    assert(clock_gettime(CLOCK_REALTIME, &time) == 0);
    time.tv_sec += milliseconds / 1000;
    time.tv_nsec += (long)(milliseconds % 1000) * 1000000;
    if (time.tv_nsec >= 1000000000) { time.tv_nsec -= 1000000000; ++time.tv_sec; }
    return time;
}
static uint64_t SDL_GetTicks64(void) {
    struct timespec time;
    assert(clock_gettime(CLOCK_MONOTONIC, &time) == 0);
    return (uint64_t)time.tv_sec * 1000 + (uint64_t)time.tv_nsec / 1000000;
}
static SDL_threadID SDL_ThreadID(void) { return (SDL_threadID)pthread_self(); }
static void SDL_Delay(unsigned milliseconds) {
    struct timespec time = {(time_t)(milliseconds / 1000), (long)(milliseconds % 1000) * 1000000};
    while (nanosleep(&time, &time) && errno == EINTR) {}
}
static void reached(unsigned value, int hold) {
    assert(pthread_mutex_lock(&control) == 0);
    stage = value;
    assert(pthread_cond_broadcast(&changed) == 0);
    while (hold && !released) assert(pthread_cond_wait(&changed, &control) == 0);
    assert(pthread_mutex_unlock(&control) == 0);
}
static void await_stage(unsigned value) {
    const struct timespec until = deadline(3000);
    assert(pthread_mutex_lock(&control) == 0);
    while (stage != value) assert(pthread_cond_timedwait(&changed, &control, &until) == 0);
    assert(pthread_mutex_unlock(&control) == 0);
}
static void release_stage(void) {
    assert(pthread_mutex_lock(&control) == 0);
    released = 1;
    assert(pthread_cond_broadcast(&changed) == 0);
    assert(pthread_mutex_unlock(&control) == 0);
}
static int emscripten_futex_wait(void *address, uint32_t expected, double timeout) {
    const int stream_wait = address == &crisp_stream_signal;
    const int timed_request = stream_wait && crisp_request_running &&
        (crisp_request_operation == 3 || crisp_request_operation == 6);
    const int room_wait = address == &crisp_event_room_signal;
    const int ack_wait = address == &crisp_event_ack_signal;
    const int foreground_wait = address == &crisp_foreground_signal;
    assert(stream_wait ? (timed_request ? timeout > 0 && isfinite(timeout) : timeout == INFINITY)
        : (address == &crisp_refresh_signal || room_wait || ack_wait || foreground_wait) && timeout == INFINITY);
    if (room_wait && (scenario == EVENT_ROOM_RACE || scenario == FINAL_EVENT_FULL)) {
        reached(scenario, 1);
    } else if (ack_wait && scenario == ACK_RACE) {
        reached(ACK_RACE, 1);
    } else if (foreground_wait && scenario == FOREGROUND_RACE) {
        reached(FOREGROUND_RACE, 1);
    } else if (address == &crisp_refresh_signal && (scenario == REFRESH_CANCEL || scenario == REFRESH_STOP_RACE)) {
        reached(scenario, 1);
    } else if (stream_wait && scenario == NORMAL && !hook_used) {
        hook_used = 1;
        // Submit the bytes and request after the worker observed an empty
        // queue but before the worker enters the futex wait.
        reached(BEFORE_IDLE_WAIT, 1);
        assert(__atomic_load_n(&crisp_stream_signal, __ATOMIC_ACQUIRE) == expected + 2u);
    }
    assert(pthread_mutex_lock(&futex_lock) == 0);
    int result = 0;
    if (__atomic_load_n((uint32_t *)address, __ATOMIC_ACQUIRE) == expected) {
        if (stream_wait && (scenario == ESCAPE_IDLE ||
            (crisp_request_running && (scenario == ESCAPE_GET || scenario == ESCAPE_INKEY || scenario == ESCAPE_WAIT))))
            reached(scenario, 0);
        if (address == &crisp_refresh_signal) reached(REFRESH_WAIT, 0);
        if (room_wait && (scenario == EVENT_ROOM || scenario == EVENT_FULL)) reached(scenario, 0);
        if (ack_wait && (scenario == ACK_WAIT || scenario == BLOCK_QUERY)) reached(scenario, 0);
        if (foreground_wait && (scenario == BACKGROUND || scenario == FOREGROUND_WAIT)) reached(scenario, 0);
        if (timeout == INFINITY) {
            result = pthread_cond_wait(&futex_changed, &futex_lock);
        } else {
            const struct timespec until = deadline((unsigned)timeout);
            result = pthread_cond_timedwait(&futex_changed, &futex_lock, &until);
        }
    }
    assert(pthread_mutex_unlock(&futex_lock) == 0);
    assert(result == 0 || result == ETIMEDOUT);
    return result;
}
static unsigned SDL_SemValue(MockSemaphore *value) {
    if (scenario == CONSUMED_WAKE && operation == 2 && !hook_used) {
        hook_used = 1;
        /* Cancellation lands after pushev's entry check and before its drain. */
        reached(CONSUMED_WAKE, 1);
    }
    assert(pthread_mutex_lock(&value->mutex) == 0);
    const unsigned result = value->value;
    assert(pthread_mutex_unlock(&value->mutex) == 0);
    return result;
}
static int SDL_SemWait(MockSemaphore *value) {
    assert(pthread_mutex_lock(&value->mutex) == 0);
    while (!value->value) assert(pthread_cond_wait(&value->changed, &value->mutex) == 0);
    --value->value;
    ++drains;
    assert(pthread_mutex_unlock(&value->mutex) == 0);
    return 0;
}
static int SDL_SemTryWait(MockSemaphore *value) {
    assert(pthread_mutex_lock(&value->mutex) == 0);
    const int result = value->value ? 0 : SDL_MUTEX_TIMEDOUT;
    if (result == 0) --value->value;
    assert(pthread_mutex_unlock(&value->mutex) == 0);
    return result;
}
static int SDL_SemPost(MockSemaphore *value) {
    assert(pthread_mutex_lock(&value->mutex) == 0);
    ++value->value;
    assert(pthread_cond_signal(&value->changed) == 0);
    assert(pthread_mutex_unlock(&value->mutex) == 0);
    return 0;
}
void crisp_web_post_event_ack(void);
static void post_ack(void) { crisp_web_post_event_ack(); }
static void SDL_AtomicIncRef(SDL_atomic_t *value) { __atomic_add_fetch(value, 1, __ATOMIC_RELAXED); }
static int BBC_PushEvent(SDL_Event *event) {
    if (event->code == EVT_QUIT) {
        if (scenario == FINAL_PUSH_FULL) { reached(FINAL_PUSH_FULL, 0); return 0; }
        published_exit = (int)(intptr_t)event->second;
        ++exit_events;
        if (scenario == FINAL_EVENT_FULL) {
            nUserEv = MAX_EVENTS;
            return 1;
        }
        post_ack();
        return 1;
    }
    if (scenario == PUSH_FULL) { reached(PUSH_FULL, 0); return 0; }
    if (scenario == EVENT_FULL || scenario == EVENT_ROOM || scenario == EVENT_ROOM_RACE) {
        nUserEv = MAX_EVENTS;
        return 1;
    }
    if (scenario == BLOCK_QUERY && operation == 2) return 1;
    if (scenario == BLOCK_FENCE && operation == 1) {
        reached(scenario, 0);
        return 1;
    }
    if (scenario == CONSUMED_WAKE && operation == 2) return 1;
    post_ack();
    return 1;
}

void crisp_sdl_stream_check_cancelled(void);
static void getcsr(int *, int *);
static int vpoint(int, int), vtint(int, int), vgetc(int, int), widths(unsigned char *, int), oskey(int);
static int getwid_(int length, char *bytes) { (void)bytes; return length; }
static void crisp_sdl_queue_width_batch(void) { abort(); }
static int SDL_AtomicGet(SDL_atomic_t *value) { return __atomic_load_n(value, __ATOMIC_ACQUIRE); }
static void mouse(int *, int *, int *), mouseon(int), mouseoff(void), mouseto(int, int);
static void sound(short, signed char, unsigned char, unsigned char), quiet(void), envel(signed char *);
static void oswrch(unsigned char);
void trap(void), crisp_sdl_stream_notify_exit(int);
static void error(int code, const char *message) { (void)message; longjmp(env, code); }
static void crisp_web_debug_check_stop(void) {
    if (__atomic_load_n(&debug_shutdown, __ATOMIC_ACQUIRE)) error(-1, NULL);
}
void crisp_web_notify_refresh(void);
void crisp_web_wait_refresh(void);
#define FIXTURE_REFRESH_FLAG ((unsigned char *)sysvar + 182)
void crisp_web_oscli(char *command, int ordered) {
    assert(scenario == REFRESH_CANCEL && ordered && memcmp(command, "REFRESH\r", 8) == 0);
    __atomic_store_n(FIXTURE_REFRESH_FLAG, 1, __ATOMIC_RELEASE);
    crisp_web_wait_refresh();
}
static void crisp_sdl_input_ready(void) {}
static int crisp_sdl_stream_enabled(void) { return 1; }
static int basic(void *ram, void *top, int mode) {
    (void)ram; (void)top; (void)mode;
    assert(!"compiled stream must not invoke the source evaluator");
    return 0;
}

static int mouse_available, mouse_probes;
static unsigned font_opens, refresh_changes, refresh_mode;
TTF_Font *openfont_(char *path, int settings) {
    static TTF_Font font;
    assert(!path);
    ++font_opens;
    return settings ? &font : NULL;
}
void crisp_web_apply_refresh(unsigned mode) {
    ++refresh_changes;
    refresh_mode = mode;
}
int crisp_web_mouse_if_idle(int *x, int *y, int *buttons) {
    ++mouse_probes;
    if (!mouse_available) return 0;
    *x = -25;
    *y = 197;
    *buttons = 4;
    return 1;
}
static void crisp_backdrop_request_on_gui(void) { abort(); }

/* PRODUCTION_DISPATCH */
/* PRODUCTION_DEBUG_SHUTDOWN */

/* PATCHED_EVENT_QUEUE */

static void getcsr(int *x, int *y) {
    ++fences; operation = 1;
    pushev(1, NULL, NULL); (void)waitev();
    if (x) *x = 7;
    if (y) *y = 8;
}
static int vpoint(int x, int y) {
    (void)x; (void)y; ++queries; operation = 2;
    if (scenario == NORMAL) assert(decoded == sizeof(expected_bytes));
    pushev(2, NULL, NULL); return (int)waitev();
}
static int vtint(int x, int y) { return vpoint(x, y); }
static int vgetc(int x, int y) { return vpoint(x, y); }
static int widths(unsigned char *bytes, int length) { (void)bytes; return vpoint(length, 0); }
static int oskey(int wait) {
    (void)wait;
    return -1;
}
static void mouse(int *x, int *y, int *buttons) { *x = vpoint(0, 0); *y = 0; *buttons = 0; }
static void mouseon(int value) { (void)value; }
static void mouseoff(void) {}
static void mouseto(int x, int y) { (void)vpoint(x, y); }
static void sound(short channel, signed char amplitude, unsigned char pitch, unsigned char duration) {
    (void)channel; (void)amplitude; (void)pitch; (void)duration;
    ++sound_calls; (void)vpoint(0, 0);
}
static void quiet(void) { ++quiet_calls; }
static void envel(signed char *values) { (void)values; }
static void oswrch(unsigned char byte) {
    assert(decoded < sizeof(expected_bytes));
    assert(byte == expected_bytes[decoded++]);
}
static void *worker(void *unused) {
    (void)unused;
    worker_result = fixture_loader();
    __atomic_store_n(&worker_done, 1, __ATOMIC_RELEASE);
    return NULL;
}
static void await_value(uint32_t *value, uint32_t expected) {
    const uint64_t until = SDL_GetTicks64() + 3000;
    while (__atomic_load_n(value, __ATOMIC_ACQUIRE) != expected) {
        assert(SDL_GetTicks64() < until);
        SDL_Delay(1);
    }
}
static void run(unsigned selected) {
    scenario = selected; stage = released = operation = hook_used = drains = 0;
    worker_done = 0; worker_result = -999; nUserEv = 0;
    decoded = fences = queries = sound_calls = 0;
    pending_sdl_event = 0;
    mouse_available = mouse_probes = 0;
    flags = 0; bBackground = selected == BACKGROUND;
    quiet_calls = exit_events = 0; published_exit = -999;
    crisp_stream_head = crisp_stream_tail = UINT32_MAX - 2;
    crisp_stream_signal = UINT32_MAX - 1;
    *FIXTURE_REFRESH_FLAG = 0;
    crisp_stream_closed = crisp_stream_cancelled = crisp_stream_ready = 0;
    crisp_request_state = crisp_dispatch_active = 0;
    crisp_request_running = 0;
    // The GUI has dequeued the last VDU event but is still applying it.
    crisp_sdl_gui_event_active(selected == BLOCK_FENCE || selected == CONSUMED_WAKE);
    semaphore.value = 0;
    assert(pthread_mutex_init(&semaphore.mutex, NULL) == 0);
    assert(pthread_cond_init(&semaphore.changed, NULL) == 0);
    pthread_t thread;
    assert(pthread_create(&thread, NULL, worker, NULL) == 0);
    await_value(&crisp_stream_ready, 1);
    if (selected == NORMAL) {
        await_stage(BEFORE_IDLE_WAIT);
        memcpy(crisp_stream_staging, expected_bytes, sizeof(expected_bytes));
        assert(crisp_sdl_stream_write(sizeof(expected_bytes)) == sizeof(expected_bytes));
    }
    const int code = selected == BLOCK_FENCE || selected == CONSUMED_WAKE ? 7 :
        selected == ESCAPE_GET ? 4 : selected == ESCAPE_INKEY ? 3 : selected == ESCAPE_WAIT ? 6 :
        selected == REFRESH_CANCEL ? 40 : 1;
    const int arguments = code == 7 ? 4 : code == 4 ? 0 : code == 1 ? 2 : code == 40 ? 7 : 1;
    const int results = code == 7 || code == 6 ? 0 : 1;
    const int escaping = selected >= ESCAPE_GET && selected <= ESCAPE_IDLE;
    const int final_event = selected == FINAL_PUSH_FULL || selected == FINAL_EVENT_FULL;
    crisp_request_buffer[0] = 10000;
    if (selected == REFRESH_CANCEL) memcpy(crisp_request_bytes, "REFRESH", 7);
    if (selected != BACKGROUND && selected != ESCAPE_IDLE)
        assert(crisp_sdl_request_submit(code, arguments, results) == 1);
    if (selected == NORMAL) release_stage();
    if (selected == NORMAL || final_event) {
        await_value(&crisp_request_state, 2);
        assert(crisp_request_buffer[16] == 42 && queries == 1 && fences == 0);
        if (selected == NORMAL) {
            // The fake GUI leaves POINT outstanding in the display count.
            // Nonblocking key reads can run now. A timed read still fences.
            crisp_request_buffer[0] = 0;
            assert(crisp_sdl_request_submit(3, 1, 1) == 1);
            await_value(&crisp_request_state, 2);
            assert(fences == 0 && crisp_request_buffer[16] == -1);
            crisp_request_buffer[0] = -1;
            assert(crisp_sdl_request_submit(3, 1, 1) == 1);
            await_value(&crisp_request_state, 2);
            assert(fences == 0 && crisp_request_buffer[16] == -1);
            crisp_request_buffer[0] = 1;
            assert(crisp_sdl_request_submit(3, 1, 1) == 1);
            await_value(&crisp_request_state, 2);
            assert(fences == 1 && crisp_request_buffer[16] == -1);
            fences = 0;
            // The fake GUI acknowledged POINT without maintaining its queue count.
            __atomic_store_n(&nUserEv, 0, __ATOMIC_RELEASE);
            assert(crisp_sdl_request_submit(7, 4, 0) == 1);
            await_value(&crisp_request_state, 2);
            assert(sound_calls == 1 && queries == 2 && fences == 0);
            __atomic_store_n(&nUserEv, 0, __ATOMIC_RELEASE);
            mouse_available = 1;
            assert(crisp_sdl_request_submit(5, 0, 3) == 1);
            await_value(&crisp_request_state, 2);
            assert(mouse_probes == 1 && queries == 2);
            assert(crisp_request_buffer[16] == -25 && crisp_request_buffer[17] == 197 &&
                crisp_request_buffer[18] == 4);
            mouse_available = 0;
            assert(crisp_sdl_request_submit(5, 0, 3) == 1);
            await_value(&crisp_request_state, 2);
            assert(mouse_probes == 2 && queries == 3 && crisp_request_buffer[16] == 42);
            mouse_available = 1;
            assert(crisp_sdl_request_submit(5, 0, 3) == 1);
            await_value(&crisp_request_state, 2);
            assert(mouse_probes == 2 && queries == 4 && crisp_request_buffer[16] == 42);
            __atomic_store_n(&nUserEv, 0, __ATOMIC_RELEASE);
            assert(crisp_sdl_request_submit(13, 0, 1) == 1);
            await_value(&crisp_request_state, 2);
            assert(fences == 0 && crisp_request_buffer[16] == 0xBABE);
            assert(crisp_sdl_request_submit(14, 0, 1) == 1);
            await_value(&crisp_request_state, 2);
            assert(fences == 0 && crisp_request_buffer[16] == 0xFEDC);
            pending_sdl_event = 1;
            assert(crisp_sdl_request_submit(14, 0, 1) == 1);
            await_value(&crisp_request_state, 2);
            assert(fences == 1 && crisp_request_buffer[16] == 8);
            pending_sdl_event = 0;
            crisp_sdl_gui_event_active(1);
            assert(crisp_sdl_request_submit(13, 0, 1) == 1);
            await_value(&crisp_request_state, 2);
            assert(fences == 2 && crisp_request_buffer[16] == 7);
        }
        crisp_sdl_stream_close();
    }
    if (selected != NORMAL) {
        await_stage(selected);
        if (escaping) flags |= ESCFLG;
        else __atomic_store_n(&crisp_stream_cancelled, 1, __ATOMIC_RELEASE);
        if (escaping) crisp_sdl_wake_stream();
        if (selected == REFRESH_CANCEL) crisp_web_notify_refresh();
        if (selected == EVENT_FULL || selected == FINAL_EVENT_FULL) crisp_web_notify_event_room();
        if (selected == BLOCK_QUERY) crisp_web_wake_event_ack();
        if (selected == BACKGROUND) crisp_web_wake_foreground();
        /* Calling on the GUI/main thread must never jump to the worker frame. */
        crisp_sdl_stream_check_cancelled();
        if (selected == BLOCK_FENCE || selected == CONSUMED_WAKE) post_ack();
        if (selected == CONSUMED_WAKE || escaping ||
            selected == REFRESH_CANCEL || selected == FINAL_EVENT_FULL)
            release_stage();
    }
    await_value(&worker_done, 1);
    assert(pthread_join(thread, NULL) == 0);
    assert(worker_result == (selected == NORMAL ? 0 : escaping ? 17 : 130));
    assert(crisp_dispatch_active == 0);
    crisp_sdl_stream_check_cancelled(); /* The old stack frame is no longer live. */
    if (selected == BLOCK_FENCE) assert(sound_calls == 0 && queries == 0);
    if (selected == CONSUMED_WAKE) assert(drains == 1 && sound_calls == 1);
    if (escaping) {
        assert(quiet_calls == 1 && published_exit == 17 && exit_events == 1);
        assert(crisp_request_state != 2);
    } else if (selected == NORMAL) assert(published_exit == 0 && exit_events == 1);
    else if (selected != FINAL_EVENT_FULL) assert(exit_events == 0);
    assert(pthread_cond_destroy(&semaphore.changed) == 0);
    assert(pthread_mutex_destroy(&semaphore.mutex) == 0);
}
static void verify_vdu_snapshot_cleanup(void) {
    TTF_Font original = {0}, replacement = {0};
    TTF_Font *font = &original;
    memcpy((unsigned char *)vduvar + CRISP_VDU_FONT_OFFSET, &font, sizeof font);
    vduvar[2] = 31;
    int saved = crisp_vdu_snapshot_on_gui(0, 0);
    assert(saved > 0);
    crisp_web_close_vdu_font(font);
    assert(original.closes == 0);
    font = &replacement;
    memcpy((unsigned char *)vduvar + CRISP_VDU_FONT_OFFSET, &font, sizeof font);
    vduvar[2] = 42;
    assert(crisp_vdu_snapshot_on_gui(1, saved) == 1);
    assert(crisp_vdu_font() == &original && vduvar[2] == 31);
    assert(replacement.closes == 1 && font_cache_clears == 1);

    crisp_escape_pending = crisp_escape_report = 1;
    crisp_request_operation = 82;
    crisp_request_buffer[0] = 2;
    crisp_request_buffer[1] = saved;
    crisp_request_run();
    assert(crisp_request_buffer[16] == 1 && crisp_request_buffer[20] == 0);
    assert(crisp_escape_pending && !crisp_vdu_snapshots);
    assert(crisp_vdu_snapshot_on_gui(1, saved) == 0);
    assert(original.closes == 0);
    crisp_escape_pending = crisp_escape_report = 0;
    crisp_web_close_vdu_font(&original);
    font = NULL;
    memcpy((unsigned char *)vduvar + CRISP_VDU_FONT_OFFSET, &font, sizeof font);
}
static void verify_vdu_regions(void) {
    for (unsigned i = 0; i < 16; ++i) palette[i] = i + 21;
    unsigned int saved[16];
    crisp_request_buffer[0] = 0;
    for (int block = 0; block < 4; ++block) {
        crisp_request_buffer[1] = block;
        crisp_vdu_region_read_on_gui();
        memcpy(saved + block * 4, crisp_request_buffer + 16, 16);
    }
    palette[6] = 123;
    palette[16] = 124;
    crisp_request_bytes[0] = 0;
    memcpy(crisp_request_bytes + 1, saved, sizeof saved);
    assert(crisp_vdu_region_write_on_gui() == 1);
    assert(palette[6] == 27 && palette[16] == 124);

    SDL_Rect original = {8, 12, 16, 20}, *active = &original;
    memcpy((unsigned char *)vduvar + CRISP_VDU_CLIP_OFFSET, &active, sizeof active);
    crisp_request_buffer[0] = 1;
    crisp_request_buffer[1] = 0;
    crisp_vdu_region_read_on_gui();
    assert(memcmp(crisp_request_buffer + 16, &original, sizeof original) == 0);

    SDL_Rect requested = {INT32_MAX, 32, 40, 48};
    crisp_request_bytes[0] = 1;
    memcpy(crisp_request_bytes + 1, &requested, sizeof requested);
    assert(crisp_vdu_region_write_on_gui() == 0);
    assert(original.x == 8 && original.y == 12 && original.w == 16 && original.h == 20);
    requested.x = 24;
    memcpy(crisp_request_bytes + 1, &requested, sizeof requested);
    assert(crisp_vdu_region_write_on_gui() == 1);
    assert(memcmp(&original, &requested, sizeof original) == 0);
    assert(crisp_vdu_resource_on_gui(1, 0) == 1);
    assert(crisp_vdu_resource_on_gui(1, 1) == 1);
    assert(crisp_vdu_resource_on_gui(1, 0) == 0);
    assert(crisp_vdu_region_write_on_gui() == 0);
}
static void verify_text_resource_lifetime(void) {
    TTF_Font font = {0};
    SDL_Renderer renderer = {0};
    const unsigned char glyph[] = {1, 99, 0, 0, 255, 0, 0, 0, 255, 'A', 0};
    assert(crisp_text_render(NULL, glyph) == 0);
    int32_t surface = crisp_text_render(&font, glyph), a[10] = {CRISP_TEXT_CREATE, surface}, r[3] = {0};
    assert(surface > 0);
    crisp_text_operation(&renderer, a, r);
    int32_t texture = r[0];
    assert(texture > surface);
    a[0] = CRISP_TEXT_FREE;
    r[0] = 0;
    crisp_text_operation(&renderer, a, r);
    assert(freed_surfaces == 1 && r[0] == 0);
    crisp_text_operation(&renderer, a, r);
    assert(freed_surfaces == 1 && r[0] == -1);
    a[0] = CRISP_TEXT_QUERY;
    a[1] = texture;
    r[0] = 0;
    crisp_text_operation(&renderer, a, r);
    assert(r[0] == 0 && r[1] == 13 && r[2] == 17);
    a[0] = CRISP_TEXT_COPY_CROP;
    a[3] = 7; a[4] = 5; a[5] = 6; a[8] = 5; a[9] = 6;
    crisp_text_operation(&renderer, a, r);
    assert(r[0] == 0 && copied_textures == 1);
    a[2] = INT32_MAX;
    crisp_text_operation(&renderer, a, r);
    assert(r[0] == -1 && copied_textures == 1);
    crisp_text_dispose();
    assert(destroyed_textures == 1 && crisp_text_pixels == 0);
    a[0] = CRISP_TEXT_QUERY;
    crisp_text_operation(&renderer, a, r);
    assert(r[0] == -1);

    for (unsigned i = 0; i < CRISP_TEXT_SLOTS; ++i) assert(crisp_text_render(&font, glyph) > texture);
    assert(crisp_text_render(&font, glyph) == 0);
    crisp_text_dispose();
    assert(freed_surfaces == CRISP_TEXT_SLOTS + 1 && crisp_text_pixels == 0);
}

static void verify_idle_font_and_refresh(void) {
    assert(crisp_web_try_font(NULL, 12) == 1 && font_opens == 1);
    assert(crisp_web_try_font(NULL, 0) == 0 && font_opens == 2);
    assert(crisp_web_try_refresh(0x201) == 1 && refresh_changes == 1 && refresh_mode == 0x201);

    // SDL can dequeue an event before applying its display changes.
    crisp_sdl_gui_event_active(1);
    assert(crisp_web_try_font(NULL, 12) == -1 && font_opens == 2);
    assert(crisp_web_try_refresh(2) == 0 && refresh_changes == 1);
    crisp_sdl_gui_event_active(0);
    assert(crisp_web_try_refresh(2) == 1 && refresh_changes == 2 && refresh_mode == 2);
}

static void verify_idle_readback(void) {
    int result = 0;
    assert(crisp_web_try_readback(6, 9, 0, &result) && result == 0x563412);
    assert(crisp_web_try_readback(-1, 9, 0, &result) && result == -1);
    assert(crisp_web_try_readback(6, 9, 1, &result) && result == 0xA3);
    pending_sdl_event = 1;
    assert(!crisp_web_try_readback(6, 9, 0, &result) && result == 0xA3);
    pending_sdl_event = 0;
    crisp_sdl_gui_event_active(1);
    assert(!crisp_web_try_readback(6, 9, 1, &result) && result == 0xA3);
    crisp_sdl_gui_event_active(0);
}

static void *refresh_worker(void *unused) {
    (void)unused;
    const int code = setjmp(env);
    if (!code) crisp_web_wait_refresh();
    return (void *)(intptr_t)code;
}

static void verify_refresh_wake(unsigned selected, int stop_debugger) {
    scenario = selected;
    stage = released = 0;
    refresh_wakes = 0;
    pthread_t thread;
    *FIXTURE_REFRESH_FLAG = 1;
    assert(pthread_create(&thread, NULL, refresh_worker, NULL) == 0);
    await_stage(selected);
    assert(refresh_wakes == 0);
    if (stop_debugger) crisp_web_debug_shutdown();
    else {
        __atomic_store_n(FIXTURE_REFRESH_FLAG, 0, __ATOMIC_RELEASE);
        crisp_web_notify_refresh();
    }
    if (selected == REFRESH_STOP_RACE) release_stage();
    void *result;
    assert(pthread_join(thread, &result) == 0);
    assert((intptr_t)result == (stop_debugger ? -1 : 0));
    assert(*FIXTURE_REFRESH_FLAG == stop_debugger);
    assert(refresh_wakes == 1);
    *FIXTURE_REFRESH_FLAG = 0;
    __atomic_store_n(&debug_shutdown, 0, __ATOMIC_RELEASE);
}

static void *full_queue_worker(void *unused) {
    (void)unused;
    pushev(2, NULL, NULL);
    return NULL;
}

static void verify_full_queue_wake(void) {
    for (unsigned selected = EVENT_ROOM; selected <= EVENT_ROOM_RACE; ++selected) {
        scenario = selected;
        stage = released = 0;
        semaphore.value = 0;
        assert(pthread_mutex_init(&semaphore.mutex, NULL) == 0);
        assert(pthread_cond_init(&semaphore.changed, NULL) == 0);
        pthread_t thread;
        assert(pthread_create(&thread, NULL, full_queue_worker, NULL) == 0);
        await_stage(selected);
        __atomic_sub_fetch(&nUserEv, 1, __ATOMIC_RELEASE);
        crisp_web_notify_event_room();
        if (selected == EVENT_ROOM_RACE) release_stage();
        assert(pthread_join(thread, NULL) == 0);
        assert(pthread_cond_destroy(&semaphore.changed) == 0);
        assert(pthread_mutex_destroy(&semaphore.mutex) == 0);
    }
}

static void *ack_worker(void *unused) {
    (void)unused;
    assert(waitev() == 42);
    return NULL;
}

static void verify_event_ack(void) {
    for (unsigned selected = ACK_WAIT; selected <= ACK_RACE; ++selected) {
        scenario = selected;
        stage = released = 0;
        semaphore.value = 0;
        assert(pthread_mutex_init(&semaphore.mutex, NULL) == 0);
        assert(pthread_cond_init(&semaphore.changed, NULL) == 0);
        pthread_t thread;
        assert(pthread_create(&thread, NULL, ack_worker, NULL) == 0);
        await_stage(selected);
        post_ack();
        if (selected == ACK_RACE) release_stage();
        assert(pthread_join(thread, NULL) == 0);
        assert(semaphore.value == 0);
        assert(pthread_cond_destroy(&semaphore.changed) == 0);
        assert(pthread_mutex_destroy(&semaphore.mutex) == 0);
    }
}

static void *foreground_worker(void *unused) {
    (void)unused;
    const int code = setjmp(env);
    if (!code) crisp_web_wait_foreground();
    return (void *)(intptr_t)code;
}

static void verify_foreground_wake(int stop_debugger) {
    for (unsigned selected = FOREGROUND_WAIT; selected <= FOREGROUND_RACE; ++selected) {
        scenario = selected;
        stage = released = 0;
        crisp_web_set_background(1);
        pthread_t thread;
        assert(pthread_create(&thread, NULL, foreground_worker, NULL) == 0);
        await_stage(selected);
        if (stop_debugger) crisp_web_debug_shutdown();
        else crisp_web_set_background(0);
        if (selected == FOREGROUND_RACE) release_stage();
        void *result;
        assert(pthread_join(thread, &result) == 0);
        assert((intptr_t)result == (stop_debugger ? -1 : 0));
        if (stop_debugger) assert(bBackground);
        __atomic_store_n(&debug_shutdown, 0, __ATOMIC_RELEASE);
        crisp_web_set_background(0);
    }
}

static void verify_stream_writer_wake(void) {
    crisp_stream_tail = CRISP_STREAM_SPACE_WAKE_STRIDE - 1;
    crisp_stream_head = crisp_stream_tail + CRISP_SDL_STREAM_CAPACITY;
    crisp_stream_ring[crisp_stream_tail] = 42;
    assert(crisp_sdl_stream_wait_space() == &crisp_stream_space_waiter && crisp_stream_space_waiter == 1);
    uint32_t consumed;
    assert(crisp_stream_read(&consumed) == 42);
    assert(consumed == CRISP_STREAM_SPACE_WAKE_STRIDE);
    crisp_wake_stream_writer();
    assert(crisp_stream_space_waiter == 0);
    assert(crisp_sdl_stream_wait_space() == NULL && crisp_stream_space_waiter == 0);
}

int main(void) {
    sysvar[15] = INT32_MIN;
    assert(crisp_window_matches_on_gui(INT32_MIN) == -1);
    assert(crisp_window_matches_on_gui(0) == 0);
    verify_vdu_snapshot_cleanup();
    verify_vdu_regions();
    verify_text_resource_lifetime();
    verify_idle_font_and_refresh();
    verify_idle_readback();
    verify_refresh_wake(REFRESH_WAIT, 0);
    verify_refresh_wake(REFRESH_WAIT, 1);
    verify_refresh_wake(REFRESH_STOP_RACE, 1);
    verify_full_queue_wake();
    verify_event_ack();
    verify_foreground_wake(0);
    verify_foreground_wake(1);
    verify_stream_writer_wake();
    for (unsigned selected = NORMAL; selected <= REFRESH_CANCEL; ++selected) run(selected);
    puts("VDU rollover order; pending waits; consumed wake; full queues; final events; background cancellation; physical Escape; owning-thread cancellation");
    return 0;
}
