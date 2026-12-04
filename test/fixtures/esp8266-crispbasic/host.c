// SPDX-License-Identifier: BSD-3-Clause
// Qualification fixture for the esp8266js runtime. This heap reuses free
// blocks but does not split or coalesce them. It is for bounded probes.
#include <stddef.h>
#include <stdint.h>
#include <string.h>
#include <sys/stat.h>
#include "Arduino.h"
extern int crispbasic_sdk_main(void);
void crispbasic_sdk_init(void) { bw_serial_begin(115200); bw_millis_begin(); bw_interrupts_on(); }
void crispbasic_sdk_putchar(unsigned char byte) {
    while (UART0_TXFIFO_COUNT >= 126) {}
    UART0_FIFO = byte;
}
int crispbasic_sdk_getchar(void) {
    while ((UART0_STATUS & 0xff) == 0) {}
    return UART0_FIFO & 0xff;
}
void crispbasic_sdk_mode(int pin, int mode, int latch) {
    if (pin == 16) { bw_serial_write("GPIO16 is unavailable in this simulator\r\n"); for (;;) {} }
    if (mode == 1) digitalWrite(pin, latch);
    pinMode(pin, mode == 2 ? INPUT_PULLUP : mode == 1 ? OUTPUT : INPUT);
}
void crispbasic_sdk_write(int pin, int value) { digitalWrite(pin, value); }
int crispbasic_sdk_read(int pin) { return digitalRead(pin); }
unsigned long crispbasic_sdk_millis(void) { return bw_millis(); }
void crispbasic_sdk_delay(unsigned long milliseconds) { delay(milliseconds); }
void crispbasic_sdk_exit(int status) { (void)status; for (;;) {} }
int main(void) { return crispbasic_sdk_main(); }
extern char _bss_end;
void *_sbrk(ptrdiff_t length) {
    static uintptr_t end;
    const uintptr_t upper = 0x3ffff000;
    if (!end) end = ((uintptr_t)&_bss_end + 7) & ~(uintptr_t)7;
    if (length < 0 || end > upper || (size_t)length > upper - end) return (void *)-1;
    const uintptr_t start = end;
    end += (size_t)length;
    return (void *)start;
}
int _write(int fd, const char *src, size_t count) {
    (void)fd;
    for (size_t i = 0; i < count; ++i) crispbasic_sdk_putchar((unsigned char)src[i]);
    return (int)count;
}
int _read(int fd, char *dst, size_t count) {
    (void)fd;
    if (!count) return 0;
    *dst = (char)crispbasic_sdk_getchar();
    return 1;
}
void _exit(int status) { crispbasic_sdk_exit(status); }
int _close(int fd) { (void)fd; return -1; }
int _isatty(int fd) { return fd < 3; }
int _lseek(int fd, int offset, int mode) { (void)fd; (void)offset; (void)mode; return -1; }
struct _reent;
typedef union Block Block;
union Block {
    struct { size_t size; Block *next; int free; } h;
    uint64_t align;
};
static Block *head;
void *malloc(size_t size) {
    if (size > 65536) return NULL;
    size = ((size ? size : 1) + 7) & ~(size_t)7;
    for (Block *b = head; b; b = b->h.next) {
        if (b->h.free && b->h.size >= size) {
            b->h.free = 0;
            return b + 1;
        }
    }
    Block *b = _sbrk(sizeof *b + size);
    if (b == (void *)-1) return NULL;
    b->h.size = size;
    b->h.free = 0;
    b->h.next = head;
    head = b;
    return b + 1;
}
void free(void *p) { if (p) ((Block *)p - 1)->h.free = 1; }
void *_malloc_r(struct _reent *r, size_t size) { (void)r; return malloc(size); }
void _free_r(struct _reent *r, void *p) { (void)r; free(p); }
void *_realloc_r(struct _reent *r, void *p, size_t size) {
    (void)r;
    if (!p) return malloc(size);
    if (!size) { free(p); return NULL; }
    size_t old = ((Block *)p - 1)->h.size;
    if (old >= size) return p;
    void *next = malloc(size);
    if (next) { memcpy(next, p, old); free(p); }
    return next;
}
void *_calloc_r(struct _reent *r, size_t count, size_t size) {
    (void)r;
    if (size && count > SIZE_MAX / size) return NULL;
    size_t bytes = count * size;
    void *p = malloc(bytes);
    if (p) memset(p, 0, bytes);
    return p;
}
void abort(void) { bw_serial_write("Runtime abort\r\n"); for (;;) {} }
int _fstat_r(struct _reent *r, int fd, struct stat *st) {
    (void)r;
    if (fd < 0 || fd > 2) return -1;
    memset(st, 0, sizeof *st);
    st->st_mode = S_IFCHR;
    return 0;
}
int _read_r(struct _reent *r, int fd, char *out, size_t bytes) { (void)r; return _read(fd, out, bytes); }
int _write_r(struct _reent *r, int fd, const char *src, size_t bytes) { (void)r; return _write(fd, src, bytes); }
int _lseek_r(struct _reent *r, int fd, int offset, int mode) { (void)r; return _lseek(fd, offset, mode); }
int _close_r(struct _reent *r, int fd) { (void)r; return _close(fd); }
