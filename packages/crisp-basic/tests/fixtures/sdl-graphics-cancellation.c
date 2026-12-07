/* SPDX-License-Identifier: BSD-3-Clause
 * Compile the production dispatcher and event-queue patch against a controlled
 * SDL synchronization mock. Every interleaving is driven by thread barriers,
 * not a guessed sleep. This is native concurrency evidence, not SDL rendering. */
#define _POSIX_C_SOURCE 200809L
#include <assert.h>
#include <errno.h>
#include <pthread.h>
#include <setjmp.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <time.h>
#include <unistd.h>
#include "vdu-stream.h"

#define EMSCRIPTEN_KEEPALIVE
#define SDL_MUTEX_TIMEDOUT 1
#define MAX_EVENTS 8
#define EVT_QUIT 100
#define KILL 1
#define ESCFLG 2
typedef uintptr_t SDL_threadID;
typedef int SDL_atomic_t;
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
static unsigned scenario, stage, released, operation, hook_used, drains;
static uint32_t worker_done;
static int worker_result, nUserEv;
static size_t iResult = 42;
static unsigned decoded, fences, queries, sound_calls;
static unsigned quiet_calls, exit_events;
static int flags, bBackground, published_exit;
static void *progRAM, *userTOP;
static const unsigned char expected_bytes[] = {5, 6, 7, 8};
jmp_buf env;
int sysvar[128], stavar[128], vduvar[64];
char *szLibrary, *szLoadDir, *szUserDir, *szTempDir, *szCmdLine;

enum { NORMAL, BLOCK_QUERY, BLOCK_FENCE, CONSUMED_WAKE, PUSH_FULL, EVENT_FULL,
    BACKGROUND, ESCAPE_GET, ESCAPE_INKEY, ESCAPE_WAIT, ESCAPE_IDLE,
    FINAL_PUSH_FULL, FINAL_EVENT_FULL };

static void pause_delay(unsigned milliseconds);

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
    pause_delay(milliseconds);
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
static int SDL_SemWaitTimeout(MockSemaphore *value, unsigned milliseconds) {
    const struct timespec until = deadline(milliseconds);
    int result = 0;
    assert(pthread_mutex_lock(&value->mutex) == 0);
    while (!value->value) {
        result = pthread_cond_timedwait(&value->changed, &value->mutex, &until);
        if (result == ETIMEDOUT) break;
        assert(result == 0);
    }
    if (value->value) { --value->value; result = 0; }
    assert(pthread_mutex_unlock(&value->mutex) == 0);
    return result == ETIMEDOUT ? SDL_MUTEX_TIMEDOUT : 0;
}
static void post_ack(void) {
    assert(pthread_mutex_lock(&semaphore.mutex) == 0);
    ++semaphore.value;
    assert(pthread_cond_signal(&semaphore.changed) == 0);
    assert(pthread_mutex_unlock(&semaphore.mutex) == 0);
}
static void SDL_AtomicIncRef(SDL_atomic_t *value) { __atomic_add_fetch(value, 1, __ATOMIC_RELAXED); }
static int BBC_PushEvent(SDL_Event *event) {
    if (event->code == EVT_QUIT) {
        if (scenario == FINAL_PUSH_FULL) { reached(FINAL_PUSH_FULL, 0); return 0; }
        published_exit = (int)(intptr_t)event->second;
        ++exit_events;
        if (scenario == FINAL_EVENT_FULL) {
            nUserEv = MAX_EVENTS;
            reached(FINAL_EVENT_FULL, 0);
            return 1;
        }
        post_ack();
        return 1;
    }
    if (scenario == PUSH_FULL) { reached(PUSH_FULL, 0); return 0; }
    if (scenario == EVENT_FULL) {
        nUserEv = MAX_EVENTS;
        reached(EVENT_FULL, 0);
        return 1;
    }
    if ((scenario == BLOCK_QUERY && operation == 2) || (scenario == BLOCK_FENCE && operation == 1)) {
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
static void mouse(int *, int *, int *), mouseon(int), mouseoff(void), mouseto(int, int);
static void sound(short, signed char, unsigned char, unsigned char), quiet(void), envel(signed char *);
static void oswrch(unsigned char);
void trap(void), crisp_sdl_stream_notify_exit(int);
static void error(int code, const char *message) { (void)message; longjmp(env, code); }
static void oscli(char *command) {
    (void)command;
    assert(!"cancellation fixture does not execute OS commands");
}
static void crisp_sdl_input_ready(void) {}
static int crisp_sdl_stream_enabled(void) { return 1; }
static int basic(void *ram, void *top, int mode) {
    (void)ram; (void)top; (void)mode;
    assert(!"compiled stream must not invoke the source evaluator");
    return 0;
}

/* PRODUCTION_DISPATCH */

/* PATCHED_EVENT_QUEUE */

static void pause_delay(unsigned milliseconds) {
    if (!__atomic_load_n(&crisp_dispatch_active, __ATOMIC_ACQUIRE) ||
        SDL_ThreadID() != crisp_dispatch_thread || hook_used) return;
    if ((scenario == BACKGROUND && milliseconds == 5) ||
        (scenario == ESCAPE_WAIT && crisp_request_operation == 6 && crisp_request_state == 1) ||
        (scenario == ESCAPE_IDLE && crisp_request_state == 0)) {
        hook_used = 1;
        reached(scenario, 1);
    }
}
static void getcsr(int *x, int *y) {
    (void)x; (void)y; ++fences; operation = 1;
    pushev(1, NULL, NULL); (void)waitev();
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
    if ((scenario == ESCAPE_GET || scenario == ESCAPE_INKEY) && !hook_used) {
        hook_used = 1;
        reached(scenario, 1);
    }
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
    flags = 0; bBackground = selected == BACKGROUND;
    quiet_calls = exit_events = 0; published_exit = -999;
    crisp_stream_head = crisp_stream_tail = UINT32_MAX - 2;
    crisp_stream_closed = crisp_stream_cancelled = crisp_stream_ready = 0;
    crisp_request_state = crisp_dispatch_active = 0;
    semaphore.value = 0;
    assert(pthread_mutex_init(&semaphore.mutex, NULL) == 0);
    assert(pthread_cond_init(&semaphore.changed, NULL) == 0);
    pthread_t thread;
    assert(pthread_create(&thread, NULL, worker, NULL) == 0);
    await_value(&crisp_stream_ready, 1);
    if (selected == NORMAL) {
        memcpy(crisp_stream_staging, expected_bytes, sizeof(expected_bytes));
        assert(crisp_stream_write(sizeof(expected_bytes)) == sizeof(expected_bytes));
    }
    const int code = selected == BLOCK_FENCE || selected == CONSUMED_WAKE ? 7 :
        selected == ESCAPE_GET ? 4 : selected == ESCAPE_INKEY ? 3 : selected == ESCAPE_WAIT ? 6 : 1;
    const int arguments = code == 7 ? 4 : code == 4 ? 0 : code == 1 ? 2 : 1;
    const int results = code == 7 || code == 6 ? 0 : 1;
    const int escaping = selected >= ESCAPE_GET && selected <= ESCAPE_IDLE;
    const int final_event = selected == FINAL_PUSH_FULL || selected == FINAL_EVENT_FULL;
    crisp_request_buffer[0] = 10000;
    if (selected != BACKGROUND && selected != ESCAPE_IDLE)
        assert(crisp_sdl_request_submit(code, arguments, results) == 1);
    if (selected == NORMAL || final_event) {
        await_value(&crisp_request_state, 2);
        assert(crisp_request_buffer[16] == 42 && queries == 1 && fences == 0);
        __atomic_store_n(&crisp_stream_closed, 1, __ATOMIC_RELEASE);
    }
    if (selected != NORMAL) {
        await_stage(selected);
        if (escaping) flags |= ESCFLG;
        else __atomic_store_n(&crisp_stream_cancelled, 1, __ATOMIC_RELEASE);
        /* Calling on the GUI/main thread must never jump to the worker frame. */
        crisp_sdl_stream_check_cancelled();
        if (selected == BLOCK_FENCE || selected == CONSUMED_WAKE) post_ack();
        if (selected == CONSUMED_WAKE || selected == BACKGROUND || escaping) release_stage();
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
int main(void) {
    for (unsigned selected = NORMAL; selected <= FINAL_EVENT_FULL; ++selected) run(selected);
    puts("VDU rollover order; pending waits; consumed wake; full queues; final events; background cancellation; physical Escape; owning-thread cancellation");
    return 0;
}
