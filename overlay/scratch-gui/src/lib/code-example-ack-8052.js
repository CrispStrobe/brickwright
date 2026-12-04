// SPDX-License-Identifier: BSD-3-Clause
import {ACK_8052_DEVICE} from './bw-lang/ack-8052.js';
import {ackActionPrefix, ackInAppRoutes, ackRouteAvailable} from './bw-lang/ack.js';
import {ackClassicConsoleLessons} from './code-example-ack-frontends.js';

const generic8052 = {
    id: 'check-8052-uart',
    title: {en: 'Send 42 over the 8052 UART', de: '42 über den 8052-UART senden'},
    programs: {
        c: `#include <stdio.h>
int main(void) {
    int value = 6;
    if (value * 7 == 42) puts("8052 UART 42");
    return 0;
}`,
        pascal: `program Bench(output);
var value: integer;
begin
  value := 6;
  if value * 7 = 42 then writeln('8052 UART 42')
end.`,
        modula2: `MODULE Bench;
FROM InOut IMPORT WriteString, WriteLn;
VAR value: INTEGER;
BEGIN
  value := 6;
  IF value * 7 = 42 THEN WriteString('8052 UART 42'); WriteLn END
END Bench.`,
        'ack-basic': `10 LET N%=6
20 IF N%*7=42 THEN PRINT "8052 UART 42"
30 END`
    }
};

const generic8052Examples = Object.entries(generic8052.programs).flatMap(([language, source]) => {
    if (!ackRouteAvailable(language, ACK_8052_DEVICE, 'mcs51')) return [];
    const id = `${language}-ack-${generic8052.id}`;
    return [{id, key: `code:${id}`, title: generic8052.title, language, machine: ACK_8052_DEVICE, origin: 'code',
        kind: 'simulator', source, routes: ['ack:mcs51'], runProfile: 'bw-ack-run'}];
});

// ACK maps SFRs to offsets 0xFF80–0xFFFF. Its CRT configures the UART before main.
const uart = `/* The ACK 8051 runtime has already initialized the UART. */
#define SCON (*(volatile unsigned char *)0xFF98)
#define SBUF (*(volatile unsigned char *)0xFF99)

static void send_byte(unsigned char byte) {
    while (!(SCON & 2)) {} /* Wait for the previous byte to finish. */
    SCON &= 0xfd;
    SBUF = byte;
}`;
const textOutput = `static void send_text(const char *text) {
    while (*text) send_byte(*text++);
}`;
const numberOutput = `/* Send a small nonnegative number in decimal without the full stdio library. */
static void send_number(unsigned char value) {
    if (value >= 100) send_byte('0' + value / 100);
    if (value >= 10) send_byte('0' + (value / 10) % 10);
    send_byte('0' + value % 10);
    send_byte('\\n');
}`;
const firmware = (body, helpers = textOutput) => `${uart}
${helpers ? `\n${helpers}\n` : ''}
int main(void) {
${body}
    return 0;
}
`;

const portableC = [
    ['message', 'Send a UART message', 'Eine UART-Nachricht senden', firmware(`    send_text("Hello, UART!\\n");`)],
    ['count-up', 'Count up over UART', 'Über UART hochzählen', firmware(`    unsigned char count;
    for (count = 1; count <= 5; ++count) send_number(count);`, numberOutput)],
    ['count-down', 'Count down over UART', 'Über UART herunterzählen', firmware(`    unsigned char count;
    for (count = 5; count != 0; --count) send_number(count);
    send_text("Go!\\n");`, `${numberOutput}\n\n${textOutput}`)],
    ['port-pin', 'Toggle P1.0 and report its state', 'P1.0 umschalten und den Zustand melden', firmware(`    /* Connect a probe to P1.0 to observe the output. */
    P1 |= 1;
    send_text("P1.0 high\\n");
    P1 &= 0xfe;
    send_text("P1.0 low\\n");
    P1 |= 1;
    send_text("P1.0 high\\n");`, `#define P1 (*(volatile unsigned char *)0xFF90)\n\n${textOutput}`)],
    ['walk-bits', 'Walk a bit across a byte', 'Ein Bit durch ein Byte wandern lassen', firmware(`    unsigned char mask = 1;
    do {
        send_number(mask);
        mask <<= 1;
    } while (mask != 0);`, numberOutput)],
    ['branch', 'Report whether a reading passes a threshold', 'Melden, ob ein Messwert einen Grenzwert erreicht', firmware(`    unsigned char reading = 42;
    if (reading >= 50) send_text("above threshold\\n");
    else send_text("below threshold\\n");`)],
    ['sum', 'Sum five readings', 'Fünf Messwerte addieren', firmware(`    unsigned char reading, total = 0;
    for (reading = 1; reading <= 5; ++reading) total += reading;
    send_number(total);`, numberOutput)],
    ['maximum', 'Find the highest stored reading', 'Den höchsten gespeicherten Messwert finden', firmware(`    unsigned char readings[4] = {23, 71, 16, 49};
    unsigned char i, highest = readings[0];
    for (i = 1; i < 4; ++i) {
        if (readings[i] > highest) highest = readings[i];
    }
    send_number(highest);`, numberOutput)],
    ['minutes', 'Split seconds into minutes and seconds', 'Sekunden in Minuten und Sekunden aufteilen', firmware(`    unsigned int seconds = 754;
    send_number(seconds / 60);
    send_number(seconds % 60);`, numberOutput)],
    ['pack', 'Pack two four-bit values into a byte', 'Zwei Vierbitwerte in ein Byte packen', firmware(`    unsigned char high = 10, low = 5;
    unsigned char packed = (high << 4) | low;
    send_number(packed);
    send_number(packed >> 4);
    send_number(packed & 15);`, numberOutput)],
    ['checksum', 'Calculate a byte checksum with XOR', 'Eine Byte-Prüfsumme mit XOR berechnen', firmware(`    unsigned char bytes[4] = {22, 38, 13, 57};
    unsigned char i, checksum = 0;
    for (i = 0; i < 4; ++i) checksum ^= bytes[i];
    send_number(checksum);`, numberOutput)]
];

const stcCheck = ['uart-42', {en: 'Send 42 over the STC UART', de: '42 über den STC-UART senden'}, firmware(`    unsigned char side = 6;
    send_number(side * 7);`, numberOutput)];
const compactListings = portableC.map(([id, en, de, source]) => [id, {en, de}, source]);
const firmwareExample = (language, platform, machine, id, title, source, runProfile) => ({
    id: `${language}-ack-${machine || 'in-app'}-${platform}-${id}`, title, language, machine, origin: 'code',
    source, kind: machine ? 'simulator' : 'stage', routes: [`ack:${platform}`], runProfile
});

// GOSUB pulls a return stack into ACK BASIC that exceeds the STC15 data/BSS limit.
const compactBasicLesson = {
    id: 'smallest-reading',
    title: {en: 'Find the smallest of three readings', de: 'Den kleinsten von drei Messwerten finden'},
    programs: {'ack-basic': `10 LET M% = 9
20 LET A% = 4
30 LET B% = 7
40 IF M% < A% THEN 60
50 LET M% = A%
60 IF M% < B% THEN 80
70 LET M% = B%
80 PRINT M%
90 END`}
};

const other8051Languages = ['pascal', 'modula2', 'ack-basic'];
const consoleExamples = other8051Languages.flatMap(language => {
    const routes = ackInAppRoutes(language).filter(route => route.platform.startsWith('stc'));
    const stageAndBoard = routes.flatMap(route => [null, route.device].map(machine => ({route, machine})));
    const scopes = ackRouteAvailable(language, ACK_8052_DEVICE, 'mcs51') ? [
        {route: {platform: 'mcs51'}, machine: ACK_8052_DEVICE}, ...stageAndBoard
    ] : stageAndBoard;
    return scopes.flatMap(({route, machine}) => ackClassicConsoleLessons
        .filter(lesson => route.platform !== 'mcs51' || lesson.id !== 'rectangle-area')
        .map(lesson => language === 'ack-basic' && route.platform === 'stc15' && lesson.id === 'cube-function' ?
            compactBasicLesson : lesson)
        .map(({id, title, programs}) => firmwareExample(language, route.platform, machine, id, title,
            programs[language], `${ackActionPrefix(route, machine)}-run`)));
});

export default [
    ...generic8052Examples,
    ...consoleExamples,
    ...(ackRouteAvailable('c', ACK_8052_DEVICE, 'mcs51') ? compactListings.map(([id, title, source]) =>
        firmwareExample('c', 'mcs51', ACK_8052_DEVICE, id, title, source, 'bw-ack-run')) : []),
    ...ackInAppRoutes('c').filter(route => route.platform.startsWith('stc')).flatMap(route =>
        [null, route.device].flatMap(machine => [stcCheck, ...compactListings].map(([id, title, source]) =>
            firmwareExample('c', route.platform, machine, id, title, source, `${ackActionPrefix(route, machine)}-run`))))
];
