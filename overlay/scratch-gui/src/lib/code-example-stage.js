// SPDX-License-Identifier: BSD-3-Clause

import {buttonLed, dcMotor, dcMotorPwm} from './code-example-crisplib-gpio.js';
import {circuitBudgetSource, circuitStopChecks, crispBasicBenchSource, emCircuitBenchSource, peripheralFixtures} from './code-example-crisplib-bench.js';
import {crispLibCircuitAvailability} from './code-example-crisplib-board.js';
import {CRISPBASIC_CIRCUIT_PROFILE, CRISPBASIC_SDL_ARCADE_ROUTE} from './bw-matrix/code-languages.js';
import starterLessons from './code-example-electron.js';
import basicArcadeLessons from './code-example-crispbasic-arcade.js';
import basic6502Lessons, {electronLessons, w65c02Lessons, z80Lessons} from './code-example-basic-6502.js';
import {basicCompactLessons, basicEmLessons, basicSdlLessons, extraBasicConsoleLessons} from './code-example-crispbasic.js';
import {CRISPBASIC_CPM_PROFILE, crispBasicConsoleTargets, crispBasicConsoleLabel, crispBasicConsoleRoute} from './crispbasic-compiler.js';
import {MICROBIT_BASIC_SOURCE_PROFILE} from './bw-debug/microbit-basic-firmware.js';
import {BASIC_LLVM_PROFILE, llvmBasicAvailable} from './llvm-wasm/llvm-basic.js';
import {LLVM_PROFILES} from './llvm-wasm/llvm-route.js';

const lessons = [
    {
        id: 'greeting', title: {en: 'A first message', de: 'Eine erste Nachricht'},
        python: 'print("Hello, Brickwright!")',
        javascript: 'console.log("Hello, Brickwright!");',
        basic: 'PRINT "HELLO, BRICKWRIGHT!"',
        basic8086: '10 PRINT 101\n20 END',
        c: 'bw_print("Hello, Brickwright!");',
        pseudocode: 'say "Hello, Brickwright!" for 2 seconds',
        dos: 'print "Hello, Brickwright!"'
    },
    {
        id: 'rectangle-area', title: {en: 'Area of a rectangle', de: 'Fläche eines Rechtecks'},
        python: 'width = 6\nheight = 7\nprint(width * height)',
        javascript: 'const width = 6;\nconst height = 7;\nconsole.log(width * height);',
        basic: 'W = 6\nH = 7\nPRINT W * H',
        c: 'int width = 6, height = 7;\nbw_print_num(width * height);',
        pseudocode: 'say (6 * 7) for 2 seconds',
        dos: 'print (6 * 7)'
    },
    {
        id: 'count-up', title: {en: 'Count from one to five', de: 'Von eins bis fünf zählen'},
        python: 'for number in range(1, 6):\n    print(number)',
        javascript: 'for (let number = 1; number <= 5; number++) {\n    console.log(number);\n}',
        basic: 'FOR I = 1 TO 5\nPRINT I\nNEXT I',
        c: 'int number;\nfor (number = 1; number <= 5; number++) {\n    bw_print_num(number);\n}',
        pseudocode: 'set count to 1\nREPEAT 5:\n  say count for 0.4 seconds\n  change count by 1',
        dos: 'set count to 1\nREPEAT 5:\n  print count\n  change count by 1'
    },
    {
        id: 'count-down', title: {en: 'A countdown', de: 'Ein Countdown'},
        python: 'count = 5\nwhile count > 0:\n    print(count)\n    count -= 1\nprint("Go!")',
        javascript: 'let count = 5;\nwhile (count > 0) {\n    console.log(count);\n    count--;\n}\nconsole.log("Go!");',
        basic: 'FOR I = 1 TO 5\nPRINT 6 - I\nNEXT I\nPRINT "GO!"',
        basic8086: '10 FOR I = 1 TO 5\n20 PRINT 6 - I\n30 NEXT I\n40 PRINT 109\n50 END',
        c: 'int count = 5;\nwhile (count > 0) {\n    bw_print_num(count);\n    count--;\n}\nbw_print("Go!");',
        pseudocode: 'set count to 5\nREPEAT 5:\n  say count for 0.4 seconds\n  change count by -1\nsay "Go!" for 2 seconds',
        dos: 'set count to 5\nREPEAT 5:\n  print count\n  change count by -1\nprint "Go!"'
    },
    {
        id: 'choose-message', title: {en: 'Choose a message', de: 'Eine Nachricht auswählen'},
        python: 'score = 7\nif score >= 5:\n    print("Level complete")\nelse:\n    print("Try again")',
        javascript: 'const score = 7;\nif (score >= 5) {\n    console.log("Level complete");\n} else {\n    console.log("Try again");\n}',
        basic: 'S = 7\nIF S < 5 THEN PRINT "TRY AGAIN"\nIF S > 4 THEN PRINT "LEVEL COMPLETE"',
        basic8086: '10 S = 7\n20 IF S < 5 THEN 50\n30 PRINT 111\n40 GOTO 60\n50 PRINT 112\n60 END',
        basicNumbered: '10 S = 7\n20 IF S < 5 THEN 50\n30 PRINT "LEVEL COMPLETE"\n40 GOTO 60\n50 PRINT "TRY AGAIN"\n60 END',
        c: 'int score = 7;\nif (score >= 5) {\n    bw_print("Level complete");\n} else {\n    bw_print("Try again");\n}',
        pseudocode: 'set score to 7\nIF score > 4 THEN:\n  say "Level complete" for 2 seconds\nELSE:\n  say "Try again" for 2 seconds',
        dos: 'set score to 7\nIF score > 4 THEN:\n  print "Level complete"\nELSE:\n  print "Try again"'
    },
    {
        id: 'sum', title: {en: 'Add the first five numbers', de: 'Die ersten fünf Zahlen addieren'},
        python: 'total = 0\nfor number in range(1, 6):\n    total += number\nprint(total)',
        javascript: 'let total = 0;\nfor (let number = 1; number <= 5; number++) {\n    total += number;\n}\nconsole.log(total);',
        basic: 'S = 0\nFOR I = 1 TO 5\nS = S + I\nNEXT I\nPRINT S',
        c: 'int number, total = 0;\nfor (number = 1; number <= 5; number++) {\n    total += number;\n}\nbw_print_num(total);',
        pseudocode: 'set total to 0\nset count to 1\nREPEAT 5:\n  change total by count\n  change count by 1\nsay total for 2 seconds',
        dos: 'set total to 0\nset count to 1\nREPEAT 5:\n  change total by count\n  change count by 1\nprint total'
    },
    {
        id: 'squares', title: {en: 'A table of squares', de: 'Eine Tabelle mit Quadratzahlen'},
        python: 'for number in range(1, 6):\n    print(number * number)',
        javascript: 'for (let number = 1; number <= 5; number++) {\n    console.log(number * number);\n}',
        basic: 'FOR I = 1 TO 5\nPRINT I * I\nNEXT I',
        c: 'int number;\nfor (number = 1; number <= 5; number++) {\n    bw_print_num(number * number);\n}',
        dos: 'set count to 1\nREPEAT 5:\n  print (count * count)\n  change count by 1'
    },
    {
        id: 'coordinates', title: {en: 'Pairs of coordinates', de: 'Koordinatenpaare'},
        python: 'for x in range(1, 3):\n    for y in range(1, 4):\n        print(10 * x + y)',
        javascript: 'for (let x = 1; x <= 2; x++) {\n    for (let y = 1; y <= 3; y++) {\n        console.log(10 * x + y);\n    }\n}',
        basic: 'FOR X = 1 TO 2\nFOR Y = 1 TO 3\nPRINT 10 * X + Y\nNEXT Y\nNEXT X',
        c: 'int x, y;\nfor (x = 1; x <= 2; x++) {\n    for (y = 1; y <= 3; y++) {\n        bw_print_num(10 * x + y);\n    }\n}',
        dos: 'set row to 1\nREPEAT 2:\n  set column to 1\n  REPEAT 3:\n    print ((row * 10) + column)\n    change column by 1\n  change row by 1'
    },
    {
        id: 'powers-of-two', title: {en: 'Double a number repeatedly', de: 'Eine Zahl mehrfach verdoppeln'},
        python: 'value = 1\nfor step in range(6):\n    print(value)\n    value *= 2',
        javascript: 'let value = 1;\nfor (let step = 0; step < 6; step++) {\n    console.log(value);\n    value *= 2;\n}',
        basic: 'V = 1\nFOR I = 1 TO 6\nPRINT V\nV = V * 2\nNEXT I',
        c: 'int step, value = 1;\nfor (step = 0; step < 6; step++) {\n    bw_print_num(value);\n    value *= 2;\n}',
        dos: 'set value to 1\nREPEAT 6:\n  print value\n  set value to (value * 2)'
    },
    {
        id: 'swap', title: {en: 'Swap two values', de: 'Zwei Werte vertauschen'},
        python: 'left = 14\nright = 25\nspare = left\nleft = right\nright = spare\nprint(left, right)',
        javascript: 'let left = 14;\nlet right = 25;\nconst spare = left;\nleft = right;\nright = spare;\nconsole.log(left, right);',
        basic: 'A = 14\nB = 25\nT = A\nA = B\nB = T\nPRINT A; B',
        c: 'int left = 14, right = 25;\nint spare = left;\nleft = right;\nright = spare;\nbw_print_num(left);\nbw_print_num(right);',
        dos: 'set first to 14\nset second to 25\nset spare to first\nset first to second\nset second to spare\nprint first\nprint second'
    }
];

const indent = (source, spaces = 2) => source.split('\n').map(line => ' '.repeat(spaces) + line).join('\n');
// PiccoloBASIC keywords and variable names are lowercase, and its editor
// expects an unnumbered listing. Preserve the spelling of string literals.
const piccoloBasic = source => source.replace(/"[^"]*"|[A-Z]+/g, token =>
    token.startsWith('"') ? token : token.toLowerCase());
const numbered = source => source.split('\n').map((line, index) => `${(index + 1) * 10} ${line}`).join('\n');
const stageScript = body => 'WHEN flag clicked:\n' + indent(body);
const sprite = body => 'SPRITE Artist:\n' + indent(stageScript(body));
const entry = ({id, title, description, circuitId, assemblyInput}, language, source, machine = null, kind = 'stage', extra = {}) => ({
    // Keep existing Circuit lesson IDs used by saved links and test fixtures.
    id: [language, machine, extra.profile === CRISPBASIC_CIRCUIT_PROFILE ? 'crispbasic' : extra.profile, id]
        .filter(Boolean).join('-'),
    title, ...(description ? {description} : {}), ...(assemblyInput && {assemblyInput}), language, source: source + '\n', machine, kind, ...(circuitId ? {circuitId} : {}), ...extra
});

const cpcBasicLessons = [
    {id: 'hello-colour', title: {en: 'Hello in colour', de: 'Hallo in Farbe'}, source: `MODE 1
INK 0,0
INK 1,24
PAPER 0
PEN 1
CLS
LOCATE 9,10
PRINT "HELLO, CPC!"`},
    {id: 'times-table', title: {en: 'A multiplication table', de: 'Eine Einmaleins-Tabelle'}, source: `FOR n=1 TO 10
PRINT "7 x";n;"=";7*n
NEXT n`},
    {id: 'running-average', title: {en: 'Average three measurements', de: 'Drei Messwerte mitteln'}, source: `total=0
FOR n=1 TO 3
INPUT "Measurement";value
total=total+value
NEXT n
PRINT "Mean:";total/3`},
    {id: 'personal-greeting', title: {en: 'Make a name card', de: 'Ein Namensschild gestalten'}, source: `MODE 1
LINE INPUT "Your name";name$
PEN 2
PRINT STRING$(LEN(name$)+4,"*")
PRINT "* ";name$;" *"
PRINT STRING$(LEN(name$)+4,"*")`},
    {id: 'sort-temperatures', title: {en: 'Sort four temperatures', de: 'Vier Temperaturen sortieren'}, source: `DIM reading(4)
FOR i=1 TO 4
READ reading(i)
NEXT i
FOR i=1 TO 3
FOR j=i+1 TO 4
IF reading(i)<=reading(j) THEN 110
temp=reading(i)
reading(i)=reading(j)
reading(j)=temp
NEXT j
NEXT i
FOR i=1 TO 4
PRINT reading(i)
NEXT i
DATA 18,7,23,12`},
    {id: 'checksum', title: {en: 'Find the weight of an inventory', de: 'Das Gesamtgewicht eines Inventars berechnen'}, source: `sum=0
READ item$,qty,weight
WHILE qty>0
PRINT item$;":";qty*weight
sum=sum+qty*weight
READ item$,qty,weight
WEND
PRINT "Total:";sum
DATA "Nuts",6,2,"Bolts",4,5,"Washers",8,1,"",0,0`},
    {id: 'string-reverse', title: {en: 'Read a word backwards', de: 'Ein Wort rückwärts lesen'}, source: `word$="BRICK"
reversed$=""
FOR i=LEN(word$) TO 1 STEP -1
reversed$=reversed$+MID$(word$,i,1)
NEXT i
PRINT reversed$`},
    {id: 'coordinate-grid', title: {en: 'Plot a coordinate grid', de: 'Ein Koordinatengitter zeichnen'}, source: `MODE 1
FOR x=40 TO 600 STEP 40
MOVE x,40
DRAW x,360,1
NEXT x
FOR y=40 TO 360 STEP 40
MOVE 40,y
DRAW 600,y,1
NEXT y
MOVE 40,200
DRAW 600,200,2
MOVE 320,40
DRAW 320,360,2`},
    {id: 'radial-pattern', title: {en: 'Draw a wheel with spokes', de: 'Ein Rad mit Speichen zeichnen'}, source: `MODE 1
DEG
FOR angle=0 TO 345 STEP 15
x=320+150*COS(angle)
y=200+150*SIN(angle)
MOVE 320,200
DRAW x,y,2
NEXT angle`},
    {id: 'bar-chart', title: {en: 'Draw a bar chart from data', de: 'Ein Balkendiagramm aus Daten zeichnen'}, source: `MODE 1
MOVE 70,70
DRAW 560,70,1
FOR x=100 TO 460 STEP 120
READ height
FOR column=x TO x+60 STEP 2
MOVE column,72
DRAW column,72+height,2
NEXT column
NEXT x
DATA 80,150,110,220`},
    {id: 'walk-frames', title: {en: 'Animate a moving dot', de: 'Einen bewegten Punkt animieren'}, source: `MODE 1
FOR x=20 TO 620 STEP 6
CLG
PLOT x,200,2
FRAME
NEXT x
PRINT "FINISH"`},
    {id: 'pick-colour', title: {en: 'Choose a drawing colour', de: 'Eine Zeichenfarbe auswählen'}, source: `MODE 1
INPUT "Pen (1, 2 or 3)";colour
IF colour<1 OR colour>3 OR colour<>INT(colour) THEN colour=1
MOVE 160,100
DRAW 480,100,colour
DRAW 320,300,colour
DRAW 160,100,colour
PRINT "Pen:";colour`}
];

const canvas = [
    {id: 'walk', title: {en: 'Walk across the canvas', de: 'Über die Bühne laufen'},
        body: 'go to x: -100 y: 0\npoint in direction 90\nREPEAT 10:\n  move 20 steps\n  wait 0.1 seconds'},
    {id: 'square', title: {en: 'Draw a square', de: 'Ein Quadrat zeichnen'},
        body: 'clear\ngo to x: -50 y: -40\npoint in direction 90\npen down\nREPEAT 4:\n  move 100 steps\n  turn left 90 degrees\npen up'},
    {id: 'triangle', title: {en: 'Draw a triangle', de: 'Ein Dreieck zeichnen'},
        body: 'clear\ngo to x: -55 y: -40\npoint in direction 90\nset pen size to 4\npen down\nREPEAT 3:\n  move 110 steps\n  turn left 120 degrees\npen up'},
    {id: 'spiral', title: {en: 'Draw a growing spiral', de: 'Eine wachsende Spirale zeichnen'},
        body: 'clear\ngo to x: 0 y: 0\npoint in direction 90\nset distance to 10\npen down\nREPEAT 18:\n  move distance steps\n  turn right 80 degrees\n  change distance by 4\npen up'},
    {id: 'jump', title: {en: 'Jump with the space bar', de: 'Mit der Leertaste springen'},
        source: 'SPRITE Artist:\n  WHEN flag clicked:\n    go to x: 0 y: -70\n  WHEN space key pressed:\n    change y by 70\n    wait 0.25 seconds\n    change y by -70'},
    {id: 'keyboard', title: {en: 'Steer a sprite with the arrows', de: 'Eine Figur mit den Pfeiltasten steuern'},
        source: 'SPRITE Artist:\n  WHEN flag clicked:\n    go to x: 0 y: 0\n  WHEN left arrow key pressed:\n    change x by -15\n  WHEN right arrow key pressed:\n    change x by 15\n  WHEN up arrow key pressed:\n    change y by 15\n  WHEN down arrow key pressed:\n    change y by -15'}
];

const circuit = [
    {id: 'led-pulse', title: {en: 'Pulse a Circuit LED', de: 'Eine LED kurz einschalten'},
        circuitId: 'pico04-button',
        description: {en: 'Use a Pico Circuit with a resistor and LED on GP15.', de: 'Verwende eine Pico-Schaltung mit Vorwiderstand und LED an GP15.'},
        pseudocode: 'DEVICE PICO\nPIN led = GP15 OUTPUT\n\nWHEN flag clicked:\n  turn on led\n  wait 0.5 seconds\n  turn off led',
        basic: 'PROCpinMode(15,"output")\nPROCdigitalWrite(15,1)\nPROCdelay(500)\nPROCdigitalWrite(15,0)\nEND',
        python: 'from machine import Pin\nfrom time import sleep_ms\n\nled = Pin(15, Pin.OUT)\nled.value(1)\nsleep_ms(500)\nled.value(0)'},
    {id: 'button-led', title: {en: 'Read a Circuit button', de: 'Einen Taster abfragen'},
        circuitId: 'pico04-button',
        description: {en: 'Use a Pico Circuit with a pulled-down button on GP3 and an LED with a resistor on GP15.', de: 'Verwende einen Pico mit Taster und Pull-down an GP3 sowie LED und Vorwiderstand an GP15.'},
        pseudocode: 'DEVICE PICO\nPIN led = GP15 OUTPUT\nPIN button = GP3 INPUT\n\nWHEN flag clicked:\n  FOREVER:\n    IF read button = 1 THEN:\n      turn on led\n    ELSE:\n      turn off led\n    wait 0.05 seconds',
        basic: 'PROCpinMode(15,"output")\nPROCpinMode(3,"input")\nFOR I = 1 TO 100\nIF FNdigitalRead(3) = 1 THEN PROCdigitalWrite(15,1) ELSE PROCdigitalWrite(15,0)\nPROCdelay(50)\nNEXT I\nEND',
        python: 'from machine import Pin\nfrom time import sleep_ms\n\nled = Pin(15, Pin.OUT)\nbutton = Pin(3, Pin.IN, Pin.PULL_DOWN)\nfor _ in range(100):\n    led.value(button.value())\n    sleep_ms(50)'}
];

const c8086 = body => 'extern void bw_print(const char *text);\nextern void bw_print_num(int value);\n\nint main(void) {\n' +
    indent(body, 4) + '\n    return 0;\n}';
const cConsole = body => 'int main(void) {\n' +
    indent(body.replace(/bw_print_num\(([^;]+)\);/g, 'printf("%d\\n", $1);')
        .replace(/bw_print\(("[^"]+")\);/g, 'printf("%s\\n", $1);'), 4) +
    '\n    return 0;\n}';

const simulatorBasic = [
    {machine: 'z80', profile: 'bbc', engine: 'z80'},
    {machine: 'eater6502', profile: 'ms'},
    {machine: 'i8086', profile: 'i8086'},
    {machine: 'i8086', profile: 'i8086-dos'},
    {machine: 'i8086', profile: 'i8086-ubasic'},
    {machine: 'i8086', profile: 'gwbasic-dos'},
    {machine: 'pico', profile: 'pico-bbcbasic'},
    {machine: 'pico', profile: 'pico-piccolo'},
    {machine: 'pico', profile: 'pico-stefan'},
    {machine: 'pico', profile: 'pico-crispbasic'}
];

const basicSimulatorEntry = (lesson, {machine, profile, engine}) => {
    const compiled = ['i8086', 'i8086-dos'].includes(profile);
    const body = ['i8086-ubasic', 'pico-piccolo'].includes(profile) && lesson.basicWithoutStep || lesson.basic;
    const source = profile === 'pico-piccolo' ? piccoloBasic(body + '\nEND') :
        (compiled && lesson.basic8086) || lesson.basicNumbered || numbered(body + '\nEND');
    const example = compiled && lesson.id === 'greeting' ? {...lesson,
        title: {en: 'Print your first number', de: 'Eine erste Zahl ausgeben'}} : lesson;
    return entry(example, 'basic', source, machine, 'simulator', {profile, ...(engine ? {engine} : {})});
};

const crispLibLessons = [
    {id: 'gpio', title: {en: 'CrispLib button and GPIO', de: 'CrispLib-Taster und GPIO'}},
    {id: 'gpio-input', title: {en: 'CrispLib raw button input', de: 'CrispLib-Tastereingang'}},
    {id: 'gpio-output', title: {en: 'CrispLib digital LED output', de: 'CrispLib-LED-Ausgang'}},
    {id: 'pwm', title: {en: 'CrispLib LED PWM', de: 'CrispLib-LED-PWM'}},
    {id: 'motor', title: {en: 'CrispLib L293D motor', de: 'CrispLib-L293D-Motor'}},
    {id: 'pcf8574', title: {en: 'CrispLib PCF8574 expander', de: 'CrispLib-PCF8574-Porterweiterung'}},
    {id: 'hd44780', title: {en: 'CrispLib HD44780 display', de: 'CrispLib-HD44780-Anzeige'}},
    {id: 'ds3231', title: {en: 'CrispLib DS3231 real-time clock', de: 'CrispLib-DS3231-Echtzeituhr'}},
    {id: 'mcp4725', title: {en: 'CrispLib MCP4725 DAC', de: 'CrispLib-MCP4725-DAC'}},
    {id: 'at24c02', title: {en: 'CrispLib AT24C02 EEPROM', de: 'CrispLib-AT24C02-EEPROM'}},
    {id: 'max7219-chain', title: {en: 'CrispLib Two MAX7219 matrices', de: 'CrispLib Zwei MAX7219-Matrizen'}},
    {id: 'max7219', title: {en: 'CrispLib MAX7219 LED matrix', de: 'CrispLib-MAX7219-LED-Matrix'}},
    {id: 'mcp3008', title: {en: 'CrispLib MCP3008 ADC', de: 'CrispLib-MCP3008-ADC'}},
    {id: 'bh1750', title: {en: 'CrispLib BH1750 light sensor', de: 'CrispLib-BH1750-Lichtsensor'}},
    {id: 'as5600', title: {en: 'CrispLib AS5600 angle sensor', de: 'CrispLib-AS5600-Winkelsensor'}},
    {id: 'ssd1306', title: {en: 'CrispLib SSD1306 OLED', de: 'CrispLib-SSD1306-OLED'}},
    {id: 'bmp280', title: {en: 'CrispLib BMP280 pressure and temperature', de: 'CrispLib-BMP280-Druck und Temperatur'}},
    {id: 'servo', title: {en: 'CrispLib RC servo', de: 'CrispLib-RC-Servo'}},
    {id: 'tcs34725', title: {en: 'CrispLib TCS34725 color sensor', de: 'CrispLib-TCS34725-Farbsensor'}},
    {id: 'ina219', title: {en: 'CrispLib INA219 shunt and bus voltage', de: 'CrispLib-INA219-Shunt- und Busspannung'}},
    {id: 'mpu6050', title: {en: 'CrispLib MPU6050 motion sensor', de: 'CrispLib-MPU6050-Bewegungssensor'}},
    {id: 'veml7700', title: {en: 'CrispLib VEML7700 light sensor', de: 'CrispLib-VEML7700-Lichtsensor'}},
    {id: 'sgp30', title: {en: 'CrispLib SGP30 raw gas readings', de: 'CrispLib-SGP30-Gasrohwerte'}},
    {id: '74hc595', title: {en: 'CrispLib 74HC595 output shift register', de: 'CrispLib 74HC595 Ausgangsschieberegister'}},
    {id: '74hc165', title: {en: 'CrispLib 74HC165 input shift register', de: 'CrispLib 74HC165 Eingangsschieberegister'}},
    {id: 'seven-segment', title: {en: 'CrispLib seven-segment digit', de: 'CrispLib Siebensegmentziffer'}},
    {id: 'keypad-4x4', title: {en: 'CrispLib 4×4 keypad', de: 'CrispLib 4×4-Tastenfeld'}},
    {id: 'tmp36', title: {en: 'CrispLib TMP36 temperature', de: 'CrispLib TMP36-Temperatur'}}
];

const circuitLanguages = ['basic', 'ack-basic', 'logo', 'cowgol', 'pascal'];
const circuitExample = (lesson, language, bench = lesson.id, repeat = false, program) => {
    const basic = language === 'basic';
    const source = program ?? (basic ? crispBasicBenchSource(bench, false, repeat) : emCircuitBenchSource(language, bench, false, repeat));
    return entry(lesson, language, source, 'arduino-uno', 'circuit', {
        circuitPath: peripheralFixtures[bench],
        crispLibCircuit: true,
        crispLibCircuitLesson: lesson.id,
        crispLibCircuitBench: bench,
        crispLibCircuitRepeat: repeat,
        crispLibCircuitCustom: Boolean(program),
        machines: crispLibCircuitAvailability(bench).targets,
        ...(basic ? {profile: CRISPBASIC_CIRCUIT_PROFILE, connectCircuit: true} : {})
    });
};

const circuitDiagnostics = [
    ...circuitStopChecks.flatMap(([bench]) => {
        const {title} = crispLibLessons.find(lesson => lesson.id === bench);
        const lesson = {id: `${bench}-stop`,
            title: {en: `${title.en} · Stop`, de: `${title.de} · Stopp`},
            description: {en: 'Run the program, then press Stop while it is active.',
                de: 'Das Programm starten und während der Ausführung auf Stopp klicken.'}};
        return circuitLanguages.map(language => circuitExample(lesson, language, bench, true));
    }),
    ...circuitLanguages.map(language => circuitExample({id: 'i2c-recovery',
        title: {en: 'CrispLib I²C bus recovery', de: 'CrispLib-I²C-Buswiederherstellung'},
        description: {en: 'Use either switch to ground one bus line. Run the program to see the status, then release the line and run again.',
            de: 'Verbinde eine Busleitung über ihren Schalter mit Masse. Führe das Programm aus, um den Status zu sehen. Öffne den Schalter und starte erneut.'}}, language)),
    ...circuitLanguages.map(language => circuitExample({id: 'bus-held',
        title: {en: 'CrispLib I²C without pull-ups', de: 'CrispLib-I²C ohne Pull-ups'}}, language)),
    circuitExample({id: 'instruction-limit',
        title: {en: 'CrispLib ACK instruction limit', de: 'CrispLib-ACK-Instruktionslimit'},
        description: {en: 'Run in Circuit with ACK EM BASIC to see the interpreter stop an infinite loop and release the circuit.',
            de: 'Führe das Beispiel mit ACK EM BASIC in der Schaltung aus. Der Interpreter beendet die Endlosschleife und gibt die Schaltung frei.'}},
        'ack-basic', 'gpio', false, circuitBudgetSource)
];

const wasiConsole = LLVM_PROFILES['wasm32-wasi-console'];
const wasiCLessons = [
    ...lessons,
    {id: 'reading-average', title: {en: 'Average three measurements', de: 'Drei Messwerte mitteln'},
        c: 'int first = 18, second = 24, third = 30;\nbw_print_num((first + second + third) / 3);'},
    {id: 'account-balance', title: {en: 'Keep a running balance', de: 'Einen laufenden Kontostand berechnen'},
        c: 'int balance = 40;\nfor (int debit = 1; debit <= 4; debit++) {\n    balance -= debit;\n    bw_print_num(balance);\n}'}
];

export const codeExampleStage = [
    ...(llvmBasicAvailable() ? [
        ...wasiCLessons.map(lesson => entry(lesson, 'c', '#include <stdio.h>\n\n' + cConsole(lesson.c),
            null, 'stage', {id: `c-${wasiConsole.route}-${lesson.id}`, routes: [wasiConsole.route], runProfile: wasiConsole.action})),
        ...[...lessons, ...extraBasicConsoleLessons].map(lesson => entry(lesson, 'basic',
            numbered(lesson.basic + '\nEND'), null, 'stage', {profile: BASIC_LLVM_PROFILE}))
    ] : []),
    ...lessons.flatMap(lesson => [
        ...(lesson.pseudocode ? [entry(lesson, 'pseudocode', stageScript(lesson.pseudocode))] : []),
        entry(lesson, 'python', lesson.python),
        entry(lesson, 'javascript', lesson.javascript),
        entry(lesson, 'pseudocode', 'DEVICE I8086\n\n' + stageScript(lesson.dos), 'i8086', 'simulator'),
        entry(lesson, 'python', lesson.python, 'pico', 'simulator'),
        ...[null, 'z80'].map(machine => entry(lesson, 'c', '#include <stdio.h>\n\n' + cConsole(lesson.c),
            machine, machine ? 'simulator' : 'stage',
            {routes: ['ack:cpm'], runProfile: machine ? 'bw-ack-run' : 'bw-ack-in-app-cpm-run'})),
        entry(lesson, 'c', c8086(lesson.c), 'i8086', 'simulator', {runProfile: 'bw-run-c-8086'}),
        entry(lesson, 'c', cConsole(lesson.c), 'riscv32', 'simulator', {routes: ['shecc'],
            runProfile: 'bw-run-c-riscv', riscvCompiler: 'browser'})
    ]),
    ...[...lessons, ...extraBasicConsoleLessons].flatMap(lesson => [
        entry(lesson, 'basic', lesson.basic + '\nEND', null, 'stage', {profile: 'bbc', engine: 'crispbasic'}),
        ...crispBasicConsoleTargets.filter(target => crispBasicConsoleRoute(null, target)).map(target =>
            entry(lesson, 'basic', lesson.basicNumbered || numbered(lesson.basic + '\nEND'), null, 'stage',
                {profile: `crispbasic-${target}`})),
        entry(lesson, 'basic', lesson.basic + '\nEND', 'pico', 'simulator', {profile: 'bbc-c99'}),
        entry(lesson, 'basic', lesson.basic + '\nEND', 'microbit', 'circuit', {profile: MICROBIT_BASIC_SOURCE_PROFILE}),
        ...simulatorBasic.map(profile => basicSimulatorEntry(lesson, profile))
    ]),
    ...crispBasicConsoleTargets.filter(target => crispBasicConsoleRoute(null, target)).flatMap(target =>
        basicEmLessons(({pc86: 'PC/XT', msdos86: 'DOS'})[target] ?? crispBasicConsoleLabel(target))
            .map(lesson => entry(lesson, 'basic', lesson.basic + '\n', null, 'stage', {
                id: `basic-crispbasic-${target}-${lesson.id}`, profile: `crispbasic-${target}`,
                routes: [`crispbasic-${target}`]
            }))),
    ...basicCompactLessons('STC89C52RC').map(lesson => entry(lesson, 'basic', lesson.basic, 'stc89c52rc', 'simulator',
        {profile: 'bbc-c89'})),
    ...basicCompactLessons('CP/M').map(lesson => entry(lesson, 'basic', lesson.basic, 'z80', 'simulator',
        {profile: CRISPBASIC_CPM_PROFILE})),
    ...basic6502Lessons.map(lesson => entry(lesson, 'basic', lesson.source, null, 'stage', {profile: 'bbc6502'})),
    ...[...electronLessons, ...starterLessons].map(lesson => entry(lesson, 'basic', lesson.source, null, 'stage', {
        profile: 'electron6502', ...(lesson.previousSource && {previousSource: lesson.previousSource})
    })),
    ...w65c02Lessons.map(lesson => entry(lesson, 'basic', lesson.source, null, 'stage', {profile: 'bbcw65c02'})),
    ...z80Lessons.map(lesson => entry(lesson, 'basic', lesson.source, null, 'stage', {profile: 'bbcz80asm'})),
    ...basicSdlLessons.map(lesson => entry(lesson, 'basic',
        numbered(lesson.basic + '\nEND'), null, 'stage',
        {profile: 'crispbasic-sdl'})),
    entry({id: 'arcade-pixel', title: {en: 'Move a pixel with the Arcade controls', de: 'Pixel mit den Arcade-Tasten bewegen'}},
        'basic', numbered(`VDU 23,22,160;120;8,8,16,128
REM Use Run SDL in app with Arcade controls.
REM BBC graphics coordinates are twice the pixel coordinates.
X%=80:Y%=60:C%=1
REPEAT
  CLG
  GCOL 0,C%
  RECTANGLE FILL 2*X%,2*Y%,6,6
  K%=GET
  IF K%=136 THEN X%=(X%+156) MOD 160
  IF K%=137 THEN X%=(X%+4) MOD 160
  IF K%=138 THEN Y%=(Y%+116) MOD 120
  IF K%=139 THEN Y%=(Y%+4) MOD 120
  IF K%=32 THEN C%=2
  IF K%=122 OR K%=90 THEN C%=4
UNTIL FALSE`), null, 'stage', {
        profile: CRISPBASIC_SDL_ARCADE_ROUTE.editorProfile, runProfile: CRISPBASIC_SDL_ARCADE_ROUTE.runAction, requires: 'isolated-sdl'
    }),
    ...basicArcadeLessons.map(lesson => entry(lesson, 'basic',
        numbered('VDU 23,22,160;120;8,8,16,128\n' + lesson.basic), null, 'stage', {
            profile: CRISPBASIC_SDL_ARCADE_ROUTE.editorProfile, runProfile: CRISPBASIC_SDL_ARCADE_ROUTE.runAction,
            requires: 'isolated-sdl'
        })),
    entry({id: 'draw-a-box', title: {en: 'Draw a box', de: 'Ein Rechteck zeichnen'}}, 'basic',
        numbered('MODE 1\nMOVE 100,100\nDRAW 300,100,2\nDRAW 300,240\nDRAW 100,240\nDRAW 100,100\nEND'),
        'cpc6128', 'simulator', {id: 'basic-cpcbasic-draw-a-box', profile: 'cpcbasic'}),
    // CPCBasic runs on the Amstrad CPC 6128 machine, not on the Scratch stage.
    ...cpcBasicLessons.map(example => entry(example, 'basic', numbered(example.source + '\nEND'),
        'cpc6128', 'simulator', {id: `basic-cpcbasic-${example.id}`, profile: 'cpcbasic'})),
    ...canvas.map(example => entry(example, 'pseudocode', example.source || sprite(example.body))),
    ...[buttonLed, dcMotor, dcMotorPwm].map(example => entry(example, 'basic', example.source, example.machine, 'circuit',
        {profile: CRISPBASIC_CIRCUIT_PROFILE, connectCircuit: true})),
    ...crispLibLessons.flatMap(lesson => circuitLanguages.map(language =>
        circuitExample(lesson, language, lesson.id, lesson.id === 'keypad-4x4'))),
    ...circuitDiagnostics,
    ...circuit.flatMap(example => [
        entry(example, 'pseudocode', example.pseudocode, 'pico', 'circuit'),
        entry(example, 'python', example.python, 'pico', 'circuit'),
        entry(example, 'basic', example.basic, 'pico', 'circuit', {profile: CRISPBASIC_CIRCUIT_PROFILE, connectCircuit: true})
    ])
];

export default codeExampleStage;

const crispLibCircuitLanguages = {basic: 'CrispBASIC', 'ack-basic': 'ACK EM BASIC', logo: 'CrispLogo',
    cowgol: 'Cowgol', pascal: 'ACK Pascal'};

export const crispLibCircuitExamples = () => {
    const examples = new Map();
    for (const variant of codeExampleStage.filter(example => example.crispLibCircuit)) {
        const id = `crisplib-${variant.crispLibCircuitLesson}`;
        if (!examples.has(id)) examples.set(id, {
            id, title: variant.title, category: 'CrispLib', kind: 'program',
            authored: variant.machine, ...crispLibCircuitAvailability(variant.crispLibCircuitBench),
            artworkSource: variant.circuitPath.startsWith('examples/') ?
                variant.circuitPath.replace(/^examples\//, 'native-examples/') :
                `static/code-examples/${variant.circuitPath}`,
            desc: variant.description || {
                en: 'Choose a chip and language. In the Code editor, select Run in Circuit to control the circuit.',
                de: 'Wähle Chip und Sprache. Klicke im Code-Editor auf „In der Schaltung ausführen“.'
            },
            variants: []
        });
        examples.get(id).variants.push({id: variant.id, label: crispLibCircuitLanguages[variant.language],
            codeExample: variant});
    }
    return [...examples.values()];
};
