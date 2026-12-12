// SPDX-License-Identifier: BSD-3-Clause
import {basicProfileFor} from './bw-matrix/code-languages.js';

const lesson = (id, en, de, hint, tipp, source, assemblyInput) =>
    ({id, title: {en, de}, description: {en: hint, de: tipp}, source: source.trimEnd(),
        ...(assemblyInput && {assemblyInput})});

// A two-pass block also works for forward references to data and subroutines.
const routine = (body, caller, setup = '') => `DIM code% 63
${setup}FOR pass%=0 TO 2 STEP 2
P%=code%
[OPT pass%
${body}
]
NEXT
${caller}
END`;
const result = 'PRINT USR(code%) AND 255';

const basic6502Lessons = [
    lesson('multiply', 'Multiply with USR and CALL', 'Multiplizieren mit USR und CALL',
        'Set a breakpoint on line 22. Watch &201F, then change base% from 7 to 30.',
        'Setze einen Haltepunkt in Zeile 22. Beobachte &201F und ändere base% von 7 auf 30.',
        basicProfileFor(null, 'bbc6502').starter),
    lesson('parameters', 'CALL with three references', 'CALL mit drei Referenzen',
        'Watch &0700. Compare total%, scores% and label$ before and after RTS.',
        'Beobachte &0700. Vergleiche total%, scores% und label$ vor und nach RTS.',
        `DIM code% 127
DIM scores%(2)
scores%(0)=18
scores%(1)=24
total%=0
label$="Sum?"
P%=code%
[OPT 2
; Read three little-endian addresses from the CALL table.
LDA &601:STA &70
LDA &602:STA &71
LDA &604:STA &72
LDA &605:STA &73
LDA &607:STA &74
LDA &608:STA &75
; Add the low bytes of two scores. Keep the sum in the third slot and total%.

LDY #0
LDA (&72),Y
LDY #4
CLC
ADC (&72),Y
LDY #8
STA (&72),Y
LDY #0
STA (&70),Y
; Follow the string descriptor to change the last character to a colon.

LDA (&74),Y:STA &76
INY
LDA (&74),Y:STA &77
LDY #3
LDA #58
STA (&76),Y
RTS
]
CALL code%,total%,scores%(),label$
PRINT label$
PRINT total%
PRINT scores%(2)
END`),
    lesson('patch', 'Change an instruction', 'Einen Befehl ändern',
        'Break twice at &2000. Inspect the operand that BASIC replaces.',
        'Halte zweimal bei &2000 an. Prüfe den Operanden, den BASIC ersetzt.',
        routine('LDA #7\nRTS', `${result}\ncode%?1=42\n${result}`)),
    lesson('stack', 'Nested subroutines', 'Verschachtelte Unterprogramme',
        'Step through JSR. Inspect the return addresses on the stack.',
        'Gehe die JSR-Befehle einzeln durch. Prüfe die Rücksprungadressen auf dem Stack.',
        routine(`JSR double
JSR double
RTS
.double ASL A
RTS`, `A%=12\n${result}`)),
    lesson('carry', 'Add across a byte boundary', 'Über die Bytegrenze addieren',
        'Watch &203F. The high byte receives the carry from 250 + 50.',
        'Beobachte &203F. Das obere Byte erhält den Übertrag von 250 + 50.',
        routine(`LDA #250
CLC
ADC #50
STA code%+62
LDA #0
ADC #0
STA code%+63
RTS`, 'CALL code%\nPRINT code%?62+256*code%?63')),
    lesson('lookup', 'Look up a square', 'Eine Quadratzahl nachschlagen',
        'Change X% from 0 to 5 and watch indexed addressing select a byte.',
        'Variiere X% von 0 bis 5. Beobachte, wie der Index ein Byte auswählt.',
        routine(`LDA squares,X
RTS
.squares EQUB 0:EQUB 1:EQUB 4:EQUB 9:EQUB 16:EQUB 25`, `FOR X%=0 TO 5\n${result}\nNEXT`)),
    lesson('reverse', 'Reverse four letters', 'Vier Buchstaben umkehren',
        'Follow X and Y in opposite directions. A carriage return ends the string.',
        'Verfolge X und Y in entgegengesetzter Richtung. Ein Wagenrücklauf beendet die Zeichenkette.',
        routine(`LDX #3
LDY #0
.loop LDA word,X
STA code%+48,Y
INY
DEX
BPL loop
LDA #13
STA code%+48,Y
RTS
.word EQUS "POOL"`, 'CALL code%\nPRINT $(code%+48)')),
    lesson('bits', 'Count the set bits', 'Gesetzte Bits zählen',
        'LSR moves a bit into carry. Try A%=255 and A%=0.',
        'LSR schiebt ein Bit ins Übertragsflag. Probiere A%=255 und A%=0.',
        routine(`LDX #8
LDY #0
.loop LSR A
BCC skip
INY
.skip DEX
BNE loop
TYA
RTS`, `A%=&B6\n${result}`)),
    lesson('registers', 'Unpack three registers', 'Drei Register auslesen',
        'Extract A, X and Y from the packed USR result with shifts and masks.',
        'Lies A, X und Y aus dem USR-Ergebnis mit Verschiebungen und Bitmasken.',
        routine('LDA #12\nLDX #34\nLDY #56\nRTS',
            'v%=USR(code%)\nPRINT v% AND 255\nPRINT (v% >> 8) AND 255\nPRINT (v% >> 16) AND 255')),
    lesson('maximum', 'Find the largest byte', 'Das größte Byte finden',
        'Step over CMP and BCS. Which comparisons update A?',
        'Beobachte CMP und BCS. Welche Vergleiche verändern A?',
        routine(`LDA #0
LDX #4
.loop CMP numbers,X
BCS keep
LDA numbers,X
.keep DEX
BPL loop
RTS
.numbers EQUB 8:EQUB 127:EQUB 3:EQUB 195:EQUB 9`, result)),
    lesson('pointer', 'Sum bytes through a pointer', 'Bytes über einen Zeiger summieren',
        'Inspect the pointer at &70 and the table at &2030. Increase one table entry.',
        'Prüfe den Zeiger bei &70 und die Tabelle bei &2030. Erhöhe einen Tabellenwert.',
        routine(`LDY #3
LDA #0
.loop CLC
ADC (&70),Y
DEY
BPL loop
RTS`, `!&70=code%+48\n! (code%+48)=&0D0C0B06\n${result}`)),
    lesson('sequence', 'Build a Fibonacci table', 'Eine Fibonacci-Tabelle erzeugen',
        'Watch the final write to &2039. Increase the count and look for byte overflow.',
        'Beobachte den letzten Schreibzugriff auf &2039. Erhöhe die Anzahl und achte auf einen Byteüberlauf.',
        routine(`LDA #0
STA code%+48
LDA #1
STA code%+49
LDX #2
.loop CLC
ADC code%+46,X
STA code%+48,X
INX
CPX #10
BNE loop
RTS`, 'CALL code%\nFOR i%=48 TO 57\nPRINT code%?i%\nNEXT')),
    lesson('real', 'Double a five-byte real', 'Eine Fünf-Byte-Zahl verdoppeln',
        'Watch &0700. Each CALL raises the exponent. Compare 10.5, 21 and 42, then try 3.625.',
        'Beobachte &0700. Jeder CALL erhöht den Exponenten. Vergleiche 10,5, 21 und 42. Probiere danach 3.625.',
        `10 REM Double a positive real by raising its exponent.
20 DIM code% 31
30 value=10.5
40 P%=code%
50 [OPT 2
60 LDA &601:STA &70
70 LDA &602:STA &71
80 LDY #0
90 LDA (&70),Y:CLC:ADC #1
100 STA (&70),Y:RTS
110 ]
120 PRINT value
130 CALL code%,value
140 PRINT value
150 CALL code%,value
160 PRINT value
170 END`),
    lesson('mos', 'Read back a screen character', 'Ein Zeichen vom Bildschirm lesen',
        'Stop after &FFF4. OSBYTE reads H (72) at column 5, row 2. Replace Hello with Hallo or World.',
        'Halte nach &FFF4 an. OSBYTE liest H (72) in Spalte 5, Zeile 2. Ersetze Hello durch Hallo oder World.',
        `10 REM Position the cursor and read the first letter back.
20 DIM code% 95
30 FOR pass%=0 TO 2 STEP 2
40 P%=code%
50 [OPT pass%
60 LDX #0
70 .again LDA message,X
80 JSR &FFEE
90 INX:CPX #11:BNE again
100 LDA #135:JSR &FFF4
110 STX &70:STY &71
120 LDA #13:JMP &FFE3
130 .message EQUB 31:EQUB 5:EQUB 2
140 EQUS "Hello":EQUB 31:EQUB 5:EQUB 2
150 ]
160 NEXT
170 CALL code%
180 PRINT "First byte ";?&70
190 PRINT "Mode ";?&71
200 END`),
    lesson('line', 'Read a name with OSWORD', 'Einen Namen mit OSWORD lesen',
        'Replace Ada in Input, ending with Enter. Watch &0710 and check the length in Y.',
        'Ersetze Ada unter Eingabe und drücke am Ende die Eingabetaste. Beobachte &0710 und prüfe die Länge in Y.',
        `10 REM OSWORD 0. Read up to 15 letters and a carriage return.
20 DIM code% 63
30 ?&700=&10:?&701=7
40 ?&702=15:?&703=32:?&704=126
50 P%=code%
60 [OPT 2
70 LDA #0:LDX #0:LDY #7
80 JSR &FFF1
90 STY &70
100 RTS
110 ]
120 PRINT "Name? ";
130 CALL code%
140 PRINT "Hello, ";$&710
150 PRINT "Length ";?&70
160 END`, 'Ada\n')
];

export default basic6502Lessons;

// Both profiles can run the shared set. Keep the CMOS additions first so the
// picker opens with an exercise that uses the selected CPU's extra features.
export const w65c02Lessons = [
    lesson('flag', 'Branch on a bit', 'Ein Bit entscheidet',
        'Watch &203F. Change SMB3 to RMB3. Will BBS3 still jump to .ok?',
        'Beobachte &203F. Ändere SMB3 zu RMB3. Springt BBS3 noch zu .ok?',
        basicProfileFor(null, 'bbcw65c02').starter),
    lesson('dispatch', 'Select a subroutine by index', 'Per Index zum Unterprogramm',
        'Step through JMP. Each address in the table occupies two bytes, so X advances by two.',
        'Führe JMP einzeln aus. Jede Adresse in der Tabelle belegt zwei Bytes, daher steigt X jeweils um zwei.',
        routine(`JMP (targets,X)
.targets EQUW first:EQUW second:EQUW third
.first LDA #10:RTS
.second LDA #20:RTS
.third LDA #30:RTS`, `FOR X%=0 TO 4 STEP 2\n${result}\nNEXT`)),
    lesson('masks', 'Set and clear a bit mask', 'Bits mit einer Maske setzen und löschen',
        'Watch &203E. TSB sets the low four bits and TRB clears them. Try a different mask in A.',
        'Beobachte &203E. TSB setzt die unteren vier Bits, TRB löscht sie. Probiere eine andere Maske in A.',
        routine(`LDA #&30
STA (&70)
LDA #&0F
TSB code%+62
LDX code%+62
STX code%+63
TRB code%+62
RTS`, '!&70=code%+62\nCALL code%\nPRINT code%?63\nPRINT code%?62')),
    lesson('swap', 'Swap X and Y on the stack', 'X und Y über den Stack tauschen',
        'Open Stack. Step through PHX and PHY, then see which value PLX takes back first.',
        'Öffne den Stapel. Gehe PHX und PHY einzeln durch. Welchen Wert holt PLX zuerst zurück?',
        routine('PHX\nPHY\nPLX\nPLY\nRTS',
            'X%=12\nY%=34\nv%=USR(code%)\nPRINT (v% >> 8) AND 255\nPRINT (v% >> 16) AND 255')),
    ...basic6502Lessons
];

// The two numbered routines also run on BBCBASIC.COM. The debugger here
// owns a private 64 KiB guest and does not boot a disk or require a ROM.
export const z80Lessons = [
    lesson('multiply', 'Multiply with EXX', 'Multiplizieren mit EXX',
        'Set a breakpoint on editor line 12. Step into USR and stop after &200B to see the product in HL′.',
        'Setze einen Haltepunkt in Editorzeile 12. Springe in USR und halte nach &200B an. Das Produkt steht in HL′.',
        basicProfileFor(null, 'bbcz80asm').starter),
    lesson('table', 'Memory table', 'Einmaleins im Speicher',
        'Watch &2023. Each turn adds n% to A and stores the next multiple. Try n%=10.',
        'Beobachte &2023. Jeder Durchlauf addiert n% zu A und speichert das nächste Vielfache. Probiere n%=10.',
        `10 REM Z80. Write eight multiples into a BASIC buffer.
20 DIM code% 31,table% 7
30 n%=6
40 FOR pass%=0 TO 2 STEP 2
50 P%=code%
60 [OPT pass%
70 LD HL,table%:LD B,8:XOR A
80 .again ADD A,n%
90 LD (HL),A:INC HL:DJNZ again
100 RET
110 ]
120 NEXT
130 CALL code%
140 FOR i%=0 TO 7
150 PRINT ;table%?i%
160 NEXT
170 END`),
    lesson('indexed', 'Indexed bits', 'Bits mit Indexregister',
        'Watch &203F. Continue to see SET change 2 to 34. Step into BIT and check Z. Replace SET with RES.',
        'Beobachte &203F. SET ändert 2 in 34. Gehe zum BIT-Befehl und prüfe das Z-Flag. Ersetze SET durch RES.',
        `DIM code% 63
P%=code%
[OPT 2
LD IX,code%+62
LD (IX+1),2
SET 5,(IX+1)
BIT 5,(IX+1)
RET
]
CALL code%
PRINT code%?63
END`),
    lesson('stack', 'Stack and pairs', 'Stapel und Registerpaare',
        'Watch &FFFA and choose Stack. Look for the two bytes of HL. Step through POP and compare DE with HL.',
        'Beobachte &FFFA und wähle Stapel. Suche die beiden Bytes aus HL. Vergleiche nach POP die Werte in DE und HL.',
        `DIM code% 63
P%=code%
[OPT 2
LD HL,&1234
PUSH HL
POP DE
LD (code%+60),DE
RET
]
CALL code%
PRINT code%?60
PRINT code%?61
END`),
    lesson('real', 'Find the Z80 exponent', 'Den Z80-Exponenten finden',
        'Watch &0704. The exponent comes last. Change 10.5 to 3.625 and predict the next value.',
        'Beobachte &0704. Der Exponent steht am Ende. Ändere 10.5 in 3.625 und sage das Ergebnis voraus.',
        `10 REM A non-integer BBCZ80 real has its exponent last.
20 DIM code% 31
30 value=10.5
40 P%=code%
50 [OPT 2
60 LD L,(IX+2):LD H,(IX+3)
70 LD DE,4:ADD HL,DE
80 INC (HL):RET
90 ]
100 PRINT value
110 CALL code%,value
120 PRINT value
130 END`),
    lesson('carry', 'Add two bytes with carry', 'Zwei Bytes mit Übertrag addieren',
        'Add 250 and 50. The carry becomes the high byte of the result.',
        'Addiere 250 und 50. Der Übertrag wird zum oberen Byte des Ergebnisses.',
        routine(`LD A,250
ADD A,50
LD (code%+62),A
LD A,0
ADC A,0
LD (code%+63),A
RET`, 'CALL code%\nPRINT code%?62+256*code%?63')),
    lesson('lookup', 'Look up a square in assembly', 'Eine Quadratzahl in Assembler nachschlagen',
        'Change index% to a value from 0 to 5 to select a square.',
        'Wähle mit index% von 0 bis 5 eine Quadratzahl aus.',
        routine(`LD HL,squares
LD DE,index%
ADD HL,DE
LD A,(HL)
LD (code%+63),A
RET
.squares EQUB 0:EQUB 1:EQUB 4:EQUB 9:EQUB 16:EQUB 25`, 'CALL code%\nPRINT code%?63', 'index%=5\n')),
    lesson('copy-bytes', 'Copy a table with LDIR', 'Eine Tabelle mit LDIR kopieren',
        'HL points to the source, DE to the destination and BC holds the byte count.',
        'HL zeigt auf die Quelle, DE auf das Ziel und BC enthält die Byteanzahl.',
        routine(`LD HL,data
LD DE,code%+60
LD BC,4
LDIR
RET
.data EQUB 7:EQUB 11:EQUB 13:EQUB 17`, 'CALL code%\nFOR i%=60 TO 63\nPRINT code%?i%\nNEXT')),
    lesson('population-count', 'Count bits with SRL', 'Bits mit SRL zählen',
        'SRL passes one bit through carry on each turn. Try replacing &B6 with &FF.',
        'SRL schiebt pro Durchlauf ein Bit ins Übertragsflag. Ersetze &B6 durch &FF.',
        routine(`LD A,&B6
LD B,8
LD C,0
.again SRL A
JR NC,skip
INC C
.skip DJNZ again
LD A,C
LD (code%+63),A
RET`, 'CALL code%\nPRINT code%?63')),
    lesson('maximum', 'Find the largest table entry', 'Den größten Tabelleneintrag finden',
        'CP compares each entry with the maximum held in A without changing A.',
        'CP vergleicht jeden Eintrag mit dem Maximum in A, ohne A zu ändern.',
        routine(`LD HL,values
LD B,5
XOR A
.again CP (HL)
JR NC,keep
LD A,(HL)
.keep INC HL
DJNZ again
LD (code%+63),A
RET
.values EQUB 12:EQUB 85:EQUB 19:EQUB 201:EQUB 42`, 'CALL code%\nPRINT code%?63')),
    lesson('absolute-difference', 'Branch on the borrow flag', 'Mit dem Übertragsflag verzweigen',
        'Swap left% and right%. NEG converts the borrowed result to its magnitude.',
        'Vertausche left% und right%. NEG wandelt die Differenz in ihren Betrag um.',
        routine(`LD A,left%
SUB right%
JR NC,store
NEG
.store LD (code%+63),A
RET`, 'CALL code%\nPRINT code%?63', 'left%=19\nright%=61\n')),
    lesson('hex-digits', 'Split a byte into hex digits', 'Ein Byte in Hex-Ziffern zerlegen',
        'The mask keeps the lower nibble. Rotate the saved byte to extract the upper nibble.',
        'Die Maske behält das untere Nibble. Rotiere das gespeicherte Byte für das obere Nibble.',
        routine(`LD A,&AB
LD B,A
AND &0F
LD (code%+63),A
LD A,B
RRCA:RRCA:RRCA:RRCA
AND &0F
LD (code%+62),A
RET`, 'CALL code%\nPRINT code%?62\nPRINT code%?63'))
];

export const electronLessons = [
    lesson('pixels', 'Light eight pixels with one store', 'Mit einem Schreibzugriff acht Pixel setzen',
        'Watch &3000. Compare &70 and &71 with the cursor. Step twice to draw the next row. Try &AA instead of &FF.',
        'Beobachte &3000. Vergleiche &70 und &71 mit dem Cursor. Zwei Schritte zeichnen die nächste Zeile. Ersetze &FF durch &AA.',
        basicProfileFor(null, 'electron6502').starter),
    lesson('colour', 'Paint eight colour bands', 'Acht Farbstreifen zeichnen',
        'Watch &3A00 for the first yellow pixels. Change &03 to &30 in the colour table to turn the red band blue.',
        'Beobachte &3A00 für die ersten gelben Pixel. Ersetze in der Farbtabelle &03 durch &30, um den roten Streifen blau zu färben.',
        `10 REM Eight bands of ten pages each
20 MODE 2
30 DIM code% 63
40 FOR pass%=0 TO 2 STEP 2
50 P%=code%
60 [OPT pass%
70 LDA #0:STA &70
80 LDA #&30:STA &71
90 LDX #0:LDY #0
100 .band LDA #10:STA &72
110 LDA colours,X
120 .fill STA (&70),Y
130 INY:BNE fill
140 INC &71:DEC &72:BNE fill
150 INX:CPX #8:BNE band
160 RTS
170 .colours EQUB &03:EQUB &0F
180 EQUB &0C:EQUB &3C
190 EQUB &30:EQUB &33
200 EQUB &3F:EQUB &00
210 ]
220 NEXT
230 CALL code%
240 END`),
    lesson('keys', 'Scan two keys', 'Zwei Tasten abfragen',
        'Select Shift and A. Watch &0070, release A and continue. Compare the earlier BASIC scan with the two MOS calls.',
        'Wähle Umschalt und A. Halte bei &0070, löse A und setze fort. Vergleiche die BASIC-Abfrage mit den beiden MOS-Aufrufen.',
        `10 REM Compare Shift and A in BASIC and MOS
20 MODE 0
30 DIM code% 31
40 P%=code%
50 [OPT 2
60 LDA #129
70 LDX #&FF
80 LDY #&FF
90 JSR &FFF4
100 STX &70
110 LDA #129
120 LDX #&BE
130 LDY #&FF
140 JSR &FFF4
150 STX &71
160 RTS
170 ]
180 PRINT "BASIC ";INKEY(-1);" ";INKEY(-66)
190 CALL code%
200 PRINT "MOS ";?&70;" ";?&71
210 END`),
    lesson('tone', 'Tune the Electron', 'Den Electron stimmen',
        'Watch &FE07, then preview the tone. Change n%=70 to n%=141 and compare the two frequencies.',
        'Beobachte &FE07 und höre dir den Ton an. Ändere n%=70 in n%=141 und vergleiche die beiden Frequenzen.',
        `10 REM The ULA divides 31250 by n%+1
20 MODE 0
30 n%=70
40 DIM code% 15
50 P%=code%
60 [OPT 2
70 LDA #n%
80 STA &FE06
90 LDA #2
100 STA &FE07
110 RTS
120 ]
130 CALL code%
140 PRINT "Hz ";31250/(n%+1)
150 END`),
    lesson('irq', 'Return from a timer interrupt', 'Aus einem Timer-Interrupt zurückkehren',
        'Watch &0072. Inspect the stacked return address, then step through PLA and RTI to resume the wait loop.',
        'Halte bei &0072. Prüfe die Rücksprungadresse im Stapel. Gehe mit PLA und RTI zurück in die Warteschleife.',
        `10 REM Wait for one ULA clock interrupt
20 MODE 0
30 DIM code% 63
40 FOR pass%=0 TO 2 STEP 2
50 P%=code%
60 [OPT pass%
70 SEI
80 LDA #8:STA &FE00
90 CLI
100 .again LDA &72:BEQ again
110 RTS
120 .tick PHA
130 LDA #&20:STA &FE05
140 INC &72
150 PLA:RTI
160 ]
170 NEXT
180 ?&72=0
190 ?&204=tick AND 255:?&205=tick DIV 256
200 CALL code%
210 PRINT "IRQ ";?&72
220 END`),
    lesson('strings', 'String art with a diamond', 'Fadengrafik mit einer Raute',
        'Watch &5940. The 6502 draws a white diamond over BASIC graphics. Try factor%=3 to change the curves.',
        'Beobachte &5940. Der 6502 zeichnet eine weiße Raute in die BASIC-Grafik. Probiere factor%=3 für andere Kurven.',
        `10 REM Chords and a diamond in video RAM
20 MODE 1
30 VDU 19,1,6,0,0,0
40 VDU 19,2,5,0,0,0
50 ORIGIN 640,496
60 factor%=2
70 FOR i%=0 TO 119
80 a=2*PI*i%/120
90 b=a*factor%
100 GCOL 0,1+i% DIV 60
110 MOVE 600*COS(a),480*SIN(a)
120 DRAW 600*COS(b),480*SIN(b)
130 NEXT
140 DIM code% 47
150 FOR pass%=0 TO 2 STEP 2
160 P%=code%
170 [OPT pass%
180 LDX #0
190 .row LDA west,X:STA &5938,X
200 LDA east,X:STA &5940,X
210 INX:CPX #8:BNE row
220 RTS
230 .west EQUD &FF773311:EQUD &113377FF
240 .east EQUD &FFEECC88:EQUD &88CCEEFF
250 ]
260 NEXT
270 CALL code%
280 END`)
];
