/* SPDX-License-Identifier: BSD-3-Clause
 * Exercise the production SPSC transport with independent producer/consumer
 * threads and an intentional uint32_t counter rollover. */
#include <assert.h>
#include <pthread.h>
#include <sched.h>
#include <stdio.h>
#include "../../sdl/vdu-stream.h"

#define TOTAL 2000003u
static unsigned char expected(uint32_t offset) { return (unsigned char)((offset * 37u) ^ (offset >> 8)); }
static void *consumer(void *unused) {
    (void)unused;
    for (uint32_t offset = 0; offset < TOTAL;) {
        const int byte = crisp_stream_read(NULL);
        assert(byte >= -1);
        if (byte < 0) { sched_yield(); continue; }
        assert(byte == expected(offset));
        offset++;
    }
    int byte;
    do { byte = crisp_stream_read(NULL); if (byte == -1) sched_yield(); } while (byte == -1);
    assert(byte == -2);
    return NULL;
}
int main(void) {
    assert(crisp_stream_read(NULL) == -1);
    assert(crisp_stream_write(0, 1) == 0);
    __atomic_store_n(&crisp_stream_ready, 1, __ATOMIC_RELEASE);
    assert(crisp_stream_write(0, CRISP_SDL_STREAM_CAPACITY + 1) == 0);
    assert(crisp_stream_write(CRISP_SDL_STREAM_CAPACITY - 1, 2) == 0);
    assert(crisp_stream_write(UINT32_MAX, 2) == 0);
    /* Begin close enough to UINT32_MAX to cross it during normal operation. */
    crisp_stream_head = UINT32_MAX - 1000u;
    crisp_stream_tail = crisp_stream_head;
    pthread_t thread;
    assert(pthread_create(&thread, NULL, consumer, NULL) == 0);
    uint32_t offset = 0;
    while (offset < TOTAL) {
        const uint32_t start = 3u;
        uint32_t length = 7919u;
        if (length > TOTAL - offset) length = TOTAL - offset;
        for (uint32_t i = 0; i < length; i++) crisp_stream_staging[start + i] = expected(offset + i);
        for (uint32_t sent = 0; sent < length;) {
            const uint32_t written = crisp_stream_write(start + sent, length - sent);
            assert(written <= length - sent);
            sent += written;
            if (!written) sched_yield();
        }
        offset += length;
    }
    __atomic_store_n(&crisp_stream_closed, 1, __ATOMIC_RELEASE);
    assert(pthread_join(thread, NULL) == 0);
    assert(crisp_stream_write(0, 1) == 0);
    __atomic_store_n(&crisp_stream_cancelled, 1, __ATOMIC_RELEASE);
    assert(crisp_stream_read(NULL) == -3);
    puts("2000003 exact bytes; ring wrap; uint32 rollover; drain; EOF; cancellation");
    return 0;
}
