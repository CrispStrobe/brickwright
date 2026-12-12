// SPDX-License-Identifier: BSD-3-Clause
// PATTERNS uses MODE 5 for colour and MODE 4 for the 40-column lessons.
// Both screens use 10 KiB. Changing the VDU mode leaves BASIC's heap intact.
export function patterns (slim, language) {
    const tr = (en, de) => language === 'de' ? de : en;
    let source = slim;
    const edit = (before, after) => {
        const matched = before instanceof RegExp ? source.match(before)?.[0] : before;
        if (!matched || source.split(matched).length !== 2) throw Error('Review PATTERNS adaptation ' + before);
        source = source.replace(matched, () => after);
    };
    edit(/MODE 9\n[^]*?COLOUR 128:COLOUR 7/, 'MODE 5\nOFF\nCOLOUR 128:COLOUR 3:wide%=FALSE');
    // Distinct physical colours for each palette. Every mark maps to a
    // non-background logical colour, including the mirrored fan.
    const colours = [[6, 2, 3], [4, 6, 7], [5, 2, 7], [1, 3, 7]];
    let index = 0;
    source = source.replace(/^COLOUR 1,\d+.*\nCOLOUR 4,\d+.*$/gm, () =>
        colours[index++].map((physical, i) => 'VDU 19,' + (i + 1) + ',' + physical + ',0,0,0').join(':'));
    if (index !== 4) throw Error('Review PATTERNS palette');
    source = source.replaceAll(' MOD 6', ' MOD 3').replaceAll('GCOL 0,8', 'GCOL 0,2').replaceAll('GCOL 0,9', 'GCOL 0,3');
    // Offer ordinary typing keys as well when the MOS uses the cursor
    // keys for editing. These aliases also work on hosts without arrow keys.
    edit('IF n%>=136 AND n%<=139 THEN', `IF a$="," n%=136
IF a$="." n%=137
IF a$="-" n%=138
IF a$="+" n%=139
IF n%>=136 AND n%<=139 THEN`);
    edit('DEF PROCq\nCLS', 'DEF PROCq\nVDU 22,4:OFF:wide%=TRUE');
    source = source.replace(/^COLOUR [789]$/gm, 'COLOUR 1');
    edit('LOCAL i%,aq$\nPROCaj', 'LOCAL i%,aq$\nIF wide% THEN VDU 22,5:OFF:wide%=FALSE\nPROCaj');
    edit(/COLOUR 1\nPRINT TAB\(0,0\);"PATTERNS"[^]*?\nENDIF\nENDIF\nIF c%>0 THEN/, `COLOUR 3
PRINT TAB(0,0);"PATTERNS ";b%;"/8  Q ${tr('quit', 'Ende')}";
aq$="${tr('Turn', 'Winkel')}"
IF b%=4 aq$="${tr('Spread', 'Weite')}"
PRINT TAB(0,2);aq$;" ";f%;"  ${tr('Ripple', 'Welle')} ";h%;
COLOUR 2:PRINT TAB(0,3);aj$
FOR i%=1 TO 3
GCOL 0,i%:RECTANGLE FILL 496+(i%-1)*128,906,96,18
NEXT
COLOUR 3:PRINT TAB(15,3);"x";(1-3*(b%<5))*(1-m%)
PRINT TAB(0,27);"${tr('F type D demo H help', 'F Form D Demo H Info')}";
PRINT TAB(0,28);"${tr('Arrows tune M mirror', 'Pfeile M Spiegeln')}";
PRINT TAB(0,29);"${tr('S save B swap C tint', 'S/B Tausch C Farbe')}";
PRINT TAB(0,30);"${tr('P run Space + U back', 'P Pause Leer + U -')}";
COLOUR 2
IF q% THEN
PRINT TAB(0,31);"${tr('G hide guide V full', 'G aus V Vollbild')}";
ELSE
PRINT TAB(0,31);"${tr('00-99 fan G guide V', '00-99 Faecher G Bau')}";
ENDIF
ENDIF
IF c%>0 THEN`);
    source = source.replace('Gespeichert. B Tausch', 'Gespeichert. B = alt');
    edit('COLOUR 1\nPRINT TAB(11,0);ak$;SPC(21-LEN(ak$))', 'COLOUR 3:PRINT TAB(0,1);LEFT$(ak$+STRING$(20," "),20);');
    edit('PRINT TAB(0,2);b%;"/8 ";FNb$', `PRINT TAB(0,2);b%;"/8 ";FNb$
PRINT TAB(0,13);"${tr('Left/right or , . turn. -/+ ripple.', 'Links/rechts , . Winkel. -/+ Welle.')}"
PRINT TAB(0,15);"${tr('C colours   M mirror   V full screen', 'C Farben  M Spiegel  V Vollbild')}"
PRINT TAB(0,17);"${tr('P run/pause   Space one more group', 'P Start/Pause  Leer naechste Gruppe')}"
PRINT TAB(0,26);"${tr('00-99 fans   X cancel first digit', '00-99 Faecher   X Ziffer loeschen')}"`);
    edit(/PRINT TAB\(18,4\);SPC\(21\)\nPRINT TAB\(18,4\);av\$;.*\nCOLOUR 1/, `IF drawn%<c% av$="${tr('Replay', 'Aufbau')}"
COLOUR 3:PRINT TAB(0,4);LEFT$(av$+"        ",9);drawn%;"/160  ";`);
    // A synchronous full redraw can tie up the keyboard for minutes. Rebuild
    // one group per tick, keeping the requested step separate from the visible
    // count so that a new edit can interrupt or restart the redraw.
    edit('IF a$<>"Q" AND NOT ah% AND NOT p% AND c%<160 PROCbe(4)', `IF a$<>"Q" AND NOT ah% THEN
IF NOT p% AND c%<160 AND drawn%=c% c%+=1
IF drawn%<c% THEN
PROCbv(drawn%):drawn%+=1
IF drawn%=c% AND q% PROCcq(c%-1)
IF drawn%=c% AND (p% OR c%=160 OR replay%) THEN
PROCbi:replay%=FALSE
ELSE
IF NOT ab% PRINT TAB(9,4);drawn%;"/160  ";
ENDIF
ENDIF
ENDIF`);
    edit('IF c%>0 THEN\nFOR i%=0 TO c%-1\nPROCbv(i%)\nNEXT\nIF q% PROCcq(c%-1)\nENDIF', 'drawn%=0:replay%=(c%>0)');
    // Pause, save, undo and the guide refer to the step now on screen.
    edit('a$=FNbd$(a$):n%=ASC(a$)', 'a$=FNbd$(a$):n%=ASC(a$)\nIF drawn%<c% AND INSTR("PSUG ",a$) c%=drawn%');
    edit('IF au% PROCbe(1)', 'IF au% AND c%<160 c%+=1');
    edit(/DEF PROCbe\(ap%\)[^]*?PROCbe\(16\)\nENDPROC\n/, '');
    edit('c%+=1:ac%=(c%+15) DIV 16', 'IF c%<160 c%+=1:ac%=(c%+15) DIV 16');
    // Rotate the segment with integer coordinate swaps. Reusing the four
    // offsets avoids sixteen nested PROC calls in each mirrored group.
    edit(/DEF PROCm\(x,y,l%,o%\)[^]*?ENDPROC\n/, '');
    edit('LOCAL l%,o%,by,bz,e,d', 'LOCAL o%,ax%,ay%,bx%,by%,e,d');
    edit(/FOR o%=0 TO -m%\nFOR l%=0 TO 3[^]*?NEXT\nNEXT/, `ax%=af*e:ay%=ag*e:bx%=an*e:by%=ao*e
FOR o%=0 TO -m%
MOVE 640+ax%,d+ay%:DRAW 640+bx%,d+by%
MOVE 640-ay%,d+ax%:DRAW 640-by%,d+bx%
MOVE 640-ax%,d-ay%:DRAW 640-bx%,d-by%
MOVE 640+ay%,d-ax%:DRAW 640+by%,d-bx%
ax%=-ax%:bx%=-bx%
NEXT`);
    // The four fan rays share origins and endpoints on opposite sides.
    // Compute each variable endpoint once for both halves of the mirror.
    edit(/DEF PROCcr\(g%\)[^]*?\nENDPROC/, `DEF PROCcr(g%)
LOCAL t,u,ax%,ay%,bx%,by%,cx%,cy%,edge%,roof%,sum%
t=g%/159:u=t+0.3*t*(1-t)*SIN(z+t*PI*h%/2)
edge%=bj%+bl%:roof%=bk%+bm%:sum%=edge%+bj%
ax%=bj%+bl%*(0.15+0.85*t):ay%=bk%+bm%*(0.18+0.82*t)
bx%=bj%+bl%*(0.25+0.75*u):by%=bk%+bm%*(0.25+0.75*u)
cx%=bj%+bl%*f%/130:cy%=bk%+bm%*f%/130
GCOL 0,1+(g% DIV 12) MOD 3
MOVE bj%,bk%:DRAW ax%,roof%:MOVE bj%,bk%:DRAW edge%,ay%
IF m% MOVE edge%,bk%:DRAW sum%-ax%,roof%:MOVE edge%,bk%:DRAW bj%,ay%
GCOL 0,1+(2+g% DIV 4) MOD 3
MOVE cx%,bk%:DRAW bx%,roof%:MOVE bj%,cy%:DRAW edge%,by%
IF m% MOVE sum%-cx%,bk%:DRAW sum%-bx%,roof%:MOVE edge%,cy%:DRAW bj%,by%
ENDPROC`);
    return source.replace('CIRCLE ba,bb,8', 'CIRCLE FILL ba,bb,8');
}
