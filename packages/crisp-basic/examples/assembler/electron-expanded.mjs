// SPDX-License-Identifier: BSD-3-Clause
// Self-contained, editable mixed listings. Keep the upstream BASIC and
// both in-program languages. Nothing here runs in the guest at run time.
import {terrainCode, terrainComparison} from './electron-terrain.mjs';
import {driverCode, driverComparison} from './electron-driver.mjs';
import {waveCode, waveComparison} from './electron-wave.mjs';
import {expandedSources} from './electron-expanded-source.mjs';

// Each USR sees an input in A and writes input and result to &72 / &73.
// A separate immediate line can be edited in place in the live debugger.
const add = 'CLC\nADC #0';
const upper = 'AND #&DF';
const labs = {
    clock: ['10\n09\n35\n12Q', add,
        'Set hours, minutes and seconds. Add five seconds to the dial with ADC #5.',
        'Stunde, Minute und Sekunde eingeben. ADC #5 stellt den Zeiger vor.',
        'seconds=value% MOD 60', 'A%=value% MOD 60:seconds=(USR(extra%) AND 255) MOD 60'],
    sketch: ['DD2WUG\nQ', 'EOR #0\nAND #7',
        'Draw with WASD and 1–7. Try EOR #1 to swap pairs of inks on replay.',
        'Mit WASD und 1–7 zeichnen. EOR #1 vertauscht Farbpaare beim Abspielen.',
        'GCOL 0,sketchLines%(index%,4)', 'A%=sketchLines%(index%,4):GCOL 0,USR(extra%) AND 255'],
    piano: ['A4S 5D3Q', add,
        'Play A S D, Space for a rest, Return to listen, 3 to practise. ADC #48 raises C4 one octave.',
        'A S D spielen, Leer für Pause, Enter zum Hören, 3 zum Üben. ADC #48 hebt C4 um eine Oktave.',
        '=53+(octave%-4)*48+4*index%', 'A%=53+(octave%-4)*48+4*index%\n=USR(extra%) AND 255'],
    marslander: ['EX Q', 'CLC\nADC #7',
        'E starts an expedition. Z/X rotate. F compares the descent. T inside F adds tilt and terrain. Try ADC #6 for ADC #12.',
        'E startet die Tour. Z/X drehen. F vergleicht den Anflug. T in F ergänzt Neigung und Gelände. Teste ADC #6 statt ADC #12.',
        'IF key$="a" OR key$="A" OR key$="y"', 'A%=0:turnSize%=USR(extra%) AND 255\nIF key$="a" OR key$="A" OR key$="y"'],
    keyboard: ['1xas\t9Q', 'TXA\nEOR &72\nEOR #0',
        'Press 1 and copy asdf. X holds the expected character. Zero means a match. Try EOR #32 for opposite case.',
        '1 drücken und asdf tippen. X enthält das Zielzeichen. Null bedeutet Treffer. EOR #32 kehrt Groß und Klein um.',
        'keyboardWrong%=(key$<>MID$(typingTarget$,typingGood%+1,1))',
        'A%=ASC(key$):X%=ASC(MID$(typingTarget$,typingGood%+1,1))\nkeyboardWrong%=((USR(extra%) AND 255)<>0)'],
    dodgems: ['WNTJIQ', 'EOR #0\nAND #3',
        'W queues north. C opens the driver lab. Try W, then P to replay. Watch &74 for the new cell.',
        'W wählt Norden. C öffnet den Fahrtest. W fährt, P wiederholt. In &74 steht das neue Feld.',
        'OR code%=138 want%=3', 'OR code%=138 want%=3\nIF INSTR("WASDXZwasdxz:/",key$) OR (code%>=136 AND code%<=139) THEN A%=want%:want%=USR(extra%) AND 255'],
    biorhythms: ['28/02/2024\n01/03/2024\n1NZQ', 'ASL A\nASL A\nCLC\nADC &72\nADC #18',
        'Return selects sample dates. F compares plots. Try 1–3, then N or P. Watch &74 for the pixel row.',
        'Enter wählt Beispieldaten. F vergleicht die Kurven. Teste 1–3, dann N oder P. In &74 steht die Pixelzeile.',
        'period%=18+wave%*5', 'A%=wave%:period%=USR(extra%) AND 255'],
    gomoku: ['1D Q', 'EOR #0\nAND #31',
        'Choose 1, move right with D, press Space. EOR #1 swaps adjacent columns. Inspect the checked move.',
        '1 wählen, mit D nach rechts, dann Leer. EOR #1 vertauscht Nachbarspalten. Prüfe den Zug.',
        'PROCplace(cursorx%,cursory%,1)', 'A%=cursorx%:PROCplace(USR(extra%) AND 255,cursory%,1)'],
    message: ['lPL Q', upper,
        'Press l for the cassette lab. AND #&DF clears the ASCII case bit. Compare upper and lower case.',
        'Mit l ins Kassettenlabor. AND #&DF löscht das Bit für Kleinbuchstaben. Vergleiche beide Schreibweisen.',
        'IF key$="q" OR key$="Q" ON:ENDPROC', 'IF key$>="a" AND key$<="z" THEN A%=ASC(key$):key$=CHR$(USR(extra%) AND 255)\n  IF key$="Q" ON:ENDPROC'],
    patterns: ['34SFBQ', add,
        'Type 34, save with S, change family with F and compare with B. ADC #2 changes the first turn.',
        '34 eingeben, S merkt sich das Bild, F wechselt die Form, B vergleicht. ADC #2 ändert die erste Drehung.',
        'patternTurn%+=VAL(LEFT$(pair$,1))', 'A%=VAL(LEFT$(pair$,1)):patternTurn%+=USR(extra%) AND 255'],
    bugzap: ['CX Q', add,
        'C starts a challenge. X moves, Space launches. Change ADC #0 to ADC #32 to raise the starting point.',
        'C startet den Test. X bewegt, Leer startet. ADC #32 erhöht die Startposition.',
        'boltx=launcher:bolty=156', 'A%=156:boltx=launcher:bolty=USR(extra%) AND 255'],
    island: ['BT2Q', 'CLC\nADC #0',
        'B shows the boat. Offset its height with ADC #20. T changes the wind.',
        'B zeigt das Boot. ADC #20 hebt es an. T ändert den Wind.',
        'boatY=260+12*SIN(phase*3)', 'A%=4:boatY=256+(USR(extra%) AND 255)+12*SIN(phase*3)'],
    planets: ['V4EQ', 'ASL A\nASL A\nCLC\nADC &72\nADC #12',
        'Try V, 4, E. Inspect how body number becomes radius. Change ADC #12 to enlarge the bodies.',
        'V, 4, E testen. Wie wird aus der Nummer der Radius? Ändere ADC #12 für größere Körper.',
        'planetSize%(i%)=12+i%*5', 'A%=i%:planetSize%(i%)=USR(extra%) AND 255'],
    greeter: ['ada\nGQ', upper,
        'Enter a lowercase name and Return. AND #&DF capitalises the first letter. G changes the greeting.',
        'Namen klein eingeben und Enter drücken. AND #&DF macht den Anfangsbuchstaben groß. G ändert den Gruß.',
        'name$=FNgreeterRead$(24)', 'name$=FNgreeterRead$(24)\n  IF LEFT$(name$,1)>="a" AND LEFT$(name$,1)<="z" THEN A%=ASC(name$):name$=CHR$(USR(extra%) AND 255)+MID$(name$,2)'],
    rivergame: ['C0FCG0CQ', 'EOR #1\nAND #1',
        'Try C 0 F C G 0 C. EOR #1 moves the farmer to the other bank. What does EOR #0 do?',
        'Teste C 0 F C G 0 C. EOR #1 bringt den Bauern ans andere Ufer. Was macht EOR #0?',
        'bank%(0)=1-bank%(0)', 'A%=bank%(0):bank%(0)=USR(extra%) AND 255'],
    turtle: ['SQUARE\nGRID\nF 3; R 90; F 5\nQ\n', 'EOR #0\nAND #3',
        'Try SQUARE, GRID, then F 3; R 90; F 5. EOR #1 swaps ink 2 and 3 on new strokes. Q and Return end.',
        'Teste SQUARE, GRID, dann F 3; R 90; F 5. EOR #1 tauscht Farbe 2 und 3 bei neuen Strichen. Q und Enter beenden.',
        'turtleInk%(turtleLines%)=turtleColour%', 'A%=turtleColour%:turtleInk%(turtleLines%)=USR(extra%) AND 255'],
    solver: ['dwnq', upper,
        'Move with lowercase wasd. N steps the search. AND #&DF normalises commands. Try AND #&FF.',
        'Mit wasd in Kleinbuchstaben bewegen. N macht einen Suchschritt. AND #&DF vereinheitlicht Befehle. Teste AND #&FF.',
        'IF code%>=97 AND code%<=122 key$=CHR$(code%-32)', 'IF code%>=97 AND code%<=122 THEN A%=code%:key$=CHR$(USR(extra%) AND 255)'],
    bye: ['NLEHello!\n3SR\n!', add,
        'L opens the editor. E changes the message, S steps, R runs. Use ADC #48 to transpose the finale.',
        'L öffnet den Editor. E ändert den Text, S geht einen Schritt, R spielt ab. ADC #48 erhöht den Schlusston.',
        'FOR i%=1 TO byeCount%\n  y%=14-', 'A%=byePitch%:finalPitch%=USR(extra%) AND 255\nFOR i%=1 TO byeCount%\n  y%=14-'],
    intro: [' 3\n', 'SEC\nSBC #1',
        'Space opens the menu. Type a name or number, then Return. SBC #1 converts the menu number to an array index.',
        'Leer öffnet das Menü. Name oder Nummer eingeben, dann Enter. SBC #1 berechnet den Feldindex.',
        'PROCmenuInit\nREM Static', 'starter$="":U%=-1\nPROCmenuInit\nREM Static']
};

function change(source, from, to) {
    if (!source.includes(from)) throw new Error('Changed expanded Starter source near ' + from);
    return source.replace(from, () => to);
}

// Keep both implementations inside the exported listing. The 20 ms
// vertical slice uses 1/25 m/s and 1/1250 m so one velocity unit moves
// the lander exactly one height unit per tick, without a division.
const flightCode = `REM Final approach: one tick per CALL, A%=0 coast or 1 burn.
REM &74 down x25, &76 height x1250 (signed words, low byte first).
REM &78 fuel x5, &79 flying/landed/crashed, &7A command.
DIM flight% 95
FOR pass%=0 TO 2 STEP 2
P%=flight%
[OPT pass%
STA &7A
CLC
LDA &74
ADC #12
TAX
LDA &75
ADC #0
TAY
LDA &7A
BEQ drift
LDA &78
BEQ drift
DEC &78
SEC
TXA
SBC #36
TAX
TYA
SBC #0
TAY
.drift STX &74
STY &75
SEC
LDA &76
SBC &74
STA &76
LDA &77
SBC &75
STA &77
BMI contact
ORA &76
BEQ contact
LDA #0
BEQ report
.contact LDA #0
STA &76
STA &77
LDA #2
CPY #4
BCC landed
BNE report
CPX #&E2
BCS report
.landed LDA #1
.report STA &79
RTS
]
NEXT`;

const flightLab = `
REM F suspends the game. Both models start level above the same pad.
DEF PROCflightLab
LOCAL key$
PROCflightReset
REPEAT
  PROCflightDisplay
  key$=GET$
  IF key$>="a" AND key$<="z" key$=CHR$(ASC(key$)-32)
  CASE key$ OF
    WHEN "1","2"
      PROCflightReset
      REPEAT
        PROCflightPair(-(key$="2"))
      UNTIL labResult% OR cpuResult%
    WHEN "N","B":IF labResult%=0 AND cpuResult%=0 PROCflightPair(-(key$="B"))
    WHEN "R":PROCflightReset
    WHEN "Q":quit%=TRUE
  ENDCASE
UNTIL key$="F" OR quit%
ENDPROC

DEF PROCflightReset
labTick%=0:labDiff%=0
labDown%=1200:labHeight%=10000:labFuel%=5:labResult%=0
?&74=labDown% AND 255:?&75=labDown% DIV 256
?&76=labHeight% AND 255:?&77=labHeight% DIV 256
?&78=labFuel%:?&79=0:?&7A=0
PROCflightRead
ENDPROC

DEF PROCflightRead
cpuDown%=?&74+256*?&75
IF cpuDown%>=32768 cpuDown%-=65536
cpuHeight%=?&76+256*?&77
IF cpuHeight%>=32768 cpuHeight%-=65536
cpuFuel%=?&78:cpuResult%=?&79
ENDPROC

DEF PROCflightPair(burn%)
labTick%+=1
PROCflightBasic(burn%)
A%=burn%
CALL flight%
PROCflightRead
IF labDiff%=0 THEN
  IF labDown%<>cpuDown% OR labHeight%<>cpuHeight% OR labFuel%<>cpuFuel% OR labResult%<>cpuResult% labDiff%=labTick%
ENDIF
ENDPROC

DEF PROCflightBasic(burn%)
REM Down is positive. Gravity adds 24 m/s/s, thrust subtracts 72.
labDown%+=12
IF burn% AND labFuel%>0 THEN
  labFuel%-=1
  labDown%-=36
ENDIF
labHeight%-=labDown%
IF labHeight%>0 ENDPROC
labHeight%=0
labResult%=2
REM Down < 50 m/s means below 1250 (&04E2), including zero.
IF labDown%>=0 AND labDown%<1250 labResult%=1
ENDPROC

DEF FNflight$(result%)
IF result%=1 THEN =FNtr$("Landed","Gelandet")
IF result%=2 THEN =FNtr$("Crash","Absturz")
=FNtr$("Flying","Im Flug")

DEF PROCflightDisplay
CLS:COLOUR 2
PRINT TAB(1,1);FNtr$("FINAL APPROACH","LANDEANFLUG");TAB(21,1);FNtr$("Tick ","Takt ");STR$(labTick%);" x 20 ms"
COLOUR 3
PRINT TAB(1,3);FNtr$("Level over pad. Down below 50 m/s.","Waagerecht. Sinken unter 50 m/s.")
PRINT TAB(16,5);"BASIC";TAB(28,5);"6502"
PRINT TAB(1,7);FNtr$("Down x25","Sinken x25");TAB(16,7);STR$(labDown%);TAB(28,7);STR$(cpuDown%)
PRINT TAB(1,8);"m/s";TAB(16,8);STR$(labDown%/25);TAB(28,8);STR$(cpuDown%/25)
PRINT TAB(1,9);FNtr$("Height x1250","Höhe x1250");TAB(16,9);STR$(labHeight%);TAB(28,9);STR$(cpuHeight%)
PRINT TAB(1,11);FNtr$("Fuel x5","Tank x5");TAB(16,11);STR$(labFuel%);TAB(28,11);STR$(cpuFuel%)
PRINT TAB(1,13);FNtr$("Result","Ergebnis");TAB(16,13);FNflight$(labResult%);TAB(28,13);FNflight$(cpuResult%)
COLOUR 2
IF labDiff%=0 THEN
  PRINT TAB(1,15);FNtr$("Both paths agree.","Beide Wege stimmen überein.")
ELSE
  PRINT TAB(1,15);FNtr$("First difference at tick ","Erster Unterschied in Takt ");STR$(labDiff%)
ENDIF
COLOUR 3
PRINT TAB(1,18);FNtr$("N coast one tick    B burn one tick","N gleiten   B Schub   je einen Takt")
PRINT TAB(1,20);FNtr$("1 coast to pad      2 burn to pad","1 gleiten   2 Schub   bis zum Ziel")
PRINT TAB(1,22);FNtr$("1 and 2 restart at 8 m and 48 m/s.","1 und 2 starten bei 8 m und 48 m/s.")
COLOUR 2
PRINT TAB(1,25);FNtr$("Watch &7A. Try ADC #6 for ADC #12.","Prüfe &7A. Teste ADC #6 für ADC #12.")
PRINT TAB(1,27);FNtr$("Read down at &74, result at &79.","Tempo in &74, Ergebnis in &79.")
COLOUR 3
PRINT TAB(1,30);FNtr$("R reset    F back to game    Q quit","R neu     F zum Spiel     Q Ende")
ENDPROC
`;

function flightComparison(source) {
    let game = change(change(source, 'angle-=7', 'angle-=turnSize%'), 'angle+=7', 'angle+=turnSize%');
    game = change(game, 'key$=INKEY$(1)', `key$=INKEY$(1)
  IF key$="f" OR key$="F" THEN
    PROCflightLab
    key$=""
    PROCdraw
    last%=TIME:paint%=last%
  ENDIF`);
    game = change(game, '"T: watch a flight  S: map  E: trek","T: Flug ansehen  S: Karte  E: Tour"',
        '"T demo  S map  E trek  F compare CPU","T Demo  S Karte  E Tour  F CPU-Test"');
    game = change(game, '"M landing lab. L flight log.","M Landelabor. L Flugbuch."',
        '"M landing lab. L log. F CPU test.","M Landelabor. L Log. F CPU-Test."');
    return game + flightLab;
}

function adapt(id, source) {
    switch (id) {
        case 'keyboard':
            return source.replace('"Dated reviews need the browser.","Termine brauchen den Browser."',
                '"This session uses one practice day.","Hier übst du an einem Übungstag."')
                .replace('"Browser keeps charts across days.","Im Browser siehst du mehrere Tage."',
                    '"This chart covers your session.","Die Grafik zeigt deine Sitzung."')
                .replace('Der Text wird nicht gespeichert.', 'Dein Text bleibt in dieser Sitzung.');
        case 'marslander':
            return flightComparison(source);
        case 'bugzap': return change(source, 'SOUND 18,', 'SOUND 17,');
        case 'sketch': return source.replace(/^ON ERROR LOCAL .*$/m, 'REM POINT reads the Electron framebuffer directly.');
        case 'bye': return change(source, '\n  SOUND 1,-7,byePitch%,3\nNEXT', '\n  SOUND 1,-7,finalPitch%,3\nNEXT');
        case 'intro':
            // There is no file loader. Stop with a validated built-in name.
            return source.replace('Hands, digits and a shared time', 'Hands, digits and clock lessons')
                .replace('"SET THE COLLECTION CLOCK","UHR DER SAMMLUNG STELLEN"', '"PRACTISE SETTING A CLOCK","DIE UHR STELLEN ÜBEN"')
                .replace('"CLOCK keeps time while you explore.","CLOCK läuft beim Spielen weiter."',
                    '"CLOCK starts with its own time.","CLOCK hat eine eigene Uhrzeit."')
                .replace('W%=TIME:V%=&434C4B', 'W%=TIME:V%=&434C4B:menuNotice$=FNtr$("Time accepted  ","Zeit erkannt  ")+value$')
                .replace('"Clock running. T to change the time.","Die Uhr läuft. T zum Stellen."',
                    '"Time accepted. T to try again.","Zeit erkannt. T zum Wiederholen."')
                .replace('"T sets a time to check later in CLOCK.","T stellt die Uhr für CLOCK."',
                    '"Practise setting a time with T.","T zum Üben der Uhrzeit."')
                .replace('"At stop six, check how much time","Schau bei Halt sechs nach, wie viel"',
                    '"Open CLOCK to try the same time","Öffne CLOCK und stelle die Zeit"')
                .replace('"has passed while you played.","Zeit seit dem Start vergangen ist."',
                    '"on a dial or a digital display.","auf dem Zifferblatt oder digital."')
                .replace(/DEF PROClaunch\(name\$\)[\s\S]*?ENDPROC\n\nDEF FNmenuClockValid/,
                'DEF PROClaunch(name$)\nA%=U%+1:index%=USR(extra%) AND 255\nIF index%<=18 AND index%<>17 starter$=menuNames$(index%)\nEND\nENDPROC\n\nDEF FNmenuClockValid')
                .replace(/DEF PROCswitchLanguage\(resume%\)[\s\S]*?ENDPROC\n\nDEF FNwelcomeKey/,
                    'DEF PROCswitchLanguage(resume%)\nlang%=1-lang%\nPROCmenuInit\nENDPROC\n\nDEF FNwelcomeKey');
        default: return source;
    }
}

// Keep the forty-column layout and remap extended inks onto three
// foreground colours. Never map a numbered sketch ink to the background.
function palette(id, source) {
    if (source.includes('MODE 9')) {
        const swatches = {
            patterns: [[4, 6, 7], [6, 7, 5], [5, 3, 7], [1, 3, 7]],
            island: [[4, 2, 7], [5, 3, 7], [4, 6, 7]]
        };
        let group = 0;
        return source.replace('MODE 9', 'MODE 1\nCOLOUR 0,0:COLOUR 1,6:COLOUR 2,3:COLOUR 3,7')
            .replace(/COLOUR (\d+),\d+,\d+,\d+(:COLOUR \d+,\d+,\d+,\d+)*/g, (_, ink) => {
                if (ink === '1' && swatches[id]) {
                    return swatches[id][group++].map((colour, i) => 'COLOUR ' + (i + 1) + ',' + colour).join(':');
                }
                return '';
            })
            .replace(/ +$/gm, '').replace(/\n{3,}/g, '\n\n')
            .replace(/(GCOL 0,|COLOUR )([4-9]|1[0-4])(?=[:\n])/g, (_, op, ink) => op + (1 + (ink - 1) % 3))
            .replace(/(GCOL 0,|COLOUR )(i%|colour%|sketchColour%|sketchLines%\(index%,4\)|USR\(extra%\) AND 255|1\+\([^\n]+?\) MOD 6)(?=[:\n])/g,
                (_, op, ink) => op + 'FNula(' + ink + ')') +
            '\nDEF FNula(ink%)\nIF ink%=0 =0\n=1+(ink%-1) MOD 3\n';
    }
    return source.replace(/COLOUR (\d|pen%),(\d+),(\d+),(\d+)/g, (_, ink, r, g, b) => {
        let colour = [0, 7, 6, 3][ink];
        if (id === 'piano') colour = [7, 0, 4, 1][ink];
        if (id === 'dodgems' || id === 'bye' || id === 'message') colour = [0, 2, 3, 7][ink];
        if (id === 'bugzap' || id === 'marslander') colour = [0, 1, 3, 7][ink];
        if (id === 'gomoku') {
            colour = Number(r >= 128) + 2 * Number(g >= 128) + 4 * Number(b >= 128);
            if (ink === '1') colour = r === '50' ? 2 : r === '143' ? 5 : 4;
        }
        return 'COLOUR ' + ink + ',' + colour;
    });
}

const experiments = {
    dodgems: [driverCode, driverComparison],
    biorhythms: [waveCode, waveComparison],
    marslander: [terrainCode, terrainComparison]
};

function buildListing(id, lang, experiment) {
    const [, routine, , , from, to] = labs[id];
    let listing = adapt(id, change(expandedSources[id], from, to));
    const code = id === 'marslander' ? [flightCode] : [];
    if (experiment) {
        const [assembly, extend] = experiment;
        code.push(assembly);
        listing = extend(listing, change);
    }
    const body = ['DIM extra% 31', 'P%=extra%', '[OPT 2', 'STA &72', routine, 'STA &73', 'RTS', ']',
        ...code, 'PROCmain', 'END'].join('\n');
    const local = change(palette(id, listing), 'lang%=0', lang === 'de' ? 'lang%=1' : 'lang%=0');
    return change(local, 'PROCmain\nEND', body);
}

// For explicit project restores only. Recreate the pre-comparison listing
// from the same inputs, retaining its line numbers and assembly addresses.
export function previousExpandedSource(id, lang) {
    if (Object.hasOwn(experiments, id) && ['en', 'de'].includes(lang)) return buildListing(id, lang);
}

export const expandedWorkshops = ['en', 'de'].flatMap(lang => Object.entries(labs).map(([id, [input, , en, de]]) => {
    const german = lang === 'de';
    const source = buildListing(id, lang, experiments[id]);
    const hint = german ? 'Beobachte &72 und &73. ' + de : 'Watch &72 and &73. ' + en;
    const title = id.toUpperCase() + (german ? ' · Erweitert · DE' : ' · Expanded');
    return {id, lang, title, input, hint, source};
}));
