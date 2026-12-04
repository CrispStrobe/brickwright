// SPDX-License-Identifier: BSD-3-Clause
const leds = `/* The eight LEDs are wired to PB0 through PB7 of the W65C22 VIA. */
#define LEDS (*(volatile unsigned char *)0x6000)
#define LED_DDR (*(volatile unsigned char *)0x6002)`;

const pause = `/* A short software delay makes changes visible at the bench clock rate. */
static void pause(void) {
    volatile unsigned int ticks;
    for (ticks = 0; ticks < 1500; ++ticks) {}
}`;

const recipes = [
    ['blink', 'Blink one VIA LED', 'Eine VIA-LED blinken lassen', `
void main(void) {
    LED_DDR = 1; /* Enable output on PB0. */
    for (;;) {
        LEDS = 1;
        pause();
        LEDS = 0;
        pause();
    }
}`],
    ['binary-count', 'Count in binary on the LEDs', 'Binär auf den LEDs zählen', `
void main(void) {
    unsigned char count;
    LED_DDR = 0xff;
    for (;;) {
        for (count = 0; count < 8; ++count) {
            LEDS = count;
            pause();
        }
    }
}`],
    ['walking-bit', 'Shift one light through eight positions', 'Ein Licht durch acht Positionen schieben', `
void main(void) {
    unsigned char bit;
    LED_DDR = 0xff;
    for (;;) {
        for (bit = 1; bit != 0; bit <<= 1) {
            LEDS = bit;
            pause();
        }
    }
}`],
    ['bounce', 'Bounce a light off the ends', 'Ein Licht an den Enden umkehren', `
void main(void) {
    unsigned char bit = 1;
    unsigned char going_left = 1;
    LED_DDR = 0xff;
    for (;;) {
        LEDS = bit;
        pause();
        if (bit == 128) going_left = 0;
        if (bit == 1) going_left = 1;
        bit = going_left ? bit << 1 : bit >> 1;
    }
}`],
    ['bit-masks', 'Swap two alternating light patterns', 'Zwei abwechselnde Lichtmuster tauschen', `
void main(void) {
    unsigned char pattern = 0x55;
    LED_DDR = 0xff;
    for (;;) {
        LEDS = pattern;
        pause();
        pattern ^= 0xff; /* Flip every bit. */
    }
}`],
    ['bit-mirror', 'Mirror the bits in a byte', 'Die Bits eines Bytes spiegeln', `
static unsigned char mirror(unsigned char value) {
    unsigned char result = 0;
    unsigned char i;
    for (i = 0; i < 8; ++i) {
        result = (result << 1) | (value & 1);
        value >>= 1;
    }
    return result;
}

void main(void) {
    unsigned char pattern = 0x96;
    LED_DDR = 0xff;
    for (;;) {
        LEDS = pattern;
        pause();
        LEDS = mirror(pattern);
        pause();
    }
}`],
    ['bar', 'Fill and empty the LED bar', 'Den LED-Balken füllen und leeren', `
void main(void) {
    unsigned char bar;
    LED_DDR = 0xff;
    for (;;) {
        for (bar = 1; bar != 255; bar = (bar << 1) | 1) {
            LEDS = bar;
            pause();
        }
        for (; bar != 0; bar >>= 1) {
            LEDS = bar;
            pause();
        }
    }
}`],
    ['gray-code', 'Count with just one LED changing', 'Mit nur einer LED-Änderung zählen', `
void main(void) {
    unsigned char count;
    LED_DDR = 0xff;
    for (;;) {
        for (count = 0; count < 8; ++count) {
            LEDS = count ^ (count >> 1); /* Binary reflected Gray code. */
            pause();
        }
    }
}`],
    ['pulse-train', 'Send three LED pulses and then stop', 'Drei LED-Impulse senden und dann anhalten', `
void main(void) {
    unsigned char pulse;
    LED_DDR = 0xff;
    for (pulse = 0; pulse < 3; ++pulse) {
        LEDS = 1;
        pause();
        LEDS = 0;
        pause();
    }
    /* Leave PB7 on to mark completion. */
    LEDS = 128;
    for (;;) {}
}`],
    ['timer', 'Use VIA Timer 1 to pace an LED', 'Eine LED mit VIA-Timer 1 takten', `
#define T1_LOW (*(volatile unsigned char *)0x6004)
#define T1_HIGH (*(volatile unsigned char *)0x6005)
#define ACR (*(volatile unsigned char *)0x600b)
#define IFR (*(volatile unsigned char *)0x600d)

static void wait_tick(void) {
    unsigned char tick;
    for (tick = 0; tick < 4; ++tick) {
        T1_LOW = 0xff;
        T1_HIGH = 0xff; /* Start a one-shot interval. */
        while (!(IFR & 64)) {} /* Wait for the Timer 1 flag. */
    }
}

void main(void) {
    ACR = 0;
    LED_DDR = 1;
    for (;;) {
        LEDS = 1;
        wait_tick();
        LEDS = 0;
        wait_tick();
    }
}`, false],
    ['decimal', 'Show two decimal digits in one byte', 'Zwei Dezimalziffern in einem Byte anzeigen', `
void main(void) {
    unsigned char count;
    LED_DDR = 0xff;
    for (;;) {
        for (count = 8; count <= 13; ++count) {
            /* High nibble: tens. Low nibble: ones. */
            LEDS = ((count / 10) << 4) | (count % 10);
            pause();
        }
    }
}`],
    ['checksum', 'Display an XOR checksum', 'Eine XOR-Prüfsumme anzeigen', `
void main(void) {
    static const unsigned char message[] = {0x3c, 0x06, 0x11, 0x82};
    unsigned char check = 0;
    unsigned char i;
    LED_DDR = 0xff;
    for (i = 0; i < sizeof message; ++i) {
        check ^= message[i];
    }
    LEDS = check;
    for (;;) {}
}`, false]
];

export default recipes.map(([id, en, de, body, needsPause = true]) => ({
    id: `c-eater6502-${id}`, title: {en, de}, language: 'c', machine: 'eater6502', machines: ['eater6502', 'w65c02'],
    kind: 'circuit', routes: ['direct-c'], runProfile: 'bw-run-direct-c',
    circuitId: 'eater6502-blink', confirmReplace: true,
    source: [leds, ...(needsPause ? [pause] : []), body.trim()].join('\n\n') + '\n'
}));
