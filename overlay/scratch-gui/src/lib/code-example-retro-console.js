// SPDX-License-Identifier: BSD-3-Clause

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
    ['closure', 'Remember a function argument', 'Ein Funktionsargument speichern', '(= make-adder (fn (x) (fn (y) (+ x y))))\n(= add-five (make-adder 5))\n(print (add-five 12))'],
    ['sum-squares', 'Sum three squares with a helper', 'Drei Quadrate mit einer Hilfsfunktion addieren', '(= square (fn (n) (* n n)))\n(print (+ (+ (square 2) (square 3)) (square 4)))'],
    ['temperature-convert', 'Convert Celsius to Fahrenheit', 'Celsius in Fahrenheit umrechnen', '(= celsius 20)\n(print (+ (/ (* celsius 9) 5) 32))']
];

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
    ['accumulate', 'Sum values in a list', 'Die Werte einer Liste addieren', 'set total 0\nforeach sample {4 8 15 16 23 42} {\n    incr total $sample\n}\nputs $total'],
    ['sort', 'Sort measurements numerically', 'Messwerte numerisch sortieren', 'set readings {19 3 12 7}\nputs [join [lsort -integer $readings] {, }]'],
    ['split', 'Extract a field from a sensor record', 'Ein Feld aus einem Sensordatensatz lesen', 'set fields [split {sensor-A,23,ok} ,]\nputs [lindex $fields 1]']
];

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
    ['emit', 'Emit characters', 'Zeichen ausgeben', '66 emit 87 emit 33 emit cr'],
    ['signed-sum', 'Add a signed correction', 'Eine vorzeichenbehaftete Korrektur addieren', '27 -4 + . cr'],
    ['multiply-accumulate', 'Multiply then add a correction', 'Multiplizieren und eine Korrektur addieren', '5 6 * 2 + . cr']
];

const dosOnly = new Set(['over', 'rotate', 'word', 'branch', 'count', 'countdown', 'variable']);
const portableForth = forth.filter(([id]) => !dosOnly.has(id));
const authored = (language, machine, route, suffix = '') => ([id, en, de, source]) => ({
    id: `${language}-${id}${suffix}`, title: {en, de}, language, machine,
    source: source.trim() + '\n', routes: [route], kind: machine ? 'simulator' : 'stage'
});
const shared = (language, route, lessons) => lessons.map(([id, en, de, source]) => ({
    ...authored(language, 'i8086', `${route}-dos`)([id, en, de, source]),
    machines: ['i8086', 'riscv32'], routes: [`${route}-dos`, `${route}-riscv`]
}));

export const retroConsoleExamples = [
    ...shared('fe', 'fe', fe),
    ...shared('tcl', 'jim-tcl', tcl),
    ...shared('forth', 'zforth', portableForth),
    ...forth.filter(([id]) => dosOnly.has(id)).map(authored('forth', 'i8086', 'zforth-dos')),
    ...fe.map(authored('fe', null, 'fe-dos', '-stage')),
    ...tcl.map(authored('tcl', null, 'jim-tcl-dos', '-stage')),
    ...portableForth.map(authored('forth', null, 'zforth-dos', '-stage')),
    ...portableForth.map(authored('forth', 'z80', 'forth-cpm', '-cpm'))
];
