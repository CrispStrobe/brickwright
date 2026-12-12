// SPDX-License-Identifier: BSD-3-Clause

import {mikeosBasicProfile} from './bw-matrix/code-languages.js';
import {AVR_LLVM_DEVICES, llvmAvrAvailable} from './llvm-wasm/llvm-avr.js';
import {llvmMosAvailable} from './llvm-wasm/llvm-mos.js';
import {llvmPackRecord} from './llvm-wasm/llvm-pack.js';
import {LLVM_PROFILES, llvmCxxAvailable} from './llvm-wasm/llvm-route.js';
import {llvmStm32Available} from './llvm-wasm/llvm-stm32.js';

const lessons = [
    ['tile-floor', 'Count tiles for a floor', 'Fliesen für einen Boden zählen',
        'int width = 6, height = 7;\nint result = width * height;',
        'A = 6\nB = 7\nC = A * B'],
    ['after-shopping', 'Find the money left after shopping', 'Das Restgeld nach dem Einkauf berechnen',
        'int wallet = 50, cost = 17;\nint result = wallet - cost;',
        'A = 50\nB = 17\nC = A - B'],
    ['share-equally', 'Split a collection into equal shares', 'Eine Sammlung gleichmäßig aufteilen',
        'int total = 48, people = 4;\nint result = total / people;',
        'A = 48\nB = 4\nC = A / B'],
    ['square-border', 'Find the perimeter of a square', 'Den Umfang eines Quadrats berechnen',
        'int side = 9;\nint result = 4 * side;',
        'A = 9\nC = A * 4'],
    ['distance-walk', 'Add two legs of a walk', 'Zwei Wegabschnitte addieren',
        'int outbound = 23, trail = 16;\nint result = outbound + trail;',
        'A = 23\nB = 16\nC = A + B'],
    ['average-three', 'Average three measurements', 'Drei Messwerte mitteln',
        'const int values[] = {18, 24, 30};\nint total = 0;\nfor (int value = 0; value < 3; ++value) {\n    total += values[value];\n}\nint result = total / 3;',
        'A = 18\nB = A + 24\nA = B + 30\nC = A / 3'],
    ['largest-reading', 'Choose the larger reading', 'Den größeren Messwert auswählen',
        'int left = 37, right = 54;\nint result = left;\nif (right > left) {\n    result = right;\n}',
        'A = 37\nB = 54\nC = A\nIF B > A THEN C = B'],
    ['running-total', 'Accumulate the first five numbers', 'Die ersten fünf Zahlen aufsummieren',
        'int result = 0;\nfor (int number = 1; number <= 5; ++number) {\n    result += number;\n}',
        'C = 0\nFOR A = 1 TO 5\nC = C + A\nNEXT A'],
    ['grow-by-doubling', 'Double a quantity five times', 'Eine Menge fünfmal verdoppeln',
        'int result = 1;\nfor (int step = 0; step < 5; ++step) {\n    result *= 2;\n}',
        'C = 1\nFOR A = 1 TO 5\nC = C * 2\nNEXT A'],
    ['extra-boxes', 'Find what remains after packing boxes', 'Den Rest nach dem Einpacken berechnen',
        'int items = 53, capacity = 8;\nint result = items % capacity;',
        'A = 53\nB = A / 8\nB = B * 8\nC = A - B'],
    ['swap-readings', 'Exchange two register values', 'Zwei Registerwerte tauschen',
        'int left = 14, right = 25;\nint temporary = left;\nleft = right;\nright = temporary;\nint result = left;',
        'A = 14\nB = 25\nD = A\nA = B\nB = D\nC = A'],
    ['map-scale', 'Scale a distance from a map', 'Eine Entfernung auf der Karte umrechnen',
        'int mapUnits = 12, metersPerUnit = 5;\nint result = mapUnits * metersPerUnit;',
        'A = 12\nB = 5\nC = A * B']
];

const program = (body, result, header = '') =>
    `${header}int main(void) {
${(body + '\n' + result).split('\n').map(line => '    ' + line).join('\n')}
}
`;

const boardConsole = body => program(body,
    'bw_puts("Result: ");\nbw_put_i32(result);\nbw_putc(\'\\n\');\nreturn 0;', '#include <bw_console.h>\n\n');

const eaterConsole = body => program(body,
    'const char *label = "Result: ";\nwhile (*label) {\n    __chrout(*label++);\n}\n' +
    'if (result >= 10) {\n    __chrout(\'0\' + result / 10);\n}\n__chrout(\'0\' + result % 10);\n' +
    '__chrout(\'\\n\');\nreturn 0;', 'extern void __chrout(char);\n\n');

const cppConsole = (body, standard) => program(body,
    'showResult(result);\nreturn 0;', standard ?
        '#include <cstdio>\n\nstatic void showResult(int value) {\n    std::printf("Result: %d\\n", value);\n}\n\n' :
        '#include <stdio.h>\n\ntemplate<typename Number>\nvoid showResult(Number value) {\n    printf("Result: %d\\n", static_cast<int>(value));\n}\n\n');

const pack = llvmPackRecord();
const [freestanding, cxx, libcxx, stm32] = [
    'wasm32-freestanding', 'wasm32-wasi-cxx', 'wasm32-wasi-libcxx', 'stm32f103-console'
].map(id => LLVM_PROFILES[id]);

const variants = [
    ...(pack?.targets?.includes(freestanding.target) ? [[freestanding, null, body => program(body, 'return result;')]] : []),
    ...[cxx, libcxx].filter(profile => llvmCxxAvailable(pack, profile))
        .map(profile => [profile, null, body => cppConsole(body, Boolean(profile.cxxLibrary))]),
    ...(llvmStm32Available() ? [[stm32, null, boardConsole]] : []),
    ...AVR_LLVM_DEVICES.filter(device => llvmAvrAvailable(device))
        .map(device => [{route: 'llvm-avr', action: 'bw-run-c-llvm-avr'}, device, boardConsole]),
    ...(llvmMosAvailable('eater6502') ?
        [[{route: 'llvm-mos', action: 'bw-run-c-llvm-mos'}, 'eater6502', eaterConsole]] : [])
];

export const codeExampleLlvm = lessons.flatMap(([id, en, de, body]) =>
    variants.map(([profile, machine, source]) => ({
        id: ['c', machine, profile.route, id].filter(Boolean).join('-'),
        title: {en, de}, language: 'c', machine, kind: machine ? 'simulator' : 'stage', source: source(body),
        routes: [profile.route], runProfile: profile.action
    })));

export const codeExampleMikeos = lessons.map(([id, en, de, , body]) => ({
    id: `basic-${mikeosBasicProfile.id}-${id}`,
    title: {en, de}, language: 'basic', machine: mikeosBasicProfile.device, kind: 'simulator',
    profile: mikeosBasicProfile.id, source: `${body}\nPRINT "Result: " ;\nPRINT C\nWAITKEY D\nEND\n`
}));
