/* SPDX-License-Identifier: BSD-3-Clause */
/* Included by the browser BBCSDL interpreter. Only its BASIC thread touches
 * the interpreter's flags and statement position. */
enum { DEBUG_DISABLED, DEBUG_RUNNING, DEBUG_PAUSED, DEBUG_FINISHED };
enum { DEBUG_PAUSE = 1, DEBUG_CONTINUE, DEBUG_STEP, DEBUG_STOP, DEBUG_RUN_TO_RANGE };
static uint32_t debug_state, debug_command, debug_shutdown;
static int32_t debug_position;
static int32_t debug_range_start, debug_range_end, pending_range_start, pending_range_end;
static int32_t debug_bootstrap_offset, debug_initial_page = -1;
static int debug_step, debug_entered;
int crisp_web_debug_active;
extern uint32_t *crisp_sdl_stream_signal_address(void);
extern void crisp_web_wake_foreground(void);
extern void crisp_web_notify_refresh(void);
extern void crisp_web_debug_snapshot_variables(void);
#include "web-profile.h"

static void crisp_web_debug_begin(void)
{
    const char *enabled = getenv("CRISP_BASIC_DEBUG");
    const char *profile = getenv("CRISP_BASIC_PROFILE");
    profile_enabled = profile && strcmp(profile, "1") == 0;
    crisp_web_debug_active = profile_enabled || (enabled && strcmp(enabled, "1") == 0);
    if (crisp_web_debug_active) {
        const char *offset = getenv("CRISP_BASIC_DEBUG_ENTRY_OFFSET");
        // The locked SDLIDE child performs PAGE = PAGE + &200 in its prelude.
        debug_bootstrap_offset = offset && strcmp(offset, "512") == 0 ? 512 : 0;
        const char *start = getenv("CRISP_BASIC_DEBUG_RANGE_START");
        const char *end = getenv("CRISP_BASIC_DEBUG_RANGE_END");
        if (!profile_enabled && start && *start && end && *end) {
            char *after_start, *after_end;
            const long first = strtol(start, &after_start, 10);
            const long last = strtol(end, &after_end, 10);
            if (!*after_start && !*after_end && first >= 0 && first < last && last <= INT32_MAX) {
                debug_range_start = (int32_t)first;
                debug_range_end = (int32_t)last;
            }
        }
        __atomic_store_n(&debug_state, DEBUG_RUNNING, __ATOMIC_RELEASE);
    }
}

static void crisp_web_debug_finish(void)
{
    if (profile_enabled && profile_started) crisp_profile_charge(emscripten_get_now());
    if (crisp_web_debug_active)
        __atomic_store_n(&debug_state, DEBUG_FINISHED, __ATOMIC_RELEASE);
    crisp_web_debug_active = 0;
}

void crisp_web_debug_check_stop(void)
{
    if (crisp_web_debug_active && __atomic_load_n(&debug_shutdown, __ATOMIC_ACQUIRE))
        error(-1, NULL);
}

void crisp_web_debug_recover(void)
{
    if (__atomic_load_n(&debug_state, __ATOMIC_ACQUIRE) != DEBUG_PAUSED) return;
    __atomic_store_n(&debug_state, DEBUG_RUNNING, __ATOMIC_RELEASE);
    __atomic_store_n(&debug_command, 0, __ATOMIC_RELEASE);
}

void crisp_web_debug_profile_chain(void)
{
    if (profile_enabled && debug_entered) profile_mapped = 0;
}

void crisp_web_debug_statement(void)
{
    crisp_web_debug_check_stop();
    /* BBC.h names the interpreter-relative PAGE word at offset 340 vpage. */
    const heapptr page = *(const heapptr *)((const char *)stavar + 340);
    const int32_t position = (int32_t)curlin - (int32_t)page;
    if (!debug_entered) {
        if (debug_initial_page < 0) debug_initial_page = (int32_t)page;
        if ((int32_t)page != debug_initial_page + debug_bootstrap_offset) return;
        if (profile_enabled) {
            // PAGE may move while the prelude is still executing below it.
            if (position < 3) return;
            crisp_profile_map(page);
        }
        debug_entered = 1;
    }
    __atomic_store_n(&debug_position, position, __ATOMIC_RELAXED);
    if (profile_enabled) {
        flags &= ~PAUSE;
        crisp_profile_statement(page, (uint32_t)position);
        return;
    }
    const uint32_t request = __atomic_load_n(&debug_command, __ATOMIC_ACQUIRE);
    if (request == DEBUG_RUN_TO_RANGE) {
        debug_range_start = pending_range_start;
        debug_range_end = pending_range_end;
        __atomic_store_n(&debug_command, 0, __ATOMIC_RELEASE);
    }
    const int breakpoint = flags & PAUSE;
    if (request != DEBUG_PAUSE && !breakpoint && !debug_step &&
        !(position >= debug_range_start && position < debug_range_end)) return;
    debug_step = 0;
    debug_range_end = 0;
    flags &= ~PAUSE;
    crisp_web_debug_snapshot_variables();
    __atomic_store_n(&debug_state, DEBUG_PAUSED, __ATOMIC_RELEASE);
    uint32_t *const signal = crisp_sdl_stream_signal_address();
    for (;;) {
        /* Escape, shutdown and debugger commands can arrive before we park. */
        const uint32_t generation = __atomic_load_n(signal, __ATOMIC_ACQUIRE);
        trap();
        const uint32_t command = __atomic_load_n(&debug_command, __ATOMIC_ACQUIRE);
        if (command == DEBUG_CONTINUE || command == DEBUG_STEP || command == DEBUG_RUN_TO_RANGE) {
            debug_step = command == DEBUG_STEP;
            if (command == DEBUG_RUN_TO_RANGE) {
                debug_range_start = pending_range_start;
                debug_range_end = pending_range_end;
            }
            __atomic_store_n(&debug_state, DEBUG_RUNNING, __ATOMIC_RELEASE);
            __atomic_store_n(&debug_command, 0, __ATOMIC_RELEASE);
            break;
        }
        // A pause sent as TRACE STEP fired is already satisfied.
        if (command == DEBUG_PAUSE) __atomic_store_n(&debug_command, 0, __ATOMIC_RELEASE);
        emscripten_futex_wait(signal, generation, INFINITY);
    }
}

void crisp_web_debug_shutdown(void)
{
    __atomic_store_n(&debug_shutdown, 1, __ATOMIC_RELEASE);
    crisp_sdl_wake_stream();
    crisp_web_wake_foreground();
    crisp_web_notify_refresh();
}

EMSCRIPTEN_KEEPALIVE int crisp_sdl_debug_command(uint32_t command, int32_t start, int32_t end)
{
    const uint32_t state = __atomic_load_n(&debug_state, __ATOMIC_ACQUIRE);
    if (state != DEBUG_RUNNING && state != DEBUG_PAUSED) return 0;
    if (command == DEBUG_STOP) {
        crisp_web_debug_shutdown();
        return 1;
    }
    if (profile_enabled) return 0;
    if (command == DEBUG_RUN_TO_RANGE) {
        if (start < 0 || start >= end) return 0;
    } else if (state == DEBUG_RUNNING ? command != DEBUG_PAUSE
                                     : command != DEBUG_CONTINUE && command != DEBUG_STEP) return 0;
    // The browser GUI is the only producer. Once the worker clears the
    // command, it has copied any pending range into its own state.
    if (__atomic_load_n(&debug_command, __ATOMIC_ACQUIRE) != 0) return 0;
    pending_range_start = start;
    pending_range_end = end;
    __atomic_store_n(&debug_command, command, __ATOMIC_RELEASE);
    crisp_sdl_wake_stream();
    return 1;
}

EMSCRIPTEN_KEEPALIVE uint32_t crisp_sdl_debug_state(void)
{
    return __atomic_load_n(&debug_state, __ATOMIC_ACQUIRE);
}

EMSCRIPTEN_KEEPALIVE int32_t crisp_sdl_debug_position(void)
{
    return __atomic_load_n(&debug_position, __ATOMIC_ACQUIRE);
}
