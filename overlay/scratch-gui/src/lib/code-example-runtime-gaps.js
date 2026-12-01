// SPDX-License-Identifier: BSD-3-Clause

import {cowgolCompilerAvailable} from './bw-lang/cowgol-compile.js';
import {crispBasicAvrAvailable, crispBasicCpmAvailable} from './crispbasic-compiler.js';

const lesson = (id, en, de, source) => ({id, title: {en, de}, source: source.trim() + '\n'});

const cpm = [
    lesson('cpm-stock-total', 'Add up stock on hand', 'Lagerbestand summieren', `
10 S%=0
20 FOR B%=1 TO 4
30 S%=S%+B%*3
40 NEXT B%
50 PRINT "STOCK";S%
60 END`),
    lesson('cpm-power-table', 'Print successive powers of two', 'Aufeinanderfolgende Zweierpotenzen ausgeben', `
10 V%=1
20 FOR J%=1 TO 5
30 PRINT V%
40 V%=V%*2
50 NEXT J%
60 END`),
    lesson('cpm-array-count', 'Count readings over a threshold', 'Messwerte über einem Grenzwert zählen', `
10 DIM A%(4)
20 A%()=12,23,9,38,27
30 N%=0
40 FOR I%=0 TO 4
50 IF A%(I%)>20 THEN N%=N%+1
60 NEXT I%
70 PRINT "OVER LIMIT";N%
80 END`)
];

const avr = [
    lesson('avr-serial-average', 'Report an average over AVR serial', 'Einen Mittelwert über AVR-Serial ausgeben', `
10 T=0
20 FOR J%=1 TO 4
30 T=T+J%*1.25
40 NEXT J%
50 PRINT "AVERAGE ";T/4
60 END`)
];

const compiledBasic = [
    ...[null, 'z80'].filter(crispBasicCpmAvailable).flatMap(machine => cpm.map(item => ({
        ...item, id: `crispbasic-${machine || 'in-app'}-${item.id}`, language: 'basic', machine,
        kind: machine ? 'simulator' : 'stage', profile: 'crispbasic',
        routeLabel: 'CP/M (8080)', runProfile: 'bw-basic-cpm-compiled-run'
    }))),
    ...['arduino-uno', 'atmega328p'].filter(crispBasicAvrAvailable).flatMap(machine => avr.map(item => ({
        ...item, id: `crispbasic-${machine}-${item.id}`, language: 'basic', machine,
        kind: 'simulator', profile: 'bbc-c99', routeLabel: 'AVR', runProfile: 'bw-basic-compiled-run'
    })))
];

const cowgol = [
    ['dos', ['i8086', 'i80386'], lesson('stock-difference', 'Report remaining stock on DOS', 'Restbestand unter DOS melden', `
var delivered: int32 := 60;
var sold: int32 := 18;
bw_print_text("Stock remaining");
bw_print_number(delivered - sold);`)],
    ['riscv32', ['riscv32'], lesson('sum-squares', 'Sum three squares on RISC-V', 'Drei Quadrate auf RISC-V summieren', `
var n: int32 := 1;
var sum: int32 := 0;
while n <= 3 loop
    sum := sum + n * n;
    n := n + 1;
end loop;
bw_print_number(sum);`)],
    ['eater6502', ['eater6502'], lesson('countdown-rom', 'Print a countdown from 6502 ROM', 'Einen Countdown aus dem 6502-ROM ausgeben', `
var n: int32 := 3;
while n > 0 loop
    bw_print_number(n);
    n := n - 1;
end loop;
bw_print_text("GO");`)]
].map(([target, machines, item]) => ({
    ...item, id: `cowgol-${target}-${item.id}`, language: 'cowgol', machine: machines[0], machines,
    source: 'include "cowgol.coh";\ninclude "brickwright.coh";\n\n' + item.source,
    kind: 'simulator', routes: [`cowgol-${target}`], runProfile: 'bw-cowgol-native-run'
}));

const retro = [
    ['fe', lesson('packing-crates', 'Calculate how many items fit', 'Die Anzahl der passenden Artikel berechnen', `
(= per-crate 8)
(= crates 5)
(print (* per-crate crates))`)],
    ['forth', lesson('rectangle-perimeter', 'Find a perimeter on the stack', 'Einen Umfang auf dem Stapel berechnen', `
: perimeter + 2 * ;
6 15 perimeter . cr`)],
    ['tcl', lesson('count-matching-readings', 'Count matching readings in a list', 'Passende Messwerte in einer Liste zählen', `
set matches 0
foreach reading {7 12 4 22 9} {
    if {$reading >= 10} { incr matches }
}
puts "Matches: $matches"`)]
].map(([language, item]) => ({
    ...item, id: `${language}-in-app-${item.id}`, language, machine: null,
    kind: 'stage', runProfile: `bw-${language}-run`
}));

const spike = [
    lesson('matrix-label', 'Write a label on the SPIKE matrix', 'Eine Nachricht auf der SPIKE-Matrix anzeigen', `
from hub import light_matrix
import runloop

async def main():
    await light_matrix.write("READY")
    print("MATRIX READY")

runloop.run(main())`),
    lesson('turn-motor', 'Turn a SPIKE motor one quarter turn', 'Einen SPIKE-Motor um eine Vierteldrehung bewegen', `
from hub import port
import motor
import runloop

async def main():
    await motor.run_for_degrees(port.A, 90, 300)
    print("QUARTER TURN DONE")

runloop.run(main())`)
].map(item => ({
    ...item, id: `python-spike-${item.id}`, language: 'python', machine: 'spike',
    kind: 'simulator', surfaces: ['robots'], runProfile: 'bw-spike3-run'
}));

export const runtimeExampleFixtures = [...cpm, ...avr, ...cowgol, ...retro, ...spike];

export default [
    ...compiledBasic,
    ...cowgol.filter(item => cowgolCompilerAvailable(item.routes[0].slice('cowgol-'.length))),
    ...retro, ...spike
];
