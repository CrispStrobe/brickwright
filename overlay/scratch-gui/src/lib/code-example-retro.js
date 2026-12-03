// SPDX-License-Identifier: BSD-3-Clause

import {ALL_ASM_EXAMPLES} from './bw-asm/examples.js';
import {cowgolAvrBoardLessons} from './code-example-cowgol-avr.js';
import {cowgolHostedLessons} from './code-example-cowgol-hosted.js';
import {cowgolCpmLessons} from './code-example-cowgol-cpm.js';
import {cowgolApplicationLessons} from './code-example-cowgol-applications.js';
import {
    cowgolRunProfileFor, COWGOL_COMPILE_TARGETS, COWGOL_IN_APP_TARGETS, COWGOL_MACHINES
} from './bw-lang/cowgol-compile.js';

const example = (language, machine, kind, routes, machines = [machine]) =>
    ([id, en, de, source]) => ({
        id: `${language}-${id}`, title: {en, de}, language, source: source.trim() + '\n', machine, machines, kind, routes
    });

const fe = [
    ['message', 'Say hello', 'Hallo sagen', '(print "Hello from fe")'],
    ['arithmetic', 'Combine arithmetic operations', 'Rechenoperationen kombinieren', '(print (* (+ 3 4) 2))'],
    ['binding', 'Change a variable', 'Eine Variable ändern', '(= points 6)\n(= points (+ points 2))\n(print points)'],
    ['branch', 'Choose a message', 'Eine Meldung auswählen', '(= temperature 22)\n(if (< temperature 18) (print "cold") (print "warm"))'],
    ['countdown', 'Count down', 'Herunterzählen', '(= remaining 3)\n(while (< 0 remaining)\n  (print remaining)\n  (= remaining (- remaining 1)))'],
    ['function', 'Define a square function', 'Eine Quadratfunktion definieren', '(= square (fn (n) (* n n)))\n(print (square 6))'],
    ['recursion', 'Factorial by recursion', 'Fakultät durch Rekursion', '(= factorial (fn (n)\n  (if (< n 2) 1 (* n (factorial (- n 1))))))\n(print (factorial 5))'],
    ['sum', 'Accumulate a total', 'Eine Summe berechnen', '(= total 0)\n(= next 1)\n(while (< next 6)\n  (= total (+ total next))\n  (= next (+ next 1)))\n(print total)'],
    ['chained-test', 'Test several conditions', 'Mehrere Bedingungen prüfen', '(= reading 7)\n(if (< reading 4) (print "low")\n    (< reading 9) (print "medium")\n    (print "high"))'],
    ['closure', 'Remember a function argument', 'Ein Funktionsargument speichern', '(= make-adder (fn (x) (fn (y) (+ x y))))\n(= add-five (make-adder 5))\n(print (add-five 12))']
].map(example('fe', 'i8086', 'simulator', ['fe-dos', 'fe-riscv'], ['i8086', 'riscv32']));

const tcl = [
    ['message', 'Say hello', 'Hallo sagen', 'puts "Hello from Tcl"'],
    ['substitution', 'Substitute a variable', 'Eine Variable einsetzen', 'set color purple\nputs "My color is $color"'],
    ['arithmetic', 'Calculate with expr', 'Mit expr rechnen', 'set width 5\nset height 8\nputs [expr {$width * $height}]'],
    ['loop', 'Count with a for loop', 'Mit einer for-Schleife zählen', 'for {set n 1} {$n <= 4} {incr n} {\n    puts $n\n}'],
    ['list', 'Inspect a list', 'Eine Liste untersuchen', 'set colors [list red green blue]\nputs [llength $colors]\nputs [lindex $colors 1]'],
    ['branch', 'Choose a message', 'Eine Meldung auswählen', 'set age 13\nif {$age >= 12} {\n    puts "ready"\n} else {\n    puts "wait"\n}'],
    ['dictionary', 'Look up a dictionary value', 'Einen Wörterbuchwert nachschlagen', 'set planets [dict create earth 1 mars 2]\nputs [dict get $planets mars]'],
    ['procedure', 'Define a doubling procedure', 'Eine Prozedur zum Verdoppeln definieren', 'proc double {n} {return [expr {$n * 2}]}\nputs [double 9]'],
    ['format', 'Format a measurement', 'Einen Messwert formatieren', 'set reading 7.236\nputs [format "Reading = %.2f V" $reading]'],
    ['accumulate', 'Sum values in a list', 'Die Werte einer Liste addieren', 'set total 0\nforeach sample {4 8 15 16 23 42} {\n    incr total $sample\n}\nputs $total']
].map(example('tcl', 'i8086', 'simulator', ['jim-tcl-dos', 'jim-tcl-riscv'], ['i8086', 'riscv32']));

const forth = [
    ['over', 'Copy the second stack value', 'Den zweiten Stapelwert kopieren', '2 4 over + + . cr'],
    ['drop', 'Discard a stack value', 'Einen Stapelwert verwerfen', '11 20 drop . cr'],
    ['remainder', 'Calculate an integer remainder', 'Einen ganzzahligen Rest berechnen', '29 5 % . cr'],
    ['compare', 'Compare two stack values', 'Zwei Stapelwerte vergleichen', '9 3 > 1 & . cr'],
    ['rotate', 'Rotate three stack values', 'Drei Stapelwerte rotieren', '4 5 6 rot . . . cr'],
    ['bit-mask', 'Select bits with AND', 'Bits mit UND auswählen', '13 7 & . cr'],
    ['bit-union', 'Combine bits with OR', 'Bits mit ODER verbinden', '8 3 | . cr'],
    ['message', 'Say hello', 'Hallo sagen', '." Hello from Forth" cr'],
    ['add', 'Add two stack values', 'Zwei Stapelwerte addieren', '7 8 + . cr'],
    ['duplicate', 'Square a stack value', 'Einen Stapelwert quadrieren', '9 dup * . cr'],
    ['swap', 'Swap two stack values', 'Zwei Stapelwerte tauschen', '3 9 swap - . cr'],
    ['word', 'Define a new word', 'Ein neues Wort definieren', ': cube dup dup * * ;\n4 cube . cr'],
    ['branch', 'Branch inside a word', 'In einem Wort verzweigen', ': limit dup 10 > if drop 10 fi ;\n12 limit . cr\n6 limit . cr'],
    ['count', 'Count with do and loop', 'Mit do und loop zählen', ': count 5 1 do i . loop cr ;\ncount'],
    ['countdown', 'Repeat until a condition holds', 'Bis zu einer Bedingung wiederholen', ': down begin dup . 1- dup 0 = until drop cr ;\n4 down'],
    ['variable', 'Store and fetch a variable', 'Eine Variable speichern und lesen', 'var score\n17 score !\nscore @ 5 + score !\nscore @ . cr'],
    ['emit', 'Emit characters', 'Zeichen ausgeben', '66 emit 87 emit 33 emit cr']
].map(row => ['over', 'rotate', 'word', 'branch', 'count', 'countdown', 'variable'].includes(row[0]) ?
    example('forth', 'i8086', 'simulator', ['zforth-dos'])(row) :
    example('forth', 'i8086', 'simulator', ['zforth-dos', 'zforth-riscv'], ['i8086', 'riscv32'])(row));

const forthPins = [
    ['gpio-pulse', 'Toggle a GPIO LED', 'Eine GPIO-LED umschalten', '0 1 pin!\n0 0 pin!\n0 1 pin!'],
    ['gpio-pair', 'Turn on two GPIO LEDs', 'Zwei GPIO-LEDs einschalten', '0 1 pin!\n1 1 pin!'],
    ['gpio-pattern', 'Write alternating GPIO outputs', 'Abwechselnde GPIO-Ausgänge setzen',
        ': stripes 8 0 do i i 2 % pin! loop ;\nstripes']
].map(example('forth', 'i8086', 'circuit', ['zforth-dos']));

const sql = [
    ['expression', 'Calculate in a query', 'In einer Abfrage rechnen', 'SELECT 6 * 7 AS answer;'],
    ['strings', 'Combine text values', 'Texte verbinden', "SELECT 'sensor' || '-' || 'A' AS label;"],
    ['values', 'Make a tiny table', 'Eine kleine Tabelle erstellen', "VALUES ('red', 1), ('green', 2), ('blue', 3);"],
    ['where', 'Filter measurements', 'Messwerte filtern', 'WITH samples(value) AS (VALUES (7), (12), (19))\nSELECT value FROM samples WHERE value >= 10;'],
    ['order', 'Find the two biggest values', 'Die zwei größten Werte finden', 'WITH readings(value) AS (VALUES (21), (3), (16), (7))\nSELECT value FROM readings ORDER BY value DESC LIMIT 2;'],
    ['average', 'Summarize readings', 'Messwerte zusammenfassen', 'WITH sample(value) AS (VALUES (8), (12), (16))\nSELECT count(*) AS readings, avg(value) AS average FROM sample;'],
    ['group', 'Total readings by sensor', 'Messwerte nach Sensor summieren', "WITH readings(sensor,value) AS (VALUES ('A',4), ('B',7), ('A',8))\nSELECT sensor, sum(value) AS total FROM readings GROUP BY sensor ORDER BY sensor;"],
    ['join', 'Join codes to labels', 'Codes und Namen verknüpfen', "WITH labels(id,name) AS (VALUES (1,'light'), (2,'heat')),\n     readings(id,value) AS (VALUES (2,19), (1,24))\nSELECT name, value FROM labels JOIN readings USING (id) ORDER BY name;"],
    ['case', 'Categorize readings', 'Messwerte einordnen', "WITH samples(value) AS (VALUES (4), (11))\nSELECT value, CASE WHEN value >= 10 THEN 'high' ELSE 'low' END AS band\nFROM samples;"],
    ['recursive', 'Generate a number sequence', 'Eine Zahlenfolge erzeugen', 'WITH RECURSIVE count(n) AS (\n    VALUES (1) UNION ALL SELECT n + 1 FROM count WHERE n < 5\n)\nSELECT n, n * n AS square FROM count;']
].map(example('sql', 'i80386', 'simulator', ['sqlite-dos']));

const logo = [
    ['line', 'Draw your first line', 'Die erste Linie zeichnen', 'cs\nfd 75\nht'],
    ['square', 'Draw a square', 'Ein Quadrat zeichnen', 'cs\nrepeat 4 [fd 65 rt 90]\nht'],
    ['triangle', 'Draw a triangle', 'Ein Dreieck zeichnen', 'cs\nrepeat 3 [fd 80 rt 120]\nht'],
    ['star', 'Draw a five-point star', 'Einen fünfzackigen Stern zeichnen', 'cs\nrepeat 5 [fd 100 rt 144]\nht'],
    ['gap', 'Lift the pen to leave a gap', 'Den Stift für eine Lücke anheben', 'cs\nfd 30\npu fd 25 pd\nfd 30\nht'],
    ['circle', 'Approximate a circle with short steps', 'Mit kurzen Schritten einen Kreis annähern', 'cs\nrepeat 36 [fd 8 rt 10]\nht'],
    ['flower', 'Rotate a square to draw a flower', 'Mit gedrehten Quadraten eine Blume zeichnen', 'cs\nrepeat 8 [repeat 4 [fd 42 rt 90] rt 45]\nht'],
    ['spiral', 'Make a growing spiral', 'Eine wachsende Spirale zeichnen', 'cs\nmake "side 5\nrepeat 19 [fd :side rt 90 make "side :side + 5]\nht'],
    ['procedure', 'Reuse a rectangle procedure', 'Eine Rechteckprozedur wiederverwenden', 'to box :width :height\n  repeat 2 [fd :height rt 90 fd :width rt 90]\nend\ncs\nbox 35 65\nrt 90\nbox 30 75\nht'],
    ['polygon', 'Draw polygons with one procedure', 'Vielecke mit einer Prozedur zeichnen', 'to polygon :sides :length\n  repeat :sides [fd :length rt 360 / :sides]\nend\ncs\npolygon 6 35\npu rt 90 fd 70 lt 90 pd\npolygon 8 25\nht']
].map(example('logo', 'i8086', 'simulator', ['berkeley-logo-dos']));

const portRecipes = [
    ['add', 'Add two values', 'Zwei Werte addieren', 'lda #3\n    clc\n    adc #4', 'ld a, #3\n    add a, #4', 7],
    ['subtract', 'Subtract two values', 'Zwei Werte subtrahieren', 'lda #9\n    sec\n    sbc #3', 'ld a, #9\n    sub #3', 6],
    ['mask', 'Mask the low four bits', 'Die unteren vier Bits maskieren',
        'lda #115\n    and #15', 'ld a, #115\n    and #15', 3],
    ['shift', 'Double with a left shift', 'Mit einer Linksverschiebung verdoppeln', 'lda #4\n    asl a', 'ld a, #4\n    add a, a', 8],
    ['toggle', 'Flip alternate bits', 'Jedes zweite Bit umkehren', 'lda #240\n    eor #85', 'ld a, #240\n    xor #85', 165],
    ['carry', 'Observe a carry', 'Einen Übertrag beobachten',
        'lda #255\n    clc\n    adc #1\n    adc #0', 'ld a, #255\n    add a, #1\n    adc a, #0', 1],
    ['loop', 'Add repeatedly in a loop', 'In einer Schleife wiederholt addieren',
        'lda #0\n    ldx #3\n    clc\nadd_more:\n    adc #2\n    dex\n    bne add_more',
        'ld a, #0\n    ld b, #3\nadd_more:\n    add a, #2\n    djnz add_more', 6],
    ['branch', 'Branch on an equal value', 'Bei einem gleichen Wert verzweigen',
        'lda #2\n    cmp #2\n    beq equal\n    lda #0\n    jmp output\nequal:\n    lda #5',
        'ld a, #2\n    cp #2\n    jr z, equal\n    xor a\n    jr output\nequal:\n    ld a, #5', 5],
    ['memory', 'Save and reload a byte', 'Ein Byte speichern und erneut laden',
        'lda #6\n    sta $0200\n    lda #0\n    lda $0200',
        'ld a, #6\n    ld (0x8000), a\n    xor a\n    ld a, (0x8000)', 6],
    ['subroutine', 'Call a doubling subroutine', 'Ein Unterprogramm zum Verdoppeln aufrufen',
        'lda #9\n    jsr double\n    jmp output\ndouble:\n    asl a\n    rts',
        'ld a, #9\n    call double\n    jr output\ndouble:\n    add a, a\n    ret', 18],
    ['bit-count', 'Count set bits in a byte', 'Gesetzte Bits in einem Byte zählen',
        'lda #$91\n    ldx #8\n    ldy #0\nnext_bit:\n    lsr a\n    bcc skip_bit\n    iny\nskip_bit:\n    dex\n    bne next_bit\n    tya',
        'ld a, #0x91\n    ld b, #8\n    ld c, #0\nnext_bit:\n    srl a\n    jr nc, skip_bit\n    inc c\nskip_bit:\n    djnz next_bit\n    ld a, c', 3]
];

const portExamples = portRecipes.flatMap(([id, en, de, m6502, z80, value]) => [
    {...example('asm', 'eater6502', 'circuit', ['asm-eater6502'])([`eater6502-${id}`, en, de, `
; Watch the resulting byte (${value}) on the 65C22 VIA's port B.
PORTB = $6000
DDRB  = $6002
    .segment "CODE"
reset:
    lda #$ff
    sta DDRB
    ${m6502}
output:
    sta PORTB
idle:
    jmp idle
    .segment "VECTORS"
    .word reset, reset, reset`]), circuitId: 'eater6502-blink', confirmReplace: true},
    example('asm', 'z80', 'simulator', ['asm-z80'])([`z80-${id}`, en, de, `
; Print the resulting byte (${value}) as two hexadecimal digits.
    .area CODE (ABS)
    .org 0x0000
    ld sp, #0xff00
    ${z80}
output:
    ld b, a
    rrca
    rrca
    rrca
    rrca
    call digit
    ld a, b
    call digit
    ld a, #10
    call putchar
    halt
digit:
    and #15
    cp #10
    jr c, decimal
    add a, #7
decimal:
    add a, #48
putchar:
    ld c, a
tx_ready:
    in a, (0x80)
    and #2
    jr z, tx_ready
    ld a, c
    out (0x81), a
    ret`])
]);

const riscvRecipes = [
    ['add', 'Add register values', 'Registerwerte addieren', 'li t0, 2\n    li t1, 5\n    add t0, t0, t1', 7],
    ['subtract', 'Subtract register values', 'Registerwerte subtrahieren', 'li t0, 9\n    li t1, 3\n    sub t0, t0, t1', 6],
    ['shift', 'Double with a left shift', 'Mit einer Linksverschiebung verdoppeln', 'li t0, 4\n    slli t0, t0, 1', 8],
    ['mask', 'Mask low bits', 'Untere Bits maskieren', 'li t0, 19\n    andi t0, t0, 7', 3],
    ['remainder', 'Find a remainder', 'Einen Rest berechnen', 'li t0, 29\n    li t1, 5\n    rem t0, t0, t1', 4],
    ['branch', 'Branch on an equal value', 'Bei einem gleichen Wert verzweigen',
        'li t0, 2\n    li t1, 2\n    beq t0, t1, equal\n    li t0, 0\n    j output\nequal:\n    li t0, 5', 5],
    ['memory', 'Store and reload a byte', 'Ein Byte speichern und neu laden',
        'la t1, scratch\n    li t0, 9\n    sb t0, 0(t1)\n    li t0, 0\n    lbu t0, 0(t1)', 9],
    ['xor', 'Find the bits that differ', 'Unterschiedliche Bits finden',
        'li t0, 3\n    li t1, 5\n    xor t0, t0, t1', 6],
    ['countdown-sum', 'Sum a descending sequence', 'Eine absteigende Zahlenfolge addieren',
        'li t0, 0\n    li t1, 3\nadd_next:\n    add t0, t0, t1\n    addi t1, t1, -1\n    bnez t1, add_next', 6]
];

const riscv = riscvRecipes.map(([id, en, de, instructions, value]) =>
    example('asm', 'riscv32', 'simulator', ['asm-riscv32'])([`riscv32-${id}`, en, de, `
# The result is a single digit (${value}). Add ASCII '0' and print it.
    .globl _start
_start:
    ${instructions}
output:
    la a1, result
    addi t0, t0, 48
    sb t0, 0(a1)
    li a7, 64
    li a0, 1
    li a2, 2
    ecall
    li a7, 93
    li a0, 0
    ecall
    .data
result:
    .string "0\\n"
scratch:
    .zero 1`]));

const armRecipes = [
    ['add', 'Add two values', 'Zwei Werte addieren', 'movs r0, #3\n    adds r0, #4', 7],
    ['subtract', 'Subtract two values', 'Zwei Werte subtrahieren', 'movs r0, #9\n    subs r0, #3', 6],
    ['multiply', 'Multiply register values', 'Registerwerte multiplizieren',
        'movs r0, #3\n    movs r1, #4\n    muls r0, r1, r0', 12],
    ['shift', 'Double with a left shift', 'Mit einer Linksverschiebung verdoppeln',
        'movs r0, #11\n    lsls r0, r0, #1', 22],
    ['mask', 'Mask the low four bits', 'Die unteren vier Bits maskieren',
        'movs r0, #113\n    movs r1, #15\n    ands r0, r1', 1],
    ['bit-toggle', 'Flip alternate bits', 'Jedes zweite Bit umkehren',
        'movs r0, #240\n    movs r1, #85\n    eors r0, r1', 165],
    ['branch', 'Branch on an equal value', 'Bei einem gleichen Wert verzweigen',
        'movs r1, #3\n    cmp r1, #3\n    beq equal\n    movs r0, #0\n    b store\nequal:\n    movs r0, #5', 5],
    ['loop', 'Add repeatedly in a loop', 'In einer Schleife wiederholt addieren',
        'movs r0, #0\n    movs r1, #3\nadd_more:\n    adds r0, #2\n    subs r1, #1\n    bne add_more', 6],
    ['memory', 'Save and reload a byte', 'Ein Byte speichern und erneut laden',
        'ldr r2, =0x20000084\n    movs r0, #6\n    strb r0, [r2]\n    movs r0, #0\n    ldrb r0, [r2]', 6],
    ['compare', 'Choose the larger value', 'Den größeren Wert wählen',
        'movs r0, #10\n    movs r1, #7\n    cmp r0, r1\n    bhi larger\n    movs r0, r1\nlarger:', 10],
    ['signed-byte', 'Sign extend a byte', 'Ein Byte mit Vorzeichen erweitern',
        'ldr r2, =0x20000084\n    movs r1, #0\n    movs r0, #253\n    strb r0, [r2]\n    ldrsb r0, [r2, r1]', -3],
    ['subroutine', 'Return a result from a subroutine', 'Ein Ergebnis aus einem Unterprogramm zurückgeben',
        'movs r0, #21\n    bl twice\n    b store\ntwice:\n    lsls r0, r0, #1\n    bx lr', 42]
];

const armTargets = [
    {machine: 'pico', cpu: 'cortex-m0plus', entry: 'main', routes: ['asm-rp2040']},
    {machine: 'stm32f030', cpu: 'cortex-m0', entry: 'reset', stack: '0x20001000',
        machines: ['stm32f030', 'stm32g030'], routes: ['asm-stm32f030', 'asm-stm32g030']}
];

const armExamples = armTargets.flatMap(({machine, machines, cpu, entry, stack, routes}) =>
    armRecipes.map(([id, en, de, instructions, value]) =>
        example('asm', machine, 'simulator', routes, machines)([`${machine}-${id}`, en, de, `
@ The result (${value}) is stored as a word at address 0x20000080.
@ Inspect this SRAM address in the debugger after running.
    .syntax unified
    .cpu ${cpu}
    .thumb${stack ? `
    .section .vectors, "a"
    .word ${stack}
    .word reset + 1` : ''}
    .text
    .global ${entry}
    .thumb_func
${entry}:
    ${instructions}
store:
    ldr r2, =0x20000080
    str r0, [r2]
idle:
    b idle`])));

const stcMachines = ['stc12c5a60s2', 'stc12c5a16s2', 'stc89c52rc', 'stc15f2k60s2', 'stc15w408as', 'stc89c52'];

const stcRecipes = [
    ['carry', 'Inspect the carry bit on P1.0', 'Den Übertrag an P1.0 beobachten',
        `; Adding to 255 sets the carry bit. An active-low LED on P1.0 lights
; when carry is set, after complementing it for the LED's polarity.`, `
    mov a, #255
    add a, #1
    cpl c
    mov P1.0, c`],
    ['bit-count', 'Count set bits with rotate through carry', 'Gesetzte Bits durch den Übertrag zählen',
        '; Rotate each original bit of 0x91 into carry. P1 receives the count (3).', `
    mov a, #0x91
    mov r7, #8
    mov r6, #0
next_bit:
    rrc a
    jnc skip_bit
    inc r6
skip_bit:
    djnz r7, next_bit
    mov P1, r6`],
    ['lookup', 'Look up a value in program memory', 'Einen Wert im Programmspeicher nachschlagen',
        '; Read element 2 of a byte table with MOVC. P1 receives 7.', `
    mov dptr, #table
    mov a, #2
    movc a, @a+dptr
    mov P1, a`, `
table:
    .db 2, 4, 7, 11`]
];

const stc = stcRecipes.map(([id, en, de, note, instructions, data = '']) =>
    example('asm', 'stc12c5a60s2', 'simulator', stcMachines.map(machine => `asm-${machine}`), stcMachines)([
        `stc12c5a60s2-${id}`, en, de, `${note}
    .area CODE (ABS)
    .org 0x0000${instructions}
idle:
    sjmp idle${data}`
    ]));

const asm = ALL_ASM_EXAMPLES.map(({id, label, labelDe, source, target}) => example(
    'asm', target,
    id === 'blink' && target !== 'i8086' && target !== 'riscv32' ? 'circuit' : 'simulator',
    [`asm-${target}`],
    target === 'stc12c5a60s2' ? stcMachines : [target]
)([`${target}-${id}`, label, labelDe, source]));

export const cowgolLessons = [
    ['message', 'Say hello', 'Hallo sagen', 'bw_print_text("Hello from Cowgol");'],
    ['sum', 'Add two integers', 'Zwei ganze Zahlen addieren', 'bw_print_number(15 + 27);'],
    ['counter', 'Change a variable', 'Eine Variable ändern', 'var count: int32 := 5;\ncount := count + 3;\nbw_print_number(count);'],
    ['difference', 'Find a difference', 'Eine Differenz berechnen', 'bw_print_number(23 - 5);'],
    ['multiply', 'Combine arithmetic operations', 'Rechenoperationen kombinieren', 'bw_print_number((3 + 5) * 2);'],
    ['negative', 'Print a negative result', 'Ein negatives Ergebnis ausgeben', 'bw_print_number(4 - 19);'],
    ['branch', 'Choose a response', 'Eine Antwort auswählen', 'var volts: int32 := 3;\nif volts < 5 then\n    bw_print_text("below limit");\nelse\n    bw_print_text("above limit");\nend if;'],
    ['loop', 'Count down with while', 'Mit while herunterzählen', 'var count: int32 := 3;\nwhile count > 0 loop\n    bw_print_number(count);\n    count := count - 1;\nend loop;'],
    ['accumulate', 'Accumulate a total', 'Eine Summe berechnen', 'var next: int32 := 1;\nvar total: int32 := 0;\nwhile next < 6 loop\n    total := total + next;\n    next := next + 1;\nend loop;\nbw_print_number(total);'],
    ['use-two-values', 'Exchange two values', 'Zwei Werte austauschen', 'var first: int32 := 6;\nvar second: int32 := 9;\nvar saved: int32 := first;\nfirst := second;\nsecond := saved;\nbw_print_number(first);\nbw_print_number(second);']
];
const cowgolMachines = Object.keys(COWGOL_MACHINES);
const cowgolTargets = [
    ...COWGOL_IN_APP_TARGETS.map(target => [null, target]),
    ...cowgolMachines.flatMap(machine => COWGOL_MACHINES[machine].targets.map(target => [machine, target]))
];
const cowgol = cowgolTargets.flatMap(([machine, compilerTarget]) => {
    const additional = compilerTarget.endsWith('-cpm') ? cowgolCpmLessons :
        COWGOL_COMPILE_TARGETS[compilerTarget].format === 'hex' ? [...cowgolCpmLessons, ...cowgolAvrBoardLessons] :
            cowgolHostedLessons;
    const lessons = [...cowgolLessons, ...additional];
    return lessons.map(([id, en, de, body]) => {
        const source = `include "cowgol.coh";\ninclude "brickwright.coh";\n\n${body.trim()}`;
        const prefix = machine ? `${machine}-` : '';
        const suffix = compilerTarget === 'i8080-cpm' ? '-8080' : '';
        return {
            ...example('cowgol', machine, machine ? 'simulator' : 'stage', [compilerTarget])([
                `${prefix}${id}${suffix}`, en, de, source
            ]),
            compilerTarget, runProfile: cowgolRunProfileFor(machine, compilerTarget)
        };
    });
});

const cowgolApplications = Object.entries(cowgolApplicationLessons).flatMap(([compilerTarget, lessons]) => {
    const headers = compilerTarget === 'wasm32-brickwright' ?
        'include "cowgol.coh";\ninclude "brickwright.coh";' : 'include "cowgol.coh";';
    return lessons.map(([id, en, de, body]) => ({
        ...example('cowgol', null, 'stage', [compilerTarget])([id, en, de, headers + '\n\n' + body.trim()]),
        compilerTarget, runProfile: cowgolRunProfileFor(null, compilerTarget)
    }));
});

export default [...asm, ...portExamples, ...riscv, ...armExamples, ...stc, ...fe, ...tcl, ...forth, ...forthPins, ...cowgol, ...cowgolApplications, ...sql, ...logo];
