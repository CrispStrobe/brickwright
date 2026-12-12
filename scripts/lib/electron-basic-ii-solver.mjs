// SPDX-License-Identifier: BSD-3-Clause
// Encode the project's seven 15x9 maps and four 30x20 choices at build time.
// Six wall bits per printable character. Coordinates count from bottom left.
// Keep the seeded depth-first tunnel generator out of the resident program.
export function solverMap (level) {
    const big = level > 7;
    const width = big ? 30 : 15;
    const height = big ? 20 : 9;
    let start = 33;
    let end = width + 32 * height;
    const walls = new Set();
    const add = (x, y) => walls.add(x + 32 * y);
    const gap = (x, y) => walls.delete(x + 32 * y);
    if (level === 1 || level === 8) {
        if (big) {
            start = 68;
            end = 454;
        }
        for (let y = big ? 4 : 2; y <= (big ? 16 : 8); y += big ? 3 : 2) {
            const gate = big ? (y % 2 ? 3 : 25) : (y % 4 === 2 ? 15 : 1);
            for (let x = 1; x <= width; x++) {
                if (x === gate) continue;
                add(x, y);
                if (big && !(x % 5)) add(x, y + 1);
            }
        }
        if (big) {
            gap(29, 7);
            for (let x = 27; x < 30; x++) add(x, 9);
        }
    }
    if (level === 3) {
        for (let x = 4; x <= 12; x += 4) {
            for (let y = 1; y <= 9; y++) if (y !== 2 && y !== 8) add(x, y);
        }
    }
    if (level === 4) {
        for (let x = 1; x <= 12; x++) add(x, 5);
        start = 68;
        end = 262;
    }
    if (level === 5 || level === 7) {
        for (let x = 3; x <= 13; x += 2) {
            for (let y = 1; y <= 9; y++) if (level === 5 ? y !== 2 + (3 * x) % 7 : y > 1 && y < 9) add(x, y);
        }
    }
    if (level === 6) {
        for (let y = 2; y <= 8; y += 2) for (let x = 2; x <= 14; x += 2) add(x, y);
    }
    if (level === 6 || level === 7) {
        start = 161;
        end = 175;
    }
    if (level === 9) {
        for (let y = 1; y <= 20; y++) for (let x = 1; x <= 30; x++) add(x, y);
        const stack = [33];
        let seed = 73;
        walls.delete(33);
        while (stack.length) {
            const pos = stack.at(-1);
            seed = (seed * 251 + 17) % 65521;
            const first = Math.floor(seed / 16381);
            const step = Array.from({length: 4}, (_, i) => [1, 32, -1, -32][(first + i) % 4])
                .find(d => walls.has(pos + 2 * d) && (pos + 2 * d) % 32 !== 31);
            if (step) {
                walls.delete(pos + step);
                walls.delete(pos + step * 2);
                stack.push(pos + step * 2);
            } else stack.pop();
        }
        gap(30, 19);
        gap(30, 20);
    }
    if (level === 10) {
        end = 336;
        for (let a = 2; a <= 8; a += 2) {
            const b = 31 - a;
            const c = 21 - a;
            for (let x = a; x <= b; x++) { add(x, a); add(x, c); }
            for (let y = a; y <= c; y++) { add(a, y); add(b, y); }
            if (a % 4) { gap(a, c - 1); gap(b - 2, a); } else { gap(a + 1, a); gap(b, c - 2); }
        }
    }
    return {width, height, start, end, walls};
}

function mapData (n) {
    const {width, height, start, end, walls} = solverMap(n);
    let encoded = '';
    for (let y = 1; y <= height; y++) {
        for (let x = 1; x <= width; x += 6) {
            let value = 0;
            for (let bit = 0; bit < 6; bit++) if (walls.has(x + 32 * y + bit)) value |= 1 << bit;
            encoded += String.fromCharCode(48 + value);
        }
    }
    return 'DATA ' + start + ',' + end + ',"' + encoded + '"';
}

// The queue stores pointers to the cell one row below the centre. Y=32
// selects the centre and 0,31,33,64 reach its neighbours. A guard wall
// surrounds the field, so each open cell enters the 600-word FIFO once.
// &70/72 are head/tail, &74 the current cell, &76 the exit, &78 status.
// Direction codes 1..4 lead back to the parent. Bit 3 marks expansion.
const engine = `DEF PROCcode
LOCAL i%
DIM mc% 367,ofs% 3,rel% 3,turn% 3,bit% 3
!ofs%=&21401F00:!turn%=&1F002140:!bit%=&08040201
FOR i%=0 TO 2 STEP 2
P%=mc%
[OPT i%
.init% LDX #0
.lp% LDA w%,X:AND #128:STA v%,X
LDA w%+256,X:AND #128:STA v%+256,X
CPX #192:BCS tail%
LDA w%+512,X:AND #128:STA v%+512,X
.tail% INX:BNE lp%:RTS
.one% LDY #0:LDA (&70),Y:STA &74:INY:LDA (&70),Y:STA &75
JSR inc%:LDY #32:LDA (&74),Y:ORA #8:STA (&74),Y
LDA &74:CMP &76:BNE expand%:LDA &75:CMP &77:BNE expand%
INC &78:RTS
.expand% LDX #3
.try% LDY ofs%,X:LDA (&74),Y:BNE skip%
TXA:EOR #3:CLC:ADC #1:STA (&74),Y
TYA:LDY #0:CLC:ADC &74:STA (&72),Y
INY:LDA &75:ADC #0:STA (&72),Y
SEC:LDY #0:LDA (&72),Y:SBC #32:STA (&72),Y
INY:LDA (&72),Y:SBC #0:STA (&72),Y
INC &72:BNE plus%:INC &73
.plus% INC &72:BNE skip%:INC &73
.skip% DEX:BPL try%
LDA &70:CMP &72:BNE ok%:LDA &71:CMP &73:BNE ok%:DEC &78
.ok% RTS
.inc% INC &70:BNE inc2%:INC &71
.inc2% INC &70:BNE ok%:INC &71:RTS
.all% JSR one%:LDA &78:BEQ all%:RTS
.row% LDY #1
.cell% LDA (&7A),Y:BMI wall%
LDX &7D:BMI trail%
LDA (&78),Y:BEQ blank%:CMP #14:BEQ route%:CMP #8:BCS seen%
LDA #43:BNE put%
.seen% LDA #111:BNE put%
.route% LDA #42:BNE put%
.trail% CMP #0:BEQ blank%:BNE put%
.wall% LDA #35:BNE put%
.blank% LDA #46
.put% JSR &FFEE:INY:CPY &7C:BCC cell%:RTS
.wipe% LDX #0:LDA #0
.zero% STA q%,X:STA q%+256,X:STA q%+448,X:INX:BNE zero%:RTS
.bot% LDX &78:LDY #32:LDA (&72),Y:AND bit%,X:BNE fail%
LDA (&72),Y:ORA bit%,X:STA (&72),Y
LDX #0
.look% LDA rel%,X:CLC:ADC &78:AND #3:STA &7A:TAY
LDA turn%,Y:TAY:LDA (&70),Y:BPL found%
INX:CPX #4:BCC look%
.fail% LDA #255:STA &78:RTS
.found% LDA &7A:STA &78
TYA:SEC:SBC #32:STA &7B:LDX #0:CMP #128:BCC positive%:DEX
.positive% CLC:ADC &70:STA &70:TXA:ADC &71:STA &71
CLC:LDA &7B:ADC &72:STA &72:TXA:ADC &73:STA &73
INC &76:BNE moved%:INC &77
.moved% LDA &70:CMP &74:BNE test%:LDA &71:CMP &75:BEQ ok2%
.test% LDA &79:BNE bot%
.ok2% RTS
]
NEXT
IF P%>mc%+368 STOP
ENDPROC`;

// The wall byte also holds a seven-bit trail stamp. A separate search
// plane permits hints without losing the trail. The queue doubles as
// robot cycle detection scratch space when running a local rule.
const program = `REM SPDX-License-Identifier: BSD-3-Clause
PROCmain
END
DEF PROCmain
MODE 4
OFF
DIM w% 703,v% 703,q% 1201,u% 511,d%(7)
d%(0)=32:d%(1)=1:d%(2)=-32:d%(3)=-1
d%(4)=33:d%(5)=-31:d%(6)=-33:d%(7)=31
PROCcode
r$="BEST":quit%=0:auto%=0:cmd%=0:last$=""
PROCmap(1)
REPEAT
PROCshow
IF cmd% THEN
IF auto% THEN
k%=INKEY(4)
IF k%<0 THEN PROCstep ELSE auto%=0
IF k%=81 OR k%=113 quit%=-1
ELSE
PROCrun(FNline)
ENDIF
ELSE
IF run% AND st%=0 THEN k%=INKEY(3) ELSE k%=GET
IF k%>=97 AND k%<=122 k%=k%-32
IF k%>=136 AND k%<=139 k%=ASC(MID$("ADSW",k%-135,1))
k$=CHR$(k% AND 255)
IF k$="Q" quit%=-1
IF k%=13 PROCwalk:cmd%=-1
IF k$="T" THEN
IF walk% THEN walk%=0:PROCclear ELSE PROCwalk
ELSE
IF walk% THEN PROCkey ELSE PROCedit
ENDIF
IF run% AND st%=0 PROCnext
ENDIF
UNTIL quit%
ON
CLS
ENDPROC
DEF PROCmap(n%)
LOCAL i%,j%,x%,y%,s$
RESTORE
FOR i%=1 TO n%:READ s%,e%,s$:NEXT
a%=15:b%=9:IF n%>7 a%=30:b%=20
FOR i%=0 TO 700 STEP 4:w%!i%=&80808080:NEXT
i%=0
FOR y%=1 TO b%
FOR x%=1 TO a%
IF (x%-1) MOD 6=0 i%=i%+1:j%=ASC(MID$(s$,i%,1))-48
w%?(32*y%+x%)=(j% AND 1)*128:j%=j% DIV 2
NEXT
NEXT
p%=s%:walk%=0:resume%=0
PROCclear
ENDPROC
DEF PROCclear
run%=0:st%=-1:full%=-1
ENDPROC
DEF PROCedit
LOCAL z%
IF k%>=48 AND k%<=57 THEN PROCmap(k%-48-10*(k%=48)):ENDPROC
IF k$="C" PROCmap(2-9*(a%=30)):ENDPROC
IF k$="R" PROCmap(1):ENDPROC
IF k$="X" PROCclear:ENDPROC
IF k$="P" OR k$="N" THEN
IF st%<>0 PROCstart(s%)
IF k$="N" THEN run%=0:PROCnext ELSE run%=NOT run%
ENDPROC
ENDIF
z%=p%
IF k$="W" z%=p%+32
IF k$="A" z%=p%-1
IF k$="S" z%=p%-32
IF k$="D" z%=p%+1
IF FNin(z%) p%=z%
IF k$<>" " AND k$<>"B" AND k$<>"E" ENDPROC
IF p%=s% OR p%=e% ENDPROC
IF k$=" " w%?p%=(w%?p% AND 128) EOR 128
IF k$="B" s%=p%:w%?p%=0
IF k$="E" e%=p%:w%?p%=0
resume%=0:PROCclear
ENDPROC
DEF FNin(j%)
=j% MOD 32>0 AND j% MOD 32<=a% AND j% DIV 32>0 AND j% DIV 32<=b%
DEF PROCstart(j%)
CALL init%
v%?j%=5:!q%=v%+j%-32
!&70=q%:!&72=q%+2:!&76=v%+e%-32
st%=0:len%=0:full%=-1
ENDPROC
DEF PROCnext
?&78=0:CALL one%
st%=?&78
IF st%=1 PROCpath
ENDPROC
DEF PROCpath
LOCAL j%,c%
j%=e%:len%=0:hint%=-1
WHILE (v%?j% AND 7)<>5
c%=(v%?j% AND 7)-1:hint%=c% EOR 1
v%?j%=14:j%=j%-d%(hint%):len%+=1
ENDWHILE
ENDPROC
DEF PROCbest
PROCstart(m%)
CALL all%
hint%=-1:len%=-1
IF ?&78=1 PROCpath
PROCclear
ENDPROC
DEF PROCwalk
walk%=-1
PROCclear
IF NOT resume% PROCreset ELSE PROCstop
ENDPROC
DEF PROCreset
LOCAL i%
FOR i%=0 TO 700 STEP 4:w%!i%=w%!i% AND &80808080:NEXT
m%=s%:angle%=0:steps%=0:free%=0:mark%=42:down%=-1:undo%=0:top%=0:resume%=-1
PROCbest:best%=len%:PROCstop
h$="[Find E. Turns are free.|Finde E. Drehen kostet nichts.]"
IF best%<0 h$="[No route. T edits the map.|Kein Weg. T zum Bearbeiten.]"
ENDPROC
DEF PROCstop
auto%=0
CALL wipe%
ENDPROC
DEF PROCsave
u%!top%=m%+1024*(angle%+8*(mark%+128*(ABS(down%)+2*(w%?m% AND 127))))
top%=(top%+4) MOD 512:IF undo%<128 undo%+=1
ENDPROC
DEF PROCundo
LOCAL j%
IF undo%=0 h$="[Nothing to undo.|Nichts zum Zuruecknehmen.]":ENDPROC
top%=(top%+508) MOD 512:undo%-=1:j%=u%!top%
IF m%<>j% MOD 1024 steps%-=1
m%=j% MOD 1024:angle%=j% DIV 1024 MOD 8:mark%=j% DIV 8192 MOD 128:down%=-(j% DIV 1048576 MOD 2)
w%?m%=(w%?m% AND 128)+j% DIV 2097152
h$="[Action undone.|Aktion zurueckgenommen.]"
ENDPROC
DEF PROCturn(n%)
LOCAL j%
PROCsave
j%=(2*(angle% MOD 4)+angle% DIV 4+n%+8) MOD 8
angle%=j% DIV 2+4*(j% MOD 2)
h$="[Facing |Richtung ]"+FNdir(angle%)
ENDPROC
DEF FNdir(j%)
=MID$("[N E S W NESESWNW|N O S W NOSOSWNW]",1+2*j%,2)
DEF PROCgo
LOCAL j%
j%=m%+d%(angle%):blocked%=-1
IF NOT FNin(j%) h$="[Edge of map.|Kartenrand.]":ENDPROC
IF NOT free% AND w%?j%>=128 h$="[Wall ahead. Turn or ask for a hint.|Wand voraus. Drehen oder Tipp holen.]":ENDPROC
PROCsave:blocked%=0
IF down% w%?m%=(w%?m% AND 128)+mark%
m%=j%:steps%+=1
h$="[Follow the trail.|Folge der Spur.]"
IF m%<>e% ENDPROC
auto%=0
h$="[Finished! Extra steps |Ziel! Umwege ]"+STR$(steps%-best%)
IF steps%=best% h$="[Finished! A shortest route.|Ziel! Ein kuerzester Weg.]"
IF free% h$="[Free walk. No score.|Frei. Keine Wertung.]"
ENDPROC
DEF PROCkey
IF k$="R" PROCreset:ENDPROC
IF k$="U" PROCundo:ENDPROC
IF k$="G" THEN
IF free% THEN PROCreset ELSE free%=-1:h$="[Walk through walls.|Durch Waende gehen.]"
ENDPROC
ENDIF
IF m%=e% ENDPROC
IF k$="A" PROCturn(-2)
IF k$="D" PROCturn(2)
IF k$="S" PROCturn(4)
IF k$="W" OR k$=" " PROCgo
IF k$<>"H" ENDPROC
IF free% h$="[Use SAFE first.|Erst SAFE eingeben.]":ENDPROC
PROCbest
IF hint%<0 h$="[No route.|Kein Weg.]":ENDPROC
h$="[Hint |Tipp ]"+FNdir(hint%)+"  "+STR$(len%)+" [steps|Schritte]"
ENDPROC
DEF PROCshow
LOCAL i%,j%,y%,x%,g%,a$
IF full% CLS
IF walk% THEN
PRINT TAB(0,0);"SOLVER  X ";m% MOD 32;" Y ";m% DIV 32;"  ";FNdir(angle%);"  ";CHR$(mark%);" ";MID$("PUPD",1-2*down%,2);SPC(5)
PRINT "[Steps |Schritte ]";steps%;"   [Shortest |Minimum ]";best%;"  ";MID$("SAFEFREE",1-4*free%,4);SPC(4)
PRINT TAB(0,26);h$;SPC(39-LEN(h$));
IF cmd% THEN
PRINT TAB(0,27);"H [help|Hilfe]  ? [hint|Tipp]  Z [undo|zurueck]  Q [quit|Ende]"
PRINT "LAB   RULE ";r$;"   STEP   GO   RESET"
PRINT "[Return for keys  Up recalls line|Enter fuer Tasten   Oben letzte Zeile]"
ELSE
PRINT TAB(0,27);"WASD   H [hint|Tipp]  U [undo|zurueck]  R Reset"
PRINT "G Free/Safe   T Editor   Q [quit|Ende]"
PRINT "[Return for commands|Enter fuer Befehle]"
ENDIF
ELSE
PRINT TAB(0,0);"SOLVER  X ";p% MOD 32;" Y ";p% DIV 32;SPC(4)
PRINT TAB(0,1);"WASD  [Space wall|Leer Wand]  B/E  C [clear|leer]  1-9 0"
PRINT TAB(0,26);"P [run/pause|Start/Pause]  N [step|Schritt]  X Stop  Q [quit|Ende]"
PRINT "T [walk|gehen]   [Return for commands|Enter fuer Befehle]"
IF st%=-1 PRINT "[Build a maze or start a search.|Baue ein Labyrinth oder suche.]"
IF st%=0 PRINT "[Explored |Besucht ]";((!&70 AND 65535)-q%) DIV 2;"  [Frontier |Rand ]";((!&72 AND 65535)-(!&70 AND 65535)) DIV 2;SPC(5)
IF st%=1 PRINT "[Shortest route = |Kuerzester Weg = ]";len%;SPC(10)
IF st%=255 PRINT "[No route. Edit a wall.|Kein Weg. Aendere eine Wand.]"
ENDIF
x%=(40-a%) DIV 2:y%=14+b% DIV 2
IF full% THEN
FOR i%=1 TO b%
PRINT TAB(x%,y%-i%);
!&78=v%+32*i%:!&7A=w%+32*i%:?&7C=a%+1:?&7D=st%
CALL row%
NEXT
PROCput(s%,"S"):PROCput(e%,"E")
ENDIF
IF walk% THEN
PROCput(m%,MID$("^>v<1234",angle%+1,1))
ELSE
MOVE (x%+p% MOD 32-1)*32,1020-(y%-p% DIV 32)*32
GCOL 3,1:PLOT 1,28,0:PLOT 1,0,-28:PLOT 1,-28,0:PLOT 1,0,28
ENDIF
full%=-1
ENDPROC
DEF PROCput(j%,a$)
PRINT TAB(x%+j% MOD 32-1,y%-j% DIV 32);a$;
ENDPROC`;

const commands = `DEF FNline
LOCAL l$,k%
REPEAT
PRINT TAB(0,30);">";RIGHT$(l$,37);SPC(38-LEN(RIGHT$(l$,37)));
k%=GET
IF k%=139 l$=last$
IF k%>=97 AND k%<=122 k%=k%-32
IF (k%=8 OR k%=127) AND LEN(l$)>0 l$=LEFT$(l$,LEN(l$)-1)
IF k%>=32 AND k%<=126 AND LEN(l$)<121 l$+=CHR$(k%)
UNTIL k%=13
=l$
DEF FNtrim(a$)
WHILE LEFT$(a$,1)=" "
a$=MID$(a$,2)
ENDWHILE
WHILE RIGHT$(a$,1)=" "
a$=LEFT$(a$,LEN(a$)-1)
ENDWHILE
=a$
DEF FNnum(a$)
LOCAL i%
a$=FNtrim(a$)
IF a$="I" THEN =iter%
IF a$="" OR LEN(a$)>3 THEN =-1
i%=1
WHILE i%<=LEN(a$)
IF INSTR("0123456789",MID$(a$,i%,1))=0 THEN =-1
i%+=1
ENDWHILE
=VAL(a$)
DEF FNexpr(a$)
LOCAL i%,j%,n%,op$,c$,x%,y%
j%=1:op$="+":a$+="+":i%=1
WHILE i%<=LEN(a$)
c$=MID$(a$,i%,1)
IF INSTR("+-*",c$) THEN
n%=FNnum(MID$(a$,j%,i%-j%))
IF n%<0 THEN =-1
IF op$="*" THEN
y%=y%*n%
ELSE
x%+=y%:y%=n%:IF op$="-" y%=-n%
ENDIF
IF ABS(x%)>999 OR ABS(y%)>999 THEN =-1
j%=i%+1:op$=c$
ENDIF
i%+=1
ENDWHILE
=x%+y%
DEF PROCrun(l$)
LOCAL i%,j%,n%,a$,b$,c$,k$,rep%,go%,count%
l$=FNtrim(l$)
IF l$="Q" quit%=-1:ENDPROC
IF l$="H" PROChelp:ENDPROC
IF l$="LAB" PROClab:ENDPROC
IF l$="STEP" OR l$="GO" auto%=(l$="GO"):PROCstep:ENDPROC
PROCstop
IF l$="" cmd%=0:ENDPROC
IF l$="?" k$="H":PROCkey:PROCstop:ENDPROC
IF l$="Z" OR l$="UNDO" PROCundo:ENDPROC
IF l$="RESET" PROCreset:ENDPROC
IF l$="FREE" free%=-1:h$="[Walls open.|Waende offen.]":ENDPROC
IF l$="SAFE" THEN
IF free% PROCreset
ENDPROC
ENDIF
IF LEFT$(l$,5)="RULE " THEN
a$=FNtrim(MID$(l$,6)):h$="[Try RULE RFLB|Beispiel RULE RFLB]"
IF LEN(a$)<>4 ENDPROC
IF a$<>"BEST" AND INSTR(a$,"F")*INSTR(a$,"L")*INSTR(a$,"R")*INSTR(a$,"B")=0 ENDPROC
r$=a$:h$=r$+"  STEP / GO":ENDPROC
ENDIF
iter%=-1
IF LEFT$(l$,4)="BIG " THEN
n%=FNnum(MID$(l$,5)):h$="BIG 0-3"
IF n%<0 OR n%>3 ENDPROC
IF n%=0 THEN PROCmap(11) ELSE PROCmap(n%+7)
PROCwalk:ENDPROC
ENDIF
h$="[Check the line. H for help.|Zeile pruefen. H fuer Hilfe.]"
IF LEN(l$)>120 ENDPROC
last$=l$:rep%=1
IF LEFT$(l$,11)="FOR I=1 TO " AND RIGHT$(l$,5)=":NEXT" THEN
i%=INSTR(l$,":")
IF i%<13 ENDPROC
rep%=FNnum(MID$(l$,12,i%-12))
IF rep%<1 OR rep%>36 ENDPROC
iter%=1:l$=MID$(l$,i%+1,LEN(l$)-i%-5)
ENDIF
go%=0:blocked%=0
WHILE go%<=1
IF iter%>0 iter%=1
j%=1
WHILE j%<=rep%
b$=l$:count%=0
WHILE b$<>""
i%=INSTR(b$+":",":"):n%=INSTR(b$+";",";")
IF n%<i% i%=n%
a$=FNtrim(LEFT$(b$,i%-1)):b$=MID$(b$,i%+1)
count%+=1
IF count%>16 OR a$="" OR RIGHT$(l$,1)=":" OR RIGHT$(l$,1)=";" ENDPROC
IF LEFT$(a$,4)="PROC" THEN
a$=MID$(a$,5):i%=INSTR(a$,"(")
IF i%>0 AND RIGHT$(a$,1)=")" a$=LEFT$(a$,i%-1)+" "+MID$(a$,i%+1,LEN(a$)-i%-1)
ENDIF
i%=INSTR(a$+" "," "):k$=LEFT$(a$,i%-1):c$=FNtrim(MID$(a$,i%+1))
n%=FNexpr(c$)
IF k$="GETMAZE" OR k$="MAZE" THEN
IF count%<>1 OR b$<>"" OR iter%>0 OR n%<1 OR n%>7 ENDPROC
PROCmap(n%):PROCwalk:ENDPROC
ENDIF
IF m%=e% ENDPROC
IF k$="CHANGEPAINT" OR k$="PAINT" THEN
IF LEN(c$)=3 AND LEFT$(c$,1)=CHR$(34) AND RIGHT$(c$,1)=CHR$(34) c$=MID$(c$,2,1)
IF LEN(c$)<>1 OR ASC(c$)=34 ENDPROC
IF go% PROCsave:mark%=ASC(c$):h$="PAINT "+c$
ELSE
IF k$="PENUP" OR k$="PU" OR k$="PENDOWN" OR k$="PD" THEN
IF c$<>"" ENDPROC
IF go% PROCsave:down%=(k$="PD" OR k$="PENDOWN"):h$=k$
ELSE
IF n%<1 OR n%>999 ENDPROC
IF k$="FORWARD" OR k$="F" THEN
WHILE go% AND n%>0 AND NOT blocked% AND m%<>e%
PROCgo:n%-=1
ENDWHILE
IF blocked% ENDPROC
ELSE
IF k$<>"L" AND k$<>"R" AND k$<>"LEFT" AND k$<>"RIGHT" ENDPROC
IF n% MOD 45 OR n%>360 OR (n% MOD 90<>0 AND NOT free%) ENDPROC
IF LEFT$(k$,1)="L" n%=-n%
IF go% PROCturn(n% DIV 45)
ENDIF
ENDIF
ENDIF
ENDWHILE
IF iter%>0 iter%+=1
j%+=1
ENDWHILE
go%+=1
ENDWHILE
ENDPROC
DEF PROChelp
CLS
PRINT "SOLVER   [Commands|Befehle]"
PRINT "MAZE 1-7   BIG 1-3   BIG 0 [blank|leer]"
PRINT "R 90 [right|rechts]  L 90 [left|links]  F 3 [forward|vor]"
PRINT "MAZE 4"
PRINT "R 90:F 9:L 90:F 6:L 90:F 7"
PRINT "? [hint|Tipp]   Z [undo|zurueck]   RESET"
PRINT "PU [pen up|Stift hoch]   PD [pen down|Stift ab]"
PRINT "PAINT X   FREE [cross walls|durch Waende]"
PRINT "PROCRIGHT(45):PROCFORWARD(3)"
PRINT "SAFE [restart with walls|Neustart mit Waenden]"
PRINT "FOR I=1 TO 3:F I:NEXT"
PRINT "[Max 120 characters, 16 actions|Max. 120 Zeichen, 16 Aktionen]"
PRINT "LAB [compare 24 rules|24 Regeln vergleichen]"
PRINT "RULE RFLB   STEP   GO   RULE BEST"
PRINT "[Any key to return|Taste fuer Rueckkehr]"
k%=GET
ENDPROC
DEF PROCbot(a$,z%,face%,many%)
LOCAL i%
FOR i%=0 TO 3:rel%?i%=INSTR("FRBL",MID$(a$,i%+1,1))-1:NEXT
!&70=w%+z%-32:!&72=q%+z%-32:!&74=w%+e%-32:!&76=0
?&78=face%:?&79=many%:CALL bot%
ENDPROC
DEF PROCstep
LOCAL n%
IF free% OR m%=e% auto%=0:h$="SAFE / RESET":ENDPROC
IF r$="BEST" THEN
PROCbest
ELSE
PROCbot(r$,m%,angle%,0):hint%=?&78
ENDIF
IF hint%<0 OR hint%=255 auto%=0:h$="[Loop or trapped. Change RULE.|Schleife oder Falle. RULE wechseln.]":ENDPROC
n%=(hint%-angle%+4) MOD 4
IF n%<>0 PROCturn(2*n%)
PROCgo
ENDPROC
DEF PROClab
LOCAL i%,j%,k%,a$,b$,z%,n%,good%,opt%
CLS:PRINT "SOLVER   LAB   S -> E"
PRINT "[Try directions in order|Reihenfolge der Richtungen]"
PRINT "F [ahead|vor]  R [right|rechts]  L [left|links]  B [back|zurueck]"
PRINT "* [shortest|Minimum]   - [loop or trapped|Schleife oder Falle]"
b$="RFLB":n%=0
FOR i%=1 TO 4
FOR j%=1 TO 4
FOR k%=1 TO 4
IF i%<>j% AND i%<>k% AND j%<>k% THEN
a$=MID$(b$,i%,1)+MID$(b$,j%,1)+MID$(b$,k%,1)+MID$(b$,10-i%-j%-k%,1)
PRINT TAB(2+19*(n% DIV 12),6+n% MOD 12);a$;"  ";
CALL wipe%:PROCbot(a$,s%,0,1):z%=!&76 AND 65535
IF ?&78=255 THEN
PRINT "-";
ELSE
good%+=1:PRINT z%;
IF z%=best% opt%+=1:PRINT "*";
ENDIF
n%+=1
ENDIF
NEXT
NEXT
NEXT
PRINT TAB(0,20);"[Solved |Geloest ]";good%;"/24   [Optimal |Optimal ]";opt%
PRINT "RULE RFLB  STEP  GO"
PRINT "RESET   RULE LFRB  GO"
PRINT "RULE BEST  [uses the map|nutzt die Karte]"
PRINT "[Any key to return|Taste fuer Rueckkehr]"
PROCstop:k%=GET
ENDPROC`;

export function solver (slim, language) {
    if (!slim.includes('DIM cl%(31),p%(31,21)') || !slim.includes('df%=(df%*251+17) MOD 65521')) {
        throw Error('Review SOLVER workspace and tunnel generator');
    }
    return [program, commands, engine, ...Array.from({length: 11}, (_, i) => mapData(i + 1))]
        .join('\n').replace(/\[([^\n|]+)\|([^\n\]]+)\]/g, (_, en, de) => language === 'de' ? de : en);
}
