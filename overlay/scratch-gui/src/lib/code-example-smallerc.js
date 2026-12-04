// SPDX-License-Identifier: BSD-3-Clause

const text = 'void bw_print(const char *text);';
const number = 'void bw_print_num(int value);';
const lessons = [
    ['greeting', 'Write a DOS console message', 'Eine Nachricht auf der DOS-Konsole ausgeben', text,
        `    bw_print("Hello from Smaller C!");`],
    ['temperature', 'Report a signed temperature change', 'Eine vorzeichenbehaftete Temperaturänderung melden', number,
        `    int morning = 18, evening = 12;
    bw_print_num(evening - morning);`],
    ['range', 'Find the range of five readings', 'Die Spannweite von fünf Messwerten ermitteln', number,
        `    int readings[] = {11, 8, 21, 14, 17};
    int low = readings[0], high = readings[0], i;
    for (i = 1; i < 5; ++i) {
        if (readings[i] < low) low = readings[i];
        if (readings[i] > high) high = readings[i];
    }
    bw_print_num(low);
    bw_print_num(high);
    bw_print_num(high - low);`],
    ['fibonacci', 'Build a Fibonacci sequence', 'Eine Fibonacci-Folge erzeugen', number,
        `    int first = 0, second = 1, i;
    for (i = 0; i < 7; ++i) {
        int next = first + second;
        bw_print_num(first);
        first = second;
        second = next;
    }`],
    ['time-split', 'Split seconds into minutes and seconds', 'Sekunden in Minuten und Sekunden aufteilen', number,
        `    int seconds = 917;
    bw_print_num(seconds / 60);
    bw_print_num(seconds % 60);`],
    ['greatest-divisor', 'Find the greatest common divisor', 'Den größten gemeinsamen Teiler finden', number,
        `    int left = 84, right = 30;
    while (right != 0) {
        int remainder = left % right;
        left = right;
        right = remainder;
    }
    bw_print_num(left);`],
    ['chosen-sum', 'Sum only the readings above a threshold', 'Nur Messwerte über einem Grenzwert addieren', number,
        `    int readings[] = {5, 12, 8, 11, 20};
    int i, total = 0;
    for (i = 0; i < 5; ++i) {
        if (readings[i] > 10) total += readings[i];
    }
    bw_print_num(total);`],
    ['histogram', 'Tally readings into a histogram', 'Messwerte in einem Histogramm zählen', number,
        `    int readings[] = {2, 0, 1, 0, 2, 2};
    int bins[3] = {0, 0, 0}, i;
    for (i = 0; i < 6; ++i) ++bins[readings[i]];
    for (i = 0; i < 3; ++i) bw_print_num(bins[i]);`],
    ['reverse-array', 'Read an array in reverse with a pointer', 'Ein Array mit einem Zeiger rückwärts lesen', number,
        `    int readings[] = {4, 8, 15, 16, 23, 42};
    int *next = readings + 6;
    while (next != readings) bw_print_num(*--next);`],
    ['pause', 'Print two messages with a timed pause', 'Zwei Nachrichten mit einer Pause ausgeben',
        `${text}\nvoid bw_delay_ms(int milliseconds);`,
        `    bw_print("Starting the pause.");
    bw_delay_ms(250);
    bw_print("Pause finished.");`],
    ['bit-mask', 'Count set bits in a byte', 'Gesetzte Bits in einem Byte zählen', number,
        `    unsigned mask = 0xb5;
    int count = 0;
    while (mask != 0) {
        count += mask & 1;
        mask >>= 1;
    }
    bw_print_num(count);`],
    ['factorial', 'Compute a factorial with recursion', 'Eine Fakultät rekursiv berechnen',
        `${number}\n\nstatic int factorial(int n) {
    if (n <= 1) return 1;
    return n * factorial(n - 1);
}`, `    bw_print_num(factorial(5));`]
];

export default lessons.map(([id, en, de, declarations, body]) => ({
    id: `c-smallerc-i8086-${id}`, title: {en, de}, language: 'c', machine: 'i8086',
    kind: 'simulator', routes: ['smallerc'], runProfile: 'bw-run-c-8086',
    source: `/* Brickwright’s 8086 DOS route supplies these output and timing functions. */
${declarations}

int main(void) {
${body}
    return 0;
}
`
}));
