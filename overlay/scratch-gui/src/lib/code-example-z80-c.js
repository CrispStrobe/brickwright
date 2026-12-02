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
}`],
    ['sum-digits', 'Add the digits of a number', String.raw`
int main(void) {
    unsigned n = 4072, sum = 0;
    while (n) {
        sum += n % 10;
        n /= 10;
    }
    printf("Digit sum = %u\n", sum);
    return 0;
}`],
    ['reverse-word', 'Print a word in reverse', String.raw`
int main(void) {
    char word[4] = "Z80";
    int i;
    for (i = 2; i >= 0; --i)
        putchar(word[i]);
    putchar('\n');
    return 0;
}`],
    ['histogram', 'Tally repeated readings in a histogram', String.raw`
int main(void) {
    static unsigned char readings[] = {2, 0, 1, 0, 2, 2};
    unsigned char counts[3] = {0, 0, 0};
    unsigned i;
    for (i = 0; i < sizeof(readings); ++i)
        ++counts[readings[i]];
    printf("Bins: %u %u %u\n", (unsigned) counts[0], (unsigned) counts[1], (unsigned) counts[2]);
    return 0;
}`],
    ['insertion-sort', 'Sort five readings using insertion sort', String.raw`
int main(void) {
    int readings[] = {6, 3, 5, 1, 4};
    int i;
    for (i = 1; i < 5; ++i) {
        int value = readings[i], j = i;
        while (j > 0 && readings[j - 1] > value) {
            readings[j] = readings[j - 1];
            --j;
        }
        readings[j] = value;
    }
    printf("%d %d %d %d %d\n", readings[0], readings[1], readings[2], readings[3], readings[4]);
    return 0;
}`],
    ['fixed-point', 'Print a fixed-point value', String.raw`
int main(void) {
    unsigned cents = 79 * 3;
    printf("%u.%02u\n", cents / 100, cents % 100);
    return 0;
}`],
    ['matrix-trace', 'Sum the diagonal of a matrix', String.raw`
int main(void) {
    static int grid[3][3] = {{8, 1, 2}, {4, 3, 7}, {6, 5, 9}};
    int i, total = 0;
    for (i = 0; i < 3; ++i)
        total += grid[i][i];
    printf("Diagonal = %d\n", total);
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
}`],
    ['checkerboard', 'Alternate two checkerboard patterns', `
void main(void) {
    for (;;) {
        show(0x55);
        show(0xaa);
    }
}`],
    ['nibbles', 'Move a lit group of four LEDs', `
void main(void) {
    unsigned char shift;
    for (;;) {
        for (shift = 0; shift < 5; ++shift)
            show(0x0f << shift);
    }
}`],
    ['outward', 'Spread the light from the centre', `
void main(void) {
    unsigned char left, right;
    for (;;) {
        for (left = 8, right = 16; left; left >>= 1, right <<= 1)
            show(left | right);
    }
}`],
    ['shift-mask', 'Fill alternating LED positions', `
void main(void) {
    unsigned char mask;
    for (;;) {
        for (mask = 1; mask < 85; mask = (mask << 2) | 1)
            show(mask);
        show(85);
    }
}`],
    ['bits-rotate', 'Rotate a three-light cluster', `
void main(void) {
    unsigned char value = 7;
    for (;;) {
        show(value);
        value = (value << 1) | (value >> 7);
    }
}`],
    ['persistence', 'Pulse all LEDs with increasing gaps', `
void main(void) {
    unsigned char gap, elapsed;
    for (;;) {
        for (gap = 1; gap <= 3; ++gap) {
            show(255);
            for (elapsed = 0; elapsed < gap; ++elapsed)
                show(0);
        }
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
