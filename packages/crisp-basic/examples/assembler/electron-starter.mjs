// SPDX-License-Identifier: BSD-3-Clause
// Mix a small editable routine into an existing CrispBASIC Starter source
// at packaging time. The original .bas listings keep their wider portability.
export const starterWorkshops = [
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
        hint: 'Watch &0072 for the orbit count. Follow the loop drawing stars in the top margin. Change the spacing from 8 to 16.'}
].map(row => ({...row, title: row.id.toUpperCase()}));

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

export function withAssembly(id, source) {
    if (!Object.hasOwn(routines, id)) throw new TypeError('Unknown Electron workshop');
    const start = 'PROCmain\nEND';
    const hook = id === 'greeter' ? 'IF name$="" THEN ENDPROC' : start;
    const listing = source.replace(/\r\n?/g, '\n');
    if (!listing.includes(start) || !listing.includes(hook)) throw new Error('Starter has changed: ' + id);
    const body = listing.replace(start, 'DIM extra% 95\n' + start);
    return id === 'greeter' ? body.replace(hook, hook + '\n' + routines[id]) :
        body.replace(start, 'PROCmain\n' + routines[id] + '\nEND');
}
