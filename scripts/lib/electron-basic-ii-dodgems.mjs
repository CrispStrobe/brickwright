// SPDX-License-Identifier: BSD-3-Clause
import {monochrome} from './electron-basic-ii-compact.mjs';
import {locals} from './electron-basic-ii-locals.mjs';

// Encode roads as four connected edges (E/N/W/S). All the rule decisions,
// including forced turns, lane changes and rival choice, remain in BASIC.
// The same edge data drives drawing and the breadth-first distance search.
function boards () {
    const grids = [[6, 12, 4, 8], [4, 14, 5, 8], [7, 11, 3, 9]];
    const layouts = grids.map(([a, b, c, d]) => (x, y) =>
        x === 0 || x === 18 || x === a || x === b || y === 0 || y === 12 || y === c || y === d);
    layouts.push((x, y) => {
        if ((x === 9 && Math.abs(y - 6) >= 2) || (y === 6 && Math.abs(x - 9) >= 5)) return true;
        return [0, 2, 4].includes(Math.min(x, 18 - x, y, 12 - y));
    });
    return layouts.map((layout, i) => {
        const road = (x, y) => x >= 0 && x < 19 && y >= 0 && y < 13 && layout(x, y);
        let count = 0;
        let cells = '';
        for (let y = 0; y < 13; y++) {
            for (let x = 0; x < 19; x++) {
                const edges = road(x, y) ? Number(road(x + 1, y)) + 2 * road(x, y + 1) +
                    4 * road(x - 1, y) + 8 * road(x, y - 1) : 0;
                if (edges) count++;
                cells += String.fromCharCode(48 + edges);
            }
        }
        if (count > 140) throw Error('DODGEMS queue too short');
        return ['IF map=' + i + ' THEN', 'bd=' + count,
            ...cells.match(/.{1,95}/g).map((row, j) => '$(av%+' + j * 95 + ')="' + row + '"'), 'ENDIF'].join('\n');
    }).join('\n');
}

// Queue head/tail &70/71, next distance &72, edges &73, rival &74.
// Each cell goes on the queue at most once. The rival's current cell
// cannot form a shortcut, and 255 stays greater than any finite route.
// Draw a complete row in a string using the same edges. Bit 4 adds a dot.
const engine = `DEF PROCengine
LOCAL i%,j%,u%,v%,w%
DIM code% 180,row% 38
FOR i%=0 TO 2 STEP 2
P%=code%
[OPT i%
.start% LDX #246
.fill% LDA av%,X:AND #15:STA av%,X:BEQ blank%
ORA #16
.blank% STA bc%,X:DEX:CPX #255:BNE fill%:RTS
.bfs% STA cq%:STX &74:TAY:LDX #0:LDA #255
.clr% STA bh%,X:INX:BNE clr%
STX &70:STX &71:INC &71:TXA:STA bh%,Y
.pop% LDY &70:LDX cq%,Y:INC &70
LDA bh%,X:CLC:ADC #1:STA &72
LDA av%,X:STA &73:LDY #0
.loop% LSR &73:BCC skip%
TXA:CLC:ADC ofs%,Y:CMP &74:BEQ skip%
STY &75:TAY:LDA bh%,Y:CMP #255:BNE seen%
LDA &72:STA bh%,Y:TYA:LDY &71:STA cq%,Y:INC &71
.seen% LDY &75
.skip% INY:CPY #4:BNE loop%
LDA &70:CMP &71:BNE pop%:RTS
.paint% LDY #0
.put% LDA bc%,X:ORA #224:STA row%,Y:INY
AND #1:BEQ space%:LDA #45:BNE copy%
.space% LDA #32
.copy% STA row%,Y:INY:INX:CPY #38:BNE put%:RTS
.ofs%
]
!P%=&EDFF1301:P%=P%+4
NEXT
IF P%>code%+181 STOP
row%?38=13
FOR i%=0 TO 31
u%=24 AND ((i% AND 2)>0):v%=24 AND ((i% AND 8)>0)
w%=15*(i% AND 1)+60*(i% AND 4)
j%=60 AND ((i% AND 16)>0)
VDU 23,224+i%,u%,u%,u% OR j%,w% OR j%,j%,v% OR j%,v%,v%
NEXT
ENDPROC`;

// 19 cells with a connecting stroke between neighbours. Use a single
// glyph per car, so prediction and the traffic lab share coordinates.
const screen = `DEF PROCroad
LOCAL i%
FOR i%=0 TO 12
X%=19*i%:CALL paint%
PRINT TAB(1,16-i%);$row%;
NEXT
ENDPROC
DEF PROCput(x%,y%,v%)
PRINT TAB(1+2*x%,16-y%);CHR$(v%);
ENDPROC
DEF PROCev
LOCAL ai%
PROCbv(8)
WHILE NOT FNcg
PROCcw
ENDWHILE
ai%=FNdt
dc%=NOT FNax(b%+e%(ai%),c%+f%(ai%))
IF dc% THEN PROCput(b%,c%,33) ELSE PROCput(b%+e%(ai%),c%+f%(ai%),ASC(MID$(">^<v",ai%+1,1)))
PROCbw(8)
ENDPROC`;

export function dodgems (source, language) {
    if (!source.includes('DIM av%(20,14),bh%(20,14),cq%(246),cr%(246)') ||
        !source.includes('IF FNct(x%,y%,0) OR FNct(x%,y%,2) OR FNct(x%,y%,4)')) throw Error('Review DODGEMS map');
    const tr = (en, de) => language === 'de' ? de : en;
    const slim = monochrome(source)
        .replace(/DIM aj%[^]*?dl%=FALSE/, `DIM paths% 203,an%(3),cc%(3),dm%(3)
DIM bb% 67,cd% 50,bc% 246,e%(3),f%(3)
DIM m%(9,10),au%(7,3),dn% 139
DIM av% 247,bh% 255,cq% 139
DIM bit%(3),dir%(8)
bit%(0)=1:bit%(1)=2:bit%(2)=4:bit%(3)=8
dir%(2)=1:dir%(4)=2:dir%(8)=3
e%(0)=1:e%(2)=-1:f%(1)=1:f%(3)=-1
PROCengine
dl%=FALSE`)
        .replace(/LOCAL x%,y%\nbd%=0[^]*?b%=0:c%=0:s%=0/, `LOCAL map
bk%=0:ab%=0:aw%=0:map=(af%-1) MOD 3
IF z% map=3
${boards()}
CALL start%
b%=0:c%=0:s%=0`)
        .replace('bc%(0,0)=0','?bc%=av%?0')
        .replace(/IF z% THEN\nIF \(x%=9[^]*?DEF FNel/, `=av%?(x%+19*y%)<>0
DEF FNad
LOCAL p%
p%=av%?(b%+19*c%)
=p%<>5 AND p%<>10
DEF FNel`)
        // In the street grid only straight segments have exactly two
        // opposing edges. All corners and junctions allow a new choice.
        .replaceAll('FNad(b%) AND FNae(c%)', 'FNad')
        .replace('LOCAL ce%,bo%', 'LOCAL ce%,bo%,mask%\nmask%=av%?(b%+19*c%)')
        .replace(/FNax\(b%\+e%\((bo|ce|ag)%\),c%\+f%\(\1%\)\)/g, '(mask% AND bit%($1%))')
        .replace('IF l%>=7 AND ao%>0 AND FNad ag%=s%', 'IF l%>=7 AND ao%>0 THEN IF FNad ag%=s%')
        .replace('bc%(dn%(aw%),do%(aw%))=1', 'bc%?(dn%?aw%)=av%?(dn%?aw%)+16')
        .replace('IF bc%(b%,c%) THEN','IF bc%?(b%+19*c%)>15 THEN')
        .replace('dn%(aw%)=b%:do%(aw%)=c%', 'dn%?aw%=b%+19*c%')
        .replace('bc%(b%,c%)=0','bc%?(b%+19*c%)=av%?(b%+19*c%)')
        .replace(/DEF PROCet[^]*?DEF PROCas/, 'DEF PROCas')
        .replace('PROCet(ea%,eb%)','A%=ea%+19*eb%:X%=j%+19*k%:CALL bfs%')
        .replace(/db%=0:ba%=-1[^]*?IF db%>1 THEN/, `db%=av%?(j%+19*k%) AND NOT bit%((ed%+2) MOD 4)
IF (db% AND (db%-1))=0 THEN
ba%=dir%(db%)
ELSE
ba%=-1`)
        .replace('av%(q%+1,r%+1) AND d%<>(ed%+2) MOD 4', 'db% AND bit%(d%)')
        .replace('bh%(q%+1,r%+1)','bh%?(q%+19*r%)')
        .replace(/DEF PROCeu[^]*?DEF PROCar/,screen+'\nDEF PROCar')
        .replace('FOR i%=1 TO 16\nIF bb%', 'i%=1\nWHILE i%<=16\nIF bb%')
        .replace('ca%=i%\nENDPROC\nENDIF\nNEXT','ca%=i%\nENDPROC\nENDIF\ni%+=1\nENDWHILE')
        .replace('FOR i%=1 TO 17\nde%', 'i%=1\nWHILE i%<=17\nde%')
        .replace('t%=de%\nENDPROC\nENDIF\nNEXT','t%=de%\nENDPROC\nENDIF\ni%+=1\nENDWHILE')
        .replace('ar%=TRUE:n%=TRUE','ready%=FALSE:ar%=TRUE:n%=TRUE')
        // Cache all three paths. Browsing the 17 positions, swapping
        // rivals and rehearsing do not change any simulation input.
        .replace('IF aq%=ac% THEN\ncd%(i%)=', 'aj%=paths%+68*(aq%-1)\ncd%?(17*(aq%-1)+i%)=')
        .replace('cd%(i%)=FALSE\nENDIF\naj%', 'cd%?(17*(aq%-1)+i%)=FALSE\nENDIF\naj%')
        .replace('aj%(i%,3)=k%\nENDIF\nNEXT','aj%(i%,3)=k%\nNEXT')
        .replace(/cd%\((t|de)%\)/g, 'cd%?(17*(ac%-1)+$1%)')
        .replace('rx%=j%:ry%=k%:rd%=ed%:ef%=g%', `aj%=paths%+68*(ac%-1)
IF ready% THEN
IF ls%=l% AND lg%=ag% AND ll%=al% ENDPROC
ENDIF
ready%=TRUE:ls%=l%:lg%=ag%:ll%=al%
PRINT TAB(1,18);"${tr('Comparing three rivals...', 'Vergleiche drei Gegner...')}"
rx%=j%:ry%=k%:rd%=ed%:ef%=g%`)
        .replace('bi%=0\ni%=1\nWHILE i%<=16','bi%=0:aj%=paths%+68*(ac%-1)\ni%=1\nWHILE i%<=16')
        .replace(/GCOL 0,1\nFOR y%=0 TO 12[^]*?PRINT TAB\(1,20\)/, `PROCroad
FOR i%=1 TO 3
cm%=bb%(t%,i%)
IF cm%<>bb%(t%,ac%) PROCput(cm% MOD 19,cm% DIV 19,79)
NEXT
FOR i%=0 TO t%
PROCput(aj%(i%,0),aj%(i%,1),43)
PROCput(aj%(i%,2),aj%(i%,3),120)
NEXT
PROCput(aj%(t%,0),aj%(t%,1),64)
PROCput(aj%(t%,2),aj%(t%,3),88)
PRINT TAB(1,20)`)
        .replace('Boxes mark other rivals', 'O other rivals. @ your car. X rival.')
        .replace('Kaestchen zeigen andere Gegner', 'O andere. @ dein Auto. X Gegner.')
        .replace(/CLS\nGCOL 0,1\nIF z% THEN PROCz[^]*?PRINT TAB\(1,0\)/, `CLS
PROCroad
IF NOT z% AND NOT g% PROCev
IF n% AND NOT g% AND aa%<>1 THEN
PROCer
IF j%<>cy% OR k%<>cz% PROCput(cy%,cz%,79)
ENDIF
PROCput(b%,c%,64)
IF aa%<>1 PROCput(j%,k%,88)
PRINT TAB(1,0)`)
        .replace(/DEF PROCei\([^]*/, '')
        .replace(/DEF PROCco[^]*/, page=>page.replace(/TAB\((\d+),([3456])\)/g, (_,x,y)=>'TAB('+x+','+(Number(y)+15)+')'))
        .replace(/\b(aj|bb)%\(([^,]+),([^)]+)\)/g, '$1%?(4*($2)+$3)')
        .replaceAll(/a\$="([a-z])" OR a\$="[A-Z]"/g,(_,c)=>'a$="'+c.toUpperCase()+'"')
        .replaceAll(/a\$="([A-Z])" OR a\$="[a-z]"/g,'a$="$1"')
        .replace('a$=INKEY$(1)','a$=INKEY$(1)\nIF a$>="a" AND a$<="z" a$=CHR$(ASC(a$)-32)')
        .replace('PROCco\nENDIF\ncn%=TIME', 'IF NOT dl% PROCco\nENDIF\ncn%=TIME')
        .replace('IF NOT g% AND NOT n% AND cn%', 'IF NOT dl% AND NOT g% AND NOT n% AND cn%')
        .replace('IF aa%<>1 COLOUR 2\n','')
        .replace('White car = you. Avoid the red car.','@ is your car. Avoid X.')
        .replace('Du faehrst in Weiss. Meide Rot.','@ ist dein Auto. Meide X.')
        .replaceAll('White shows your exit.', 'Watch the arrow.').replace('Weiss zeigt dein Ziel.', 'Achte auf den Pfeil.')
        .replaceAll('White arrow', 'Arrow').replace('Weisser Pfeil', 'Pfeil')
        .replace('A red bar','An !').replace('Roter Strich?', 'Ein !?')
        .replaceAll('white circle','ring number').replace('der weisse Kreis','die Ringnummer')
        .replace('White circle marks your destination','Check the ring number for your goal')
        .replace('Der weisse Kreis zeigt dein Ziel.', 'Die Ringnummer zeigt dein Ziel.')
        .replaceAll('white arrow','turn').replace('weissen Pfeil','anderen Weg')
        .replaceAll('the red car','X').replace('auf Rot','auf X').replaceAll('red waits','X waits').replaceAll('Rot wartet','X wartet')
        .replace('red moves to square','X moves to O').replace('Rot zum Quadrat','X zum O')
        .replace('PRINT TAB(1,28);"1-9 /', 'PRINT TAB(1,23);"' + tr('@ You     X Rival     O Next rival','@ Du     X Gegner     O Naechster Zug') + '"\nPRINT TAB(1,28);"1-9 /');
    const compact = slim.split(/("[^"\n]*")/).map((part,i)=>i%2 ? part : part
        .replace(/([a-z]+%)\+=/g,'$1=$1+').replace(/([a-z]+%)-=/g,'$1=$1-')
        .replace(/([a-z]+)%/g,(m,name)=>['bit','dir','paths','aj','an','cc','dm','bb','cd','bc','e','f','m','au','dn','av','bh','cq','start','bfs','paint','row'].includes(name)?m:name)
        .replace(/(?<![a-z]) (OR|AND|DIV|MOD) /g,'$1')).join('');
    return locals(compact)+engine;
}
