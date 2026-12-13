// SPDX-License-Identifier: BSD-3-Clause
#ifndef ARCADE_AOT_PROBE_VALUES_H
#define ARCADE_AOT_PROBE_VALUES_H

#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>

static inline int32_t arcade_checked_number(int64_t value, const char *source, int line) {
    if (value < INT32_MIN || value > INT32_MAX) {
        fprintf(stderr, "%s:%d: Arcade integer result is outside the signed 32-bit subset.\n", source, line);
        exit(EXIT_FAILURE);
    }
    return (int32_t)value;
}

#endif
