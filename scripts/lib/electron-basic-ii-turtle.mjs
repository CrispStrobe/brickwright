// SPDX-License-Identifier: BSD-3-Clause

// Two pages grow inwards from opposite ends of a shared stroke buffer.
// Keep FREE in colour (MODE 5) and switch to the 40-column MODE 4 for
// GRID, so that PAINT has room for all 30 x 20 character positions.
// Both modes start their video memory at &5800. VDU 22 preserves the heap.
export function turtle (slim, language) {
    const section = (first, next) => {
        const start = slim.indexOf('\nDEF ' + first);
        const end = slim.indexOf('\nDEF ' + next);
        if (start < 0 || end <= start) throw Error('Review TURTLE adaptation at ' + first);
        return slim.slice(start + 1, end);
    };
    // Retain page poses and last commands independently. Stamp/ink,
    // count and pen pack into a single exact integer for command undo.
    const main = `REM SPDX-License-Identifier: BSD-3-Clause
PROCmain
END
DEF PROCmain
LOCAL g$
MODE 5
DIM a%(511),ab(31,3),bb$(7),ao$(7),ce%(7),op% 15,arg(15)
ex=1:ey=1:ez=90:fa%=TRUE:fb%=2
cc%=FALSE:q%=FALSE:fc%=0:fd%=0:fe%=0:ff$="":ct$=""
PROCbk(0):PROCdr
REPEAT
PROCen
g$=FNg$
PROCeo(g$)
UNTIL cc%
ON
ENDPROC
DEF PROCdr
PROCds
ag%=0:w%=0:as%=0:ap%=TRUE:bc%=2
e$="~Try GRID. H help|GRID testen. H Hilfe~":bl$=""
ENDPROC
DEF PROCcp(dt%)
IF q%<>dt% THEN
SWAP ag%,fd%
SWAP w%,fe%
SWAP n,ex:SWAP o,ey:SWAP s,ez
SWAP ap%,fa%:SWAP bc%,fb%
SWAP bl$,ff$:SWAP as%,fc%
q%=dt%
ENDIF
IF q% THEN e$="F 3;R 90;F 5" ELSE e$="FREE"
ENDPROC
DEF PROCbk(bm%)
bk%=bm% MOD 5
av%=VAL(MID$("0621300115",1+bk%*2,2))
aw%=VAL(MID$("0415012010",1+bk%*2,2))
ENDPROC
DEF FNdu
=(n=av% AND o=aw%)`;
    const route = section('FNdv', 'PROCeo');
    const commands = `DEF PROCeo(g$)
LOCAL cw,cx,cy,cz%,da%,db%,dc%
at%=FALSE:au%=FALSE
IF LEN(g$)>120 e$="~120 characters max.|Max. 120 Zeichen.~":ENDPROC
g$=FNaf$(g$)
IF g$="" ENDPROC
IF g$="GRID" PROCcp(TRUE):ENDPROC
IF g$="FREE" PROCcp(FALSE):ENDPROC
IF q% AND g$="NEXT" PROCbk(bk%+1):e$="?":ENDPROC
IF q% AND g$="?" e$=FNfh$:ENDPROC
bl$=g$
IF g$="Q" OR g$="QUIT" cc%=TRUE:ENDPROC
IF g$="H" OR g$="HELP" OR g$="LIST" PROChelp:ENDPROC
IF LEFT$(g$,3)="TO " OR LEFT$(g$,5)="EDIT " OR LEFT$(g$,5)="DROP " PROCfj(g$):ENDPROC
IF g$="Z" OR g$="UNDO" PROCfk:ENDPROC
IF g$="C" OR g$="CLEAR" PROCdr:ENDPROC
IF g$="SQUARE" AND q% g$="REPEAT 4 [F 5;R 90]"
IF g$="SQUARE" g$="REPEAT 4 [F 140;L 90]"
IF g$="STAR" g$="REPEAT 5 [F 220;R 144]"
cw=n:cx=o:cy=s:dc%=as%:cz%=ap%:da%=bc%:db%=ag%
go%=TRUE:f%=TRUE:ee%=576:PROCef(g$,"")
IF NOT f% n=cw:o=cx:s=cy:as%=dc%:ap%=cz%:bc%=da%:ag%=db%:ENDPROC
IF n<>cw OR o<>cx OR s<>cy OR ap%<>cz% OR bc%<>da% OR ag%<>db% OR as%<>dc% THEN
IF w%=16 THEN
FOR i%=0 TO 14
FOR j%=0 TO 3
ab(i%-16*q%,j%)=ab(i%-16*q%+1,j%)
NEXT:NEXT
w%=15
ENDIF
i%=w%-16*q%
ab(i%,0)=cw:ab(i%,1)=cx:ab(i%,2)=cy
ab(i%,3)=db%+1024*ABS(cz%)+2048*da%+8192*dc%
w%+=1
ENDIF
e$="~Done. Z undo|Fertig. Z zurueck~"
IF q% AND FNdu e$="~On target! NEXT|Im Ziel! NEXT~"
IF at% e$="~Stopped at edge|Am Rand gestoppt~"
IF au% e$="~512 lines full|512 Striche voll~"
ENDPROC
DEF PROCfk
IF w%=0 e$="~Nothing to undo|Nichts zurueck~":ENDPROC
w%-=1:i%=w%-16*q%
n=ab(i%,0):o=ab(i%,1):s=ab(i%,2):j%=ab(i%,3)
ag%=j% MOD 1024:ap%=-(j% DIV 1024 MOD 2):bc%=j% DIV 2048 MOD 4:as%=j% DIV 8192
e$="~Undone|Zurueck~"
ENDPROC`;
    // Strokes are append-only until the next command, so any error can
    // roll back the whole command by restoring the pose and line count.
    // Parse a plain REPEAT body once. Its 16 operations fit in 96 bytes.
    // Calls and FOR expressions can change per iteration. Never replay
    // the cache across a DO, which may itself have populated that cache.
    const parser = section('FNdd', 'PROCfl')
        .replace('FOR h%=0 TO 7\nIF bb$(h%)=ad$ THEN =h%\nNEXT\n=-1',
            'h%=0\nWHILE h%<8\nIF bb$(h%)=ad$ THEN =h%\nh%+=1\nENDWHILE\n=-1')
        .replace('FOR i%=1 TO LEN(ad$)', 'i%=1\nWHILE i%<=LEN(ad$)')
        .replace('NEXT\nh%=FNdd(ad$)', 'i%+=1\nENDWHILE\nh%=FNdd(ad$)')
        .replace(/IF NOT FNaz\(by\$\) THEN\n[^]*?ENDIF\nk=VAL\(by\$\)/, 'k=0:IF FNaz(by$) k=VAL(by$)')
        .replace(/IF ci%<7 .*\nch\$=/, 'ch$="":IF ci%>=7 ch$=')
        .replace(/v%=0:k=0\n[^]*?IF j\$="I"/, `v%=0:k=0
IF INSTR(j$,"|")=0 THEN
IF INSTR("|F|FD|FORWARD|B|BK|BACK|","|"+j$+"|") v%=1
IF INSTR("|L|LT|LEFT|R|RT|RIGHT|","|"+j$+"|") v%=2
IF INSTR("|U|PU|PENUP|","|"+j$+"|") v%=3
IF INSTR("|D|PD|PENDOWN|","|"+j$+"|") v%=4
ENDIF
IF j$="I"`)
        .replace('bp%=0', 'go%=FALSE')
        .replace('eh%=bp%', 'eh%=go%')
        .replace('IF ch$="N" bp%=eh%', `IF f% AND de%>1 AND NOT dg% AND INSTR(eg$,"DO ")=0 THEN
ee%-=(de%-1)*df%
IF ee%<0 f%=FALSE:e$="~576 moves max.|Max. 576 Befehle~"
IF go% AND f% THEN
FOR rep%=2 TO de%
FOR step%=0 TO df%-1
PROCdo(op%?step%,arg(step%))
NEXT:NEXT
ENDIF
bm%=de%
ENDIF
go%=eh%`)
        .replace('d$=MID$(d$,ci%+6)', 'd$=MID$(d$,ci%+6)\nIF ch$="N" go%=FALSE')
        .replace('REPEAT\nay%=', 'ay%=1\nWHILE ay%<>0 AND f%\nay%=')
        .replace('UNTIL ay%=0 OR NOT f%', 'ENDWHILE')
        .replace('ce%(h%)=TRUE', 'IF (!4 AND &FFFF)-(!2 AND &FFFF)<1100 f%=FALSE:e$="~Recipe too deep|Zu tief verschachtelt~":ENDPROC\nce%(h%)=TRUE')
        .replace('FOR u%=1 TO LEN(d$)+1', 'u%=1\nWHILE u%<=LEN(d$)+1')
        .replace('NEXT\n=STR$(ck+ba)', 'u%+=1\nENDWHILE\n=STR$(ck+ba)')
        .replace('k=FNae(ac$)', 'k=VAL(ac$)')
        .replace('dp%(bp%)=v%:bv(bp%)=k\nbp%+=1', `op%?(df%-1)=v%:arg(df%-1)=k
IF go% PROCdo(v%,k)
ENDPROC
DEF PROCdo(v%,k)
IF at% OR au% ENDPROC
IF v%=1 PROCea(k)
IF v%=2 PROCeb(k)
IF v%=3 ap%=FALSE
IF v%=4 ap%=TRUE
IF v%=5 bc%=k
IF v%=6 PROCds
IF v%=8 as%=k
IF v%=7 THEN
i%=0
WHILE i%<32 AND NOT au% AND NOT at%
PROCea(8+i%*5)
IF NOT au% AND NOT at% PROCeb(89)
i%+=1
ENDWHILE
ENDIF`);
    // FREE packs two 15-bit pixel addresses and three possible inks
    // (complement the word for ink 3). GRID packs two 10-bit positions,
    // seven ASCII bits and two ink bits. Live poses remain full precision.
    const strokes = `DEF FNpt(x,y)
=x DIV 8+160*(y DIV 4-56)
DEF PROCea(an)
LOCAL a%
IF ap% AND ag%+fd%>=512 au%=TRUE:ENDPROC
PROCft(an)
IF NOT ap% OR (n=bw AND o=bx) ENDPROC
IF q% THEN
a%(511-ag%)=bw+32*bx+1024*as%+131072*(n+32*o+1024*bc%)
ELSE
a%=FNpt(bw,bx)+32768*FNpt(n,o)
IF bc%=2 a%+=&40000000
IF bc%=3 a%=NOT a%
a%(ag%)=a%
ENDIF
ag%+=1
ENDPROC`;
    const movement = section('PROCft', 'FNae') + '\n' + section('FNaf', 'FNfi');
    const editor = `DEF FNg$
LOCAL d$,z%,k%,a%
d$=ct$:ct$="":z%=LEN(d$)
k%=0
WHILE k%<>13
a%=FNbe(z%-17,0,120)
PRINT TAB(0,30);">";LEFT$(MID$(d$,a%+1)+STRING$(19," "),19);
PRINT TAB(1+z%-a%,30);:ON:k%=GET:OFF
IF k%=139 AND LEN(d$)=0 d$=bl$:z%=LEN(d$)
IF k%=138 THEN =""
IF k%=136 AND z%>0 z%-=1
IF k%=137 AND z%<LEN(d$) z%+=1
IF (k%=8 OR k%=127) AND z%>0 d$=LEFT$(d$,z%-1)+MID$(d$,z%+1):z%-=1
IF k%>=97 AND k%<=122 k%-=32
IF k%>=32 AND k%<=126 AND LEN(d$)<121 d$=LEFT$(d$,z%)+CHR$(k%)+MID$(d$,z%+1):z%+=1
ENDWHILE
=d$`;
    const display = `DEF PROCen
LOCAL i%,a%,b%,c%,x%,y%,m%,d%,j%
IF q% THEN
VDU 22,4:OFF
PRINT "GRID  ? ~route|Weg~   NEXT    FREE"
PRINT "F 3;R 90;F 5   PAINT X    LINE"
FOR i%=1 TO 20
PRINT TAB(1,23-i%);i%;TAB(5,23-i%);STRING$(30,".");
NEXT
PRINT TAB(5,23);"1   5   10   15   20   25   30"
PRINT TAB(22,25);"~Goal|Ziel~ ";av%;",";aw%
PRINT TAB(4+av%,23-aw%);"*"
ELSE
VDU 22,5,19,1,7,0,0,0,19,2,6,0,0,0,19,3,3,0,0,0:OFF
PRINT "TURTLE H LIST GRID"
PRINT "SQUARE STAR SPIRAL"
GCOL 0,1:MOVE 32,224:DRAW 1248,224:DRAW 1248,928:DRAW 32,928:DRAW 32,224
ENDIF
i%=0
WHILE i%<ag%
IF q% THEN
a%=a%(511-i%):b%=a% DIV 131072 MOD 1024:m%=a% DIV 1024 MOD 128:a%=a% MOD 1024
IF m% THEN
d%=SGN(b% MOD 32-a% MOD 32)+32*SGN(b% DIV 32-a% DIV 32)
FOR j%=a% TO b%-d% STEP d%
PRINT TAB(4+j% MOD 32,23-j% DIV 32);CHR$(m%);
NEXT
ELSE
MOVE 144+32*(a% MOD 32),272+32*(a% DIV 32)
DRAW 144+32*(b% MOD 32),272+32*(b% DIV 32)
ENDIF
ELSE
a%=a%(i%):c%=1
IF a%<0 a%=NOT a%:c%=3
IF a%>=&40000000 c%=2:a%-=&40000000
b%=a% DIV 32768:a%=a% MOD 32768
GCOL 0,c%:MOVE 8*(a% MOD 160),224+4*(a% DIV 160)
DRAW 8*(b% MOD 160),224+4*(b% DIV 160)
ENDIF
i%+=1
ENDWHILE
x%=n:y%=o
IF q% x%=144+32*n:y%=272+32*o
GCOL 3,3
FOR i%=-140 TO 140 STEP 140
MOVE x%,y%:DRAW x%+18*COS(RAD(s+i%)),FNbe(y%+18*SIN(RAD(s+i%)),224,944)
NEXT
PRINT TAB(0,25);INT(n);",";INT(o);" @";INT(s);" ";bc%;MID$("^-",1-ap%,1);
IF as% PRINT CHR$(as%);
PRINT TAB(0,26);ag%;"/";512-fd%;" Z C H LIST Q";
PRINT TAB(0,27);LEFT$(e$,40);
PRINT TAB(0,29);LEFT$(bl$,19);
ENDPROC`;
    const help = `DEF PROChelp
VDU 22,4:OFF
PRINT "F 100;L 90;B 20;R 30    U/D    INK 1-3"
PRINT "GRID  ?  NEXT  PAINT X  LINE     FREE"
PRINT "HOME  STAR  SPIRAL  SQUARE   Z   CLEAR"
PRINT "TO BOX REPEAT 4 [F N;R 90]"
PRINT "DO BOX 3    EDIT BOX   DROP BOX"
PRINT "IF 2+2=4 THEN F 2*3"
PRINT "GRID: FOR I=1 TO 4:PROCFORWARD(I):NEXT"
PRINT "~Up recall, Down cancel. Q quit.|Hoch letzter, Ab Abbruch. Q Ende.~"
PRINT "~Z undo   16 commands on each page|Z zurueck   16 Befehle je Seite~"
PRINT "~512 lines shared. C clears one page.|512 Linien. C leert eine Seite.~"
FOR i%=0 TO 7
PRINT TAB(0,10+i%*2);i%+1;" ";bb$(i%)
PRINT LEFT$(ao$(i%),38)
NEXT
i%=GET:cc%=(i%=81 OR i%=113)
ENDPROC`;
    return [main, section('PROCds', 'PROCdr'), route, commands, parser, strokes, movement, editor,
        display, section('FNbe', 'PROCbh'), help].join('\n')
        .replace(/~([^|~]+)\|([^~]+)~/g, (_, en, de) => language === 'de' ? de : en);
}
