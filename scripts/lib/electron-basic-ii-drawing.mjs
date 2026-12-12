// SPDX-License-Identifier: BSD-3-Clause
export {turtle} from './electron-basic-ii-turtle.mjs';

// MODE 5 supplies three inks. Keep all 512 undoable marks, symmetry,
// brush sizes and both input schemes. X and Y are multiples of eight
// and four respectively. The last two bytes hold ink/type and mirror/width.
export function sketch (slim, language) {
    const tr = (en, de) => language === 'de' ? de : en;
    const edit = (before, after) => {
        const block = before instanceof RegExp ? slim.match(before)?.[0] : before;
        if (!block || slim.split(block).length !== 2) throw Error('Review SKETCH adaptation ' + before);
        slim = slim.replace(block, () => after);
    };
    edit(/MODE 9[^]*?COLOUR 128:COLOUR 7/, 'MODE 5\nCOLOUR 128:COLOUR 3');
    edit('IF NOT bm% DIM h%(511,7):bm%=TRUE', 'DIM h% 3071:PROCwriter:pal%=0');
    edit('bc%=FNav(b%+dx%,64,1216)', 'bc%=FNav(b%+dx%+4*SGN(dx%)*(j% DIV 4 MOD 2),64,1216)');
    edit(/h%\(f%,0\)=x%[^]*?h%\(f%,7\)=aj%/, `LOCAL p%
p%=h%+6*f%
?p%=x% DIV 8:p%?1=y% DIV 4:p%?2=b% DIV 8:p%?3=c% DIV 4
p%?4=l%+4*g%:p%?5=o%+4*aj%`);
    edit('01234567', '0123');
    edit(/d\$="(?:Ink|Farbe): "\+FNbz\$\(l%\)/,
        'd$="' + tr('Ink ', 'Farbe ') + '"+STR$(l%)');
    edit('IF a$="U" PROCca', 'IF a$="V" pal%=(pal%+1) MOD 4:PROCpal\nIF a$="U" PROCca');
    edit('b%=h%(f%,0)\nc%=h%(f%,1)', 'b%=8*h%?(6*f%):c%=4*h%?(6*f%+1)');
    edit('b%=h%(f%,2)\nc%=h%(f%,3)', 'b%=8*h%?(6*f%+2):c%=4*h%?(6*f%+3)');
    // Toggle the same XOR crosshairs before and after each edit. Only
    // redraw previous marks when undoing, editing a preview, or returning.
    edit('IF NOT aa% AND e%>0 PROCbl:PROCaz\nIF NOT aa% PROCat',
        'IF NOT aa% PROCbj\nIF NOT aa% AND e%>0 PROCbl:PROCat:PROCaz');
    edit('bs%=aa%\nPROCby(a$)', 'bs%=aa%\nIF NOT bs% PROCbj\nPROCby(a$)');
    edit('ELSE\nPROCat\nPROCaz', 'ELSE\nIF ai% OR e%>0 THEN PROCat ELSE IF s% PROCcd(f%-1)\nPROCaz');
    edit(/DEF PROCbi\n[^]*?DEF PROCbt/, `DEF PROCbi
VDU 22,5:OFF:PROCpal
COLOUR 3:PRINT TAB(0,0);"SKETCH  H ${tr('help Q quit', 'Info Q Ende')}";
GCOL 0,3:RECTANGLE 48,144,1184,672
PRINT TAB(0,27);"0 ${tr('rub', 'Rad')} ";
COLOUR 1:PRINT "1 ";:COLOUR 2:PRINT "2 ";:COLOUR 3:PRINT "3  8 ${tr('move', 'Geh')}";
PRINT TAB(0,28);"${tr('E width R mirror V', 'E Dicke R Spiegel V')}";
PRINT TAB(0,29);"${tr('P pen +/- step F row', 'P Stift +/- F Zeile')}";
PRINT TAB(0,30);"${tr('L B O T G U/Y C new', 'L B O T G U/Y C neu')}";
PROCat:PROCaz
ENDPROC
DEF PROCpal
LOCAL i%
FOR i%=1 TO 3:VDU 19,i%,VAL(MID$("127637457167",pal%*3+i%,1)),0,0,0:NEXT
ENDPROC
DEF PROCat
LOCAL i%
GCOL 0,0:RECTANGLE FILL 56,148,1168,664
IF f% THEN FOR i%=0 TO f%-1:PROCcd(i%):NEXT
IF e%>0 AND FNbe THEN
ink%=l%:GCOL 0,l%
PROCbt(q%,r%,b%,c%,FNbq,o%,aj%)
ENDIF
ENDPROC
DEF PROCcd(p%)
LOCAL t%,u%
p%=h%+6*p%:t%=p%?4:u%=p%?5
ink%=t% MOD 4:GCOL 0,ink%
PROCbt(8*?p%,4*p%?1,8*p%?2,4*p%?3,t% DIV 4,u% MOD 4,u% DIV 4)
ENDPROC
DEF PROCbt`);
    edit(/DEF FNce[^]*?IF g%>=8 THEN/, `DEF PROCax(x%,y%,v%,w%,g%,k%)
LOCAL ag%,ah%
IF g%=6 OR g%=7 THEN
A%=ink%:X%=v% DIV 8:Y%=w% DIV 4:?&7F=g%-6:CALL fill%
IF ?&7E d$="${tr('Fill limit. U to undo.', 'Fuellgrenze. U zurueck.')}"
ENDPROC
ENDIF
IF g%>=8 THEN`);
    // Trace both halves as joined chords, or paint horizontal spans.
    edit(/IF g%=3 ELLIPSE[^]*?DEF PROCcf/, `IF g%=3 OR g%=5 PROCoval(x%,y%,ag%,ah%,g%)
ENDPROC
DEF PROCoval(x%,y%,w%,h%,g%)
LOCAL i%,a%,b%,t%,p%,z%,r%
r%=h% DIV 2:p%=x%+w% DIV 2:z%=y%
FOR i%=0 TO h% STEP 4
t%=w%*SQR(1-((i%-r%)/r%)^2)/2
a%=x%+w% DIV 2-t%:b%=a%+2*t%
IF g%=5 THEN MOVE a%,y%+i%:DRAW b%,y%+i% ELSE MOVE p%,z%:DRAW a%,y%+i%:MOVE 2*x%+w%-p%,z%:DRAW 2*x%+w%-a%,y%+i%
p%=a%:z%=y%+i%
NEXT
ENDPROC
DEF PROCcf`);
    edit(/DEF FNbz[^]*?DEF PROCcc/, `DEF PROCaz
LOCAL m$
m$="${tr('Draw', 'Stift')}"
IF ae% m$="${tr('Row', 'Zeile')}"
IF NOT ab% m$="${tr('Move', 'Gehen')}"
IF ad% m$=">"+m$
IF e%>0 m$=MID$("LBOTG",e%,1)+" "+STR$(ABS(b%-q%))+"x"+STR$(ABS(c%-r%))
PRINT TAB(0,1);LEFT$(m$+"         ",10);" ";l%;" ";f%;"/512";
PRINT TAB(0,2);LEFT$("X"+STR$(b%)+" Y"+STR$(c%)+" +/-"+STR$(j%)+"     ",20);
PRINT TAB(0,3);"E";aj%+1;" R";MID$("-XY+",o%+1,1);" V";pal%+1;" ${tr('Enter dot', 'Enter .')}  ";
PRINT TAB(0,4);LEFT$(d$+STRING$(40," "),40);
ENDPROC
DEF PROCbj
GCOL 3,3
PROCbh(b%,c%)
IF (o% AND 1)<>0 AND b%<>640 PROCbh(1280-b%,c%)
IF (o% AND 2)<>0 AND c%<>480 PROCbh(b%,960-c%)
IF o%=3 AND b%<>640 AND c%<>480 PROCbh(1280-b%,960-c%)
IF e%>0 MOVE q%-8,r%-8:PLOT 9,16,0:PLOT 9,0,16:PLOT 9,-16,0:PLOT 9,0,-16
ENDPROC
DEF PROCbh(x%,y%)
MOVE x%-16,y%:DRAW x%-8,y%:MOVE x%+8,y%:DRAW x%+16,y%
MOVE x%,y%-12:DRAW x%,y%-4:MOVE x%,y%+4:DRAW x%,y%+12
ENDPROC
DEF PROCcc`);
    edit('DEF PROCcc\nCLS', 'DEF PROCcc\nVDU 22,4:OFF');
    edit(/PRINT TAB\(1,9\);.*/, 'PRINT TAB(1,9);"' + tr('R mirrors. V rotates the palette.', 'R spiegelt. V wechselt die Palette.') + '"');
    return slim.replaceAll('1 to 7', '1 to 3').replaceAll('1 bis 7', '1 bis 3')
        .replaceAll('1-7', '1-3').replaceAll('0-7', '0-3').replaceAll('6 T K K K', '1 T K K K')
        .replaceAll('5 G', '2 G')
        .replace(/^COLOUR [367]$/gm, 'COLOUR 1').trimEnd() + '\n' + fill;
}

// The Electron has no PLOT 133. Scan a run of black pixels left to right,
// enqueueing one seed per adjacent black span. Clip to the inside of the
// frame, independently of its colour. The 1024-entry worklist grows from
// an aligned page. Stop and signal if a very complex picture exhausts it.
// &70/71 = stack pointer, &72/73 = screen, &74 = row, &75 = active pen,
// &76/77 = span ends, &78 = previous pixel, &7E = overflow, &7F = bucket.
const fill = `DEF PROCwriter
LOCAL i%,p%
DIM code% 299,work% 2302,lo% 204,hi% 204,flag% 3,pen% 3
work%=(work%+255) AND &FF00
!flag%=&11224488
FOR i%=37 TO 203
p%=&5800+320*((255-i%) DIV 8)+(255-i%) MOD 8
lo%?i%=p%:hi%?i%=p% DIV 256
NEXT
FOR i%=0 TO 2 STEP 2
P%=code%
[OPT i%
.fill% STY &74:STA &75:LDA #0:STA &70:STA &7E
LDA #(work% DIV 256):STA &71
LDA &75:AND #2:ASL A:ASL A:ASL A:STA pen%+3:LDA &75:AND #1:ORA pen%+3:STA pen%+3
ASL A:STA pen%+2:ASL A:STA pen%+1:ASL A:STA pen%
JSR push%
.pop% LDA &70:BNE get%:LDA &71:CMP #(work% DIV 256):BEQ done%:DEC &71
.get% DEC &70:DEC &70:LDY #1:LDA (&70),Y:STA &74:DEY:LDA (&70),Y:TAX
JSR pixel%:BNE pop%
.left% DEX:CPX #7:BCC start%:JSR pixel%:BEQ left%
.start% INX:STX &76
.paint% JSR pixel%:BNE end%
TXA:AND #3:TAY:LDA pen%,Y:LDY #0:ORA (&72),Y:STA (&72),Y
INX:CPX #154:BCC paint%
.end% STX &77:LDA &7F:BEQ done%
DEC &74:LDA &74:CMP #37:BCC below%:JSR scan%
.below% INC &74:INC &74:LDA &74:CMP #204:BCS pop%
JSR scan%:JMP pop%
.done% RTS
.scan% LDA #1:STA &78:LDX &76
.look% JSR pixel%:BNE used%:LDA &78:BEQ nextp%:JSR push%:LDA #0
.used% STA &78
.nextp% INX:CPX &77:BCC look%:RTS
.push% LDA &71:CMP #(work% DIV 256+8):BCC room%:STA &7E:RTS
.room% LDY #0:TXA:STA (&70),Y:INY:LDA &74:STA (&70),Y
INC &70:INC &70:BNE done%:INC &71:RTS
.pixel% LDY &74:TXA:AND #&FC:ASL A:STA &72
LDA hi%,Y:ADC #0:STA &73:CLC:LDA lo%,Y:ADC &72:STA &72:BCC test%:INC &73
.test% TXA:AND #3:TAY:LDA flag%,Y:LDY #0:AND (&72),Y:RTS
]
NEXT
IF P%>code%+300 STOP
ENDPROC`;
