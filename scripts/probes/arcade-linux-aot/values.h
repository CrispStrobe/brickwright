// SPDX-License-Identifier: BSD-3-Clause
#ifndef ARCADE_AOT_PROBE_VALUES_H
#define ARCADE_AOT_PROBE_VALUES_H

#include <math.h>
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>

static inline bool arcade_real_truthy(double value) {
    return value != 0 && !isnan(value);
}

static inline _Noreturn void arcade_invalid_enum_case(const char *source, int line) {
    fprintf(stderr, "%s:%d: Arcade enum result switch received an out-of-range value.\n", source, line);
    exit(EXIT_FAILURE);
}

static inline int32_t arcade_checked_number(int64_t value, const char *source, int line) {
    if (value < INT32_MIN || value > INT32_MAX) {
        fprintf(stderr, "%s:%d: Arcade integer result is outside the signed 32-bit subset.\n", source, line);
        exit(EXIT_FAILURE);
    }
    return (int32_t)value;
}

static inline int32_t arcade_signed_bits(uint32_t bits) {
    return (int32_t)(bits <= INT32_MAX ? (int64_t)bits : (int64_t)bits - INT64_C(4294967296));
}

static inline int32_t arcade_shift_left(int32_t value, int32_t count) {
    return arcade_signed_bits((uint32_t)value << ((uint32_t)count & 31u));
}

static inline int32_t arcade_shift_right(int32_t value, int32_t count) {
    const unsigned shift = (uint32_t)count & 31u;
    const uint32_t extension = value < 0 ? ~(UINT32_MAX >> shift) : 0;
    return arcade_signed_bits(((uint32_t)value >> shift) | extension);
}

static bool arcade_number_handler_active;

static inline void arcade_begin_number_handler(bool assigned, const char *source, int line) {
    if (!assigned || arcade_number_handler_active) {
        fprintf(stderr, "%s:%d: %s Arcade namespace handler.\n", source, line,
            assigned ? "Re-entered an active" : "Called an unassigned");
        exit(EXIT_FAILURE);
    }
    arcade_number_handler_active = true;
}

static inline void arcade_end_number_handler(void) {
    arcade_number_handler_active = false;
}

/* A zero-initialized image reference has MakeCode's undefined value. */
static const struct arcade_image arcade_null_image = {0};

static inline bool arcade_image_present(const struct arcade_image *image) {
    return image && image != &arcade_null_image;
}

static inline const struct arcade_image *arcade_checked_image(const struct arcade_image *image,
        int max_width, int max_height, const char *source, int line) {
    if (!arcade_image_present(image)) {
        fprintf(stderr, "%s:%d: Read an empty Arcade image.\n", source, line);
        exit(EXIT_FAILURE);
    }
    if (image->width < 0 || image->height < 0 ||
            image->width > max_width || image->height > max_height) {
        fprintf(stderr, "%s:%d: Expected an Arcade image up to %d x %d pixels.\n", source, line, max_width, max_height);
        exit(EXIT_FAILURE);
    }
    return image;
}

static inline int32_t arcade_image_pixel(const struct arcade_image *image, int32_t x, int32_t y) {
    if (x < 0 || y < 0 || x >= image->width || y >= image->height) return 0;
    return image->pixels[y * image->width + x];
}

struct arcade_scalar_state {
    int32_t value;
    bool defined;
};

static inline int32_t arcade_read_state(const struct arcade_scalar_state *state, const char *source, int line) {
    if (!state->defined) {
        fprintf(stderr, "%s:%d: Read an undefined Arcade scalar value.\n", source, line);
        exit(EXIT_FAILURE);
    }
    return state->value;
}

static inline void arcade_write_state(struct arcade_scalar_state *state, int32_t value) {
    state->value = value;
    state->defined = true;
}

static inline int32_t arcade_update_number(int32_t *target, int delta, bool postfix, const char *source, int line) {
    const int32_t previous = *target;
    *target = arcade_checked_number((int64_t)previous + delta, source, line);
    return postfix ? previous : *target;
}

static inline int32_t arcade_remainder(int32_t value, int32_t divisor, const char *source, int line) {
    if (!divisor) {
        fprintf(stderr, "%s:%d: Arcade remainder by zero is outside the integer subset.\n", source, line);
        exit(EXIT_FAILURE);
    }
    return (int32_t)((int64_t)value % divisor);
}

static inline int32_t arcade_idiv(int32_t value, int32_t divisor) {
    // The MakeCode simulator coerces both operands and the result to int32.
    if (!divisor) return 0;
    const int64_t quotient = (int64_t)value / divisor;
    return quotient > INT32_MAX ? INT32_MIN : (int32_t)quotient;
}

static inline int32_t arcade_abs(int32_t value, const char *source, int line) {
    return arcade_checked_number(value < 0 ? -(int64_t)value : value, source, line);
}

// Pinned MakeCode uses ordered comparisons, including a tie or NaN.
static inline double arcade_real_min(double a, double b) {
    return a <= b ? a : b;
}

static inline double arcade_real_max(double a, double b) {
    return a >= b ? a : b;
}

static inline int32_t arcade_min(int32_t a, int32_t b) {
    return a < b ? a : b;
}

static inline int32_t arcade_max(int32_t a, int32_t b) {
    return a > b ? a : b;
}

static inline int32_t arcade_clamp(int32_t low, int32_t high, int32_t value) {
    return arcade_min(high, arcade_max(low, value));
}

static inline int32_t arcade_sign(int32_t value) {
    return (value > 0) - (value < 0);
}

static inline int32_t arcade_constrain(int32_t value, int32_t low, int32_t high) {
    return value < low ? low : value > high ? high : value;
}

enum { ARCADE_LOOP_LIMIT = 10000, ARCADE_STARTUP_LOOP_LIMIT = 2000000 };

static inline void arcade_loop_step(unsigned *remaining, bool startup, const char *source, int line) {
    if (!remaining || !*remaining) {
        fprintf(stderr, "%s:%d: %s\n", source, line,
            startup ? "Arcade startup loop budget exceeded." : "Arcade loop budget exceeded in one event.");
        exit(EXIT_FAILURE);
    }
    --*remaining;
    if (startup && *remaining % 4096u == 0) game_poll_startup_quit();
}

#endif
