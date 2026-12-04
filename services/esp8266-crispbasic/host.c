// SPDX-License-Identifier: BSD-3-Clause
// CrispBASIC SDK ABI on the open esp8266js runtime.
#include <errno.h>
#include <reent.h>
#include <stddef.h>
#include <string.h>
#include <sys/stat.h>
#include "Arduino.h"

extern int crispbasic_sdk_main(void);

void crispbasic_sdk_init(void) {
    bw_serial_begin(115200);
    bw_millis_begin();
    bw_interrupts_on();
}

void crispbasic_sdk_putchar(unsigned char byte) {
    while (UART0_TXFIFO_COUNT >= 126) {}
    UART0_FIFO = byte;
}
int crispbasic_sdk_getchar(void) {
    while ((UART0_STATUS & 0xff) == 0) {}
    return UART0_FIFO & 0xff;
}

_Noreturn void crispbasic_sdk_exit(int status) {
    (void)status;
    for (;;) __asm__ volatile("waiti 0");
}

static void require_simulated_pin(int pin) {
    // The sdk compiler accepts GPIO16 for the physical NodeMCU. Its RTC
    // GPIO register and circuit connection are outside this model.
    if (pin == 16) {
        bw_serial_write("GPIO16 is unavailable in this simulator\r\n");
        crispbasic_sdk_exit(1);
    }
}
void crispbasic_sdk_mode(int pin, int mode, int latch) {
    require_simulated_pin(pin);
    if (mode == 1) digitalWrite(pin, latch);
    pinMode(pin, mode == 2 ? INPUT_PULLUP : mode == 1 ? OUTPUT : INPUT);
}
void crispbasic_sdk_write(int pin, int value) {
    require_simulated_pin(pin);
    digitalWrite(pin, value);
}
int crispbasic_sdk_read(int pin) {
    require_simulated_pin(pin);
    return digitalRead(pin);
}
unsigned long crispbasic_sdk_millis(void) { return bw_millis(); }
void crispbasic_sdk_delay(unsigned long milliseconds) { delay(milliseconds); }
int main(void) {
    crispbasic_sdk_exit(crispbasic_sdk_main());
}

_Noreturn void _exit(int status) { crispbasic_sdk_exit(status); }
_Noreturn void abort(void) {
    bw_serial_write("Runtime abort\r\n");
    crispbasic_sdk_exit(1);
}

int _fstat_r(struct _reent *reent, int fd, struct stat *st) {
    if (fd < 0 || fd > 2) {
        reent->_errno = EBADF;
        return -1;
    }
    memset(st, 0, sizeof *st);
    st->st_mode = S_IFCHR;
    return 0;
}
_ssize_t _read_r(struct _reent *reent, int fd, void *out, size_t count) {
    if (fd != 0) {
        reent->_errno = EBADF;
        return -1;
    }
    if (!count) return 0;
    *(unsigned char *)out = crispbasic_sdk_getchar();
    return 1;
}
_ssize_t _write_r(struct _reent *reent, int fd, const void *input, size_t count) {
    if (fd != 1 && fd != 2) {
        reent->_errno = EBADF;
        return -1;
    }
    const unsigned char *bytes = input;
    for (size_t i = 0; i < count; ++i) crispbasic_sdk_putchar(bytes[i]);
    return (_ssize_t)count;
}
_off_t _lseek_r(struct _reent *reent, int fd, _off_t offset, int mode) {
    (void)offset;
    (void)mode;
    reent->_errno = fd >= 0 && fd <= 2 ? ESPIPE : EBADF;
    return -1;
}
int _close_r(struct _reent *reent, int fd) {
    (void)fd;
    reent->_errno = EBADF;
    return -1;
}
