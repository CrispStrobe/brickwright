/* SPDX-License-Identifier: BSD-3-Clause */
#pragma once

#include <stdbool.h>
#include <stdint.h>

enum { MK40_PROGRAM_TIMEOUT_MS = 400 };

typedef struct {
    uint64_t refreshed_ms;
    bool active;
} MK40ProgramLease;

typedef enum {
    MK40_PROGRAM_STOP,
    MK40_PROGRAM_REFRESH,
    MK40_PROGRAM_EXPIRED,
} MK40ProgramDecision;

static inline void mk40_program_clear(MK40ProgramLease *lease) {
    lease->active = false;
}

// A command processed after the deadline cannot renew a motion that has
// already expired, even when the main run loop has yet to fire its timer.
static inline MK40ProgramDecision mk40_program_command(
    MK40ProgramLease *lease, uint64_t now_ms, bool moving
) {
    if (lease->active && now_ms - lease->refreshed_ms >= MK40_PROGRAM_TIMEOUT_MS) {
        return MK40_PROGRAM_EXPIRED;
    }
    lease->active = moving;
    if (!moving) return MK40_PROGRAM_STOP;
    lease->refreshed_ms = now_ms;
    return MK40_PROGRAM_REFRESH;
}
