/* SPDX-License-Identifier: BSD-3-Clause
 * Original bounded libc services for CrispBASIC freestanding applications.
 * All allocation stays below the linker's reserved stack. There is no file
 * system: only stdin, stdout and stderr have console semantics.
 */
#include <errno.h>
#include <stdint.h>
#include <stddef.h>
#include <stdio.h>
#include <sys/types.h>
#include <sys/stat.h>
#include <sys/time.h>

extern unsigned char __heap_start, __heap_end;
extern void cb_board_putchar(unsigned char);
extern int cb_board_getchar(void);
extern uint32_t cb_board_millis(void);
static uintptr_t cb_heap_break;

void *_sbrk(ptrdiff_t increment) {
    uintptr_t previous;
    if (!cb_heap_break) cb_heap_break = (uintptr_t)&__heap_start;
    previous = cb_heap_break;
    if ((increment > 0 && (uintptr_t)increment > (uintptr_t)&__heap_end - previous) ||
        (increment < 0 && (uintptr_t)(-(increment + 1)) + 1u > previous - (uintptr_t)&__heap_start)) {
        errno = ENOMEM; return (void *)-1;
    }
    cb_heap_break += increment;
    return (void *)previous;
}

#ifdef __PICOLIBC__
void *sbrk(ptrdiff_t increment) { return _sbrk(increment); }
static int cb_stdio_put(char byte, FILE *stream) {
    (void)stream; cb_board_putchar((unsigned char)byte); return 0;
}
static int cb_stdio_get(FILE *stream) { (void)stream; return cb_board_getchar(); }
static FILE cb_console = FDEV_SETUP_STREAM(cb_stdio_put, cb_stdio_get, NULL, _FDEV_SETUP_RW);
FILE *const stdin = &cb_console;
FILE *const stdout = &cb_console;
FILE *const stderr = &cb_console;
#else
int _write(int descriptor, const void *buffer, size_t size) {
    const unsigned char *bytes = buffer;
    if (descriptor != 1 && descriptor != 2) { errno = EBADF; return -1; }
    for (size_t index = 0; index < size; ++index) cb_board_putchar(bytes[index]);
    return (int)size;
}
int _read(int descriptor, void *buffer, size_t size) {
    if (descriptor != 0) { errno = EBADF; return -1; }
    if (!size) return 0;
    int value = cb_board_getchar();
    if (value < 0) return 0;
    *(unsigned char *)buffer = (unsigned char)value;
    return 1;
}
int _close(int descriptor) { (void)descriptor; errno = EBADF; return -1; }
int _fstat(int descriptor, struct stat *status) {
    if (descriptor < 0 || descriptor > 2) { errno = EBADF; return -1; }
    status->st_mode = 0020000; /* POSIX character device. */
    return 0;
}
int _isatty(int descriptor) { return descriptor >= 0 && descriptor <= 2; }
off_t _lseek(int descriptor, off_t offset, int origin) {
    (void)descriptor; (void)offset; (void)origin; errno = ESPIPE; return (off_t)-1;
}
int _getpid(void) { return 1; }
int _kill(int process, int signal) { (void)process; (void)signal; errno = EINVAL; return -1; }
int _gettimeofday(struct timeval *time, void *zone) {
    uint32_t millis = cb_board_millis();
    (void)zone;
    time->tv_sec = millis / 1000u;
    time->tv_usec = (millis % 1000u) * 1000u;
    return 0;
}
#endif
