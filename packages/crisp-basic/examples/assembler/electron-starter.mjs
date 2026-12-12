// SPDX-License-Identifier: BSD-3-Clause
// Mix a small editable routine into an existing CrispBASIC Starter source
// at packaging time. The original .bas listings keep their wider portability.
import {germanListing, germanHints} from './electron-german.mjs';
import {byeSource} from './electron-bye.mjs';
import {classicSources} from './electron-classic-source.mjs';
export {byeSource};

// The current portable listings have different control flow and prompts.
// Keep the short lessons and their input traces independent of those changes.
export function classicSource(id) {
    if (id === 'bye') return byeSource;
    if (typeof id !== 'string' || !Object.hasOwn(classicSources, id)) throw new TypeError('Unknown Electron workshop');
    return classicSources[id];
}

const activities = [
    {id: 'patterns', input: '.........Q',
        hint: 'Ten batches draw the design. Watch &0072 for the colour number, then see OSWRCH remap all cyan lines. Try #5 instead of #2.'},
    {id: 'sketch', input: 'DDDDDDWWWWWW2AAAAAASSSSSS3DDWWQ',
        hint: 'Try WASD, 1–3 and Q in Input. Watch &0072 for the low byte of the final pen address. Edit the eight stamp bytes.'},
    {id: 'clock', input: '10\n09\n35\nQ',
        hint: 'Enter hours, minutes and seconds on separate lines and finish with Q. Watch &0072 for the second hand value before it is doubled.'},
    {id: 'turtle', input: 'F 200\nL 90\nF 200\nL 90\nF 200\nL 90\nF 200\nQ\n',
        hint: 'One command per line, ending with Q. Watch &0072 for the line count. Change all three turns to 75 and compare the endpoint stamp.'},
    {id: 'greeter', input: 'ada\nGS3Q',
        hint: 'Type a lowercase name on the first line. G changes greeting, S3 selects playful, Q ends. Watch &0072 for the initial, then follow the string update.'},
    {id: 'solver', input: 'DDWBDAQ',
        hint: 'D moves right, W up, B and E move endpoints. Watch &0072 for the starting column, then see a bar for that column in the bottom margin.'},
    {id: 'planets', input: 'Q',
        hint: 'Watch &0072 for the orbit count. Follow the loop drawing stars in the top margin. Change the spacing from 8 to 16.'},
    {id: 'piano', input: 'AQ',
        hint: 'Play A W S E D F T G Y H U J K. Watch &72 for the original pitch. Change ADC #0 to ADC #48 to play one octave higher. Q ends.'},
    {id: 'keyboard', input: ' xaQ',
        hint: 'Press Space, copy a few letters, then Q. Watch &72 for the number of correct letters. ASL doubles the width of the progress bar.'},
    {id: 'biorhythms', input: '28/02/2024\n01/03/2024\nQ',
        hint: 'Enter two dates. Watch &72 for the low byte of the elapsed days. AND #63 wraps the bar every 64 days. R restarts, Q ends.'},
    {id: 'island', input: 'Q',
        hint: 'Watch the boat and press Q. At &72 see its horizontal position in eight-unit steps. ASL doubles the value for the marker.'},
    {id: 'message', input: 'a!',
        hint: 'Type a lowercase letter. GET passes its code via &72. AND #&DF converts it to uppercase. Press another key to finish.'},
    {id: 'rivergame', input: 'FRC0FCG0CQ',
        hint: 'Try F, restart with R, then C 0 F C G 0 C. End with Q. Watch &72 for crossings. Each shift doubles the length of the line.'},
    {id: 'bugzap', input: 'RDA Q',
        hint: 'A/D move, Space fires, R restarts, Q ends. Watch &72 for the starting height. Change ADC #0 to ADC #64 for a head start.'},
    {id: 'dodgems', input: 'RWQ',
        hint: 'Use WASD to turn. R restarts, Q ends. Watch &72 for the queued direction. EOR #2 instead of EOR #0 reverses steering.'},
    {id: 'marslander', input: 'WRDQ',
        hint: 'A/D tilt, W thrusts, R restarts, Q ends. Watch &72 for the turn angle. Try ASL A before RTS to turn twice as far.'},
    {id: 'gomoku', input: 'RD Q',
        hint: 'WASD move, Space plays, R restarts, Q ends. Watch &72 for the column. Four shifts and ORA pack row and column into a byte.'},
    {id: 'bye', input: 'NLEHello!\n3SR\n!',
        hint: 'L opens the farewell editor. E edits the message. Try S and R, then Return. Watch &72 for the final pitch. Press any key to finish.'},
    {id: 'intro', input: ' N\n3\n',
        hint: 'Press a key for the menu. Enter N, D, Q or a number and Return. Watch &72 for the choice. Live mode opens the selected workshop.'}
];

// Each menu item yields an independent, editable .bas file. No host-side
// translation or language selection is needed once a file has been exported.
export const starterWorkshops = ['en', 'de'].flatMap(lang => activities.map(row => ({
    ...row, lang, title: row.id.toUpperCase() + (lang === 'de' ? ' · DE' : ''),
    hint: lang === 'de' ? germanHints[row.id] : row.hint
})));

const stamp = name => `REM Map the last graphics position to an eight-row cell
stampX%=INT(${name}X${name === 'sketch' ? '%' : ''}) DIV 16
stampY%=(255-INT(${name}Y${name === 'sketch' ? '%' : ''}) DIV 4) DIV 8
stampAt%=&3000+640*stampY%+8*stampX%
FOR pass%=0 TO 2 STEP 2
P%=extra%
[OPT pass%
LDA #${name === 'sketch' ? 'stampAt% AND 255' : 'turtleLines% AND 255'}:STA &72
LDX #7
.copy LDA stamp,X:STA stampAt%,X
DEX:BPL copy
RTS
.stamp EQUB &66:EQUB &FF:EQUB &99:EQUB &99
EQUB &99:EQUB &99:EQUB &FF:EQUB &66
]
NEXT
CALL extra%`;

const routines = {
    sketch: stamp('sketch'),
    turtle: stamp('turtle'),
    patterns: `REM Use OSWRCH to change a palette entry after the last batch
P%=extra%
[OPT 2
LDA #2:STA &72
LDA #19:JSR &FFEE
LDA #1:JSR &FFEE
LDA &72:JSR &FFEE
LDA #0:JSR &FFEE:JSR &FFEE:JMP &FFEE
]
CALL extra%`,
    clock: `REM USR doubles the seconds to position a marker along the base
P%=extra%
[OPT 2
STA &72:ASL A:RTS
]
A%=clockSeconds% MOD 60
marker%=USR(extra%) AND 255
GCOL 0,3:MOVE 40,112:DRAW 40+10*marker%,112`,
    greeter: `REM Follow the first CALL parameter to its string descriptor and data
FOR pass%=0 TO 2 STEP 2
P%=extra%
[OPT pass%
LDA &601:STA &70:LDA &602:STA &71
LDY #0:LDA (&70),Y:STA &74
INY:LDA (&70),Y:STA &75
DEY:LDA (&74),Y:STA &72
CMP #97:BCC leave
CMP #123:BCS leave
AND #&DF:STA (&74),Y
.leave RTS
]
NEXT
CALL extra%,name$`,
    solver: `REM Mark the start column below the maze
P%=extra%
[OPT 2
STA &72:TAX
LDA #&FF
.bar STA &7D80,X
DEX:BPL bar
RTS
]
A%=mazeStartX%:CALL extra%`,
    planets: `REM Draw one group of stars per body along the upper border
P%=extra%
[OPT 2
LDA #5:STA &72:STA &73
LDX #0
.star LDA #&88:STA &3006,X
TXA:CLC:ADC #8:TAX
DEC &73:BNE star
RTS
]
CALL extra%`
};

// These routines are assembled once, before entering the activity. Each
// invocation, including repeated notes or turns, runs in the same DIM block.
const liveCode = {
    piano: `REM A holds the original pitch. Add 48 for an octave.
STA &72
CLC
ADC #0
STA &73
RTS`,
    message: `REM Clear bit 5 to convert an ASCII lowercase letter
STA &72
AND #&DF
RTS`,
    biorhythms: `REM Wrap the day counter every 64 days
STA &72
AND #63
RTS`,
    bugzap: `REM Offset the starting height
STA &72
CLC
ADC #0
RTS`,
    dodgems: `REM Directions 0 to 3. Flip bit 1 to reverse the controls.
STA &72
EOR #0
AND #3
RTS`,
    marslander: `REM Each turn uses the angle returned in A
STA &72
RTS`,
    gomoku: `REM Pack row X and column A into the high and low nibbles
STA &72
TXA
ASL A:ASL A:ASL A:ASL A
ORA &72
RTS`,
    bye: `REM Adjust the pitch of the farewell
STA &72
CLC
ADC #0
STA &73
RTS`,
    intro: `REM Menu numbers start at one. Convert to an array index.
STA &72
SEC
SBC #1
RTS`
};

function meter(value, y, scale) {
    return `REM Scale the reading for a bar below the activity
P%=extra%
[OPT 2
STA &72
ASL A
RTS
]
A%=${value}
bar%=USR(extra%) AND 255
GCOL 0,3:MOVE 16,${y}:DRAW 16+${scale}*bar%,${y}`;
}
routines.keyboard = meter('typingGood%', 100, 16);
routines.rivergame = meter('riverMoves%', 56, 4);
routines.island = meter('INT(boatX/8)', 128, 4);

// Match complete expressions. A revised Starter should fail the build
// visibly instead of silently losing its machine-code experiment.
function change(source, before, after) {
    if (!source.includes(before)) throw new Error('Starter has changed near ' + before);
    return source.replace(before, () => after);
}

function adapt(id, listing) {
    if (['marslander', 'gomoku', 'bugzap', 'dodgems'].includes(id)) {
        // The SDL examples use RGB triples. Map them onto four ULA colours.
        listing = listing.replace(/^COLOUR ([0-3]),\d+,\d+,\d+$/gm,
            (_, ink) => 'COLOUR ' + ink + ',' + [0, 6, 5, 7][ink]);
    }
    switch (id) {
        case 'clock':
            // Quitting at any of the prompts also exits through the meter.
            return change(listing, 'LOCAL h%,m%,s%,shown%,key$', 'LOCAL h%,m%,s%,shown%,key$\nclockSeconds%=0');
        case 'greeter': {
            const ask = 'IF name$="" THEN ENDPROC';
            return change(listing, ask, ask + '\n' + routines.greeter);
        }
        case 'piano':
            return change(change(listing,
                'IF note%>=0 SOUND 17,-12,FNpianoPitch(note%),4:PROCpianoDraw(note%)',
                `IF note%>=0 THEN
A%=FNpianoPitch(note%)
playPitch%=USR(extra%) AND 255
SOUND 17,-12,playPitch%,4
PROCpianoDraw(note%)
ENDIF`),
            'STR$(FNpianoPitch(note%))', 'STR$(playPitch%)');
        case 'rivergame':
            return change(listing, 'TAB(x% DIV 32-1,', 'TAB(x% DIV 32-2,');
        case 'keyboard':
            // The assembly interpreter supports global DIM arrays. A new
            // program has its own array store, also when launched from INTRO.
            return change(change(listing, ',phrases$()', '\ntypingGood%=0'), 'MODE 6', 'MODE 1');
        case 'biorhythms':
            return change(listing, 'PROCcurves(reference%-birth%)', `PROCcurves(reference%-birth%)
A%=(reference%-birth%) AND 255
bar%=USR(extra%) AND 255
GCOL 0,3:MOVE 64,208:DRAW 64+18*bar%,208`);
        case 'island':
            // Use short horizontal spans for the two triangular sails on
            // machines without the filled triangle PLOT operation.
            return change(change(change(listing, 'LOCAL row%,x%', 'LOCAL row%,x%,h%'),
                'PLOT 85,boatX-64,boatY+20', `FOR h%=0 TO 88 STEP 4
LINE boatX-6,boatY+20+h%,boatX-64+58*h%/88,boatY+20+h%
NEXT`),
            'PLOT 85,boatX+48,boatY+20', `FOR h%=0 TO 62 STEP 4
LINE boatX+6,boatY+20+h%,boatX+48-42*h%/62,boatY+20+h%
NEXT`);
        case 'message':
            return change(change(listing, 'key$=GET$', `A%=GET
key$=CHR$(USR(extra%) AND 255)`),
                'PRINT "Press any key to finish."', `IF A%>=97 AND A%<=122 THEN PRINT CHR$(A%);" -> ";key$
PRINT "Press any key to finish."`);
        case 'bugzap':
            return change(listing, 'boltx=launcher:bolty=156', 'A%=156\nboltx=launcher:bolty=USR(extra%) AND 255');
        case 'dodgems':
            return change(listing, 'OR code%=138 want%=3', `OR code%=138 want%=3
IF INSTR("WASDwasd",key$) OR (code%>=136 AND code%<=139) THEN
A%=want%:want%=USR(extra%) AND 255
ENDIF`);
        case 'marslander':
            return change(change(listing, 'IF key$="a" OR key$="A" OR code%=136 angle-=7',
                `IF INSTR("AaDd",key$) OR code%=136 OR code%=137 THEN
A%=7:tilt%=USR(extra%) AND 255
ENDIF
IF key$="a" OR key$="A" OR code%=136 angle-=tilt%`),
            'code%=137 angle+=7', 'code%=137 angle+=tilt%');
        case 'gomoku':
            // Both CASE selectors are stable across their clauses. Convert
            // these two tables to ordinary IFs without changing the AI.
            return change(listing, 'PROCplace(cursorx%,cursory%,1)', `A%=cursorx%:X%=cursory%
        packed%=USR(extra%) AND 255
        PROCplace(packed% AND 15,packed% DIV 16,1)`)
                .replace(/CASE (length%|state%) OF\n([\s\S]*?) *ENDCASE/g, (_, name, clauses) =>
                    clauses.trimEnd().replace(/WHEN (\d):/g, 'IF ' + name + '=$1 THEN ')
                        .replace('OTHERWISE:', 'IF length%>=5 THEN '));
        case 'intro':
            // The offline host only recognises names from its own menu.
            // Never resolve a path, CHAIN or evaluate caller-supplied text.
            return change(change(change(listing, 'names$(),notes$(),', ''),
                'DIM names$(17),notes$(17)', 'starter$=""\nDIM names$(17),notes$(17)'),
            'IF choice%>0 THEN PROClaunch(names$(choice%-1))', `IF choice%>0 THEN
A%=choice%
index%=USR(extra%) AND 255
IF index%<18 THEN starter$=names$(index%):quit%=-1
ENDIF`)
                .replace(/DEF PROClaunch\(name\$\)[\s\S]*?ENDPROC\n\nDEF PROCwelcome/, 'DEF PROCwelcome')
                .replace('names$(17)="intro":notes$(17)="This welcome and menu"',
                    'names$(17)="bye":notes$(17)="Make your own farewell"')
                .replace('Programs finish at the BASIC host.', 'Live opens the selected workshop.')
                .replace('Run INTRO again to return to this menu.', 'Trace stops on the chosen number.');
        default: return listing;
    }
}

export function withAssembly(id, source, lang = 'en') {
    if (!['en', 'de'].includes(lang)) throw new TypeError('Unknown workshop language');
    if (!Object.hasOwn(routines, id) && !Object.hasOwn(liveCode, id)) throw new TypeError('Unknown Electron workshop');
    const listing = adapt(id, source.replace(/\r\n?/g, '\n'));
    const code = liveCode[id];
    const before = code ? code.replace('\n', '\nP%=extra%\n[OPT 2\n') + '\n]\n' : '';
    const after = code || id === 'greeter' ? '' : routines[id] + '\n';
    const body = change(listing, 'PROCmain\nEND', 'DIM extra% 95\n' + before + 'PROCmain\n' + after + 'END');
    if (id === 'bye') return lang === 'de' ? change(body, 'lang%=0', 'lang%=1') : body;
    return lang === 'de' ? germanListing(body) : body;
}
