/* SPDX-License-Identifier: BSD-3-Clause
 * Original RP2040 UART0/GPIO/timer support for generated CrispBASIC C99.
 * Register contracts: Raspberry Pi RP2040 datasheet, sections 2.14, 2.15,
 * 2.16, 2.19, 3.1, 4.2, 4.6, 4.7 and 4.8.
 * https://datasheets.raspberrypi.com/rp2040/rp2040-datasheet.pdf
 */
#include <stdint.h>
#include <stddef.h>

#define REG(address) (*(volatile uint32_t *)(uintptr_t)(address))
static uint64_t cb_time_origin;

static uint64_t cb_microseconds(void) {
    uint32_t high, low;
    do {
        high = REG(0x40054024);
        low = REG(0x40054028);
    } while (high != REG(0x40054024));
    return (uint64_t)high << 32 | low;
}

void cb_board_init(void) {
    const uint32_t peripherals = (1u << 5) | (1u << 8) | (1u << 21) | (1u << 22);
    /* A 12 MHz crystal supplies CLK_REF and CLK_SYS. No PLL or boot ROM state
     * is assumed. UART0 and timer derive from that explicitly selected clock. */
    REG(0x4002400c) = 47;          /* XOSC_STARTUP: ~1 ms at 12 MHz. */
    REG(0x40024000) = 0x00fabaa0;  /* XOSC enable, 1..15 MHz range. */
    while (!(REG(0x40024004) & (1u << 31))) { }
    REG(0x40008034) = 1u << 8;    /* CLK_REF_DIV = 1. */
    REG(0x40008030) = 2;          /* CLK_REF_SRC = XOSC. */
    while (!(REG(0x40008038) & 4u)) { }
    REG(0x40008040) = 1u << 8;    /* CLK_SYS_DIV = 1. */
    REG(0x4000803c) = 0;          /* CLK_SYS_SRC = CLK_REF. */
    while (!(REG(0x40008044) & 1u)) { }
    REG(0x40008048) = 1u << 11;   /* CLK_PERI enabled, source CLK_SYS. */
    REG(0x4000f000) = peripherals; /* Atomic clear of peripheral reset bits. */
    while ((REG(0x4000c008) & peripherals) != peripherals) { }
    REG(0x4005802c) = (1u << 9) | 12u; /* Watchdog generates 1 us timer ticks. */
    REG(0x40014004) = 2;          /* GPIO0 UART0 TX. */
    REG(0x4001400c) = 2;          /* GPIO1 UART0 RX. */
    REG(0x4001c004) = 0x56;       /* GPIO0: input enable, Schmitt, 4 mA, pull-down. */
    REG(0x4001c008) = 0x5a;       /* GPIO1: input enable, Schmitt, 4 mA, pull-up. */
    REG(0x40034030) = 0;          /* UART disabled while configuring. */
    REG(0x40034024) = 78;         /* 12 MHz / (16 * 9600) = 78.125. */
    REG(0x40034028) = 8;
    REG(0x4003402c) = (3u << 5) | (1u << 4); /* Eight bits, FIFO, no parity. */
    REG(0x40034030) = (1u << 9) | (1u << 8) | 1u;
    cb_time_origin = cb_microseconds();
}

void cb_board_putchar(unsigned char byte) {
    while (REG(0x40034018) & (1u << 5)) { }
    REG(0x40034000) = byte;
}

int cb_board_getchar(void) {
    while (REG(0x40034018) & (1u << 4)) { }
    return (int)(REG(0x40034000) & 255u);
}

uint32_t cb_board_millis(void) {
    return (uint32_t)((cb_microseconds() - cb_time_origin) / 1000u);
}

void cb_board_delay(uint32_t milliseconds) {
    /* Short chunks preserve wrap-safe subtraction of the 32-bit us counter. */
    while (milliseconds) {
        uint32_t chunk = milliseconds > 1000u ? 1000u : milliseconds;
        uint32_t start = REG(0x40054028);
        while ((uint32_t)(REG(0x40054028) - start) < chunk * 1000u) { }
        milliseconds -= chunk;
    }
}

void cb_board_pin_mode(uint32_t pin, uint32_t mode) {
    REG(0xd0000028) = 1u << pin;  /* Disable output before changing the pad. */
    REG(0x40014004 + pin * 8u) = 5; /* SIO function. */
    REG(0x4001c004 + pin * 4u) = 0x42u | (mode == 2 ? 8u : 0u);
    if (mode == 1) REG(0xd0000024) = 1u << pin;
}

void cb_board_write(uint32_t pin, uint32_t value) {
    REG(value ? 0xd0000014 : 0xd0000018) = 1u << pin;
}

int cb_board_read(uint32_t pin) { return (REG(0xd0000004) >> pin) & 1u; }

extern unsigned char __status_mailbox;
__attribute__((noreturn)) void _exit(int status) {
    volatile uint32_t *mailbox = (volatile uint32_t *)&__status_mailbox;
    /* Wait for the final UART byte before advertising program completion. */
    while (REG(0x40034018) & (1u << 3)) { }
    mailbox[1] = (uint32_t)status;
    mailbox[0] = 0x43524953u; /* "CRIS"; recorded in image metadata. */
    for (;;) __asm__ volatile("wfi");
}
