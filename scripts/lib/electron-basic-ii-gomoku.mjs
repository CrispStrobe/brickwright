// SPDX-License-Identifier: BSD-3-Clause
import {fastCursor} from './electron-basic-ii-cursor.mjs';

// MODE 4 keeps the full grid, both legends and the coordinates. A solid
// stone is the learner's. The computer always leaves the centre hollow.
export function gomoku (slim, language) {
    const de = language === 'de';
    const edit = (before, after) => {
        const block = before instanceof RegExp ? slim.match(before)?.[0] : before;
        if (!block || slim.split(block).length !== 2) throw Error('Review GOMOKU adaptation ' + before);
        slim = slim.replace(block, () => after);
    };
    edit(/DEF PROCcc[^]*?DEF FNce/, `DEF PROCcc
IF an%=0 VDU 19,0,4,0,0,0,19,1,7,0,0,0:bl$="${de ? 'Klassik' : 'Classic'}"
IF an%=1 VDU 19,0,0,0,0,0,19,1,6,0,0,0:bl$="${de ? 'Nacht' : 'Night'}"
IF an%=2 VDU 19,0,7,0,0,0,19,1,0,0,0,0:bl$="${de ? 'Papier' : 'Paper'}"
cu$=FNshape(bm%):cv$=FNshape(bn%)
COLOUR 128:COLOUR 1
ENDPROC
DEF FNshape(sh%)
IF sh%=0 THEN ="${de ? 'Kreis' : 'circle'}"
IF sh%=1 THEN ="${de ? 'Block' : 'square'}"
="${de ? 'Raute' : 'diamond'}"
DEF FNce`);
    edit(/DEF PROCbw[^]*?DEF PROCaz/, `DEF PROCbw(x%,y%,b%)
LOCAL sh%
sh%=bm%:IF b%=2 sh%=bn%
GCOL 0,1
IF sh%=0 RECTANGLE FILL x%-12,y%-8,24,16:RECTANGLE FILL x%-8,y%-12,16,24
IF sh%=1 RECTANGLE FILL x%-12,y%-12,24,24
IF sh%=2 MOVE x%,y%-12:MOVE x%-12,y%:PLOT 85,x%+12,y%:PLOT 85,x%,y%+12
IF b%=2 GCOL 0,0:RECTANGLE FILL x%-4,y%-4,8,8
ENDPROC
DEF PROCcf(bo%)
PRINT TAB(3,bo%);"${de ? 'Du ' : 'You '}";cu$
PRINT TAB(21,bo%);"CPU ";cv$
PROCbw(56,1008-bo%*32,1)
PROCbw(632,1008-bo%*32,2)
ENDPROC
DEF PROCaz`);
    edit(/PRINT TAB\(2,13\);.*/, 'PRINT TAB(2,13);"' + (de ? 'D deine Form   O CPU-Form' : 'D your shape   O CPU shape') + '"');
    edit('CIRCLE FNau(cz%+i%*db%),FNav(da%+i%*dc%),16', 'RECTANGLE FNau(cz%+i%*db%)-16,FNav(da%+i%*dc%)-16,32,32');
    slim = slim.replace(/\bGCOL 0,[23]/g, 'GCOL 0,1').replace(/\bCOLOUR [23]/g, 'COLOUR 1');
    // Cells are bytes. A two-cell border of 3s stops rays, with 4 marking
    // the end of the row-major candidate scan after square S19.
    edit('DIM c%(18,18),v%(3),w%(3),ba%(360),bb%(360)', `DIM grid% 528,v%(3),w%(3),ba% 360,bb% 360
c%=grid%+48:PROCengine`);
    edit('v%()=1,0,1,1\nw%()=0,1,1,-1', `v%(0)=1:v%(1)=0:v%(2)=1:v%(3)=1
w%(0)=0:w%(1)=1:w%(2)=1:w%(3)=-1`);
    edit(/DEF PROCci[^]*?h%=e% DIV 2/, `DEF PROCci
LOCAL i%
FOR i%=0 TO 524 STEP 4:grid%!i%=&03030303:NEXT:grid%?528=3
FOR i%=c% TO c%+414 STEP 23
!i%=0:i%!4=0:i%!8=0:i%!12=0:i%!15=0
NEXT
c%?433=4
h%=e% DIV 2`);
    // BASIC II keeps the FOR counter live after an early ENDPROC.
    const choose = slim.match(/UNTIL a\$="1".*/)[0];
    edit('PROCaz\nREPEAT', 'PROCaz\na$=""\nWHILE NOT (' + choose.slice(6) + ')');
    edit(choose, 'ENDWHILE');
    edit('bd%=ad%+aj%+1\nENDPROC', 'bd%=ad%+aj%+1\ng%=3');
    edit(/DEF FNae[^]*?DEF PROCcs/, `DEF FNae(x%,y%,sx%,sy%,b%)
LOCAL a1%,inc%,n%
inc%=sx%+23*sy%:a1%=c%+x%+23*y%:n%=-1
REPEAT:a1%=a1%+inc%:n%=n%+1:UNTIL ?a1%<>b%
=n%
DEF FNab(x%,y%,b%)
=FNah(x%,y%,b%)=2000000
DEF PROCcs`);
    edit('IF FNcx(x%,y%,b%) THEN', 'IF FNab(x%,y%,b%) THEN');
    edit(/DEF FNdd[^]*?DEF FNau/, `DEF PROCnext(win%)
LOCAL pos%
IF win% THEN CALL wins% ELSE CALL seek%
pos%=(!&70 AND &FFFF)+96-c%
x%=pos% MOD 23:y%=pos% DIV 23
IF pos%>432 x%=-1
ENDPROC
DEF FNah(x%,y%,b%)
LOCAL score%
!&70=c%+x%+23*y%-96:A%=b%:CALL rank%
IF ?&77 THEN =2000000
score%=!&74 AND &FFFF
IF ?&76>=2 THEN =score%+1000000
=score%+100000*?&76
DEF FNau`);
    // Restrict only the AI, hints, hypothetical moves and overlays to
    // the original 5x5 candidate neighbourhood. Preserve tie-breaking.
    for (const name of ['am', 'ck', 'de']) {
        const before = slim.match(new RegExp('DEF PROC' + name + '[^]*?\\nENDPROC\\n(?=DEF )'))[0];
        let after = before.replace('FOR y%=0 TO e%-1\nFOR x%=0 TO e%-1\nIF c%(x%,y%)=0 THEN\n',
            '!&70=c%-97:PROCnext\nWHILE x%>=0\n')
            .replace('IF FNdd(x%,y%) THEN\n', '')
            .replace((name === 'ck' ? 'ENDIF\n' : '') + 'ENDIF\nNEXT\nNEXT', 'PROCnext\nENDWHILE');
        if (name === 'ck') {
            after = after.replace('IF FNab(x%,y%,b%) THEN', 'bh%=FNah(x%,y%,b%)\nIF bh%=2000000 THEN')
                .replace('IF br%>=2 AND FNab(x%,y%,3-b%) THEN', 'as%=0:IF br%>=2 as%=FNah(x%,y%,3-b%)\nIF as%=2000000 THEN')
                .replace('bh%=FNah(x%,y%,b%):as%=0\nIF br%=3 as%=FNah(x%,y%,3-b%)', 'IF br%<>3 as%=0');
        }
        edit(before, after.replaceAll('PROCnext', name === 'ck' ? 'PROCnext(0)' : 'PROCnext(1)'));
    }
    slim = slim.replace(/c%\(ba%\((\w+%)\),bb%\(\1\)\)/g, 'c%?(ba%?$1+23*bb%?$1)')
        .replace(/\bc%\(([^,]+),([^)]+)\)/g, 'c%?($1+23*($2))')
        .replace(/\b(ba|bb)%\(([^)]+)\)/g, '$1%?($2)');
    slim = fastCursor(slim);
    // Show the newly placed stone before the computer starts thinking.
    // Postpone the full board and overlays until its answer is ready.
    edit('IF s% AND NOT al% PROCbv', `IF s% AND NOT al% THEN
IF r%=2 AND f%=0 AND ay% THEN
PRINT TAB(10+aq%,6+be%);CHR$(225+bm%);
PRINT TAB(1,27);"${de ? 'Computer ueberlegt ...' : 'Computer is thinking ...'}";SPC(12);
ELSE
PROCbv
ENDIF
ENDIF`);
    return slim.trimEnd() + '\n' + engine;
}

// The ROM assembles the hot loops once. &70..&7D are user zero
// page. Centre the cell at index 96 so four steps in either direction
// still fit in Y. For each axis count adjacent stones on both sides,
// open ends and stones beyond one gap. Keep the original weight table.
// Stop looking beyond a gap after three matches (enough for a threat).
const offsets = Array.from({length: 25}, (_, i) => 48 + i % 5 + 23 * Math.floor(i / 5));
const engine = `DEF PROCengine
LOCAL pass%
DIM code% 287,steps% 7,near% 24
!steps%=&E917FF01:steps%!4=&EA16E818
FOR pass%=0 TO 24:READ near%?pass%:NEXT
DATA ${offsets.join(',')}
FOR pass%=0 TO 2 STEP 2
P%=code%
[OPT pass%
.seek% INC &70:BNE same%:INC &71
.same% LDY #96:LDA (&70),Y:CMP #4:BEQ done%
CMP #0:BNE seek%:LDX #24
.nearby% LDY near%,X:LDA (&70),Y:BEQ more%:CMP #3:BCC done%
.more% DEX:BPL nearby%:BMI seek%
.done% RTS
.wins% JSR seek%:CMP #4:BEQ done%
LDA #1:JSR rank%:LDA &77:STA &7D
LDA #2:JSR rank%:LDA &77:ORA &7D:BEQ wins%:RTS
.rank% STA &7C:LDA #0:STA &74:STA &75:STA &76:STA &77:LDX #7
.axis% LDA #0:STA &78:STA &79:STA &7A:STA &7B
.side% LDY #96
.run% JSR step%:CMP &7C:BNE edge%
INC &78:LDA &78:CMP #4:BCC run%:INC &77:RTS
.edge% CMP #0:BNE closed%:INC &79
LDA #1:STA &7B
.gap% CLC:LDA &7B:ADC &78:CMP #4:BCS closed%
JSR step%:CMP &7C:BNE closed%:INC &7B:BNE gap%
.closed% TXA:AND #1:BEQ pair%
LDA &7B:STA &7A:LDA #0:STA &7B:DEX:JMP side%
.pair% LDY &79:BEQ skip%
LDA &7A:JSR threat%:LDA &7B:JSR threat%
CPY #2:BNE once%:INY
.once% TXA:PHA:LDX &78
.add% CLC:LDA &74:ADC lo%,X:STA &74:LDA &75:ADC hi%,X:STA &75:DEY:BNE add%
PLA:TAX
.skip% DEX:BMI done2%:JMP axis%
.done2% RTS
.step% TYA:CLC:ADC steps%,X:TAY:LDA (&70),Y:RTS
.threat% CLC:ADC &78:CMP #4:BCC back%:INC &76
.back% RTS
.lo%
]
!P%=&845F0C01:P%=P%+4
[OPT pass%
.hi%
]
!P%=&03000000:P%=P%+4
NEXT
IF P%>code%+288 STOP
ENDPROC`;
