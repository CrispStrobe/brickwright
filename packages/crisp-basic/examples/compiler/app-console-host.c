/* SPDX-License-Identifier: BSD-3-Clause
 * Linux console example of the direct C application boundary. It writes the
 * exact BBC output bytes; it does not interpret VDU or supply an SDL display.
 * Unsupported graphical requests fail explicitly. */
#define _POSIX_C_SOURCE 200809L
#include "crispbasic-app-host.h"
#include <stdio.h>
#include <time.h>

static int32_t write_byte(void *context, uint8_t byte) {
    (void)context;
    return fputc(byte, stdout) == EOF ? -1 : 0;
}
static int32_t read_byte(void *context) {
    int byte;
    (void)context;
    if (fflush(stdout) != 0) return -2;
    byte = fgetc(stdin);
    return byte == EOF ? (ferror(stdin) ? -2 : -1) : byte;
}
static uint32_t time_cs(void *context) {
    const struct timespec *start = context;
    struct timespec now;
    if (clock_gettime(CLOCK_MONOTONIC, &now) != 0) return 0;
    return (uint32_t)((((int64_t)now.tv_sec - start->tv_sec) * INT64_C(1000000000) +
        now.tv_nsec - start->tv_nsec) / INT64_C(10000000));
}
static int32_t request(void *context, int32_t operation, const int32_t *args,
        int32_t count, int32_t *results, int32_t result_count) {
    (void)context; (void)operation; (void)args; (void)count;
    (void)results; (void)result_count;
    return -1;
}
int main(void) {
    struct timespec start;
    struct crispbasic_app_host host;
    int status;
    if (clock_gettime(CLOCK_MONOTONIC, &start) != 0) return 1;
    host.abi_version = CRISPBASIC_APP_HOST_ABI_VERSION;
    host.struct_size = sizeof host;
    host.context = &start;
    host.write_byte = write_byte;
    host.read_byte = read_byte;
    host.time_cs = time_cs;
    host.request = request;
    status = crispbasic_app_run(&host);
    if (fflush(stdout) != 0) return 1;
    return status < 0 ? 1 : status;
}
