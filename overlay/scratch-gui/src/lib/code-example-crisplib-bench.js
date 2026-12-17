// SPDX-License-Identifier: BSD-3-Clause
import {remapCrispLibArguments} from './code-example-crisplib-board.js';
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
    'gpio-input': 'crisplib-gpio-bench.json',
    'gpio-output': 'crisplib-gpio-bench.json',
    pwm: 'crisplib-gpio-bench.json',
    'bus-held': 'crisplib-i2c-held-bench.json',
    'i2c-recovery': 'crisplib-i2c-recovery-bench.json',
    motor: 'crisplib-motor-bench.json',
    pcf8574: 'crisplib-i2c-bench.json',
    hd44780: 'crisplib-i2c-bench.json',
    ds3231: 'crisplib-i2c-peripherals-bench.json',
    mcp4725: 'crisplib-i2c-peripherals-bench.json',
    at24c02: 'crisplib-i2c-peripherals-bench.json',
    max7219: 'crisplib-max7219-bench.json',
    'max7219-chain': 'examples/crisplib-avr-max7219-chain/uno.json',
    mcp3008: 'crisplib-mcp3008-bench.json',
    bh1750: 'crisplib-i2c-sensors-bench.json',
    as5600: 'crisplib-i2c-sensors-bench.json',
    ssd1306: 'crisplib-i2c-sensors-bench.json',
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
    {id: 'max7219-chain', comment: 'Draw different pixels on two chained MAX7219 panels', checks: [
        setup(circuitOperation('MatrixSelect', []).service, 13, 11, 10, 127),
        setup(circuitOperation('MatrixPairBegin', []).service, 4, 2),
        setup(circuitOperation('MatrixPairRow', []).service, 1, 0, 65),
        setup(circuitOperation('MatrixPairRow', []).service, 8, 2, 1)
    ]},
    {id: '74hc595', comment: '74HC595 output shift register', checks: [
        [48, [11, 13, 11, 165], -1, 'check'], setup(48, 11, 13, 10, 165), setup(4, 600),
        setup(48, 11, 13, 10, 90), setup(4, 600)
    ]},
    {id: '74hc165', comment: '74HC165 input shift register', checks: [
        [49, [12, 12, 10], -1, 'check'], [49, [12, 13, 10], 165, 'sample']
    ]},
    {id: 'seven-segment', comment: 'Hexadecimal digit through a 74HC595', checks: [
        setup(50, 11, 13, 10, 10), setup(4, 600),
        ...(Array.from({length: 16}, (_, digit) => [setup(50, 11, 13, 10, digit), setup(4, 1)]).flat()),
        [50, [11, 13, 10, 17], -1, 'check'],
        setup(50, 11, 13, 10, 16), setup(4, 600), setup(50, 11, 13, 10, 10), setup(4, 600)
    ]},
    {id: 'keypad-4x4', comment: 'Matrix keypad', checks: [
        [51, [2, 4], -1, 'check'], [51, [2, 6], 10, 'sample'], setup(4, 10), [51, [2, 6], 0, 'check']
    ]},
    {id: 'tmp36', comment: 'TMP36 sensor voltage in millivolts', checks: [
        setup(22, 13, 11, 10, 12), [52, [0, 0], -1, 'check'], [52, [0, 5000], 747, 'sample'],
        setup(4, 10), [52, [0, 5000], 400, 'check']
    ]},
    {id: 'tcs34725', comment: 'TCS34725 color sensor', checks: sensorChecks(1, 0x29, [50000, 256, 30219, 65535])},
    {id: 'ina219', comment: 'INA219 shunt and bus voltage', checks: sensorChecks(2, 0x40, [-1250, 9602])},
    {id: 'mpu6050', comment: 'MPU6050 motion sample', checks: [
        ...sensorChecks(3, 0x68, [4096, -8192, 16384, 20400, -2620, 6550, 0]),
        [37, [2450, 0x69, 3], -3, 'check'], [38, [0, 0], -1, 'check']
    ]},
    {id: 'veml7700', comment: 'VEML7700 light sensor', checks: sensorChecks(4, 0x10, [40000, 25600])},
    {id: 'sgp30', comment: 'SGP30 raw gas readings', checks: sensorChecks(5, 0x58, [0x2600, 0x1a00])},
    {id: 'gpio', comment: 'Button and GPIO', checks: [
        setup(1, 13, 1), setup(1, 2, 2), [3, [2], 1, 'sample'],
        setup(2, 13, 1), setup(4, 10), [3, [2], 0, 'sample'], setup(2, 13, 0),
        [5, [0, 1, 3], 2], [5, [2, 0, 3], 0], [5, [4, 1, 3], 1],
        [3, [99], -1, 'check']
    ]},
    {id: 'gpio-input', comment: 'Read an active-low button', checks: [
        setup(1, 2, 2), [3, [2], 1, 'sample'], setup(4, 500), [3, [2], 0, 'sample']
    ]},
    {id: 'gpio-output', comment: 'Switch the LED and leave it on', checks: [
        setup(1, 13, 1), setup(2, 13, 1), setup(4, 500), setup(2, 13, 0), setup(4, 500), setup(2, 13, 1)
    ]},
    {id: 'pwm', comment: 'LED PWM', checks: [
        setup(1, 13, 1), [6, [13, 101, 20, 1], -1, 'check'], setup(6, 13, 25, 20, 3),
        [6, [13, 0, 20, 1], 0, 'check'], [6, [13, 100, 20, 1], 0, 'check']
    ]},
    {id: 'motor', comment: 'L293D motor', checks: [
        setup(1, 9, 1), setup(1, 4, 1), setup(1, 5, 1), [7, [9, 4, 5, 4], -1, 'check'], setup(7, 9, 4, 5, 1), setup(4, 200),
        setup(7, 9, 4, 5, 0), setup(4, 20), setup(7, 9, 4, 5, 2), setup(4, 220),
        setup(7, 9, 4, 5, 3), setup(4, 80), setup(7, 9, 4, 5, 0)
    ]},
    {id: 'pcf8574', comment: 'PCF8574 expander', checks: [
        setup(9, 19, 18, 32, 255), [8, [19, 18, 32], 254, 'sample'],
        setup(9, 19, 18, 32, 251), [8, [19, 18, 32], 250, 'sample'],
        [8, [19, 18, 33], -3, 'check']
    ]},
    {id: 'bus-held', comment: 'I2C bus without pull-ups', checks: [[8, [19, 18, 32], -4]]},
    {id: 'hd44780', comment: 'HD44780 display', checks: [
        [10, [19, 18, 38, 0], -3, 'check'], setup(10, 19, 18, 39, 0), [11, [2, 0], -1, 'check'],
        [12, [88], 0, 'check'], [10, [19, 18, 39, 0], 0, 'check'], setup(13), setup(11, 0, 0),
        ...Array.from('CRISP', char => setup(12, char.charCodeAt(0))),
        setup(11, 1, 2), setup(12, 79), setup(12, 75)
    ]},
    {id: 'ds3231', comment: 'DS3231 real-time clock', checks: [
        [17, [19, 18, 0], 1, 'sample'], [17, [19, 18, 1], 471, 'sample'],
        setup(17, 19, 18, 2), [17, [19, 18, 0], 0, 'sample'],
        [16, [19, 18, 5, 13], -1, 'check'],
        ...[59, 59, 23, 3, 28, 2, 24].map((value, field) => setup(16, 19, 18, field, value)),
        setup(4, 1000), setup(14, 19, 18),
        ...[0, 0, 0, 4, 29, 2, 24].map((value, field) => [15, [field], value, 'sample'])
    ]},
    {id: 'mcp4725', comment: 'MCP4725 digital-to-analog converter', checks: [
        [18, [19, 18, 97, 4096], -1, 'check'],
        [18, [19, 18, 96, 1234], -3, 'check'],
        setup(18, 19, 18, 97, 2048), setup(4, 5), [19, [19, 18, 97], 2048, 'sample'],
        setup(18, 19, 18, 97, 3072), setup(4, 5), [19, [19, 18, 97], 3072, 'sample']
    ]},
    {id: 'at24c02', comment: 'AT24C02 EEPROM', checks: [
        [20, [2450, 80, 7], 255, 'check'], [21, [2450, 80, 256, 91], -1, 'check'],
        [20, [2450, 82, 7], -3, 'check'],
        setup(21, 2450, 80, 7, 91), setup(21, 2450, 80, 8, 166),
        setup(21, 2450, 80, 255, 195),
        [20, [2450, 80, 7], 91, 'sample'], [20, [2450, 80, 8], 166, 'sample'],
        [20, [2450, 80, 255], 195, 'sample'],
        setup(21, 2450, 81, 8, 90), [20, [2450, 81, 8], 255, 'sample']
    ]},
    {id: 'max7219', comment: 'MAX7219 LED matrix', checks: [
        [22, [13, 11, 11, 127], -1, 'check'], setup(22, 13, 11, 10, 127),
        [23, [16], -1, 'check'], setup(23, 7), [24, [11, 8], -1, 'check'],
        [24, [15, 1], 0, 'check'], [24, [15, 0], 0, 'check'],
        ...[129, 66, 36, 24, 24, 36, 66, 129].map((value, digit) => setup(24, digit + 1, value)),
        setup(4, 5)
    ]},
    {id: 'mcp3008', comment: 'MCP3008 analog-to-digital converter', checks: [
        setup(22, 13, 11, 10, 12), [25, [8, 1], -1, 'check'],
        [25, [0, 1], 512, 'sample'], [25, [1, 1], 0, 'sample'], [25, [2, 1], 1023, 'sample'],
        [25, [3, 1], 767, 'sample'], [25, [7, 1], 1023, 'sample'],
        [25, [0, 0], 512, 'sample'], [25, [1, 0], 0, 'sample']
    ]},
    {id: 'bh1750', comment: 'BH1750 ambient light sensor', checks: [
        [26, [19, 18, 35], -3, 'check'], setup(26, 19, 18, 92), setup(27, 19, 18, 92),
        [28, [0], 64, 'sample'], [28, [1], 156, 'sample'],
        [27, [19, 18, 35], -3, 'check'], [28, [0], -1, 'check']
    ]},
    {id: 'as5600', comment: 'AS5600 magnetic angle sensor', checks: [
        [29, [19, 18, 5], -1, 'check'],
        ...[3072, 3072, 32, 128, 3000].map((value, selector) => [29, [19, 18, selector], value, 'sample'])
    ]},
    {id: 'ssd1306', comment: 'SSD1306 OLED', checks: [
        [30, [19, 18, 61], -3, 'check'], setup(30, 19, 18, 60),
        [31, [2450, 60, 1024, 17], -1, 'check'],
        ...[24, 36, 66, 129].map((value, index) => setup(31, 2450, 60, 380 + index, value)),
        setup(31, 2450, 60, 1023, 165)
    ]},
    {id: 'bmp280', comment: 'BMP280 temperature and pressure', checks: [
        [32, [19, 18, 118], -3, 'check'], [34, [0], -1, 'check'],
        setup(32, 19, 18, 119), setup(33, 19, 18, 119),
        [34, [0], 2750, 'sample'], [34, [1], 9876, 'sample'],
        [33, [19, 18, 118], -3, 'check'], [34, [1], -1, 'check']
    ]},
    {id: 'servo', comment: 'RC servo', checks: [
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
const presentationChecks = (bench, checks, verify, repeat) => {
    if (verify) return checks;
    if (bench === 'pwm') return [setup(1, 13, 1),
        repeat ? setup(6, 13, 25, 800, 1) : setup(6, 13, 25, 3200, 3)];
    if (bench === 'keypad-4x4') return [[51, [2, 6], 10, 'sample'], setup(4, 100)];
    return checks;
};

const stopLoop = {
    'ack-basic': {open: ['FOR I%=1 TO 60'], close: ['NEXT I%']},
    pascal: {open: ['  for iteration := 1 to 60 do begin'], close: ['  end;']},
    logo: {open: ['  repeat 60 ['], close: ['  ]']},
    cowgol: {open: ['var iteration: uint8 := 0;', 'while iteration < 60 loop'],
        close: ['iteration := iteration + 1;', 'end loop;']}
};

function lcdTextExample (language, device) {
    const [scl, sda] = remapCrispLibArguments(device, 10, [19, 18]);
    const operations = [
        circuitOperation('Lcd16Begin', [scl, sda, 39, 0]),
        circuitOperation('Lcd16Clear', []),
        circuitOperation('Lcd16Cursor', [0, 0]),
        ['CRISP', 5],
        circuitOperation('Lcd16Cursor', [2, 1]),
        ['OK   ', 2]
    ];
    const format = {'ack-basic': basic, pascal, logo, cowgol}[language];
    const lines = [...format.begin];
    if (language === 'pascal') {
        lines.splice(2, 1, 'type Message = packed array[1..5] of char;', 'var result: integer; text: Message;');
        lines.push(...new Set(operations.filter(operation => !Array.isArray(operation)).map(pascalDeclaration)),
            'function ClLcd16Text(var text: Message; length: integer): integer; extern;', 'begin');
    }
    lines.push(format.comment('Write two lines on the HD44780'));
    for (const operation of operations) {
        if (!Array.isArray(operation)) {
            lines.push(...format.lines(null, 0, false, operation));
            continue;
        }
        const [text, length] = operation;
        if (language === 'ack-basic') {
            lines.push(`TEXT$="${text.trimEnd()}"`, 'CALL clblcd16text(TEXT$, RESULT%)', checkBasic(0, false));
        } else if (language === 'pascal') {
            lines.push(`  text := '${text}';`, `  result := ClLcd16Text(text, ${length});`,
                '  if result <> 0 then goto 900;');
        } else if (language === 'logo') {
            lines.push(...format.lines(null, 0, false, circuitOperation('LcdCapture', [])),
                `  print "${text.trimEnd()}`,
                ...format.lines(null, 0, false, circuitOperation('LcdRestore', [])));
        } else {
            lines.push(`if ClLcd16Text("${text.trimEnd()}") != 0 then ExitWithError(); end if;`);
        }
    }
    lines.push(...format.done);
    return format.finish ? format.finish(lines) : lines.join('\n') + '\n';
}

function i2cRecoverySource (language, device) {
    const [scl, sda] = remapCrispLibArguments(device, 9, [19, 18]);
    const args = `${scl}, ${sda}, 32, 251`;
    switch (language) {
    case 'basic':
        return `REM USE CRISPLIB pcf8574
REM Light the LED through P2 and print the I2C status
PRINT ;FNCircuitPcf8574Write(${args})
END
`;
    case 'ack-basic':
        return `10 REM Light the LED through P2 and print the I2C status
20 SCL%=${scl}: SDA%=${sda}: ADDRESS%=32: OCTET%=251
30 CALL clbpcf8574write(SCL%, SDA%, ADDRESS%, OCTET%, RESULT%)
40 PRINT RESULT%
50 END
`;
    case 'logo':
        return `to check.bus
  print (clpcf8574write ${scl} ${sda} 32 251)
end

check.bus
`;
    case 'cowgol':
        return `include "cowgol.coh";
include "circuit.coh";
include "peripherals.coh";

var status := ClPcf8574Write(${args});
if status < 0 then
    print("-");
    print_i16((0 - status) as uint16);
else
    print_i16(status as uint16);
end if;
print_nl();
`;
    case 'pascal':
        return `program checkbus(output);
var status: integer;
function ClPcf8574Write(scl, sda, address, octet: integer): integer; extern;

begin
  status := ClPcf8574Write(${args});
  writeln(status:1)
end.
`;
    }
}

export function emCircuitBenchSource (language, bench, verify = false, repeat = false, device = 'arduino-uno') {
    if (bench === 'i2c-recovery') return i2cRecoverySource(language, device);
    if (bench === 'hd44780' && !verify && !repeat) return lcdTextExample(language, device);
    const format = {'ack-basic': basic, pascal, logo, cowgol}[language];
    const lines = [...format.begin];
    const declarations = new Set();
    if (repeat) {
        if (language === 'pascal') lines[2] = 'var result, iteration: integer;';
        lines.push(...stopLoop[language].open);
    }
    for (const {comment, checks} of suites.filter(row => row.id === bench)) {
        lines.push(format.comment(comment));
        for (const [service, args, expected, mode] of presentationChecks(bench, checks, verify, repeat)) {
            if (mode === 'check' && !verify) continue;
            const input = [service, ...remapCrispLibArguments(device, service, args), ...Array(4 - args.length).fill(0)];
            const named = namedCircuitOperation(bench, service, input.slice(1));
            if (language === 'pascal') declarations.add(named ? pascalDeclaration(named) :
                'function clcircuit(service, a, b, c, d: integer): integer; extern;');
            lines.push(...format.lines(input, expected, mode === 'sample' && (!verify || bench === 'tmp36'), named));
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
    if (bench === 'i2c-recovery') return i2cRecoverySource('basic', device);
    if (bench === 'hd44780' && !verify && !repeat) {
        const [scl, sda] = remapCrispLibArguments(device, 10, [19, 18]);
        return `REM USE CRISPLIB hd44780
REM Write two lines on the HD44780
PROCcheck(FNCircuitLcd16Begin(${scl}, ${sda}, 39, 0))
PROCcheck(FNCircuitLcd16Clear)
PROCcheck(FNCircuitLcd16Cursor(0, 0))
PROCcheck(FNCircuitLcd16Text("CRISP"))
PROCcheck(FNCircuitLcd16Cursor(2, 1))
PROCcheck(FNCircuitLcd16Text("OK"))
PRINT "CIRCUIT OK"
END

DEF PROCcheck(status%)
IF status% THEN ERROR 100, "LCD error " + STR$(status%)
ENDPROC
`;
    }
    const library = {'pwm': 'led-pwm', 'motor': 'l293d', 'bus-held': 'pcf8574',
        'gpio-input': 'gpio', 'gpio-output': 'gpio', 'max7219-chain': 'max7219'}[bench] || bench;
    const dependencies = library === 'gpio' ? [] : ['gpio'];
    if (library === 'tmp36') dependencies.push('mcp3008');
    const lines = [`REM USE CRISPLIB ${[...dependencies, library].join(', ')}`];
    const matrixPair = bench === 'max7219-chain';
    if (matrixPair) lines.push('result% = 0');
    // Keep the display or servo state visible until the learner stops.
    const holdForStop = repeat && (bench === 'ssd1306' || bench === 'servo');
    if (repeat && !holdForStop) lines.push('FOR repeatCount%=1 TO 60');
    for (const {comment, checks} of suites.filter(row => row.id === bench)) {
        lines.push(`REM ${comment}`);
        for (const [service, args, expected, mode] of presentationChecks(bench, checks, verify, repeat)) {
            // Invalid raw GPIO raises a BASIC diagnostic. The runtime
            // qualification exercises it independently of the bench lesson.
            if (mode === 'check' && (!verify || service === 3)) continue;
            const values = remapCrispLibArguments(device, service, args);
            const named = service === 6 && expected < 0 ? null :
                namedCircuitOperation(library, service, [...values, ...Array(4 - values.length).fill(0)]);
            const signature = named && named.values.length ? `(${named.values.join(', ')})` : '';
            const [operation, hasResult] = named ? [`result% = FNCircuit${named.name}${signature}`, true] :
                basicOperation(service, values, expected);
            if (matrixPair) {
                lines.push(`IF result% = 0 THEN ${operation}`);
                continue;
            }
            lines.push(operation);
            if (!hasResult) continue;
            lines.push(mode === 'sample' && (!verify || bench === 'tmp36') ? 'PRINT ;result%' :
                `IF result% <> ${expected} THEN ERROR 100, "Peripheral check failed"`);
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
