/* SPDX-License-Identifier: BSD-3-Clause
 * Linux console provider with a cooperative monotonic deadline and SIGINT.
 * Build with the direct-c-v1 emitted program and crispbasic-app-host.h.
 * Optional argument: deadline in milliseconds (default 250).
 *
 * Input waits check cancellation every 20 ms. This is not a hard execution
 * deadline: stdout writes/flushes and a long BASIC runtime operation can
 * delay the next cancellation check. Graphics requests fail explicitly.
 */
#define _POSIX_C_SOURCE 200809L
#include "crispbasic-app-host.h"
#include <errno.h>
#include <poll.h>
#include <signal.h>
#include <stdio.h>
#include <stdlib.h>
#include <time.h>
#include <unistd.h>

static volatile sig_atomic_t interrupted;

struct console_state {
    struct timespec start;
    int64_t deadline_ms;
    int clock_failed;
};

static void on_interrupt(int signal_number) {
    (void)signal_number;
    interrupted = 1;
}

static int64_t elapsed_ms(struct console_state *state) {
    struct timespec now;
    if (clock_gettime(CLOCK_MONOTONIC, &now) != 0) {
        state->clock_failed = 1;
        return 0;
    }
    return (((int64_t)now.tv_sec - state->start.tv_sec) * INT64_C(1000000000) +
        now.tv_nsec - state->start.tv_nsec) / INT64_C(1000000);
}

static int32_t cancel_requested(void *context) {
    struct console_state *state = context;
    if (interrupted || state->clock_failed) return 1;
    return elapsed_ms(state) >= state->deadline_ms || state->clock_failed;
}

static int32_t write_byte(void *context, uint8_t byte) {
    (void)context;
    if (fputc(byte, stdout) == EOF) return -1;
    /* Make completed lines visible to a parent process as well as a terminal. */
    return byte == '\n' && fflush(stdout) != 0 ? -1 : 0;
}

static int32_t read_byte(void *context) {
    struct pollfd input = {STDIN_FILENO, POLLIN, 0};
    if (fflush(stdout) != 0) return -2;
    for (;;) {
        unsigned char byte;
        int ready;
        ssize_t count;
        /* The generated entry checks control again when this callback
         * returns, so cancellation takes precedence over this sentinel. */
        if (cancel_requested(context)) return -2;
        ready = poll(&input, 1, 20);
        if (ready < 0) {
            if (errno == EINTR) continue;
            return -2;
        }
        if (!ready) continue;
        if (input.revents & (POLLERR | POLLNVAL)) return -2;
        if (!(input.revents & (POLLIN | POLLHUP))) continue;
        count = read(STDIN_FILENO, &byte, 1);
        if (count == 1) return byte;
        if (count == 0) return -1;
        if (errno != EINTR && errno != EAGAIN) return -2;
    }
}

static uint32_t time_cs(void *context) {
    return (uint32_t)(elapsed_ms(context) / 10);
}

static int32_t request(void *context, int32_t operation, const int32_t *args,
        int32_t count, int32_t *results, int32_t result_count) {
    (void)context; (void)operation; (void)args; (void)count;
    (void)results; (void)result_count;
    return -1;
}

int main(int argc, char **argv) {
    struct console_state state = {{0, 0}, 250, 0};
    struct sigaction action = {0};
    struct crispbasic_app_host host;
    struct crispbasic_app_control control;
    int status;
    if (argc > 2) {
        fprintf(stderr, "Usage: %s [deadline-ms: 1..86400000]\n", argv[0]);
        return 2;
    }
    if (argc == 2) {
        char *end;
        unsigned long value;
        errno = 0;
        value = strtoul(argv[1], &end, 10);
        if (argv[1][0] < '0' || argv[1][0] > '9' || *end || errno == ERANGE ||
                value < 1 || value > 86400000) {
            fprintf(stderr, "Deadline must be an integer from 1 to 86400000 milliseconds.\n");
            return 2;
        }
        state.deadline_ms = (int64_t)value;
    }
    action.sa_handler = on_interrupt;
    if (sigemptyset(&action.sa_mask) != 0 || sigaction(SIGINT, &action, NULL) != 0 ||
            clock_gettime(CLOCK_MONOTONIC, &state.start) != 0) {
        perror("Cannot initialize the console host");
        return 1;
    }
    host.abi_version = CRISPBASIC_APP_HOST_ABI_VERSION;
    host.struct_size = sizeof host;
    host.context = &state;
    host.write_byte = write_byte;
    host.read_byte = read_byte;
    host.time_cs = time_cs;
    host.request = request;
    control.abi_version = CRISPBASIC_APP_CONTROL_ABI_VERSION;
    control.struct_size = sizeof control;
    control.context = &state;
    control.cancel_requested = cancel_requested;
    status = crispbasic_app_run_controlled(&host, &control);
    if (fflush(stdout) != 0) {
        perror("Cannot flush application output");
        return 1;
    }
    if (status == CRISPBASIC_APP_CANCELLED) {
        const char *reason = interrupted ? "SIGINT" : state.clock_failed ? "clock failure" : "deadline";
        fprintf(stderr, "Compiled application cancelled (%s).\n", reason);
        return 130;
    }
    return status < 0 ? 1 : status;
}
