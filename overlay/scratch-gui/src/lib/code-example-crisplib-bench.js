// SPDX-License-Identifier: BSD-3-Clause
import {remapCrispLibArguments} from './code-example-crisplib-board.js';
import {CRISP_BASIC_CIRCUIT_BINDINGS} from './crisplib-basic-bindings.js';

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
    ds3231: 'crisplib-i2c-peripherals-bench.json',
    mcp4725: 'crisplib-i2c-peripherals-bench.json',
    at24c02: 'crisplib-i2c-peripherals-bench.json',
    max7219: 'crisplib-max7219-bench.json',
    mcp3008: 'crisplib-mcp3008-bench.json',
    bh1750: 'crisplib-i2c-sensors-bench.json',
    as5600: 'crisplib-i2c-sensors-bench.json',
    ssd1306: 'crisplib-i2c-sensors-bench.json',
    bmp280: 'crisplib-i2c-sensors-bench.json',
    servo: 'crisplib-servo-bench.json',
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

const basic = {
    begin: [],
    comment: text => `REM ${text}`,
    lines: (args, expected, sample) => [
        ...args.map((value, i) => `${['OP%', 'A%', 'B%', 'C%', 'D%'][i]}=${value}`),
        'CALL clbcircuit(OP%,A%,B%,C%,D%,RESULT%)',
        sample ? 'PRINT ;RESULT%' : `IF RESULT% <> ${expected} THEN 9000`
    ],
    done: ['PRINT "CIRCUIT OK"', 'END'],
    finish: lines => lines.map((line, i) => `${i + 1} ${line}`).join('\n') + '\n9000 PRINT "CIRCUIT FAILED"\n9001 END\n'
};
const pascal = {
    begin: ['program circuitbench(output);', 'label 900, 901;', 'var result: integer;',
        'function clcircuit(service, a, b, c, d: integer): integer; extern;', 'begin'],
    comment: text => `  { ${text} }`,
    lines: (args, expected, sample) => [`  result := clcircuit(${args.join(', ')});`,
        sample ? '  writeln(result:1);' : `  if result <> ${expected} then goto 900;`],
    done: ["  writeln('CIRCUIT OK');", '  goto 901;', "900: writeln('CIRCUIT FAILED');", '901: ;', 'end.']
};
const logo = {
    begin: ['to circuitbench'],
    comment: text => `  ; ${text}`,
    lines: (args, expected, sample) => [`  make "result (clcircuit ${args.join(' ')})`,
        sample ? '  print :result' : `  if notequalp :result ${expected} [print "CIRCUIT-FAILED stop]`],
    done: ['  print "CIRCUIT-OK', 'end', 'circuitbench']
};
const cowgol = {
    begin: ['include "cowgol.coh";', 'include "circuit.coh";'],
    comment: text => `# ${text}`,
    lines: (args, expected, sample) => sample ?
        [`print_i16(ClCircuit(${args.join(', ')}) as uint16); print_nl();`] :
        [`if ClCircuit(${args.join(', ')}) != ${expected} then ExitWithError(); end if;`],
    done: ['print("CIRCUIT OK"); print_nl();']
};

// The Designer paints at 10 Hz and averages LED current over 20 ms.
// Keep the 20 ms waveform in qualification, and give the gallery demo
// enough time in each phase for the on and off states to be seen.
const presentationChecks = (bench, checks, verify, repeat) =>
    bench === 'pwm' && !verify ? [setup(1, 13, 1),
        repeat ? setup(6, 13, 25, 800, 1) : setup(6, 13, 25, 3200, 3)] : checks;

const stopLoop = {
    'ack-basic': {open: ['FOR I%=1 TO 60'], close: ['NEXT I%']},
    pascal: {open: ['  for iteration := 1 to 60 do begin'], close: ['  end;']},
    logo: {open: ['  repeat 60 ['], close: ['  ]']},
    cowgol: {open: ['var iteration: uint8 := 0;', 'while iteration < 60 loop'],
        close: ['iteration := iteration + 1;', 'end loop;']}
};

function ackLcdTextExample (device) {
    const [scl, sda] = remapCrispLibArguments(device, 10, [19, 18]);
    return `10 REM Write two lines on the HD44780
20 SCL%=${scl}:SDA%=${sda}:ADDRESS%=39:BACKLIGHT%=0
30 GOSUB 1000
40 GOSUB 1100
50 ROW%=0:COLUMN%=0:TEXT$="CRISP":GOSUB 1200
60 ROW%=1:COLUMN%=2:TEXT$="OK":GOSUB 1200
70 PRINT "CIRCUIT OK"
80 END

1000 REM Initialize LCD
1010 OP%=10:A%=SCL%:B%=SDA%:C%=ADDRESS%:D%=BACKLIGHT%
1020 GOSUB 2000
1030 RETURN

1100 REM Clear LCD
1110 OP%=13:A%=0:B%=0:C%=0:D%=0:GOSUB 2000
1120 RETURN

1200 REM Write TEXT$ starting at ROW%, COLUMN%
1210 OP%=11:A%=ROW%:B%=COLUMN%:C%=0:D%=0:GOSUB 2000
1220 IF LEN(TEXT$)=0 THEN RETURN
1230 FOR I%=1 TO LEN(TEXT$)
1240 OP%=12:A%=ASC(MID$(TEXT$,I%,1)):B%=0:C%=0:D%=0
1250 GOSUB 2000
1260 NEXT I%
1270 RETURN

2000 CALL clbcircuit(OP%,A%,B%,C%,D%,RESULT%)
2010 IF RESULT% <> 0 THEN 9000
2020 RETURN
9000 PRINT "LCD ERROR ";RESULT%
9010 END
`;
}

export function emCircuitBenchSource (language, bench, verify = false, repeat = false, device = 'arduino-uno') {
    if (language === 'ack-basic' && bench === 'hd44780' && !verify && !repeat) return ackLcdTextExample(device);
    const format = {'ack-basic': basic, pascal, logo, cowgol}[language];
    const lines = [...format.begin];
    if (repeat) {
        if (language === 'pascal') lines[2] = 'var result, iteration: integer;';
        lines.push(...stopLoop[language].open);
    }
    for (const {comment, checks} of suites.filter(row => row.id === bench)) {
        lines.push(format.comment(comment));
        for (const [service, args, expected, mode] of presentationChecks(bench, checks, verify, repeat)) {
            if (mode === 'check' && !verify) continue;
            const input = [service, ...remapCrispLibArguments(device, service, args), ...Array(4 - args.length).fill(0)];
            lines.push(...format.lines(input, expected, mode === 'sample' && !verify));
        }
    }
    if (repeat) lines.push(...stopLoop[language].close);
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
    if (bench === 'hd44780' && !verify && !repeat) {
        const [scl, sda] = remapCrispLibArguments(device, 10, [19, 18]);
        return `REM Write two lines on the HD44780
lcdPins% = ${scl * 256 + sda}: lcdAddress% = 39: backlight% = 0
PROCcheck(FNcllcdinit(lcdPins%, lcdAddress%, backlight%))
PROCcheck(FNcllcdclear(lcdPins%, lcdAddress%, backlight%))
PROCcheck(FNcllcdseek(lcdPins%, lcdAddress%, backlight%, 0, 0))
PROCcheck(FNcllcdtext(lcdPins%, lcdAddress%, backlight%, "CRISP"))
PROCcheck(FNcllcdseek(lcdPins%, lcdAddress%, backlight%, 1, 2))
PROCcheck(FNcllcdtext(lcdPins%, lcdAddress%, backlight%, "OK"))
PRINT "CIRCUIT OK"
END

DEF PROCcheck(status%)
IF status% THEN ERROR 100, "LCD error " + STR$(status%)
ENDPROC

${CRISP_BASIC_CIRCUIT_BINDINGS.hd44780}`;
    }
    const lines = bench === 'bmp280' ? ['clBmpReady%=0'] : [];
    const sensor = Object.hasOwn(i2cSensorFixtures, bench);
    // Let the learner stop with the drawing or last servo position still
    // visible. Repeating the entire transaction consumed the solver or host
    // request budget before the Stop action could be exercised.
    const holdForStop = repeat && (bench === 'ssd1306' || bench === 'servo');
    if (sensor) lines.push('clSensorReady%=0:clSensorAllocated%=0');
    if (repeat && !holdForStop) lines.push('FOR repeatCount%=1 TO 60');
    for (const {comment, checks} of suites.filter(row => row.id === bench)) {
        lines.push(`REM ${comment}`);
        for (const [service, args, expected, mode] of presentationChecks(bench, checks, verify, repeat)) {
            // Invalid raw GPIO raises a BASIC diagnostic. The runtime
            // qualification exercises it independently of the bench lesson.
            if (mode === 'check' && (!verify || service === 3)) continue;
            const [operation, hasResult] = basicOperation(service, remapCrispLibArguments(device, service, args), expected);
            lines.push(operation);
            if (!hasResult) continue;
            lines.push(mode === 'sample' && !verify ? 'PRINT ;result%' :
                `IF result% <> ${expected} THEN ERROR 100, "Peripheral check failed"`);
        }
    }
    if (repeat && !holdForStop) lines.push('NEXT repeatCount%');
    if (holdForStop) lines.push('INPUT "Press Enter to finish, or click Stop" stopRelease$');
    const source = CRISP_BASIC_CIRCUIT_BINDINGS[sensor ? 'sensors' : bench === 'bus-held' ? 'pcf8574' : bench];
    lines.push('PRINT "CIRCUIT OK"', 'END', '', source, '');
    return lines.join('\n');
}
