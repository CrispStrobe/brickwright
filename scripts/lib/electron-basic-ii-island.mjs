// SPDX-License-Identifier: BSD-3-Clause
// 160 x 256 four-colour seascape. The 40-column instructions use the same
// 10 KiB buffer. Double the status rows to keep even the German clues.
// One quarter wave (including both endpoints) per selectable amplitude.
// MODE 5 uses four graphics units per vertical pixel. A 16-bit phase
// accumulator retains the fractional step between the 256 sample angles.
const waves = Array.from({length: 9}, (_, amplitude) => {
    const heights = Array.from({length: 65}, (_, i) =>
        String.fromCharCode(40 + Math.round(3 * amplitude * Math.sin(i * Math.PI / 128))));
    return '$(wave%+' + amplitude * 65 + ')="' + heights.join('') + '"';
});

const plotter = `DEF PROCwater
LOCAL pass%
DIM wave% 585,code% 191
${waves.join('\n')}
FOR pass%=0 TO 2 STEP 2
P%=code%
[OPT pass%
.curve% STA &7A:STX &7B:STY &7C
LDA #48:STA &76:LDA #0:STA &77:LDA #4:STA &78
.sample% LDA &71:AND #63:TAY:LDA &71:AND #64:BEQ height%
TYA:EOR #255:SEC:ADC #64:TAY
.height% LDA (&74),Y:SEC:SBC #40:ASL A:ASL A:STA &79
LDA &71:BPL positive%:LDA #0:SEC:SBC &79:STA &79
.positive% LDA #25:JSR &FFEE:LDA &78:JSR &FFEE
LDA &76:JSR &FFEE:LDA &77:JSR &FFEE
CLC:LDA &79:ADC #24:PHA:LDA #1:BIT &79:BPL high%:LDA #0
.high% ADC #0:STA &79:PLA:JSR &FFEE:LDA &79:JSR &FFEE
LDA &7A:STA &78:CLC:LDA &70:ADC &72:STA &70:LDA &71:ADC &73:STA &71
CLC:LDA &76:ADC &7B:STA &76:BCC low%:INC &77
.low% DEC &7C:BNE sample%:RTS
]
NEXT
IF P%>code%+192 STOP
ENDPROC
DEF PROCwave(amp%,length%,phase,dots%)
LOCAL inc%
inc%=32:IF length%<320 inc%=16
!&70=INT((-112/length%-phase)*65536+128)
!&72=INT(65536*inc%/length%+0.5)
!&74=wave%+65*(amp% DIV 12)
A%=5:IF dots% A%=69
X%=inc%:Y%=1+1184 DIV inc%:CALL curve%
ENDPROC`;

export function island (slim, language) {
    const de = language === 'de';
    if (!slim.includes('DIM as%(199),at%(199),cj%(199),af%(3)') ||
        !slim.includes('DEF PROCcy(c%)')) throw Error('Review ISLAND workspace');
    const tr = (english, german) => de ? german : english;
    const pair = (a, b, c, d) => de ? c.padEnd(20) + d : a.padEnd(20) + b;
    return slim.replace('MODE 9', 'MODE 5')
        .replace(/DEF FNcm\(x\)[^]*?DEF PROCde/, 'DEF PROCde')
        .replace('PRIVATE ci%', '').replace('IF NOT ci% THEN\n', '')
        .replace('ci%=TRUE\nENDIF\n', '')
        .replace('DIM as%(199),at%(199),cj%(199),af%(3)', 'DIM as% 199,at% 199,cj% 199,af%(3)')
        .replace(/\b(as|at|cj)%\(([^)]+)\)/g, '$1%?($2)')
        // PROCcy refreshes the weather after key and clock changes.
        // Compute the tree offsets only when repainting the scenery.
        .replace(/^(?:PROCay\((?:0|ai%)\)|cl=4\*SIN.*|IF az% cl=19\*SIN.*)\n/gm, '')
        .replace(/COLOUR 0,10,20,40[^]*?DEF PROCdh/, `help%=0:last%=-1:light%=0
DIM shown$(6):moves%=-1:route%=0:PROCwater
ENDPROC
DEF PROCdf
IF aj%=1 bq$="${de ? 'Tag' : 'Day'}":VDU 19,0,4,0,0,0,19,1,6,0,0,0,19,2,2,0,0,0
IF aj%=2 bq$="${de ? 'Abend' : 'Dusk'}":VDU 19,0,5,0,0,0,19,1,4,0,0,0,19,2,3,0,0,0
IF aj%=3 bq$="${de ? 'Nacht' : 'Night'}":VDU 19,0,0,0,0,0,19,1,4,0,0,0,19,2,6,0,0,0
VDU 19,3,7,0,0,0
ENDPROC
DEF PROCdg(c%)
LOCAL x%,y%,i%,j%
cl=0:IF c%<>0 THEN cl=4*SIN(c%*PI/200):IF az% cl=19*SIN(c%*PI/100)
GCOL 0,1:PROCbox(0,192,1279,320,1)
GCOL 0,3
IF aj%=3 THEN
FOR i%=1 TO 21:PLOT 69,(557*i%) MOD 1260,532+(277*i%) MOD 222:NEXT
ENDIF
PROCsun(1072,690+100*(aj%=2),44)
IF aj%=3 GCOL 0,0:PROCsun(1052,702,40)
GCOL 0,3
IF l%=0 THEN
FOR i%=1 TO 11
x%=1072+((i%*53+c% DIV 8) MOD 48)-24:y%=510-28*i%
MOVE x%-i%*4,y%:DRAW x%+i%*4,y%
NEXT
FOR i%=1 TO 4
x%=((c% DIV 3)+i%*59) MOD 320
IF az% x%=(x%*2) MOD 320
y%=146+80*i%+16*SIN(i%+c%/80)
FOR j%=0 TO 3
MOVE x%,y%:DRAW x%+72,y%+6:x%=x%+320
NEXT
NEXT
ENDIF
GCOL 0,3
MOVE 284,496:MOVE 656,556:PLOT 85,990,496
GCOL 0,2
MOVE 360,512:MOVE 668,560:PLOT 85,926,512
FOR i%=0 TO 2
x%=486+i%*152:y%=644+70*(i% MOD 2)
MOVE x%-8,528:MOVE x%+8,528:PLOT 85,x%+cl,y%
x%=x%+cl
MOVE x%,y%:MOVE x%-64,y%+32:PLOT 85,x%-128,y%-20
MOVE x%,y%:MOVE x%-40,y%:PLOT 85,x%-90,y%-68
MOVE x%,y%:MOVE x%+64,y%+32:PLOT 85,x%+128,y%-20
MOVE x%,y%:MOVE x%+40,y%:PLOT 85,x%+90,y%-68
NEXT
ENDPROC
DEF PROCsun(x%,y%,radius%)
LOCAL offset%
offset%=radius%*41 DIV 100
MOVE x%-radius%,y%-offset%:MOVE x%-radius%,y%+offset%
PLOT 85,x%-offset%,y%-radius%:PLOT 85,x%-offset%,y%+radius%
PLOT 85,x%+offset%,y%-radius%:PLOT 85,x%+offset%,y%+radius%
PLOT 85,x%+radius%,y%-offset%:PLOT 85,x%+radius%,y%+offset%
ENDPROC
DEF PROCdh`)
        .replace(/PRINT TAB\(10,0\);SPC\(29\)\nPRINT TAB\(10,0\);.*/, 'PROCa(0,bq$+" "+bs$+" "+bt$)')
        .replace(/PRINT TAB\(1,28\);"([^"]+)";ba\$;TAB\(17,28\);"([^"]+)";/, 'PRINT TAB(0,26);"$1";ba$;TAB(0,27);"$2";')
        .replace('PROCa(3,"")\nIF l%=1', 'IF l%<>1 PROCa(3,"")\nIF l%=1')
        .replace(/DEF PROCdk[^]*?DEF PROCdo\(c%\)/, `DEF PROCcy(c%)
LOCAL fresh%,i%
PROCay(c%)
IF ae% PROCdl:ENDPROC
IF help% VDU 22,5:OFF:help%=0:last%=-1
fresh%=(l%=0 OR l%<>last% OR aj%<>light%)
IF fresh% THEN
PROCdf
CLS
FOR i%=0 TO 6:shown$(i%)=CHR$(1):NEXT
PROCdg(c%)
last%=l%:light%=aj%
ENDIF
IF l%>0 THEN
VDU 29,0;64;
IF l%=1 THEN
PROCdm
ELSE
IF fresh% OR moves%<>g% OR route%<>p% THEN
VDU 24,0;128;1279;420;:CLG:VDU 26,29,0;64;
PROCdn:moves%=g%:route%=p%
ENDIF
ENDIF
VDU 29,0;0;
ELSE
IF av% PROCdo(c%)
ENDIF
PROCdh
ENDPROC
DEF PROCdo(c%)`)
        .replace('PRINT TAB(1,f%);LEFT$(dq$+STRING$(38," "),38);', `LOCAL cut%
IF ae% PRINT TAB(0,f%);LEFT$(dq$,39);:ENDPROC
cut%=f%:IF f%>=28 cut%=f%-24
IF shown$(cut%)=dq$ ENDPROC
shown$(cut%)=dq$
IF f%>=28 THEN f%=26+2*(f%-28) ELSE f%=2*f%
IF LEN(dq$)>20 THEN
cut%=21
WHILE cut%>LEN(dq$)-19 AND MID$(dq$,cut%,1)<>" "
cut%-=1
ENDWHILE
IF MID$(dq$,cut%,1)=" " dq$=LEFT$(dq$,cut%-1)+STRING$(21-cut%," ")+MID$(dq$,cut%+1)
ENDIF
PRINT TAB(0,f%);LEFT$(dq$+STRING$(39," "),39);`)
        .replace('DEF PROCdl\nGCOL 0,0:RECTANGLE FILL 0,128,1279,766', 'DEF PROCdl\nVDU 22,4:OFF:help%=-1:CLS')
        // IJKL complements the cursor keys when the OS owns the latter.
        .replace('IF l%=1 PROCdb(b$)', `IF b$="I" b$=CHR$(139)
IF b$="K" b$=CHR$(138)
IF b$="J" b$=CHR$(136)
IF b$="L" b$=CHR$(137)
IF l%=1 PROCdb(b$)`)
        // Keep each command intact across the two 20-character rows.
        .replace(/1 day   2 dusk[^"]*|1 Tag   2 Abend[^"]*/, pair('1 day   2 dusk', '3 night   A cycle', '1 Tag   2 Abend', '3 Nacht   A Wechsel'))
        .replace(/(?:W wave lab|W Wellenlabor)[^"]*/, pair('W wave lab', 'S sailing  H help', 'W Wellenlabor', 'S Segeln   H Hilfe'))
        .replace(/(?:P pause   T|P Pause   T)[^"]*/, pair('P pause  T add wind', 'B boat   Q quit', 'P Pause   T Wind', 'B Boot   Q Ende'))
        .replace(/PROCa\(28,"(?:Up\/Down|Auf\/Ab)[^"]*"/, `PROCa(28,"${pair('I/K amplitude', 'J/L period', 'I/K Amplitude', 'J/L Periode')}"`)
        .replace(/\+\/- (?:length|Laenge)[^"]*/, pair('+/- length', 'N step   C compare', '+/- Laenge', 'N Schritt C Vergl.'))
        .replace(/(?:W sea|W Meer)[^"]*/, pair('W sea   P pause', 'R reset   H help', 'W Meer   P Pause', 'R Neu   H Hilfe'))
        .replace(/(?:Arrows sail|Pfeile)[^"]*/, pair('IJKL sail G hint', 'U undo R reset', 'IJKL segeln G Tipp', 'U zurueck R neu'))
        .replace(/(?:S sea|S Meer)[^"]*/, pair('S sea   P pause sky', 'H help   Q quit', 'S Meer   P Pause', 'H Hilfe   Q Ende'))
        .replace('   Speed ', '          Speed ').replace('   Tempo ', '          Tempo ')
        .replace('Up/Down sets amplitude. Aim for 24.', 'I/K sets amplitude. Aim for 24.')
        .replace('Auf/Ab aendert die Amplitude. Ziel 24.', 'I/K fuer Amplitude. Ziel 24.')
        .replace(/IF ap% ca\$=.*/, `IF ap% ca$="${tr(' + ref', ' + Vgl')}"`)
        .replace('Left/Right drift ', 'J/L drift ')
        .replace('Links/Rechts ', 'J/L Strom ')
        .replace(/PROCa\(14,"(?:C adds|C zeigt).*$/m, `PROCa(14,"${tr('C adds a dotted reference wave.', 'C zeigt eine gepunktete zweite Welle.')}")`)
        .replace(/PROCa\(15,"Gold.*$/m, `PROCa(15,"${tr('Reference length 480. Period 3.20s.', 'Vergleich: Laenge 480, Periode 3.20s.')}")`)
        .replace(/PROCa\(20,"(?:Use arrows|Lenke).*$/m, `PROCa(20,"${tr('Use IJKL or arrows. Sail to', 'Segle mit IJKL oder den Pfeiltasten')}")`)
        .replace(/PROCa\(21,"(?:three buoys|zu drei Bojen).*$/m, `PROCa(21,"${tr('three diamonds, then the square dock.', 'zu drei Rauten, dann zum Steg.')}")`)
        .replace(/m\$="(?:Visit the gold|Fahre zu den gold).*$/m, `m$="${tr('Sail to the framed marker.', 'Segle zum umrahmten Ziel.')}"`)
        .replace(/m\$="(?:Aim for the gold|Steuere zum gold).*$/m, `m$="${tr('Aim for the frame.', 'Zum Rahmen segeln.')}"`)
        .replace('Follow the next ring.', 'Find the next frame.').replace('Zum naechsten Ring.', 'Zum naechsten Rahmen.')
        .replace(/DEF FNby\(x\)[^]*?DEF FNbz/, plotter + '\nDEF FNbz')
        .replace(/MOVE 48,280\+FNby\(48\)[^]*?v%=280\+FNby\(160\)/, `PROCwave(ac%,q%,ak,FALSE)
IF ap% GCOL 0,3:PROCwave(48,480,al,TRUE)
v%=280-ac%*SIN(2*PI*ak)`)
        // No current or barriers on the first course. Only the other two
        // need the 65-cell shortest-path search.
        .replace('FOR i%=0 TO 64:u%(i%)=-1:NEXT', `IF p%=1 THEN
bf%=FNcc(h%)-t%:bg%=FNcd(h%)-ad%
cw%=ABS(bf%)+ABS(bg%)
ce%=2:IF bg%>0 ce%=3
IF bf%<0 ce%=0
IF bf%>0 ce%=1
ELSE
FOR i%=0 TO 64:u%(i%)=-1:NEXT`)
        .replace('ce%=au%(bh%)', 'ce%=au%(bh%)\nENDIF')
        // A 13 x 5 board has at most 65 reachable cells and 64 steps
        // on a shortest path. Reserve 255 for a cell not yet reached.
        .replace('DIM bn%(64),u%(64),au%(64)', 'DIM bn% 64,u% 64,au% 64')
        .replace(/\b(bn|au|u)%\(([^)]+)\)/g, '$1%?($2)')
        .replaceAll(/u%\?\(([a-z]+%)\)<0/g, 'u%?$1=255')
        .replace('IF cw%<=0', 'IF cw%<=0 OR cw%=255')
        .replace('FOR i%=0 TO 12\nFOR j%=0 TO 4', `IF p%<3 THEN
FOR x%=100 TO 1180 STEP 90
PLOT 69,x%,184:PLOT 69,x%,232:PLOT 69,x%,280:PLOT 69,x%,328:PLOT 69,x%,376
NEXT
ELSE
FOR i%=0 TO 12
FOR j%=0 TO 4`)
        .replace('NEXT\nNEXT\nah%=g%-12', 'NEXT\nNEXT\nENDIF\nah%=g%-12')
        .replace('CIRCLE FILL x%,y%,3', 'PLOT 69,x%,y%')
        .replace('CIRCLE FILL x%,y%,11', 'MOVE x%-14,y%:MOVE x%,y%+14:PLOT 85,x%,y%-14:PLOT 85,x%+14,y%')
        .replace('IF i%=h% CIRCLE x%,y%,21:CIRCLE x%,y%,25', 'IF i%=h% RECTANGLE x%-24,y%-22,48,44')
        .replace(/\bCOLOUR [789]\b/g, 'COLOUR 3')
        .replace(/\bGCOL 0,(?:7|9|11|14)\b/g, 'GCOL 0,3')
        .replace(/\bGCOL 0,8\b/g, 'GCOL 0,2')
        .replace(/\n\n+/g, '\n');
}
