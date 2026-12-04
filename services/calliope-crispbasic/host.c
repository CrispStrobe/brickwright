// SPDX-License-Identifier: BSD-3-Clause
// Standalone firmware fixture for the LabWired Calliope mini 1.x model.
#include <stdint.h>

extern uint32_t __stack_top, __data_start, __data_end, __data_load, __bss_start, __bss_end;
extern int crispbasic_sdk_main(void);
void Reset_Handler(void);
static void idle(void) { for (;;) __asm volatile ("wfi"); }
__attribute__((section(".vectors"), used))
const uintptr_t vectors[] = {(uintptr_t)&__stack_top, (uintptr_t)Reset_Handler, (uintptr_t)idle, (uintptr_t)idle};
void Reset_Handler(void) {
    uint32_t *target = &__data_start;
    for (const uint32_t *source = &__data_load; target < &__data_end;) *target++ = *source++;
    for (target = &__bss_start; target < &__bss_end;) *target++ = 0;
    (void)crispbasic_sdk_main();
    idle();
}
// nRF51 UART0. The board connects TX and RX to its USB serial bridge.
#define UART(offset) (*(volatile uint32_t *)(0x40002000u + (offset)))
// TIMER0 runs at 1 MHz. Accumulate elapsed ticks across hardware wrap.
#define TIMER(offset) (*(volatile uint32_t *)(0x40008000u + (offset)))
static uint32_t timer_previous, timer_remainder, elapsed_ms;

#define GPIO(offset) (*(volatile uint32_t *)(0x50000000u + (offset)))
static const uint8_t ring_gpio[] = {0, 1, 2, 22};

void crispbasic_sdk_write(int pin, int value) {
    GPIO(value ? 0x508 : 0x50c) = 1u << ring_gpio[pin];
}
void crispbasic_sdk_mode(int pin, int mode, int latch) {
    if (mode == 1) crispbasic_sdk_write(pin, latch);
    // Keep the digital input buffer connected for output readback.
    GPIO(0x700 + 4u * ring_gpio[pin]) = mode == 1 ? 1u : mode == 2 ? 3u << 2 : 0u;
}
int crispbasic_sdk_read(int pin) {
    return (GPIO(0x510) >> ring_gpio[pin]) & 1u;
}


void crispbasic_sdk_init(void) {
    UART(0x50c) = 24;
    UART(0x514) = 25;
    UART(0x524) = 0x01d7e000;
    UART(0x500) = 4;
    UART(0x000) = 1;
    UART(0x008) = 1;
    TIMER(0x508) = 3;  // 32-bit counter
    TIMER(0x510) = 4;  // 16 MHz / 2^4
    TIMER(0x00c) = 1;  // Clear
    TIMER(0x000) = 1;  // Start
}
void crispbasic_sdk_putchar(unsigned char byte) {
    UART(0x11c) = 0;
    UART(0x51c) = byte;
    while (!UART(0x11c)) {}
}
void crispbasic_sdk_exit(int status) { (void)status; idle(); }
int crispbasic_sdk_getchar(void) {
    while (!UART(0x108)) {}
    UART(0x108) = 0;
    return UART(0x518) & 0xff;
}
unsigned long crispbasic_sdk_millis(void) {
    TIMER(0x040) = 1;  // Capture channel 0
    const uint32_t now = TIMER(0x540);
    const uint32_t delta = now - timer_previous;
    timer_previous = now;
    elapsed_ms += delta / 1000;
    timer_remainder += delta % 1000;
    if (timer_remainder >= 1000) {
        ++elapsed_ms;
        timer_remainder -= 1000;
    }
    return elapsed_ms;
}

void crispbasic_sdk_delay(unsigned long milliseconds) {
    const uint32_t start = crispbasic_sdk_millis();
    while ((uint32_t)(crispbasic_sdk_millis() - start) < milliseconds) {}
}

// Constrain newlib allocation to the space below the reserved stack.
extern char end, __heap_end;
void *_sbrk(int increment) {
    static char *top = &end;
    const uintptr_t used = (uintptr_t)top - (uintptr_t)&end;
    const uintptr_t remaining = (uintptr_t)&__heap_end - (uintptr_t)top;
    if (increment < 0 ? (uint64_t)-(int64_t)increment > used : (uintptr_t)increment > remaining) {
        return (void *)-1;
    }
    char *previous = top;
    top += increment;
    return previous;
}
