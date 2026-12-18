// SPDX-License-Identifier: BSD-3-Clause
import {crispLibCircuitSupplyMv, remapCrispLibArguments} from './code-example-crisplib-board.js';
import {circuitOperation, namedCircuitOperation} from './circuit-named-operations.js';

// Every frontend runs the same device checks against the same physical nets.
const i2cSensorFixtures = Object.freeze({
    tcs34725: 'crisplib-sensor-snapshots-bench.json',
    ina219: 'crisplib-sensor-snapshots-bench.json',
    mpu6050: 'crisplib-sensor-snapshots-bench.json',
    veml7700: 'crisplib-sensor-snapshots-bench.json',
    sgp30: 'crisplib-sensor-snapshots-bench.json'
});

export const peripheralFixtures = Object.freeze({
    gpio: 'crisplib-gpio-bench.json',
    pwm: 'crisplib-gpio-bench.json',
    'bus-held': 'crisplib-i2c-held-bench.json',
    motor: 'crisplib-motor-bench.json',
    pcf8574: 'crisplib-i2c-bench.json',
    hd44780: 'crisplib-i2c-bench.json',
    lcd20: 'crisplib-lcd20-bench.json',
    ds3231: 'crisplib-i2c-peripherals-bench.json',
    mcp4725: 'crisplib-i2c-peripherals-bench.json',
    at24c02: 'crisplib-i2c-peripherals-bench.json',
    max7219: 'crisplib-max7219-bench.json',
    'max7219-scroll': 'crisplib-max7219-bench.json',
    'max7219-chain': 'examples/crisplib-avr-max7219-chain/uno.json',
    mcp3008: 'crisplib-mcp3008-bench.json',
    bh1750: 'crisplib-i2c-sensors-bench.json',
    as5600: 'crisplib-i2c-sensors-bench.json',
    ssd1306: 'crisplib-i2c-sensors-bench.json',
    sh1106: 'crisplib-sh1106-bench.json',
    bmp280: 'crisplib-i2c-sensors-bench.json',
    servo: 'crisplib-servo-bench.json',
    '74hc595': 'crisplib-74hc595-bench.json',
    '74hc165': 'crisplib-74hc165-bench.json',
    'seven-segment': 'crisplib-seven-segment-bench.json',
    'keypad-4x4': 'crisplib-keypad-4x4-bench.json',
    tmp36: 'crisplib-tmp36-bench.json',
    ...i2cSensorFixtures
});

export const circuitStopChecks = Object.freeze([
    ['pwm', 2, 16], ['pcf8574', 0.15, 0.16], ['ds3231', 0.15, 0.16], ['mcp3008', 0.15, 0.16],
    ['bh1750', 0.15, 0.16], ['as5600', 0.15, 0.16], ['ssd1306', 0.15, 0.16],
    ['bmp280', 0.15, 0.16], ['servo', 1, 1]
]);

export const circuitBudgetSource = '10 GOTO 10\n';

const setup = (fn, ...args) => [fn, args, 0];
const sensorChecks = (kind, address, words) => [
    [38, [0, 0], -1, 'check'],
    ...(kind === 5 ? [] : [setup(36, 2450, address, kind)]),
    setup(37, 2450, address, kind),
    ...words.flatMap((word, field) => [[38, [field, 0], word & 255, 'sample'], [38, [field, 1], (word >> 8) & 255, 'sample']]),
    [38, [words.length, 0], -1, 'check']
];

const suites = [
    {id: 'max7219-chain', comment: 'Draw different pixels on two chained MAX7219 panels',
        observe: 'The near panel receives controller data first. Each row byte is an eight-pixel mask.', checks: [
        setup(circuitOperation('MatrixSelect', []).service, 13, 11, 10, 127),
        setup(circuitOperation('MatrixPairBegin', []).service, 4, 2),
        setup(circuitOperation('MatrixPairRow', []).service, 1, 0, 65),
        setup(circuitOperation('MatrixPairRow', []).service, 8, 2, 1)
    ]},
    {id: '74hc595', comment: '74HC595 output shift register',
        observe: 'Watch Q1 change from low to high while the other outputs keep their levels.', checks: [
        [48, [11, 13, 11, 165], -1, 'check'], setup(48, 11, 13, 10, 165), setup(4, 600),
        setup(48, 11, 13, 10, 90), setup(4, 600)
    ]},
    {id: '74hc165', comment: '74HC165 input shift register',
        observe: 'The load pin captures all eight inputs together. The fixture prints 165 (binary 10100101).', checks: [
        [49, [12, 12, 10], -1, 'check'], [49, [12, 13, 10], 165, 'sample']
    ]},
    {id: 'seven-segment', comment: 'Hexadecimal digit through a 74HC595',
        observe: 'Codes 0 through 15 show hexadecimal digits; 16 blanks the display.', checks: [
        setup(50, 11, 13, 10, 10), setup(4, 600),
        ...(Array.from({length: 16}, (_, digit) => [setup(50, 11, 13, 10, digit), setup(4, 1)]).flat()),
        [50, [11, 13, 10, 17], -1, 'check'],
        setup(50, 11, 13, 10, 16), setup(4, 600), setup(50, 11, 13, 10, 10), setup(4, 600)
    ]},
    {id: 'keypad-4x4', comment: 'Matrix keypad',
        observe: 'Press a single key. The scanner finds its row and column, then the program prints its ASCII character code.', checks: [
        [51, [2, 4], -1, 'check'], [51, [2, 6], 10, 'sample'], setup(4, 10), [51, [2, 6], 0, 'check']
    ]},
    {id: 'tmp36', comment: 'TMP36 sensor voltage in millivolts',
        observe: 'The program prints temperature in tenths of a degree Celsius.', checks: [
        setup(22, 13, 11, 10, 12), [52, [0, 0], -1, 'check'], [52, [0, 5000], 747, 'sample'],
        setup(4, 10), [52, [0, 5000], 400, 'check']
    ]},
    {id: 'tcs34725', comment: 'TCS34725 color sensor',
        observe: 'For each channel, multiply thousands by 1000 and add the remainder.', checks: sensorChecks(1, 0x29, [50000, 256, 30219, 65535])},
    {id: 'ina219', comment: 'INA219 shunt and bus voltage',
        observe: 'This fixture has a 100 milliohm shunt. The program reports voltage, current and power.', checks: sensorChecks(2, 0x40, [-1250, 9602])},
    {id: 'mpu6050', comment: 'MPU6050 motion sample',
        observe: 'The snapshot reports acceleration in thousandths of g, rotation rate and sensor temperature.', checks: [
        ...sensorChecks(3, 0x68, [4096, -8192, 16384, 20400, -2620, 6550, 0]),
        [37, [2450, 0x69, 3], -3, 'check'], [38, [0, 0], -1, 'check']
    ]},
    {id: 'veml7700', comment: 'VEML7700 light sensor',
        observe: 'The default 1x gain and 100 ms integration convert 40000 counts to 2688 nominal lux.', checks: sensorChecks(4, 0x10, [40000, 25600])},
    {id: 'sgp30', comment: 'SGP30 raw gas readings',
        observe: 'The two readings are raw hydrogen and ethanol signals from one sample.', checks: sensorChecks(5, 0x58, [0x2600, 0x1a00])},
    {id: 'gpio', comment: 'Button and GPIO',
        observe: 'The pull-up input is high when released and low when the switch connects it to ground.', checks: [
        setup(1, 13, 1), setup(1, 2, 2), [3, [2], 1, 'sample'],
        setup(2, 13, 1), setup(4, 10), [3, [2], 0, 'sample'], setup(2, 13, 0),
        [5, [0, 1, 3], 2], [5, [2, 0, 3], 0], [5, [4, 1, 3], 1],
        [3, [99], -1, 'check']
    ]},
    {id: 'pwm', comment: 'LED PWM',
        observe: 'At 25 percent duty the LED is on for one quarter of each period; watch the LED or scope.', checks: [
        setup(1, 13, 1), [6, [13, 101, 20, 1], -1, 'check'], setup(6, 13, 25, 20, 3),
        [6, [13, 0, 20, 1], 0, 'check'], [6, [13, 100, 20, 1], 0, 'check']
    ]},
    {id: 'motor', comment: 'L293D motor',
        observe: 'Watch the motor turn forward, coast, reverse, brake, and finally coast again.', checks: [
        setup(1, 9, 1), setup(1, 4, 1), setup(1, 5, 1), [7, [9, 4, 5, 4], -1, 'check'], setup(7, 9, 4, 5, 1), setup(4, 200),
        setup(7, 9, 4, 5, 0), setup(4, 20), setup(7, 9, 4, 5, 2), setup(4, 220),
        setup(7, 9, 4, 5, 3), setup(4, 80), setup(7, 9, 4, 5, 0)
    ]},
    {id: 'pcf8574', comment: 'PCF8574 expander',
        observe: 'A 1 releases a pin for input. A 0 drives it low. Read back the levels at the pins.', checks: [
        setup(9, 19, 18, 32, 255), [8, [19, 18, 32], 254, 'sample'],
        setup(9, 19, 18, 32, 251), [8, [19, 18, 32], 250, 'sample'],
        [8, [19, 18, 33], -3, 'check']
    ]},
    {id: 'bus-held', comment: 'I2C bus without pull-ups',
        observe: 'The clock and data wires need pull-ups. This fixture checks for the held-bus error.', checks: [[8, [19, 18, 32], -4]]},
    {id: 'hd44780', comment: 'HD44780 display',
        observe: 'Look for CRISP on the first row and OK starting in column three on the second row.', checks: [
        [10, [19, 18, 38, 0], -3, 'check'], setup(10, 19, 18, 39, 0), [11, [2, 0], -1, 'check'],
        [12, [88], 0, 'check'], [10, [19, 18, 39, 0], 0, 'check'], setup(13), setup(11, 0, 0),
        ...Array.from('CRISP', char => setup(12, char.charCodeAt(0))),
        setup(11, 1, 2), setup(12, 79), setup(12, 75)
    ]},
    {id: 'ds3231', comment: 'DS3231 real-time clock',
        observe: 'Set February 28 at 23:59:59 and read the calendar after midnight. Weekdays start with Sunday = 1.', checks: [
        [17, [19, 18, 0], 1, 'sample'], [17, [19, 18, 1], 471, 'sample'],
        setup(17, 19, 18, 2), [17, [19, 18, 0], 0, 'sample'],
        [16, [19, 18, 5, 13], -1, 'check'],
        ...[59, 59, 23, 3, 28, 2, 24].map((value, field) => setup(16, 19, 18, field, value)),
        setup(4, 1000), setup(14, 19, 18),
        ...[0, 0, 0, 4, 29, 2, 24].map((value, field) => [15, [field], value, 'sample'])
    ]},
    {id: 'mcp4725', comment: 'MCP4725 digital-to-analog converter',
        observe: 'SCL is clock, SDA is data. I2C address 0x61 is unshifted (97).', checks: [
        [18, [19, 18, 97, 4096], -1, 'check'],
        [18, [19, 18, 96, 1234], -3, 'check'],
        setup(18, 19, 18, 97, 2048), setup(4, 5), [19, [19, 18, 97], 2048, 'sample'],
        setup(18, 19, 18, 97, 3072), setup(4, 5), [19, [19, 18, 97], 3072, 'sample']
    ]},
    {id: 'at24c02', comment: 'AT24C02 EEPROM',
        observe: 'Store bytes at offsets 7, 8 and 255, then check the three values read back.', checks: [
        [20, [2450, 80, 7], 255, 'check'], [21, [2450, 80, 256, 91], -1, 'check'],
        [20, [2450, 82, 7], -3, 'check'],
        setup(21, 2450, 80, 7, 91), setup(21, 2450, 80, 8, 166),
        setup(21, 2450, 80, 255, 195),
        [20, [2450, 80, 7], 91, 'sample'], [20, [2450, 80, 8], 166, 'sample'],
        [20, [2450, 80, 255], 195, 'sample'],
        setup(21, 2450, 81, 8, 90), [20, [2450, 81, 8], 255, 'sample']
    ]},
    {id: 'max7219-scroll', comment: 'Move a lit row across the MAX7219',
        observe: 'Each step lights a whole row for 200 ms, clears it, then advances to the next row.', checks: [
        setup(22, 13, 11, 10, 127), setup(23, 7),
        ...Array.from({length: 8}, (_, row) => [
            setup(24, row + 1, 255), setup(4, 200), setup(24, row + 1, 0)
        ]).flat()
    ]},
    {id: 'max7219', comment: 'MAX7219 LED matrix',
        observe: 'Each row takes a byte. A set bit lights one pixel; the eight masks draw an X.', checks: [
        [22, [13, 11, 11, 127], -1, 'check'], setup(22, 13, 11, 10, 127),
        [23, [16], -1, 'check'], setup(23, 7), [24, [11, 8], -1, 'check'],
        [24, [15, 1], 0, 'check'], [24, [15, 0], 0, 'check'],
        ...[129, 66, 36, 24, 24, 36, 66, 129].map((value, digit) => setup(24, digit + 1, value)),
        setup(4, 5)
    ]},
    {id: 'mcp3008', comment: 'MCP3008 analog-to-digital converter',
        observe: 'The single-ended ADC result is 0 through 1023. A half-reference input reads about 512.', checks: [
        setup(22, 13, 11, 10, 12), [25, [8, 1], -1, 'check'],
        [25, [0, 1], 512, 'sample'], [25, [1, 1], 0, 'sample'], [25, [2, 1], 1023, 'sample'],
        [25, [3, 1], 767, 'sample'], [25, [7, 1], 1023, 'sample'],
        [25, [0, 0], 512, 'sample'], [25, [1, 0], 0, 'sample']
    ]},
    {id: 'bh1750', comment: 'BH1750 ambient light sensor',
        observe: 'Add thousands of lux and remaining lux to obtain the complete reading.', checks: [
        [26, [19, 18, 35], -3, 'check'], setup(26, 19, 18, 92), setup(27, 19, 18, 92),
        [28, [0], 64, 'sample'], [28, [1], 156, 'sample'],
        [27, [19, 18, 35], -3, 'check'], [28, [0], -1, 'check']
    ]},
    {id: 'as5600', comment: 'AS5600 magnetic angle sensor',
        observe: 'The same raw position reads 270 degrees from raw zero and 180 degrees from code 1024.', checks: [
        [29, [19, 18, 5], -1, 'check'],
        ...[3072, 3072, 32, 128, 3000].map((value, selector) => [29, [19, 18, selector], value, 'sample'])
    ]},
    {id: 'ssd1306', comment: 'SSD1306 OLED',
        observe: 'A page column stores eight vertical pixels. The program writes four columns in one page.', checks: [
        [30, [19, 18, 61], -3, 'check'], setup(30, 19, 18, 60),
        [31, [2450, 60, 1024, 17], -1, 'check'],
        ...[24, 36, 66, 129].map((value, index) => setup(31, 2450, 60, 380 + index, value)),
        setup(31, 2450, 60, 1023, 165)
    ]},
    {id: 'bmp280', comment: 'BMP280 temperature and pressure',
        observe: 'The fixture reads minus 12.5 degrees C and 987.6 hPa in one snapshot.', checks: [
        [32, [19, 18, 118], -3, 'check'], [34, [0], -1, 'check'],
        setup(32, 19, 18, 119), setup(33, 19, 18, 119),
        [34, [0], 2750, 'sample'], [34, [1], 9876, 'sample'],
        [33, [19, 18, 118], -3, 'check'], [34, [1], -1, 'check']
    ]},
    {id: 'servo', comment: 'RC servo',
        observe: 'One 20 ms frame contains a 1 ms or 2 ms high pulse. Watch the shaft change position.', checks: [
        setup(1, 9, 1), [35, [9, 3, 2], -1, 'check'],
        setup(35, 9, 1, 20), setup(35, 9, 2, 35)
    ]}
];

const checkBasic = (expected, sample) => sample ? 'PRINT ;RESULT%' : `IF RESULT% <> ${expected} THEN 9000`;
const basic = {
    begin: [],
    comment: text => `REM ${text}`,
    lines: (args, expected, sample, named) => {
        if (named) {
            const refs = named.params.map(param =>
                ({input1: 'IN1', input2: 'IN2', load_pin: 'PLPIN'}[param] || param.replaceAll('_', '').toUpperCase()) + '%');
            return [
                ...(refs.length ? [refs.map((ref, index) => `${ref}=${named.values[index]}`).join(': ')] : []),
                `CALL clb${named.name.toLowerCase()}(${[...refs, 'RESULT%'].join(', ')})`,
                checkBasic(expected, sample)
            ];
        }
        return [...args.map((value, i) => `${['OP%', 'A%', 'B%', 'C%', 'D%'][i]}=${value}`),
            'CALL clbcircuit(OP%,A%,B%,C%,D%,RESULT%)', checkBasic(expected, sample)];
    },
    done: ['PRINT "CIRCUIT OK"', 'END'],
    finish: lines => lines.map((line, i) => `${i + 1} ${line}`).join('\n') + '\n9000 PRINT "CIRCUIT FAILED"\n9001 END\n'
};
const pascalDeclaration = ({name, params}) =>
    `function Cl${name}${params.length ? `(${params.join(', ').replaceAll('_', '')}: integer)` : ''}: integer; extern;`;
const pascal = {
    begin: ['program circuitbench(output);', 'label 900, 901;', 'var result: integer;'],
    comment: text => `  { ${text} }`,
    lines: (args, expected, sample, named) => {
        const expression = named ?
            `Cl${named.name}${named.values.length ? `(${named.values.join(', ')})` : ''}` :
            `clcircuit(${args.join(', ')})`;
        return [`  result := ${expression};`,
            sample ? '  writeln(result:1);' : `  if result <> ${expected} then goto 900;`];
    },
    done: ["  writeln('CIRCUIT OK');", '  goto 901;', "900: writeln('CIRCUIT FAILED');", '901: ;', 'end.']
};
const logo = {
    begin: ['to circuitbench'],
    comment: text => `  ; ${text}`,
    lines: (args, expected, sample, named) => {
        const expression = named ? [`cl${named.name.toLowerCase()}`, ...named.values].join(' ') :
            `clcircuit ${args.join(' ')}`;
        return [`  make "result (${expression})`,
            sample ? '  print :result' : `  if notequalp :result ${expected} [print "CIRCUIT-FAILED stop]`];
    },
    done: ['  print "CIRCUIT-OK', 'end', 'circuitbench']
};
const cowgol = {
    begin: ['include "cowgol.coh";', 'include "circuit.coh";', 'include "peripherals.coh";'],
    comment: text => `# ${text}`,
    lines: (args, expected, sample, named) => {
        const expression = named ? `Cl${named.name}(${named.values.join(', ')})` : `ClCircuit(${args.join(', ')})`;
        return sample ? [`print_i16(${expression} as uint16); print_nl();`] :
            [`if ${expression} != ${expected} then ExitWithError(); end if;`];
    },
    done: ['print("CIRCUIT OK"); print_nl();']
};

// The Designer paints at 10 Hz and averages LED current over 20 ms.
// Keep the 20 ms waveform in qualification, and give the gallery demo
// enough time in each phase for the on and off states to be seen.
const previousReading = Symbol('previous reading');

const presentationChecks = (bench, checks, verify, repeat, device) => {
    if (verify) return checks;
    if (bench === 'pwm') return [setup(1, 13, 1),
        repeat ? setup(6, 13, 25, 800, 1) : setup(6, 13, 25, 3200, 3)];
    const referenceMv = crispLibCircuitSupplyMv(device);
    const namedStep = (name, args, expected = 0, label) => [null, args, expected, label ? 'sample' : undefined, label, name];
    if (bench === 'gpio' && !repeat) {
        const [button] = remapCrispLibArguments(device, 3, [2]);
        return [checks[0], checks[1],
            namedStep('ButtonPoll', [button, 0, 1, 0], 0, 'Initial button state'),
            checks[3], checks[4],
            namedStep('ButtonPoll', [button, 0, 1, previousReading], 1, 'New button state'),
            namedStep('ButtonEvent', [0, previousReading], 1, 'Button press event'), checks[6]];
    }
    if (bench === 'pcf8574' && !repeat) {
        const [scl, sda] = remapCrispLibArguments(device, 9, [19, 18]);
        return [checks[0],
            namedStep('Pcf8574Read', [scl, sda, 32], 254, 'Actual pin levels'),
            namedStep('Pcf8574Pin', [previousReading, 0], 0, 'Button input P0'),
            namedStep('Pcf8574SetLatchPin', [255, 2, 0], 251, 'New output latch'),
            namedStep('Pcf8574Write', [scl, sda, 32, previousReading]),
            namedStep('Pcf8574Read', [scl, sda, 32], 250, 'Updated pin levels')];
    }
    if (bench === '74hc595') {
        const pins = remapCrispLibArguments(device, 48, [11, 13, 10]);
        return [checks[1], checks[2],
            namedStep('Shift595SetOutput', [165, 1, 1], 167, 'Output byte with Q1 high'),
            namedStep('Shift595Write', [...pins, previousReading]), checks[4]];
    }
    if (bench === '74hc165') {
        const pins = remapCrispLibArguments(device, 49, [12, 13, 10]);
        return [namedStep('Shift165Read', pins, 165, 'Captured input byte'),
            namedStep('Shift165Input', [previousReading, 0], 1, 'Input bit zero')];
    }
    if (bench === 'keypad-4x4') {
        const pins = remapCrispLibArguments(device, 51, [2, 6]);
        return [[null, pins, 10, 'capture', null, 'Keypad4Scan'],
            namedStep('Keypad4Debounce', [0, previousReading, 1], 10, 'Key position'),
            namedStep('Keypad4KeyAscii', [previousReading], 56, 'Key character code'), setup(4, 100)];
    }
    if (bench === 'seven-segment' && !repeat) {
        const pins = remapCrispLibArguments(device, 50, [11, 13, 10]);
        return [namedStep('Segment595Show', [...pins, 10, 1]), setup(4, 600),
            namedStep('Segment595Show', [...pins, 10, 0]), setup(4, 600)];
    }
    if (bench === 'max7219' && !repeat) {
        return [checks[1], checks[3], namedStep('MatrixFill', [255]), setup(4, 200),
            namedStep('MatrixClear', []), setup(4, 200),
            namedStep('MatrixRowWithPixel', [0, 2, 1], 4, 'Updated row mask'),
            namedStep('MatrixRow', [1, previousReading]), setup(4, 200)];
    }
    if (bench === 'ds3231' && !repeat) {
        const pins = remapCrispLibArguments(device, 14, [19, 18]);
        return [
            namedStep('RtcSelect', pins),
            namedStep('RtcSetDateTime', [2023, 2, 29, 23, 59, 59], -1),
            namedStep('RtcSetDateTime', [2024, 2, 28, 23, 59, 59]),
            setup(4, 1000),
            namedStep('RtcReadClock', pins),
            namedStep('RtcOscillatorStopped', pins, 1),
            namedStep('RtcYear', [], 24, 'Year since 2000'),
            namedStep('RtcMonth', [], 2, 'Month'),
            namedStep('RtcDay', [], 29, 'Day of month'),
            namedStep('RtcWeekday', [], 5, 'Weekday'),
            namedStep('RtcHour', [], 0),
            namedStep('RtcMinute', [], 0),
            namedStep('RtcSecond', [], 0)
        ];
    }
    if (bench === 'mcp4725') {
        const [scl, sda] = remapCrispLibArguments(device, 18, [19, 18]);
        return [0.5, 0.75].flatMap(fraction => [
            namedStep('DacWriteMillivolts', [scl, sda, 97, referenceMv * fraction, referenceMv]),
            setup(4, 5),
            namedStep('DacRead', [scl, sda, 97], 4096 * fraction, 'DAC code read back')
        ]);
    }
    if (bench === 'mcp3008') {
        return [checks[0], namedStep('AdcReadMillivolts', [0, referenceMv], referenceMv / 2, 'ADC input mV')];
    }
    if (bench === 'tmp36') {
        return [checks[0], namedStep('Tmp36Temperature', [0, referenceMv], 247, 'Temperature in tenths of a degree C')];
    }
    if (bench === 'bh1750') {
        return [checks[1], checks[2],
            namedStep('LightKilolux', [], 40, 'Thousands of lux'),
            namedStep('LightLuxRemainder', [], 0, 'Remaining lux')
        ];
    }
    if (bench === 'ina219') {
        return [...checks.slice(1, 3),
            namedStep('Ina219BusMillivolts', [], 4800, 'Bus voltage mV'),
            namedStep('Ina219ShuntTenthsMv', [], -125, 'Shunt voltage in tenths of a mV'),
            namedStep('Ina219CurrentMilliamps', [100], -125, 'Current mA'),
            namedStep('Ina219PowerMilliwatts', [100], -600, 'Bus power mW')
        ];
    }
    if (!repeat && bench === 'as5600') {
        const [scl, sda] = remapCrispLibArguments(device, 29, [19, 18]);
        return [
            namedStep('AngleMagnetPresent', [scl, sda], 1, 'Magnet present'),
            namedStep('AngleDegreesTenths', [scl, sda, 0], 2700, 'Angle in tenths of a degree'),
            namedStep('AngleDegreesTenths', [scl, sda, 1024], 1800, 'Angle from software zero in tenths')
        ];
    }
    if (!repeat && bench === 'bmp280') {
        return [...checks.slice(2, 4),
            namedStep('Bmp280TemperatureTenthsC', [], -125, 'Temperature in tenths of a degree C'),
            namedStep('Bmp280PressureTenthsHpa', [], 9876, 'Pressure in tenths of a hPa')
        ];
    }
    if (bench === 'tcs34725') {
        return [...checks.slice(1, 3),
            ...['Clear', 'Red', 'Green', 'Blue'].flatMap((channel, index) => {
                const expected = [50000, 256, 30219, 65535][index];
                return [
                    namedStep('Tcs34725CountThousands', [index], Math.floor(expected / 1000), channel + ' thousands'),
                    namedStep('Tcs34725CountRemainder', [index], expected % 1000, channel + ' remainder')
                ];
            })
        ];
    }
    if (bench === 'veml7700') {
        return [...checks.slice(1, 3), namedStep('Veml7700Lux', [], 2688, 'Ambient light lux')];
    }
    if (bench === 'mpu6050') {
        return [...checks.slice(1, 3),
            ...['X', 'Y', 'Z'].map((axis, index) =>
                namedStep('Mpu6050AccelerationMg', [index], [250, -500, 1000][index], axis + ' acceleration mg')),
            ...['X', 'Y', 'Z'].map((axis, index) =>
                namedStep('Mpu6050GyroTenthsDps', [index], [-200, 500, 0][index], axis + ' gyro in tenths of a degree per second')),
            namedStep('Mpu6050TemperatureTenthsC', [], 965, 'Sensor temperature in tenths of a degree C')
        ];
    }
    return checks;
};

const stopLoop = {
    'ack-basic': {open: count => [`FOR I%=1 TO ${count}`], close: ['NEXT I%']},
    pascal: {open: count => [`  for iteration := 1 to ${count} do begin`], close: ['  end;']},
    logo: {open: count => [`  repeat ${count} [`], close: ['  ]']},
    cowgol: {open: count => ['var iteration: uint8 := 0;', `while iteration < ${count} loop`],
        close: ['iteration := iteration + 1;', 'end loop;']}
};

const textDisplays = new Set(['hd44780', 'lcd20', 'ssd1306', 'sh1106']);

function displaySteps (bench, device) {
    const [scl, sda] = remapCrispLibArguments(device, 10, [19, 18]);
    const call = circuitOperation;
    if (bench === 'ssd1306' || bench === 'sh1106') {
        return [
            call(bench === 'sh1106' ? 'Sh1106Begin' : 'Ssd1306Begin',
                bench === 'sh1106' ? [scl, sda, 60, 2] : [scl, sda, 60]),
            call('OledClear', []), call('OledPixel', [127, 0, 1]),
            {message: 'CRISP', position: [44, 24, 1]}, {message: 'AB', position: [124, 60, 1]},
            call('OledShow', []), call('DelayMs', [1200])
        ];
    }
    const lcd = bench === 'lcd20' ? 'Lcd20' : 'Lcd16';
    return [
        call(lcd + 'Begin', [scl, sda, 39, 0]), call(lcd + 'Clear', []),
        call('LcdBacklight', [1]),
        call(lcd + 'Cursor', [0, 0]), {message: 'CRISP'},
        call(lcd + 'Cursor', bench === 'lcd20' ? [18, 3] : [2, 1]), {message: 'OK'}
    ];
}

function displayTextExample (language, bench, device) {
    const steps = displaySteps(bench, device);
    const oled = bench === 'ssd1306' || bench === 'sh1106';
    const lcd = bench === 'lcd20' ? 'Lcd20' : 'Lcd16';
    const functionName = oled ? 'OledText' : lcd + 'Text';
    const guidance = oled ? 'Draw CRISP and a corner pixel. Text at the lower right clips to the visible area.' :
        bench === 'lcd20' ? 'Write CRISP on row 1 and OK in the last two columns of row 4.' :
            'Write CRISP on row 1 and OK starting in column 3 of row 2.';
    if (language === 'basic') {
        const module = oled ? bench : 'hd44780';
        const lines = [`REM USE CRISPLIB gpio, ${module}`, `REM ${guidance}`];
        for (const step of steps) {
            if (step.message) {
                const args = [...(step.position || []), JSON.stringify(step.message)].join(', ');
                lines.push(`PROCcheck(FNCircuit${functionName}(${args}), "${functionName}")`);
            } else {
                if (step.params.length) lines.push(`REM ${describeOperands(step)}`);
                const args = step.values.length ? `(${step.values.join(', ')})` : '';
                lines.push(`PROCcheck(FNCircuit${step.name}${args}, "${step.name}")`);
            }
        }
        lines.push('PRINT "CIRCUIT OK"', 'END', '', 'DEF PROCcheck(status%, operation$)',
            'IF status% THEN ERROR 100, operation$ + " returned " + STR$(status%)', 'ENDPROC', '');
        return lines.join('\n');
    }
    const format = {'ack-basic': basic, pascal, logo, cowgol}[language];
    const lines = [...format.begin, format.comment(guidance)];
    if (language === 'pascal') {
        const maximum = Math.max(...steps.filter(step => step.message).map(step => step.message.length));
        lines.splice(2, 1, `type DisplayText = packed array[1..${maximum}] of char;`,
            'var result: integer; message: DisplayText;');
        lines.push(...new Set(steps.filter(step => step.name).map(pascalDeclaration)),
            `function Cl${functionName}(${oled ? 'x, y, ink: integer; ' : ''}var message: DisplayText; length: integer): integer; extern;`,
            'begin');
    }
    for (const step of steps) {
        if (step.name) {
            if (step.params.length) lines.push(format.comment(describeOperands(step)));
            lines.push(...format.lines(null, 0, false, step));
            continue;
        }
        const {message, position = []} = step;
        if (language === 'ack-basic') {
            if (oled) lines.push(`X%=${position[0]}: Y%=${position[1]}: INK%=${position[2]}`);
            lines.push(`MESSAGE$="${message}"`,
                `CALL clb${oled ? 'oled' : lcd.toLowerCase()}text(${oled ? 'X%, Y%, INK%, ' : ''}MESSAGE$, RESULT%)`,
                checkBasic(0, false));
        } else if (language === 'pascal') {
            const maximum = Math.max(...steps.filter(action => action.message).map(action => action.message.length));
            lines.push(`  message := '${message.padEnd(maximum)}';`,
                `  result := Cl${functionName}(${[...position, 'message', message.length].join(', ')});`,
                '  if result <> 0 then goto 900;');
        } else if (language === 'logo') {
            lines.push(...format.lines(null, 0, false, circuitOperation(oled ? 'OledCapture' : 'LcdCapture', position)),
                `  print "${message}`,
                ...format.lines(null, 0, false, circuitOperation(oled ? 'OledRestore' : 'LcdRestore', [])));
        } else {
            const args = [...position, JSON.stringify(message)].join(', ');
            lines.push(`if Cl${functionName}(${args}) != 0 then ExitWithError(); end if;`);
        }
    }
    lines.push(...format.done);
    return format.finish ? format.finish(lines) : lines.join('\n') + '\n';
}

function describeOperands ({params, values}) {
    return params.map((param, index) => `${param.replaceAll('_', ' ')} = ${values[index] === previousReading ? 'previous reading' : values[index]}`).join(', ');
}

const measurementBenches = new Set([
    'mcp4725', 'mcp3008', 'tmp36', 'bh1750', 'ina219', 'as5600', 'bmp280', 'tcs34725', 'veml7700', 'mpu6050'
]);

const signedMeasurements = new Set([
    'Tmp36Temperature', 'Ina219ShuntTenthsMv', 'Ina219CurrentMilliamps', 'Ina219PowerMilliwatts',
    'Bmp280TemperatureTenthsC', 'Mpu6050AccelerationMg', 'Mpu6050GyroTenthsDps', 'Mpu6050TemperatureTenthsC'
]);

function measurementOutput (language, name, label) {
    const signed = signedMeasurements.has(name);
    switch (language) {
    case 'ack-basic':
        return [signed ? 'IF RESULT% = -32768 THEN 9000' : 'IF RESULT% < 0 THEN 9000',
            `PRINT "${label}: ";RESULT%`];
    case 'pascal':
        return [signed ? '  if result = -32768 then goto 900;' : '  if result < 0 then goto 900;',
            `  writeln('${label}: ', result:1);`];
    case 'logo':
        return [`  if ${signed ? ':result < -32767' : ':result < 0'} [print "CIRCUIT-FAILED stop]`,
            `  print "${label.replaceAll(' ', '-')}`, '  print :result'];
    case 'cowgol':
        return [`if measuredValue ${signed ? '== -32768' : '< 0'} then ExitWithError(); end if;`,
            `print("${label}: ");`,
            ...(signed ? ['if measuredValue < 0 then print("-"); measuredValue := -measuredValue; end if;'] : []),
            'print_i16(measuredValue as uint16); print_nl();'];
    default:
        return [`IF result% ${signed ? '= -32768' : '< 0'} THEN`, '    PRINT "CIRCUIT FAILED"', '    END',
            'ENDIF', `PRINT "${label}: ";result%`];
    }
}

export function emCircuitBenchSource (language, bench, verify = false, repeat = false, device = 'arduino-uno') {
    if (!verify && !repeat && textDisplays.has(bench)) return displayTextExample(language, bench, device);
    const format = {'ack-basic': basic, pascal, logo, cowgol}[language];
    const lines = [...format.begin];
    const declarations = new Set();
    const described = new Set();
    if (repeat) {
        if (language === 'pascal') lines[2] = 'var result, iteration: integer;';
        lines.push(...stopLoop[language].open(bench === 'max7219-scroll' ? 12 : 60));
    }
    for (const {comment, observe, checks} of suites.filter(row => row.id === bench)) {
        lines.push(format.comment(comment));
        if (!verify) {
            lines.push(format.comment(observe));
            if (bench === 'mcp4725') {
                lines.push(format.comment('Code 2048 gives half VDD and 3072 gives three quarters. Watch VOUT.'));
            }
        }
        for (const [service, args, expected, mode, label, name] of presentationChecks(bench, checks, verify, repeat, device)) {
            if (mode === 'check' && !verify) continue;
            const input = name ? null :
                [service, ...remapCrispLibArguments(device, service, args), ...Array(4 - args.length).fill(0)];
            const named = name ? circuitOperation(name, args) : namedCircuitOperation(bench === 'max7219-scroll' ? 'max7219' : bench, service, input.slice(1));
            if (!verify && named?.params.length && language !== 'ack-basic' && !described.has(named.name)) {
                lines.push(format.comment(describeOperands(named)));
                described.add(named.name);
            }
            if (name) {
                const reading = {'ack-basic': 'RESULT%', pascal: 'result', logo: ':result', cowgol: 'measuredValue'}[language];
                named.values = named.values.map(value => value === previousReading ? reading : value);
            }
            if (language === 'pascal') declarations.add(named ? pascalDeclaration(named) :
                'function clcircuit(service, a, b, c, d: integer): integer; extern;');
            const operation = format.lines(input, expected, mode === 'sample' && (!verify || bench === 'tmp36'), named);
            if (!label && mode !== 'capture') lines.push(...operation);
            else {
                if (language === 'cowgol') {
                    const expression = `Cl${named.name}(${named.values.join(', ')})`;
                    if (!declarations.has('measurement')) {
                        lines.push('var measuredValue: int16;');
                        declarations.add('measurement');
                    }
                    lines.push(`measuredValue := ${expression};`);
                } else {
                    lines.push(...operation.slice(0, -1));
                }
                if (label) lines.push(...measurementOutput(language, name, label));
            }
        }
    }
    if (repeat) lines.push(...stopLoop[language].close);
    if (language === 'pascal') lines.splice(pascal.begin.length, 0, ...declarations, 'begin');
    lines.push(...format.done);
    return format.finish ? format.finish(lines) : lines.join('\n') + '\n';
}


function basicOperation(service, [a = 0, b = 0, c = 0, d = 0], expected) {
    const bus = a * 256 + b;
    switch (service) {
    case 1: return [`PROCpinMode(${a}, "${['input', 'output', 'input-pullup'][b]}")`];
    case 2: return [`PROCdigitalWrite(${a}, ${b})`];
    case 3: return [`result% = FNdigitalRead(${a})`, true];
    case 4: return [`PROCdelay(${a})`];
    case 5: return [`result% = FNcldebounce(${a}, ${b}, ${c})`, true];
    case 6: return expected < 0 ? [`result% = FNclpwmon(${c}, ${b})`, true] : [`PROCclpwm(${a}, ${b}, ${c}, ${d})`];
    case 7: return expected < 0 ? [`result% = FNclmotorlevels(${d})`, true] : [`PROCclmotor(${a}, ${b}, ${c}, ${d})`];
    case 8: return [`result% = FNclpcfread(${bus}, ${c})`, true];
    case 9: return [`result% = FNclpcfwrite(${bus}, ${c}, ${d})`, true];
    case 10: return [`lcdPins% = ${bus}: lcdAddress% = ${c}: backlight% = ${d}
result% = FNcllcdinit(lcdPins%, lcdAddress%, backlight%)`, true];
    case 11: return [`result% = FNcllcdseek(lcdPins%, lcdAddress%, backlight%, ${a}, ${b})`, true];
    case 12: return [`result% = FNcllcdput(lcdPins%, lcdAddress%, backlight%, ${a})`, true];
    case 13: return ['result% = FNcllcdclear(lcdPins%, lcdAddress%, backlight%)', true];
    case 14: return [`result% = FNclrtcsnapshot(${a * 128 + b})`, true];
    case 15: return [`result% = FNclrtcfield(${a})`, true];
    case 16: return [`result% = FNclrtcset(${a * 128 + b}, ${c}, ${d})`, true];
    case 17: return [`result% = FNclrtcproperty(${a * 128 + b}, ${c})`, true];
    case 18: return [`result% = FNcldacwrite(${a * 128 + b}, ${c}, ${d})`, true];
    case 19: return [`result% = FNcldacread(${a * 128 + b}, ${c})`, true];
    case 20: return [`result% = FNcleepromread(${a}, ${b}, ${c})`, true];
    case 21: return [`result% = FNcleepromwrite(${a}, ${b}, ${c}, ${d})`, true];
    case 22: return [`spiPins% = FNclspipins(${a}, ${b}, ${c}, ${d}): result% = 0: IF spiPins% < 0 THEN result% = -1`, true];
    case 23: return [`result% = FNclmatrixinit(spiPins%, ${a})`, true];
    case 24: return [`result% = FNclmatrixreg(spiPins%, ${a}, ${b})`, true];
    case 25: return [`result% = FNcladcread(spiPins%, ${a}, ${b})`, true];
    case 26: return [`result% = FNcllightstart(${a * 128 + b}, ${c})`, true];
    case 27: return [`lightLux% = FNcllightlux(${a * 128 + b}, ${c}): result% = 0: IF lightLux% < 0 THEN result% = lightLux%`, true];
    case 28: return [`result% = -1: IF lightLux% >= 0 THEN result% = (lightLux% DIV ${a ? 256 : 1}) MOD 256`, true];
    case 29: return [`result% = FNclangle(${a * 128 + b}, ${c})`, true];
    case 30: return [`result% = FNcloledinit(${a * 128 + b}, ${c})`, true];
    case 31: return [`result% = FNcloledput(${a}, ${b}, ${Math.floor(c / 128)}, ${c % 128}, ${d})`, true];
    case 32: return [`result% = FNclbmpstart(${a * 128 + b}, ${c})`, true];
    case 33: return [`result% = FNclbmpsample(${a * 128 + b}, ${c})`, true];
    case 34: return [`result% = FNclbmpfield(${a})`, true];
    case 35: return [`result% = FNclservo(${a}, ${b}, ${c})`, true];
    case 36: return [`result% = FNclsensorinit(${a}, ${b}, ${c})`, true];
    case 37: return [`result% = FNclsensorread(${a}, ${b}, ${c})`, true];
    case 38: return [`result% = FNclsensorbyte(${a}, ${b})`, true];
    default: throw new Error('Unknown peripheral bench operation');
    }
}

export function crispBasicBenchSource (bench, verify = false, repeat = false, device = 'arduino-uno') {
    if (!verify && !repeat && textDisplays.has(bench)) return displayTextExample('basic', bench, device);
    const library = {'pwm': 'led-pwm', 'motor': 'l293d', 'bus-held': 'pcf8574',
        'max7219-chain': 'max7219', 'max7219-scroll': 'max7219'}[bench] || bench;
    const dependencies = library === 'gpio' ? [] : ['gpio'];
    if (library === 'tmp36') dependencies.push('mcp3008');
    const lines = [`REM USE CRISPLIB ${[...dependencies, library].join(', ')}`];
    const argumentValues = new Map();
    const described = new Set();
    if (bench === 'mcp4725' && !verify) {
        lines.push('REM SCL is the I2C clock pin and SDA is the data pin',
            'REM address% is the unshifted 7-bit I2C address',
            'REM targetMv% is the requested VOUT in mV; referenceMv% is the DAC supply in mV',
            'REM 2048 gives half the DAC supply voltage and 3072 gives three quarters',
            'REM Read back the code to check the write; observe VOUT on the circuit');
    }
    const matrixPair = bench === 'max7219-chain';
    if (matrixPair) lines.push('result% = 0');
    // Keep the display or servo state visible until the learner stops.
    const holdForStop = repeat && (bench === 'ssd1306' || bench === 'servo');
    if (repeat && !holdForStop) lines.push(`FOR repeatCount%=1 TO ${bench === 'max7219-scroll' ? 12 : 60}`);
    for (const {comment, observe, checks} of suites.filter(row => row.id === bench)) {
        lines.push(`REM ${comment}`);
        if (!verify && bench !== 'mcp4725') lines.push(`REM ${observe}`);
        for (const [service, args, expected, mode, label, name] of presentationChecks(bench, checks, verify, repeat, device)) {
            // Invalid raw GPIO raises a BASIC diagnostic. The runtime
            // qualification exercises it independently of the bench lesson.
            if (mode === 'check' && (!verify || service === 3)) continue;
            const values = remapCrispLibArguments(device, service, args);
            const named = name ? circuitOperation(name, args) : service === 6 && expected < 0 ? null :
                namedCircuitOperation(library, service, [...values, ...Array(4 - values.length).fill(0)]);
            const callArgs = named?.values.map((value, index) => {
                if (value === previousReading) return 'result%';
                const param = named.params[index];
                if (verify || !['scl', 'sda', 'address', 'code', 'target_mv', 'reference_mv', 'shunt_milliohms', 'zero_code'].includes(param)) return value;
                const variable = `${param.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase())}%`;
                if (argumentValues.get(variable) !== value) {
                    const literal = param === 'address' ? `&${value.toString(16).toUpperCase()}` : value;
                    lines.push(`${variable} = ${literal}`);
                    argumentValues.set(variable, value);
                }
                return variable;
            });
            if (!verify && named?.params.length && bench !== 'mcp4725' && !described.has(named.name)) {
                lines.push(`REM ${describeOperands(named)}`);
                described.add(named.name);
            }
            const signature = callArgs?.length ? `(${callArgs.join(', ')})` : '';
            const [operation, hasResult] = named ? [`result% = FNCircuit${named.name}${signature}`, true] :
                basicOperation(service, values, expected);
            if (matrixPair) {
                lines.push(`IF result% = 0 THEN ${operation}`);
                continue;
            }
            lines.push(operation);
            if (!hasResult || mode === 'capture') continue;
            if (label) {
                lines.push(...measurementOutput('basic', name, label));
                continue;
            }
            if (!verify && measurementBenches.has(bench)) {
                lines.push(`IF result% <> ${expected} THEN`, '    PRINT "CIRCUIT FAILED"', '    END', 'ENDIF');
            } else {
                lines.push(mode === 'sample' && (!verify || bench === 'tmp36') ? 'PRINT ;result%' :
                    `IF result% <> ${expected} THEN ERROR 100, "Peripheral check failed"`);
            }
        }
    }
    if (repeat && !holdForStop) lines.push('NEXT repeatCount%');
    if (holdForStop) lines.push('INPUT "Press Enter to finish, or click Stop" stopRelease$');
    if (matrixPair) {
        lines.push('IF result% = 0 THEN PRINT "CIRCUIT OK"', 'IF result% <> 0 THEN PRINT "CIRCUIT FAILED"');
    } else {
        lines.push('PRINT "CIRCUIT OK"');
    }
    lines.push('END', '');
    return lines.join('\n');
}
