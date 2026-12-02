// SPDX-License-Identifier: BSD-3-Clause

const ackPrograms = [
    ['euclid', 'Find the greatest common divisor', String.raw`
int main(void) {
    unsigned a = 84, b = 30;
    while (b != 0) {
        unsigned remainder = a % b;
        a = b;
        b = remainder;
    }
    printf("GCD = %u\n", a);
    return 0;
}`],
    ['fibonacci', 'Generate Fibonacci numbers', String.raw`
int main(void) {
    unsigned a = 0, b = 1, i;
    for (i = 0; i < 7; ++i) {
        unsigned next = a + b;
        printf("%u", a);
        putchar(i == 6 ? '\n' : ' ');
        a = b;
        b = next;
    }
    return 0;
}`],
    ['binary-search', 'Find a value in a sorted array', String.raw`
int main(void) {
    static int values[] = {2, 5, 9, 14, 20, 27, 35};
    int lo = 0, hi = 7, wanted = 20;
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (values[mid] < wanted) lo = mid + 1;
        else hi = mid;
    }
    if (lo < 7 && values[lo] == wanted) printf("Index = %d\n", lo);
    else puts("Missing");
    return 0;
}`],
    ['bit-count', 'Count set bits in a byte', String.raw`
int main(void) {
    unsigned value = 0xb5, count = 0;
    while (value != 0) {
        value &= value - 1;
        ++count;
    }
    printf("Set bits = %u\n", count);
    return 0;
}`],
    ['rolling-checksum', 'Calculate a rolling checksum', String.raw`
int main(void) {
    static char message[] = "Z80";
    unsigned sum = 0, i;
    for (i = 0; message[i] != '\0'; ++i) {
        sum = (sum * 31 + (unsigned char) message[i]) & 255;
    }
    printf("Checksum = %u\n", sum);
    return 0;
}`],
    ['rle', 'Compress repeating characters', String.raw`
int main(void) {
    static char sample[] = "AAABBCCCCD";
    unsigned start = 0;
    while (sample[start] != '\0') {
        unsigned end = start + 1;
        while (sample[end] == sample[start]) ++end;
        printf("%c%u", sample[start], end - start);
        start = end;
    }
    putchar('\n');
    return 0;
}`]
];

const sdccPrograms = [
    ['walking-zero', 'Move a dark position along eight LEDs', `
void main(void) {
    unsigned char bit;
    for (;;) {
        for (bit = 1; bit != 0; bit <<= 1) show((unsigned char) ~bit);
    }
}`],
    ['gray-code', 'Count with just one LED changing', `
void main(void) {
    unsigned char n;
    for (;;) {
        for (n = 0; n < 8; ++n) show(n ^ (n >> 1));
    }
}`],
    ['bounce', 'Bounce a light between the end LEDs', `
void main(void) {
    unsigned char bit;
    for (;;) {
        for (bit = 1; bit < 128; bit <<= 1) show(bit);
        for (bit = 128; bit > 1; bit >>= 1) show(bit);
    }
}`],
    ['thermometer', 'Fill the LED bar one position at a time', `
void main(void) {
    unsigned char mask;
    for (;;) {
        for (mask = 0; mask != 255; mask = (mask << 1) | 1) show(mask);
        show(255);
    }
}`],
    ['pairs', 'Alternate mirrored LED pairs', `
void main(void) {
    unsigned char left, right;
    for (;;) {
        for (left = 1, right = 128; left < right; left <<= 1, right >>= 1) {
            show(left | right);
        }
    }
}`],
    ['lfsr', 'Generate an LED sequence with a shift register', `
void main(void) {
    unsigned char state = 1;
    for (;;) {
        show(state);
        state = (state >> 1) ^ ((state & 1) ? 0xb8 : 0);
    }
}`]
];

const sdccLatch = `/* The Z80 bench's output latch is at I/O port 0.
 * The delay keeps the LED patterns visible in the simulator.
 */
__sfr __at (0x00) latch;

static void show(unsigned char pattern) {
    volatile unsigned int ticks;
    latch = pattern;
    for (ticks = 0; ticks < 12000; ++ticks) {}
}
`;

const example = (id, title, source, route, runProfile) => ({
    id: `c-z80-${id}`, title, source, language: 'c', machine: 'z80',
    kind: route === 'sdcc-z80' ? 'circuit' : 'simulator', routes: [route], runProfile,
    ...(route === 'sdcc-z80' && {circuitId: 'z80-pd-bench'})
});

export default [
    ...ackPrograms.map(([id, title, body]) => example(id, title, `#include <stdio.h>

${body.trim()}
`, 'ack:z80bench', 'bw-ack-z80bench-run')),
    ...sdccPrograms.map(([id, title, body]) => example(id, title, `${sdccLatch}
${body.trim()}
`, 'sdcc-z80', 'bw-run-c-z80'))
];
