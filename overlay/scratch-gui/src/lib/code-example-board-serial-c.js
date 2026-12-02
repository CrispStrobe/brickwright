// SPDX-License-Identifier: BSD-3-Clause

const serialText = `static void put_text(const char *text) {
    while (*text) put_byte(*text++);
}`;

const serialNumber = `/* Collect decimal digits backwards, then print them in order. */
static void put_number(unsigned short value) {
    char digits[5];
    unsigned char count = 0;
    do {
        digits[count++] = '0' + value % 10;
        value /= 10;
    } while (value);
    while (count) put_byte(digits[--count]);
}`;

const lessons = [
    ['console', 'Write a boot message to the serial console', 'Eine Startmeldung an die serielle Konsole senden', `
    put_text("Serial console online.\\r\\n");`],
    ['countdown', 'Count down to a measurement', 'Bis zur Messung herunterzählen', `
    unsigned char remaining;
    for (remaining = 5; remaining; --remaining) {
        put_number(remaining);
        put_text("\\r\\n");
    }
    put_text("Sample now.\\r\\n");`],
    ['temperature', 'Classify a temperature reading', 'Einen Temperaturwert einordnen', `
    volatile unsigned char temperature = 22;
    if (temperature < 16) put_text("Cool\\r\\n");
    else if (temperature < 26) put_text("Comfortable\\r\\n");
    else put_text("Warm\\r\\n");`],
    ['status-bits', 'Decode sensor status bits', 'Sensorstatusbits auswerten', `
    volatile unsigned char status = 0x05;
    if (status & 0x01) put_text("Sensor ready\\r\\n");
    if (status & 0x02) put_text("Battery low\\r\\n");
    if (status & 0x04) put_text("Limit exceeded\\r\\n");`],
    ['range', 'Find the lowest and highest sensor readings', 'Niedrigsten und höchsten Sensorwert finden', `
    static const unsigned char samples[] = {18, 31, 24, 27, 21};
    unsigned char i, low = samples[0], high = samples[0];
    for (i = 1; i < sizeof samples; ++i) {
        if (samples[i] < low) low = samples[i];
        if (samples[i] > high) high = samples[i];
    }
    put_text("Range: ");
    put_number(low);
    put_text(" to ");
    put_number(high);
    put_text("\\r\\n");`],
    ['average', 'Average four sensor readings', 'Vier Sensorwerte mitteln', `
    static const unsigned char samples[] = {31, 29, 34, 26};
    unsigned char i;
    unsigned int total = 0;
    for (i = 0; i < sizeof samples; ++i) total += samples[i];
    put_text("Average: ");
    put_number(total / sizeof samples);
    put_text("\\r\\n");`],
    ['debounce', 'Debounce recorded switch readings', 'Aufgezeichnete Schaltersignale entprellen', `
    /* Replay recorded input values. Change state after three equal samples. */
    static const unsigned char samples[] = {0, 1, 0, 1, 1, 1, 0, 1, 0, 0, 0};
    unsigned char i, candidate = 0, count = 0, stable = 0;
    for (i = 0; i < sizeof samples; ++i) {
        if (samples[i] != candidate) {
            candidate = samples[i];
            count = 0;
        }
        if (count < 3) ++count;
        if (count == 3 && candidate != stable) {
            stable = candidate;
            put_text(stable ? "Pressed\\r\\n" : "Released\\r\\n");
        }
    }`],
    ['adc-voltage', 'Convert a recorded ADC value to millivolts', 'Einen aufgezeichneten ADC-Wert in Millivolt umrechnen', `
    /* A 10-bit ADC reports 0 through 1023 for a 3.3 V reference. */
    unsigned int recorded_adc = 512;
    unsigned int measured_mv = (unsigned long)recorded_adc * 3300 / 1023;
    put_number(measured_mv);
    put_text(" mV\\r\\n");`],
    ['smoothing', 'Smooth a stream of noisy sensor readings', 'Rauschende Sensorwerte glätten', `
    static const unsigned char samples[] = {24, 36, 20, 28};
    unsigned char i;
    unsigned int estimate = 20;
    for (i = 0; i < sizeof samples; ++i) {
        /* Retain three quarters of the old estimate at each step. */
        estimate = (3 * estimate + samples[i]) / 4;
        put_number(estimate);
        put_text("\\r\\n");
    }`],
    ['calibration', 'Calibrate a sensor using two endpoints', 'Einen Sensor anhand zweier Endpunkte kalibrieren', `
    unsigned int raw_minimum = 100, raw_maximum = 700, sample = 550;
    /* Map the measured range to a percentage with integer arithmetic. */
    unsigned int percent = (unsigned long)(sample - raw_minimum) * 100 /
        (raw_maximum - raw_minimum);
    put_number(percent);
    put_text(" percent\\r\\n");`],
    ['hysteresis', 'Prevent a threshold output from chattering', 'Flattern bei einer Schwellwertschaltung vermeiden', `
    static const unsigned char samples[] = {29, 31, 34, 32, 28, 25};
    unsigned char i, enabled = 0;
    /* Switch on above 30; keep it on until the value drops below 27. */
    for (i = 0; i < sizeof samples; ++i) {
        if (!enabled && samples[i] > 30) {
            enabled = 1;
            put_text("Fan on\\r\\n");
        } else if (enabled && samples[i] < 27) {
            enabled = 0;
            put_text("Fan off\\r\\n");
        }
    }`]
];

export const directBoardCLessons = (device, machines, serial, main, hardwareLesson) =>
    [...lessons, hardwareLesson].map(([id, en, de, body]) => ({
        id: `c-${device}-${id}`, title: {en, de}, language: 'c', machine: machines[0], machines,
        kind: 'simulator', routes: ['direct-c'], runProfile: 'bw-run-direct-c',
        source: [serial, serialText, ...(body.includes('put_number(') ? [serialNumber] : []),
            `${main}(void) {\n    serial_setup();${body}\n    for (;;) {}\n}`].join('\n\n') + '\n'
    }));
