// SPDX-License-Identifier: BSD-3-Clause
import {CRISP_BASIC_CIRCUIT_BINDINGS} from './crisplib-basic-bindings.js';

// Each frontend runs the same five operations against the same physical nets.
export const peripheralFixtures = Object.freeze({
    gpio: 'crisplib-gpio-bench.json',
    pwm: 'crisplib-gpio-bench.json',
    'bus-held': 'crisplib-i2c-bench.json',
    motor: 'crisplib-motor-bench.json',
    pcf8574: 'crisplib-i2c-bench.json',
    hd44780: 'crisplib-i2c-bench.json'
});

const setup = (fn, ...args) => [fn, args, 0];
const suites = [
    {id: 'gpio', title: 'Button and GPIO', checks: [
        setup(1, 13, 1), setup(1, 2, 2), [3, [2], 1, 'sample'],
        setup(2, 13, 1), setup(4, 10), [3, [2], 0, 'sample'], setup(2, 13, 0),
        [5, [0, 1, 3], 2], [5, [2, 0, 3], 0], [5, [4, 1, 3], 1],
        [3, [99], -1, 'check']
    ]},
    {id: 'pwm', title: 'LED PWM', checks: [
        setup(1, 13, 1), [6, [13, 101, 20, 1], -1, 'check'], setup(6, 13, 25, 20, 3),
        [6, [13, 0, 20, 1], 0, 'check'], [6, [13, 100, 20, 1], 0, 'check']
    ]},
    {id: 'motor', title: 'L293D motor', checks: [
        setup(1, 9, 1), setup(1, 4, 1), setup(1, 5, 1), [7, [9, 4, 5, 4], -1, 'check'], setup(7, 9, 4, 5, 1), setup(4, 200),
        setup(7, 9, 4, 5, 0), setup(4, 20), setup(7, 9, 4, 5, 2), setup(4, 220),
        setup(7, 9, 4, 5, 3), setup(4, 80), setup(7, 9, 4, 5, 0)
    ]},
    {id: 'pcf8574', title: 'PCF8574 expander', checks: [
        setup(9, 19, 18, 32, 255), [8, [19, 18, 32], 254, 'sample'],
        setup(9, 19, 18, 32, 251), [8, [19, 18, 32], 250, 'sample'],
        [8, [19, 18, 33], -3, 'check']
    ]},
    {id: 'bus-held', title: 'I2C bus without pull-ups', checks: [[8, [19, 18, 32], -4]]},
    {id: 'hd44780', title: 'HD44780 display', checks: [
        [10, [19, 18, 38, 0], -3, 'check'], setup(10, 19, 18, 39, 0), [11, [2, 0], -1, 'check'],
        [12, [88], 0, 'check'], [10, [19, 18, 39, 0], 0, 'check'], setup(13), setup(11, 0, 0),
        ...Array.from('CRISP', char => setup(12, char.charCodeAt(0))),
        setup(11, 1, 2), setup(12, 79), setup(12, 75)
    ]}
];

const basic = {
    begin: [],
    title: text => `REM ${text}`,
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
    title: text => `  { ${text} }`,
    lines: (args, expected, sample) => [`  result := clcircuit(${args.join(', ')});`,
        sample ? '  writeln(result:1);' : `  if result <> ${expected} then goto 900;`],
    done: ["  writeln('CIRCUIT OK');", '  goto 901;', "900: writeln('CIRCUIT FAILED');", '901: ;', 'end.']
};
const logo = {
    begin: ['to circuitbench'],
    title: text => `  ; ${text}`,
    lines: (args, expected, sample) => [`  make "result (clcircuit ${args.join(' ')})`,
        sample ? '  print :result' : `  if notequalp :result ${expected} [print "CIRCUIT-FAILED stop]`],
    done: ['  print "CIRCUIT-OK', 'end', 'circuitbench']
};
const cowgol = {
    begin: ['include "cowgol.coh";', 'include "circuit.coh";'],
    title: text => `# ${text}`,
    lines: (args, expected, sample) => sample ?
        [`print_i16(ClCircuit(${args.join(', ')}) as uint16); print_nl();`] :
        [`if ClCircuit(${args.join(', ')}) != ${expected} then ExitWithError(); end if;`],
    done: ['print("CIRCUIT OK"); print_nl();']
};

export function emCircuitBenchSource (language, bench, verify = false) {
    const format = {'ack-basic': basic, pascal, logo, cowgol}[language];
    const lines = [...format.begin];
    for (const {title, checks} of suites.filter(row => row.id === bench)) {
        lines.push(format.title(title));
        for (const [service, args, expected, mode] of checks) {
            if (mode === 'check' && !verify) continue;
            const input = [service, ...args, ...Array(4 - args.length).fill(0)];
            lines.push(...format.lines(input, expected, mode === 'sample' && !verify));
        }
    }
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
    default: throw new Error('Unknown peripheral bench operation');
    }
}

export function crispBasicBenchSource (bench, verify = false) {
    const lines = [];
    for (const {title, checks} of suites.filter(row => row.id === bench)) {
        lines.push(`REM ${title}`);
        for (const [service, args, expected, mode] of checks) {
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
    const source = CRISP_BASIC_CIRCUIT_BINDINGS[bench === 'bus-held' ? 'pcf8574' : bench];
    lines.push('PRINT "CIRCUIT OK"', 'END', '', source, '');
    return lines.join('\n');
}
