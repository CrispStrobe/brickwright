/* SPDX-License-Identifier: BSD-3-Clause
 * Single-producer/single-consumer byte transport. The SDL main thread writes
 * into staging; the BASIC worker consumes the ring through the original
 * oswrch decoder. Neither producer timing nor keyboard events alter bytes.
 */
#ifndef CRISP_SDL_VDU_STREAM_H
#define CRISP_SDL_VDU_STREAM_H
#include <stdint.h>
#include <string.h>

#define CRISP_SDL_STREAM_CAPACITY 65536u
static unsigned char crisp_stream_staging[CRISP_SDL_STREAM_CAPACITY];
static unsigned char crisp_stream_ring[CRISP_SDL_STREAM_CAPACITY];
static uint32_t crisp_stream_head;
static uint32_t crisp_stream_tail;
static uint32_t crisp_stream_closed;
static uint32_t crisp_stream_cancelled;
static uint32_t crisp_stream_ready;

static uint32_t crisp_stream_write(uint32_t start, uint32_t length) {
    if (start > CRISP_SDL_STREAM_CAPACITY || length > CRISP_SDL_STREAM_CAPACITY - start ||
        !__atomic_load_n(&crisp_stream_ready, __ATOMIC_ACQUIRE) ||
        __atomic_load_n(&crisp_stream_closed, __ATOMIC_ACQUIRE) ||
        __atomic_load_n(&crisp_stream_cancelled, __ATOMIC_ACQUIRE)) return 0;
    const uint32_t head = __atomic_load_n(&crisp_stream_head, __ATOMIC_RELAXED);
    const uint32_t tail = __atomic_load_n(&crisp_stream_tail, __ATOMIC_ACQUIRE);
    const uint32_t free_bytes = CRISP_SDL_STREAM_CAPACITY - (uint32_t)(head - tail);
    if (length > free_bytes) length = free_bytes;
    if (length == 0) return 0;
    const uint32_t offset = head % CRISP_SDL_STREAM_CAPACITY;
    uint32_t first = CRISP_SDL_STREAM_CAPACITY - offset;
    if (first > length) first = length;
    memcpy(crisp_stream_ring + offset, crisp_stream_staging + start, first);
    memcpy(crisp_stream_ring, crisp_stream_staging + start + first, length - first);
    __atomic_store_n(&crisp_stream_head, head + length, __ATOMIC_RELEASE);
    return length;
}

/* Return a byte, -1 for temporarily empty, -2 for EOF, -3 for cancellation. */
static int crisp_stream_read(uint32_t *consumed) {
    if (__atomic_load_n(&crisp_stream_cancelled, __ATOMIC_ACQUIRE)) return -3;
    const uint32_t tail = __atomic_load_n(&crisp_stream_tail, __ATOMIC_RELAXED);
    const uint32_t head = __atomic_load_n(&crisp_stream_head, __ATOMIC_ACQUIRE);
    if (head != tail) {
        const unsigned char byte = crisp_stream_ring[tail % CRISP_SDL_STREAM_CAPACITY];
        const uint32_t next = tail + 1;
        // Pair with the producer's check after it arms a space notification.
        __atomic_store_n(&crisp_stream_tail, next, __ATOMIC_SEQ_CST);
        if (consumed) *consumed = next;
        return byte;
    }
    if (!__atomic_load_n(&crisp_stream_closed, __ATOMIC_ACQUIRE)) return -1;
    /* Closing publishes the final write. Re-read head after acquiring EOF,
     * because the earlier head load may precede the producer's final write. */
    return __atomic_load_n(&crisp_stream_head, __ATOMIC_ACQUIRE) == tail ? -2 : -1;
}
#endif
