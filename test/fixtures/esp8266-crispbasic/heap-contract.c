// SPDX-License-Identifier: BSD-3-Clause
#include <errno.h>
#include <stddef.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>
#include "bw8266.h"

extern int __real_crispbasic_sdk_main(void);

static void require(int condition, const char *description) {
    if (condition) return;
    bw_serial_begin(115200);
    bw_serial_write("Heap contract failed: ");
    bw_serial_write(description);
    bw_serial_write("\r\n");
    abort();
}

int __wrap_crispbasic_sdk_main(void) {
    void *first = malloc(14000);
    void *second = malloc(14000);
    void *third = malloc(14000);
    void *last = malloc(14000);
    require(first && second && third && last, "initial allocations");
    const uintptr_t second_address = (uintptr_t)second;
    free(second);
    free(third);

    // Less than 26,000 bytes remain at the end of RAM. This can only succeed
    // by joining the neighbouring free blocks between first and last.
    unsigned char *joined = malloc(26000);
    require(joined && (uintptr_t)joined == second_address, "coalescing adjacent free blocks");
    require((uintptr_t)joined % _Alignof(max_align_t) == 0, "alignment");
    memset(joined, 0x5a, 26000);
    unsigned char *shrunk = realloc(joined, 128);
    require((uintptr_t)shrunk == second_address && shrunk[127] == 0x5a, "realloc shrink and data preservation");
    unsigned char *split = malloc(24000);
    require(split && (uintptr_t)split > second_address && (uintptr_t)split < (uintptr_t)last,
        "reuse the split block");
    free(split);

    unsigned char *grown = realloc(shrunk, 24000);
    require((uintptr_t)grown == second_address && grown[127] == 0x5a, "realloc grow into a following block");
    volatile size_t too_many = SIZE_MAX;
    errno = 0;
    require(realloc(grown, too_many) == NULL && errno == ENOMEM && grown[127] == 0x5a,
        "failed realloc preserves the original");
    free(grown);
    free(first);
    free(last);

    unsigned char *zeroes = calloc(64000, 1);
    require(zeroes != NULL, "recover all freed storage");
    for (size_t i = 0; i < 64000; ++i) require(zeroes[i] == 0, "calloc clears reused memory");
    free(zeroes);
    errno = 0;
    require(calloc(too_many, 2) == NULL && errno == ENOMEM, "calloc multiplication overflow");
    return __real_crispbasic_sdk_main();
}
