// SPDX-License-Identifier: BSD-3-Clause
const gpio = `#define REG32(addr) (*(volatile unsigned long *)(addr))
#define RCC_AHBENR REG32(0x40021014u)
#define GPIOA_MODER REG32(0x48000000u)
#define GPIOA_BSRR REG32(0x48000018u)
#define LED (1u << 5)

static void led_setup(void) {
    RCC_AHBENR |= 1u << 17; /* Enable GPIOA. */
    GPIOA_MODER = (GPIOA_MODER & ~(3u << 10)) | (1u << 10);
}

static void led_write(unsigned on) {
    /* The lower half sets pins and the upper half resets pins. */
    GPIOA_BSRR = on ? LED : LED << 16;
}`;

const timer3 = `#define RCC_APB1ENR REG32(0x4002101cu)
#define TIM3_CR1 REG32(0x40000400u)
#define TIM3_SR REG32(0x40000410u)
#define TIM3_EGR REG32(0x40000414u)
#define TIM3_PSC REG32(0x40000428u)
#define TIM3_ARR REG32(0x4000042cu)

static void tick_setup(void) {
    RCC_APB1ENR |= 1u << 1;   /* Enable TIM3. */
    TIM3_PSC = 7u;            /* Divide the 8 MHz reset clock by 8. */
    TIM3_ARR = 999u;          /* One update per millisecond. */
    TIM3_EGR = 1u;            /* Load the prescaler and reset the counter. */
    TIM3_SR = 0;
    TIM3_CR1 = 1u;
}

static void wait_ms(unsigned count) {
    while (count--) {
        while (!(TIM3_SR & 1u)) {} /* Wait for the update flag. */
        TIM3_SR = 0;
    }
}`;

const uart = `#define REG32(addr) (*(volatile unsigned long *)(addr))
#define RCC_AHBENR REG32(0x40021014u)
#define RCC_APB2ENR REG32(0x40021018u)
#define GPIOA_MODER REG32(0x48000000u)
#define GPIOA_AFRH REG32(0x48000024u)
#define USART1_CR1 REG32(0x40013800u)
#define USART1_BRR REG32(0x4001380cu)
#define USART1_ISR REG32(0x4001381cu)
#define USART1_TDR REG32(0x40013828u)

static void serial_setup(void) {
    RCC_AHBENR |= 1u << 17;
    RCC_APB2ENR |= 1u << 14;
    /* PA9 and PA10: alternate function 1, USART1 TX and RX. */
    GPIOA_MODER = (GPIOA_MODER & ~(15u << 18)) | (10u << 18);
    GPIOA_AFRH = (GPIOA_AFRH & ~(255u << 4)) | (17u << 4);
    USART1_BRR = 833u; /* 8 MHz / 9600 baud, rounded. */
    USART1_CR1 = 13u;  /* Enable USART1, receiver and transmitter. */
}

static void put_byte(unsigned char byte) {
    while (!(USART1_ISR & (1u << 7))) {} /* Wait for room in TDR. */
    USART1_TDR = byte;
}`;

const led = (id, title, source, setup = timer3) => [id, title, `${gpio}\n\n${setup}\n\n${source}`, 'circuit',
    {circuitPath: 'stm32f030-pa5-c.json', runProfile: 'bw-run-direct-c'}];
const serial = (id, title, source) => [id, title, `${uart}\n\n${source}`, 'simulator',
    {runProfile: 'bw-run-direct-c'}];

export const stm32f030CExamples = [
    led('tim3-blink', 'Blink PA5 with TIM3', `int main(void) {
    led_setup();
    tick_setup();
    for (;;) {
        led_write(1);
        wait_ms(250);
        led_write(0);
        wait_ms(250);
    }
}`),
    led('pulse-train', 'Send three LED pulses', `int main(void) {
    led_setup();
    tick_setup();
    for (unsigned pulse = 0; pulse < 3; ++pulse) {
        led_write(1);
        wait_ms(120);
        led_write(0);
        wait_ms(120);
    }
    for (;;) {} /* Leave PA5 low after the third pulse. */
}`),
    led('morse-v', 'Flash the letter V in Morse code', `int main(void) {
    static const unsigned units[] = {1, 1, 1, 3}; /* Dit dit dit dah. */
    led_setup();
    tick_setup();
    for (;;) {
        for (unsigned i = 0; i < sizeof units / sizeof units[0]; ++i) {
            led_write(1);
            wait_ms(100 * units[i]);
            led_write(0);
            wait_ms(100);
        }
        wait_ms(600);
    }
}`),
    led('software-pwm', 'Compare two LED duty cycles', `int main(void) {
    led_setup();
    tick_setup();
    for (;;) {
        /* Same 20 ms period. Change how long PA5 is high. */
        for (unsigned high = 4; high <= 16; high += 12) {
            for (unsigned period = 0; period < 25; ++period) {
                led_write(1);
                wait_ms(high);
                led_write(0);
                wait_ms(20 - high);
            }
        }
    }
}`),
    led('tim14-blink', 'Toggle PA5 on a TIM14 update', `int main(void) {
    led_setup();
    RCC_APB1ENR |= 1u << 8; /* Enable TIM14. */
    TIM14_PSC = 7999u;      /* Count at 1000 Hz. */
    TIM14_ARR = 199u;       /* Set the update flag every 200 ms. */
    TIM14_EGR = 1u;         /* Load the prescaler and reset the counter. */
    TIM14_SR = 0;
    TIM14_CR1 = 1u;
    unsigned on = 0;
    for (;;) {
        while (!(TIM14_SR & 1u)) {}
        TIM14_SR = 0;
        on ^= 1u;
        led_write(on);
    }
}`, `#define RCC_APB1ENR REG32(0x4002101cu)
#define TIM14_CR1 REG32(0x40002000u)
#define TIM14_SR REG32(0x40002010u)
#define TIM14_EGR REG32(0x40002014u)
#define TIM14_PSC REG32(0x40002028u)
#define TIM14_ARR REG32(0x4000202cu)`),
    led('duty-ramp', 'Lengthen each LED pulse', `int main(void) {
    led_setup();
    tick_setup();
    for (;;) {
        /* Keep the dark interval fixed while the high pulse grows. */
        for (unsigned width = 60; width <= 240; width += 60) {
            led_write(1);
            wait_ms(width);
            led_write(0);
            wait_ms(120);
        }
        wait_ms(360);
    }
}`),
    serial('serial-hello', 'Send a greeting over USART1', String.raw`int main(void) {
    serial_setup();
    for (const char *p = "Hello from STM32F030!\n"; *p; ++p) put_byte(*p);
    for (;;) {}
}`),
    serial('serial-countdown', 'Count down in the serial console', String.raw`int main(void) {
    serial_setup();
    for (int digit = 5; digit >= 0; --digit) {
        put_byte('0' + digit);
        put_byte('\n');
    }
    for (;;) {}
}`),
    serial('serial-hex', 'Print a byte in hexadecimal', String.raw`static void print_hex(unsigned char byte) {
    static const char digits[] = "0123456789ABCDEF";
    put_byte(digits[byte >> 4]);
    put_byte(digits[byte & 15u]);
}

int main(void) {
    serial_setup();
    print_hex(0xabu);
    put_byte(' ');
    print_hex(0x2au);
    put_byte('\n');
    for (;;) {}
}`),
    serial('serial-echo', 'Echo typed characters in uppercase', String.raw`#define USART1_RDR REG32(0x40013824u)

int main(void) {
    serial_setup();
    for (;;) {
        while (!(USART1_ISR & (1u << 5))) {} /* Wait for a received byte. */
        unsigned char byte = USART1_RDR;
        if (byte >= 'a' && byte <= 'z') byte -= 'a' - 'A';
        put_byte(byte == '\r' ? '\n' : byte);
    }
}`),
    serial('serial-xor', 'Calculate an XOR checksum', String.raw`int main(void) {
    const unsigned char message[] = {0x13u, 0x7fu, 0x04u, 0x42u};
    unsigned char checksum = 0;
    for (unsigned i = 0; i < sizeof message; ++i) checksum ^= message[i];
    serial_setup();
    static const char digits[] = "0123456789ABCDEF";
    put_byte(digits[checksum >> 4]);
    put_byte(digits[checksum & 15u]);
    put_byte('\n');
    for (;;) {}
}`)
];
