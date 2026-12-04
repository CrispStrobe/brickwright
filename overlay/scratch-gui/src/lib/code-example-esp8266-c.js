// SPDX-License-Identifier: BSD-3-Clause

const writeNumber = `static void write_number(unsigned value) {
    char digits[11];
    unsigned next = sizeof digits - 1;
    digits[next] = 0;
    do {
        digits[--next] = '0' + value % 10;
        value /= 10;
    } while (value);
    bw_serial_write(digits + next);
}`;

const lessons = [
    ['greeting', 'Send a message on ESP8266 UART0', 'Eine Nachricht über ESP8266 UART0 senden',
        `    bw_serial_write("Hello from ESP8266!\\n");`],
    ['status-led', 'Pulse the active-low GPIO2 status LED', 'Die Low-aktive Status-LED an GPIO2 pulsieren lassen',
        `    // Connect 3.3 V through a resistor and LED to GPIO2. Low lights it.
    digitalWrite(LED_BUILTIN, HIGH);
    pinMode(LED_BUILTIN, OUTPUT);
    delay(100);
    for (unsigned pulse = 0; pulse < 3; ++pulse) {
        digitalWrite(LED_BUILTIN, LOW);
        bw_serial_write("LED on\\n");
        delay(100);
        digitalWrite(LED_BUILTIN, HIGH);
        bw_serial_write("LED off\\n");
        delay(100);
    }`],
    ['pull-up', 'Read an active-low input with a pull-up', 'Einen Low-aktiven Eingang mit Pull-up lesen',
        `    // An open GPIO4 reads high. Connect it to GND to read low.
    pinMode(4, INPUT_PULLUP);
    delay(20);
    if (digitalRead(4) == LOW) bw_serial_write("GPIO4 grounded\\n");
    else bw_serial_write("GPIO4 open\\n");`],
    ['shift-byte', 'Clock a byte out on two GPIO pins', 'Ein Byte über zwei GPIO-Pins takten',
        `    // Read GPIO4 (data) when GPIO5 (clock) rises.
    digitalWrite(4, LOW);
    digitalWrite(5, LOW);
    pinMode(4, OUTPUT);
    pinMode(5, OUTPUT);
    shiftOut(4, 5, MSBFIRST, 0xA6);
    bw_serial_write("Shifted A6 MSB first.\\n");`],
    ['millisecond-clock', 'Check the elapsed milliseconds', 'Die verstrichenen Millisekunden prüfen',
        `    unsigned start = millis();
    delay(35);
    unsigned elapsed = millis() - start;
    if (elapsed >= 35 && elapsed <= 36) bw_serial_write("35 ms elapsed\\n");
    else bw_serial_write("Unexpected timer reading\\n");`],
    ['microsecond-clock', 'Measure a short microsecond delay', 'Eine kurze Mikrosekundenpause messen',
        `    unsigned start = micros();
    delayMicroseconds(400);
    unsigned elapsed = micros() - start;
    if (elapsed >= 400 && elapsed < 410) bw_serial_write("400 us interval measured\\n");
    else bw_serial_write("Unexpected timer reading\\n");`],
    ['average', 'Average four stored sensor readings', 'Vier gespeicherte Sensorwerte mitteln',
        `    static const unsigned samples[] = {12, 16, 8, 24};
    unsigned sum = 0;
    for (unsigned i = 0; i < 4; ++i) sum += samples[i];
    bw_serial_write("Average: ");
    write_number(sum / 4);
    bw_serial_write("\\n");`, writeNumber],
    ['highest', 'Find the highest sampled value', 'Den höchsten Messwert finden',
        `    static const unsigned samples[] = {216, 734, 507, 630};
    unsigned highest = samples[0];
    for (unsigned i = 1; i < 4; ++i) {
        if (samples[i] > highest) highest = samples[i];
    }
    bw_serial_write("Peak: ");
    write_number(highest);
    bw_serial_write("\\n");`, writeNumber],
    ['checksum', 'Calculate an XOR checksum for three bytes', 'Eine XOR-Prüfsumme für drei Bytes berechnen',
        `    static const unsigned char message[] = {0x13, 0x57, 0x9B};
    unsigned checksum = 0;
    for (unsigned i = 0; i < sizeof message; ++i) checksum ^= message[i];
    bw_serial_write("Checksum: ");
    write_number(checksum);
    bw_serial_write("\\n");`, writeNumber],
    ['hysteresis', 'Keep an alarm steady between two thresholds', 'Einen Alarm zwischen zwei Grenzwerten stabil halten',
        `    static const unsigned readings[] = {44, 71, 65, 53, 38};
    int alarm = 0;
    for (unsigned i = 0; i < 5; ++i) {
        if (readings[i] >= 70) alarm = 1;
        if (readings[i] <= 40) alarm = 0;
        bw_serial_write(alarm ? "Alarm on\\n" : "Alarm off\\n");
    }`],
    ['calibration', 'Apply a calibration offset without underflow', 'Einen Kalibrierungsversatz ohne Unterlauf anwenden',
        `    static const unsigned samples[] = {7, 26, 10};
    const unsigned offset = 10;
    for (unsigned i = 0; i < 3; ++i) {
        unsigned corrected = samples[i] > offset ? samples[i] - offset : 0;
        write_number(corrected);
        bw_serial_write("\\n");
    }`, writeNumber],
    ['sample-period', 'Convert a millisecond total into seconds and remainder',
        'Millisekunden in Sekunden und einen Rest umrechnen',
        `    unsigned milliseconds = 3742;
    write_number(milliseconds / 1000);
    bw_serial_write(" s and ");
    write_number(milliseconds % 1000);
    bw_serial_write(" ms\\n");`, writeNumber]
];

export default lessons.map(([id, en, de, body, helper]) => ({
    id: `c-esp8266-${id}`, title: {en, de}, language: 'c', machine: 'esp8266', kind: 'simulator',
    routes: ['direct-c'], runProfile: 'bw-run-direct-c',
    source: `#include "Arduino.h"
${helper ? `\n${helper}\n` : ''}
void setup(void) {
    bw_serial_begin(115200);
${body}
}

void loop(void) {
    delay(1000);
}
`
}));
