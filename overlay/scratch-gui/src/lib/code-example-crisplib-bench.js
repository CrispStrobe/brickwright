// SPDX-License-Identifier: BSD-3-Clause
import {CRISP_BASIC_CIRCUIT_BINDINGS} from './crisplib-basic-bindings.js';

// Every frontend runs the same device checks against the same physical nets.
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
    servo: 'crisplib-servo-bench.json'
});

export const circuitStopChecks = Object.freeze([
    ['pwm', 2, 5], ['pcf8574', 0.15, 0.16], ['ds3231', 0.15, 0.16], ['mcp3008', 0.15, 0.16],
    ['bh1750', 0.15, 0.16], ['as5600', 0.15, 0.16], ['ssd1306', 0.15, 0.16],
    ['bmp280', 0.15, 0.16], ['servo', 1, 1]
]);

export const circuitBudgetSource = '10 GOTO 10\n';

const setup = (fn, ...args) => [fn, args, 0];
const suites = [
    {id: 'gpio', sourceComment: 'Button and GPIO', checks: [
        setup(1, 13, 1), setup(1, 2, 2), [3, [2], 1, 'sample'],
        setup(2, 13, 1), setup(4, 10), [3, [2], 0, 'sample'], setup(2, 13, 0),
        [5, [0, 1, 3], 2], [5, [2, 0, 3], 0], [5, [4, 1, 3], 1],
        [3, [99], -1, 'check']
    ]},
    {id: 'pwm', sourceComment: 'LED PWM', checks: [
        setup(1, 13, 1), [6, [13, 101, 20, 1], -1, 'check'], setup(6, 13, 25, 20, 3),
        [6, [13, 0, 20, 1], 0, 'check'], [6, [13, 100, 20, 1], 0, 'check']
    ]},
    {id: 'motor', sourceComment: 'L293D motor', checks: [
        setup(1, 9, 1), setup(1, 4, 1), setup(1, 5, 1), [7, [9, 4, 5, 4], -1, 'check'], setup(7, 9, 4, 5, 1), setup(4, 200),
        setup(7, 9, 4, 5, 0), setup(4, 20), setup(7, 9, 4, 5, 2), setup(4, 220),
        setup(7, 9, 4, 5, 3), setup(4, 80), setup(7, 9, 4, 5, 0)
    ]},
    {id: 'pcf8574', sourceComment: 'PCF8574 expander', checks: [
        setup(9, 19, 18, 32, 255), [8, [19, 18, 32], 254, 'sample'],
        setup(9, 19, 18, 32, 251), [8, [19, 18, 32], 250, 'sample'],
        [8, [19, 18, 33], -3, 'check']
    ]},
    {id: 'bus-held', sourceComment: 'I2C bus without pull-ups', checks: [[8, [19, 18, 32], -4]]},
    {id: 'hd44780', sourceComment: 'HD44780 display', checks: [
        [10, [19, 18, 38, 0], -3, 'check'], setup(10, 19, 18, 39, 0), [11, [2, 0], -1, 'check'],
        [12, [88], 0, 'check'], [10, [19, 18, 39, 0], 0, 'check'], setup(13), setup(11, 0, 0),
        ...Array.from('CRISP', char => setup(12, char.charCodeAt(0))),
        setup(11, 1, 2), setup(12, 79), setup(12, 75)
    ]},
    {id: 'ds3231', sourceComment: 'DS3231 real-time clock', checks: [
        [17, [19, 18, 0], 1, 'sample'], [17, [19, 18, 1], 471, 'sample'],
        setup(17, 19, 18, 2), [17, [19, 18, 0], 0, 'sample'],
        [16, [19, 18, 5, 13], -1, 'check'],
        ...[59, 59, 23, 3, 28, 2, 24].map((value, field) => setup(16, 19, 18, field, value)),
        setup(4, 1000), setup(14, 19, 18),
        ...[0, 0, 0, 4, 29, 2, 24].map((value, field) => [15, [field], value, 'sample'])
    ]},
    {id: 'mcp4725', sourceComment: 'MCP4725 digital-to-analog converter', checks: [
        [18, [19, 18, 97, 4096], -1, 'check'],
        [18, [19, 18, 96, 1234], -3, 'check'],
        setup(18, 19, 18, 97, 2048), setup(4, 5), [19, [19, 18, 97], 2048, 'sample'],
        setup(18, 19, 18, 97, 3072), setup(4, 5), [19, [19, 18, 97], 3072, 'sample']
    ]},
    {id: 'at24c02', sourceComment: 'AT24C02 EEPROM', checks: [
        [20, [2450, 80, 7], 255, 'check'], [21, [2450, 80, 256, 91], -1, 'check'],
        [20, [2450, 82, 7], -3, 'check'],
        setup(21, 2450, 80, 7, 91), setup(21, 2450, 80, 8, 166),
        setup(21, 2450, 80, 255, 195),
        [20, [2450, 80, 7], 91, 'sample'], [20, [2450, 80, 8], 166, 'sample'],
        [20, [2450, 80, 255], 195, 'sample'],
        setup(21, 2450, 81, 8, 90), [20, [2450, 81, 8], 255, 'sample']
    ]},
    {id: 'max7219', sourceComment: 'MAX7219 LED matrix', checks: [
        [22, [13, 11, 11, 127], -1, 'check'], setup(22, 13, 11, 10, 127),
        [23, [16], -1, 'check'], setup(23, 7), [24, [11, 8], -1, 'check'],
        [24, [15, 1], 0, 'check'], [24, [15, 0], 0, 'check'],
        ...[129, 66, 36, 24, 24, 36, 66, 129].map((value, digit) => setup(24, digit + 1, value)),
        setup(4, 5)
    ]},
    {id: 'mcp3008', sourceComment: 'MCP3008 analog-to-digital converter', checks: [
        setup(22, 13, 11, 10, 12), [25, [8, 1], -1, 'check'],
        [25, [0, 1], 512, 'sample'], [25, [1, 1], 0, 'sample'], [25, [2, 1], 1023, 'sample'],
        [25, [3, 1], 767, 'sample'], [25, [7, 1], 1023, 'sample'],
        [25, [0, 0], 512, 'sample'], [25, [1, 0], 0, 'sample']
    ]},
    {id: 'bh1750', sourceComment: 'BH1750 ambient light sensor', checks: [
        [26, [19, 18, 35], -3, 'check'], setup(26, 19, 18, 92), setup(27, 19, 18, 92),
        [28, [0], 64, 'sample'], [28, [1], 156, 'sample'],
        [27, [19, 18, 35], -3, 'check'], [28, [0], -1, 'check']
    ]},
    {id: 'as5600', sourceComment: 'AS5600 magnetic angle sensor', checks: [
        [29, [19, 18, 5], -1, 'check'],
        ...[3072, 3072, 32, 128, 3000].map((value, selector) => [29, [19, 18, selector], value, 'sample'])
    ]},
    {id: 'ssd1306', sourceComment: 'SSD1306 OLED', checks: [
        [30, [19, 18, 61], -3, 'check'], setup(30, 19, 18, 60),
        [31, [2450, 60, 1024, 17], -1, 'check'],
        ...[24, 36, 66, 129].map((value, index) => setup(31, 2450, 60, 380 + index, value)),
        setup(31, 2450, 60, 1023, 165)
    ]},
    {id: 'bmp280', sourceComment: 'BMP280 temperature and pressure', checks: [
        [32, [19, 18, 118], -3, 'check'], [34, [0], -1, 'check'],
        setup(32, 19, 18, 119), setup(33, 19, 18, 119),
        [34, [0], 2750, 'sample'], [34, [1], 9876, 'sample'],
        [33, [19, 18, 118], -3, 'check'], [34, [1], -1, 'check']
    ]},
    {id: 'servo', sourceComment: 'RC servo', checks: [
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
    bench === 'pwm' && !verify && !repeat ? [setup(1, 13, 1), setup(6, 13, 25, 3200, 3)] : checks;

const stopLoop = {
    'ack-basic': {open: ['FOR I%=1 TO 60'], close: ['NEXT I%']},
    pascal: {open: ['  for iteration := 1 to 60 do begin'], close: ['  end;']},
    logo: {open: ['  repeat 60 ['], close: ['  ]']},
    cowgol: {open: ['var iteration: uint8 := 0;', 'while iteration < 60 loop'],
        close: ['iteration := iteration + 1;', 'end loop;']}
};

export function emCircuitBenchSource (language, bench, verify = false, repeat = false) {
    const format = {'ack-basic': basic, pascal, logo, cowgol}[language];
    const lines = [...format.begin];
    if (repeat) {
        if (language === 'pascal') lines[2] = 'var result, iteration: integer;';
        lines.push(...stopLoop[language].open);
    }
    for (const {sourceComment, checks} of suites.filter(row => row.id === bench)) {
        lines.push(format.comment(sourceComment));
        for (const [service, args, expected, mode] of presentationChecks(bench, checks, verify, repeat)) {
            if (mode === 'check' && !verify) continue;
            const input = [service, ...args, ...Array(4 - args.length).fill(0)];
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
    default: throw new Error('Unknown peripheral bench operation');
    }
}

export function crispBasicBenchSource (bench, verify = false, repeat = false) {
    const lines = bench === 'bmp280' ? ['clBmpReady%=0'] : [];
    if (repeat) lines.push('FOR repeatCount%=1 TO 60');
    for (const {sourceComment, checks} of suites.filter(row => row.id === bench)) {
        lines.push(`REM ${sourceComment}`);
        for (const [service, args, expected, mode] of presentationChecks(bench, checks, verify, repeat)) {
            // Invalid raw GPIO raises a BASIC diagnostic. The runtime
            // qualification exercises it independently of the bench lesson.
            if (mode === 'check' && (!verify || service === 3)) continue;
            const [operation, hasResult] = basicOperation(service, args, expected);
            lines.push(operation);
            if (!hasResult) continue;
            lines.push(mode === 'sample' && !verify ? 'PRINT ;result%' :
                `IF result% <> ${expected} THEN ERROR 100, "Peripheral check failed"`);
        }
    }
    if (repeat) lines.push('NEXT repeatCount%');
    const source = CRISP_BASIC_CIRCUIT_BINDINGS[bench === 'bus-held' ? 'pcf8574' : bench];
    lines.push('PRINT "CIRCUIT OK"', 'END', '', source, '');
    return lines.join('\n');
}
