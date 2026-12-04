// SPDX-License-Identifier: BSD-3-Clause

const lessons = [
    ['average', 'Average decimal readings', 'Dezimale Messwerte mitteln', '21.75', '', `
    double samples[] = {18.5, 21.0, 25.75};
    double total = 0.0;
    for (unsigned i = 0; i < sizeof samples / sizeof samples[0]; ++i) {
        total += samples[i];
    }
    printf("%.2f\\n", total / 3.0);`],
    ['temperature', 'Convert a decimal temperature', 'Eine Dezimaltemperatur umrechnen', '67.10', '', `
    double celsius = 19.5;
    double fahrenheit = celsius * 9.0 / 5.0 + 32.0;
    printf("%.2f\\n", fahrenheit);`],
    ['parse-hex', 'Read a hexadecimal number', 'Eine Hexadezimalzahl lesen', '671', '#include <stdlib.h>\n', `
    char *end;
    long value = strtol("29F", &end, 16);
    if (*end) return 1;
    printf("%ld\\n", value);`],
    ['format', 'Format a bounded label', 'Eine begrenzte Beschriftung formatieren', 'A-4.25 (6)', '', `
    char label[8];
    int length = snprintf(label, sizeof label, "A-%.2f", 4.25);
    if (length < 0 || (unsigned)length >= sizeof label) return 1;
    printf("%s (%d)\\n", label, length);`],
    ['tokenize', 'Split a line into tokens', 'Eine Zeile in Felder aufteilen', 'red\ngreen\nblue', '#include <string.h>\n', `
    char line[] = "red,green,blue";
    for (char *word = strtok(line, ","); word; word = strtok(NULL, ",")) {
        puts(word);
    }`],
    ['overlap', 'Copy overlapping bytes', 'Überlappende Bytes kopieren', 'ABBCD', '#include <string.h>\n', `
    char text[] = "ABCDE";
    memmove(text + 2, text + 1, 3);
    puts(text);`],
    ['histogram', 'Allocate a vote tally', 'Eine Stimmzählung im Speicher anlegen', '3.0 1.5 4.5', '#include <stdlib.h>\n', `
    int choices[] = {2, 0, 2, 1, 0, 2};
    double *counts = calloc(3, sizeof *counts);
    if (!counts) return 1;
    for (unsigned i = 0; i < sizeof choices / sizeof choices[0]; ++i) {
        counts[choices[i]] += 1.5;
    }
    printf("%.1f %.1f %.1f\\n", counts[0], counts[1], counts[2]);
    free(counts);`],
    ['rounding', 'Round an order to whole boxes', 'Eine Bestellung auf ganze Kisten aufrunden', '7', '#include <math.h>\n', `
    double kilograms = 18.5;
    double capacity = 3.0;
    printf("%.0f\\n", ceil(kilograms / capacity));`],
    ['struct-reading', 'Store named sensor readings', 'Benannte Messwerte speichern', 'north 18.75', '', `
    struct reading { const char *name; double degrees; };
    struct reading readings[] = {{.degrees = 18.75, .name = "north"}, {.degrees = 21.25, .name = "south"}};
    unsigned colder = readings[0].degrees < readings[1].degrees ? 0 : 1;
    printf("%s %.2f\\n", readings[colder].name, readings[colder].degrees);`],
    ['vector', 'Measure a diagonal', 'Eine Diagonale messen', '13.0', '#include <math.h>\n', `
    double x = 5.0;
    double y = 12.0;
    printf("%.1f\\n", hypot(x, y));`],
    ['character-class', 'Find the first digit in a label', 'Die erste Ziffer einer Beschriftung finden', '2', '#include <string.h>\n', `
    const char *digit = strpbrk("Pico-204", "0123456789");
    if (!digit) return 1;
    printf("%c\\n", *digit);`]
];

export const hostedRiscvCLessons = lessons.map(([id, label, labelDe, expected, headers, body]) => ({
    id: 'rvc-hosted-' + id, label, labelDe, route: 'server', expected,
    source: `#include <stdio.h>\n${headers}\nint main(void) {${body}\n    return 0;\n}\n`
}));
