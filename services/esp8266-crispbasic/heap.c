// SPDX-License-Identifier: BSD-3-Clause
#include <errno.h>
#include <reent.h>
#include <stddef.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>

// The ROM-less loader starts the stack at 0x3ffffff0. Leave the top 8 KiB
// out of the arena, including space for timer interrupt frames.
#define HEAP_END UINT32_C(0x3fffe000)
extern char _bss_end;

typedef union Block Block;
union Block {
    struct {
        size_t size;
        Block *next;
        int available;
    } h;
    max_align_t alignment;
};
// Allocation is single-threaded. The timer interrupt never touches the heap.
static Block *head;

static size_t rounded_size(size_t size) {
    const size_t alignment = _Alignof(Block);
    if (!size) size = 1;
    if (size > SIZE_MAX - (alignment - 1)) return 0;
    return (size + alignment - 1) & ~(alignment - 1);
}

static void init_heap(void) {
    const uintptr_t mask = _Alignof(Block) - 1;
    const uintptr_t start = ((uintptr_t)&_bss_end + mask) & ~mask;
    if (start >= HEAP_END || HEAP_END - start <= sizeof(Block)) return;
    head = (Block *)start;
    *head = (Block){.h = {HEAP_END - start - sizeof(Block), NULL, 1}};
}

// Block headers and payloads tile the arena in address order.
static void join_next(Block *block) {
    const Block *next = block->h.next;
    block->h.size += sizeof(Block) + next->h.size;
    block->h.next = next->h.next;
}

static void split(Block *block, size_t size) {
    if (block->h.size - size < sizeof(Block) + _Alignof(Block)) return;
    Block *tail = (Block *)((unsigned char *)(block + 1) + size);
    *tail = (Block){.h = {block->h.size - size - sizeof(Block), block->h.next, 1}};
    block->h.size = size;
    block->h.next = tail;
    if (tail->h.next && tail->h.next->h.available) join_next(tail);
}

void *_malloc_r(struct _reent *reent, size_t size) {
    size = rounded_size(size);
    if (size) {
        if (!head) init_heap();
        for (Block *block = head; block; block = block->h.next) {
            if (!block->h.available || block->h.size < size) continue;
            split(block, size);
            block->h.available = 0;
            return block + 1;
        }
    }
    reent->_errno = ENOMEM;
    return NULL;
}

void _free_r(struct _reent *reent, void *ptr) {
    (void)reent;
    if (!ptr) return;
    Block *block = (Block *)ptr - 1;
    block->h.available = 1;
    if (block->h.next && block->h.next->h.available) join_next(block);
    // Find the immediate preceding block to coalesce in the other direction.
    for (Block *left = head; left && left != block; left = left->h.next) {
        if (left->h.next != block) continue;
        if (left->h.available) join_next(left);
        break;
    }
}

void *_realloc_r(struct _reent *reent, void *ptr, size_t size) {
    if (!ptr) return _malloc_r(reent, size);
    if (!size) {
        _free_r(reent, ptr);
        return NULL;
    }
    const size_t rounded = rounded_size(size);
    if (!rounded) {
        reent->_errno = ENOMEM;
        return NULL;
    }
    Block *block = (Block *)ptr - 1;
    const Block *next = block->h.next;
    if (block->h.size < rounded && next && next->h.available &&
        block->h.size + sizeof(Block) + next->h.size >= rounded) {
        join_next(block);
    }
    if (block->h.size >= rounded) {
        split(block, rounded);
        return ptr;
    }
    void *replacement = _malloc_r(reent, rounded);
    if (!replacement) return NULL;
    memcpy(replacement, ptr, block->h.size);
    _free_r(reent, ptr);
    return replacement;
}

void *_calloc_r(struct _reent *reent, size_t count, size_t size) {
    if (size && count > SIZE_MAX / size) {
        reent->_errno = ENOMEM;
        return NULL;
    }
    const size_t bytes = count * size;
    void *ptr = _malloc_r(reent, bytes);
    if (ptr) memset(ptr, 0, bytes);
    return ptr;
}

void *malloc(size_t size) { return _malloc_r(_REENT, size); }
void free(void *ptr) { _free_r(_REENT, ptr); }
void *realloc(void *ptr, size_t size) { return _realloc_r(_REENT, ptr, size); }
void *calloc(size_t count, size_t size) { return _calloc_r(_REENT, count, size); }
