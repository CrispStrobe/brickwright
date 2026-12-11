// SPDX-License-Identifier: BSD-3-Clause
// Each MODE 4 disc uses a printable table of half-widths, from the
// centre to the pole. The screen has eight scan lines per character row.
// &70/71 is the screen address, &72/73 the two moving rim positions,
// &74/75 the centre row and vertical displacement, &76/77 table index
// and half-width, &78/79 previous half-width and rim thickness, &7A/B
// the centre column. The entire projected discs stay inside the screen.
const widths = [55, 37, 18].map(radius => Array.from({length: radius + 1}, (_, y) =>
    String.fromCharCode(40 + Math.round(Math.sqrt(radius * radius - y * y)))).join(''));

const renderer = `DEF PROCengine
LOCAL pass%
DIM code% 279,span% 113,bit% 7,mask% 7
$span%="${widths[0]}"
$(span%+56)="${widths[1]}"
$(span%+94)="${widths[2]}"
!bit%=&10204080:bit%!4=&01020408
!mask%=&E0C08000:mask%!4=&FEFCF8F0
FOR pass%=0 TO 2 STEP 2
P%=code%
[OPT pass%
.ball% STY &74:STX &75:STA &76:LDA #0:STA &78
.row% CLC:LDA &76:ADC &75:TAX:LDA span%,X:SEC:SBC #40:STA &77
SEC:SBC &78:BNE thick%:LDA #1
.thick% STA &79:LDA &77:STA &78
SEC:LDA &74:SBC &75:JSR strip%
LDA &75:BEQ finish%:CLC:ADC &74:JSR strip%:DEC &75:JMP row%
.finish% RTS
.strip% TAX:LSR A:LSR A:LSR A:CLC:ADC #&58:STA &71
TXA:LSR A:LSR A:LSR A:LSR A:LSR A:CLC:ADC &71:STA &71
TXA:ASL A:ASL A:ASL A:AND #&C0:STA &70:TXA:AND #7:ORA &70:STA &70
SEC:LDA &7A:SBC &77:TAX:LDA &7B:SBC #0:CLC:ADC &71:STA &71
TXA:AND #&F8:CLC:ADC &70:STA &70:BCC begin%:INC &71
.begin% TXA:AND #7:STA &72:TAX:LDA &77:ASL A:CLC:ADC &72:STA &73
LDA &77:BEQ edge%
LDA mask%,X:LDY #0:AND (&70),Y:STA (&70),Y
LDA &73:AND #7:EOR #7:TAX:LDA mask%,X:STA &7C
LDA &73:AND #&F8:TAY:LDA &7C
JSR reverse%:AND (&70),Y:STA (&70),Y
.black% TYA:SEC:SBC #8:BEQ edge%:TAY:LDA #0:STA (&70),Y:JMP black%
.edge% LDA &79:STA &7D
.white% LDA &72:JSR set%:LDA &73:JSR set%:INC &72:DEC &73:DEC &7D:BNE white%
RTS
.set% PHA:AND #7:TAX:PLA:AND #&F8:TAY:LDA bit%,X:ORA (&70),Y:STA (&70),Y:RTS
.reverse% LDX #8
.inverse% LSR A:ROL &7C:DEX:BNE inverse%:LDA &7C:RTS
]
NEXT
IF P%>code%+280 STOP
ENDPROC`;

const spheres = [
    'DEF PROCbc(cx,cy,k,l,t%)',
    'LOCAL rr%,ct%,st%,dx%,dy%,ex%,ey%,i%,su,co,temp',
    '!&7A=cx DIV 4:Y%=255-cy DIV 4:X%=k DIV 4:A%=0',
    'IF k=148 A%=56',
    'IF k=72 A%=94',
    'CALL ball%:GCOL 0,1:VDU 29,cx;cy;',
    'rr%=k*0.866:ct%=k*bo:st%=k*bb',
    'MOVE -k,0:DRAW -rr%,-st% DIV 2:DRAW 0,-st%:DRAW rr%,-st% DIV 2:DRAW k,0',
    'MOVE -rr%,ct% DIV 2:DRAW 0,ct% DIV 2-st%*7 DIV 8:DRAW rr%,ct% DIV 2',
    'MOVE -rr%,-ct% DIV 2:DRAW 0,-ct% DIV 2-st%*7 DIV 8:DRAW rr%,-ct% DIV 2',
    'su=SIN(l):co=COS(l)',
    'FOR i%=0 TO 2',
    'dx%=k*su:dy%=-st%*co',
    'IF co<0 dx%=-dx%:dy%=-dy%',
    'ex%=dx%*7 DIV 10:ey%=dy%*7 DIV 10',
    'MOVE 0,ct%:DRAW ex%,ey%+ct%*7 DIV 10:DRAW dx%,dy%:DRAW ex%,ey%-ct%*7 DIV 10:DRAW 0,-ct%',
    'temp=su:su=su*0.5+co*0.866025404:co=co*0.5-temp*0.866025404',
    'NEXT',
    'VDU 29,0;0;',
    'ENDPROC',
    renderer
].join('\n');

// Four changes of class per half-orbit at most. Solve at build time on
// the same centisecond grid as J, including high tilts with no full cover.
function contacts () {
    const jumps = [];
    for (let tilt = 0; tilt <= 40; tilt += 5) {
        const phase = h => {
            const cosine = Math.cos(h * Math.PI / 600) * Math.cos(tilt * Math.PI / 180);
            const gap = 344 * Math.sqrt(1 - cosine * cosine);
            return gap >= 292 ? 0 : gap <= 148 ? 2 : 1;
        };
        const changes = [];
        for (let i = 1; i <= 600; i++) if (phase(i) !== phase(i - 1)) changes.push(i);
        for (const change of [...changes, 600 + changes[0]]) {
            jumps.push('IF aa%=' + tilt + ' AND cd%<' + change + ' h%=(h%-cd%+' + change + ') MOD 4800:ENDPROC');
        }
    }
    return ['DEF PROCay', 'LOCAL cd%', 'cd%=h% MOD 600:m%=TRUE', ...jumps, 'ENDPROC'].join('\n');
}

// The eight equal-time marks are invariant under a quarter-period
// starting offset. Tabulate half the orbit and mirror its interior points.
// Use the same five Newton steps as BASIC uses for the moving bodies.
function timeMarks () {
    return Array.from({length: 6}, (_, level) => {
        const e = level / 10;
        const marks = [];
        for (let i = 0; i <= 4; i++) {
            const mean = i * Math.PI / 4;
            let u = mean;
            for (let step = 0; step < 5; step++) u -= (u - e * Math.sin(u) - mean) / (1 - e * Math.cos(u));
            marks.push(Math.round(1000 * Math.sin(u) * Math.sqrt(1 - e * e)), Math.round(1000 * (Math.cos(u) - e)));
        }
        return 'DATA ' + marks.join(',');
    });
}

const orbit = [
    'DEF PROCci',
    'LOCAL i%,j%,a,b,e,x%,y%,xa%,xb%,xc%,ya%,yb%,yc%,pen%',
    'FOR i%=1 TO 4',
    'a=ao(i%):e=af%(i%)/10:x%=a*SQR(1-e*e):y%=a*ag%/10',
    'pen%=21:IF i%=n% pen%=5',
    'VDU 29,640;492+y%*e;',
    'xa%=x%*383 DIV 1000:xb%=x%*707 DIV 1000:xc%=x%*924 DIV 1000',
    'ya%=y%*383 DIV 1000:yb%=y%*707 DIV 1000:yc%=y%*924 DIV 1000',
    'MOVE 0,-y%:PLOT pen%,xa%,-yc%:PLOT pen%,xb%,-yb%:PLOT pen%,xc%,-ya%:PLOT pen%,x%,0',
    'PLOT pen%,xc%,ya%:PLOT pen%,xb%,yb%:PLOT pen%,xa%,yc%:PLOT pen%,0,y%',
    'PLOT pen%,-xa%,yc%:PLOT pen%,-xb%,yb%:PLOT pen%,-xc%,ya%:PLOT pen%,-x%,0',
    'PLOT pen%,-xc%,-ya%:PLOT pen%,-xb%,-yb%:PLOT pen%,-xa%,-yc%:PLOT pen%,0,-y%',
    'NEXT',
    'VDU 29,0;0;',
    'IF NOT al% ENDPROC',
    'i%=af%(n%):a=ao(n%)/1000:b=a*ag%/10',
    'FOR j%=0 TO 4',
    'x%=a*tx%(i%,j%):y%=492-b*ty%(i%,j%)',
    'MOVE 634+x%,y%:DRAW 646+x%,y%:MOVE 640+x%,y%-6:DRAW 640+x%,y%+6',
    'IF x%>0 MOVE 634-x%,y%:DRAW 646-x%,y%:MOVE 640-x%,y%-6:DRAW 640-x%,y%+6',
    'NEXT',
    'ENDPROC',
    'DEF PROCdg(f%)',
    'LOCAL r%,x%,y%',
    'r%=ax%(f%):x%=ae(f%):y%=o(f%)',
    'MOVE x%-r%,y%:MOVE x%,y%+r%:PLOT 85,x%,y%-r%:PLOT 85,x%+r%,y%',
    'IF f%=0 GCOL 0,0:MOVE 620,492:DRAW 660,492:MOVE 640,472:DRAW 640,512:GCOL 0,1',
    'ENDPROC'
].join('\n');

export function planets (slim) {
    const samples = Array.from({length: 21}, (_, i) => Math.round(1000 * Math.sin(i * Math.PI / 8)));
    const stars = Array.from({length: 34}, (_, i) =>
        'PLOT 69,' + (24 + i * 557 % 1232) + ',' + (196 + i * 277 % 624));
    if (!slim.includes('DEF PROCbc(cx,cy,k,l,t%)') || !slim.includes('DEF PROCci(ck%)')) {
        throw Error('Review PLANETS drawing routines');
    }
    return slim.replace(/MODE 9\n[^]*?\nOFF/, 'MODE 4\nPROCengine\n@%=&500:COLOUR 1\nOFF')
        // Pause and speed keys can change the clock strip without
        // changing a single projected point. H and V reset the screen.
        .replace('PROCco(h%)\nPROCcp', `IF h%<>paint% OR INSTR("P +-=",g$)=0 OR g$="" THEN
PROCco(h%):PROCcp:paint%=h%
ENDIF
PROCstrip`)
        .replace('DEF PROCbw\nCLS', 'DEF PROCbw\npaint%=-1:CLS')
        .replace('bh%=TIME:bj%=TRUE', 'g$="":bh%=TIME:bj%=TRUE')
        .replace(/(PROCdc\n)(COLOUR 3\nPRINT TAB\(0,5\);[^]*?\n)(IF ak%=1 PROCde:ENDPROC)/,
            '$1$3\nPROCbody\nENDPROC\nDEF PROCstrip\n$2ENDPROC\nDEF PROCbody\nLOCAL i%,j%,f%')
        .replace('DIM ao(4)', 'DIM tx%(5,4),ty%(5,4),sn%(20)\nFOR i%=0 TO 20:READ sn%(i%):NEXT\nDATA ' + samples.join(',') + '\nDIM ao(4)')
        .replace('al%=TRUE', 'al%=TRUE' + '\nFOR i%=0 TO 5:FOR j%=0 TO 4:READ tx%(i%,j%),ty%(i%,j%):NEXT:NEXT\n' + timeMarks().join('\n'))
        .replace('DEF PROCco(ab%)\nLOCAL i%', 'DEF PROCco(ab%)\nLOCAL i%\nIF ak%=1 PROCda(ab%):ENDPROC')
        .replace('PROCp\nPROCda(ab%)', 'PROCp')
        .replace(/DEF FNay\(ab%\)[^]*?DEF FNah/, contacts() + '\nDEF FNah')
        .replace(/DEF PROCdc\n[^]*?DEF PROCde/, [
            'DEF PROCdc', ...stars, 'ENDPROC', 'DEF PROCch(dd%)', 'LOCAL i%,x%,y%',
            'FOR i%=-4 TO 4', 'x%=sn%(i%+16)*344 DIV 1000:y%=sn%(i%+4)*stilt% DIV 1000',
            'IF dd% y%=-y%', 'PLOT 69,640+x%,492+y%', 'NEXT', 'ENDPROC', 'DEF PROCde'
        ].join('\n'))
        .replace('PROCbc(898', 'stilt%=344*bb\nPROCbc(898')
        .replace('RECTANGLE FILL 0,172,1279,660', 'VDU 24,0;172;1279;831;\nCLG\nVDU 26')
        .replace('PROCci(FALSE)', 'PROCci')
        .replace('IF f%=0 PROCci(TRUE)\n', '')
        .replace(/DEF PROCdh\([^]*?DEF FNbx/, spheres + '\n' + orbit + '\nDEF FNbx')
        .replace(/COLOUR [1-9]/g, 'COLOUR 1')
        .replace(/GCOL 0,[1-9]/g, 'GCOL 0,1')
        .replace(/GCOL 0,1\n(RECTANGLE FILL (?:512,108,704|0,244,512))/g, 'GCOL 0,0\n$1')
        .replace('GCOL 0,0\nVDU 24', 'GCOL 0,1\nVDU 24')
        .replace('az=z*SQR(1-(ag%/10)^2)', 'az=z');
}
