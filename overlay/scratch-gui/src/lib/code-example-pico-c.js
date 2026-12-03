// SPDX-License-Identifier: BSD-3-Clause
import {directBoardCLessons} from './code-example-board-serial-c.js';

const serial = `/* Bare RP2040 SRAM program. Observe UART0 in the simulator serial console. */
#define REG32(address) (*(volatile unsigned long *)(address))
#define GPIO_CTRL(pin) REG32(0x40014004u + (pin) * 8u)
#define UART0_DR REG32(0x40034000u)
#define UART0_FR REG32(0x40034018u)
#define UART0_IBRD REG32(0x40034024u)
#define UART0_FBRD REG32(0x40034028u)
#define UART0_LCR_H REG32(0x4003402cu)
#define UART0_CR REG32(0x40034030u)

static void serial_setup(void) {
    GPIO_CTRL(0) = 2u;  /* GP0 as UART0 transmit. */
    UART0_IBRD = 813u;
    UART0_FBRD = 51u;  /* 125 MHz peripheral clock, 9600 baud. */
    UART0_LCR_H = 0x70u; /* 8N1 with FIFO. */
    UART0_CR = 0x101u;   /* Enable UART and transmit. */
}

static void put_byte(unsigned char byte) {
    while (UART0_FR & (1u << 5)) {} /* Wait for room in the transmit FIFO. */
    UART0_DR = byte;
}`;

const led = ['onboard-led', 'Pulse the Pico’s onboard LED', 'Die eingebaute LED des Pico pulsieren lassen', `
    const unsigned long led = 1UL << 25;
    unsigned char pulse;
    GPIO_CTRL(25) = 5u;    /* GP25 uses the SIO peripheral. */
    REG32(0xd0000018u) = led; /* Set the output low before enabling it. */
    REG32(0xd0000024u) = led; /* Enable output. */
    REG32(0x4005802cu) = 0x20cu; /* Divide the 12 MHz reference into microseconds. */
    for (pulse = 1; pulse <= 3; ++pulse) {
        unsigned long start;
        REG32(0xd0000014u) = led; /* Atomically set GP25 high. */
        put_text("LED pulse ");
        put_number(pulse);
        put_text("\\r\\n");
        start = REG32(0x40054028u);
        while (REG32(0x40054028u) - start < 100000UL) {}
        REG32(0xd0000018u) = led; /* Atomically clear GP25. */
        start = REG32(0x40054028u);
        while (REG32(0x40054028u) - start < 100000UL) {}
    }
    put_text("LED is off.\\r\\n");`];

export default directBoardCLessons('pico', ['pico'], serial, 'int main', led);
