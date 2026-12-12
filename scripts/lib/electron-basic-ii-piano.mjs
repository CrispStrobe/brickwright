// SPDX-License-Identifier: BSD-3-Clause
// Retain the score editor, phrase game, both keyboards and 24 visible
// notes. MODE 4 has the required forty columns and a monochrome staff.
export function piano (slim, language) {
    function edit (before, after) {
        if (slim.split(before).length !== 2) throw Error('Review BASIC II PIANO at ' + before);
        slim = slim.replace(before, () => after);
    }
    slim = slim.replace(/^COLOUR [0-3],.*\n/gm, '')
        .replace(/^COLOUR [23]\n/gm, '')
        .replace(/GCOL 0,[23]/g, 'GCOL 0,1');
    // The Electron lacks a dedicated Tab key. Keep Ctrl-I and offer @.
    edit('IF v%=9 THEN', 'IF v%=9 OR a$="@" THEN');
    slim = slim.replace('Tab switches layouts', '@ switches layouts').replace('Tab wechselt.', '@ wechselt.')
        .replaceAll('Tab switch', '@/Tab swap').replaceAll('Tab Wechsel', '@/Tab Tausch');
    edit('PROCcu\nIF Z%=&454C53 AND T%=3 u%=TRUE', 'PROCcu');
    edit('SOUND OFF', 'SOUND 17,0,0,1');
    edit('IF ct% bb%=3\n', '');
    edit(':CIRCLE x%,y%,9', ':RECTANGLE x%-8,y%-8,16,16');
    slim = slim.replaceAll('CIRCLE FILL x%,y%,9', 'RECTANGLE FILL x%-8,y%-4,16,12');
    // A complete redraw takes longer than a beat. Decode a playing note
    // directly from the score, preserving the editor cursor and its window.
    edit('PROCaz(au%)', `LOCAL item%
item%=p%(au%):ap%=au%
ab%=item% MOD 16-1:ak%=item% DIV 16 MOD 16
ao%=(ab%=-1):ar%=item% DIV 256`);
    edit('IF k% PROCby(ab%)', `IF k% AND NOT j% PROCby(ab%)
IF k% AND j% AND NOT at% PRINT TAB(0,30);"${language === 'de' ? 'Spiele ' : 'Playing '}";au%;"/";c%;"  ";q%;" BPM  ${language === 'de' ? 'Enter stoppt' : 'Return stops'}    ";`);
    edit('ah%=m%:cj%=0:ck%=0', 'ah%=m%:cj%=0:ck%=0\nIF j% PROCby(-1)');
    // Record key locations once. XOR draws and erases the indicator on
    // either colour of key without rebuilding the whole keyboard.
    edit('DIM p%(95),bm%(95)', 'DIM p%(95),bm%(95),kx%(17),ky%(17)\nfast%=FALSE:ear%=FALSE:layout%=FALSE:oct%=0');
    edit('IF aw%=bl% GCOL 0,1:CIRCLE FILL x%+ae%/2,178,18', 'kx%(aw%+3)=x%+ae% DIV 2:ky%(aw%+3)=178');
    edit('IF aw%=bl% GCOL 0,1:CIRCLE FILL x%+ae%-2,324,17', 'kx%(aw%+3)=x%+ae%-2:ky%(aw%+3)=324');
    edit('aw%,bl%,bx$', 'aw%,bx$');
    edit('bl%=-100\nIF b%>=0 bl%=b%+(ak%-h%)*12', 'bl%=-1');
    // Append into the current staff in place. Replace, undo, clear, cursor
    // movement and scrolling still take the complete rendering path.
    edit('k%=FALSE:o%=-1:ac%=FALSE', 'fast%=FALSE:k%=FALSE:o%=-1:ac%=FALSE');
    edit('IF c%=96 ENDPROC\nPROCay', `IF c%=96 ENDPROC
append%=(d%=c%)
fast%=(append% AND l%<0 AND ag%<24)
PROCsnap`);
    // An append leaves every earlier note unchanged. Its undo only needs
    // the length, cursor and mark. Editing existing notes takes a full copy.
    edit('DEF PROCay\nLOCAL i%', 'DEF PROCay\nappend%=FALSE:PROCsnap\nENDPROC\nDEF PROCsnap\nLOCAL i%');
    edit('cp%=d%:cq%=l%\nIF c%=0', 'cp%=d%:cq%=l%\nIF append% OR c%=0');
    edit('FOR i%=0 TO 95', 'IF NOT append% THEN\nFOR i%=0 TO 95');
    edit('aa%=c%:c%=co%', 'ENDIF\naa%=c%:c%=co%');
    edit('ap%=d%:d%+=1:l%=-1\nPROCba(d%)', `ap%=d%:d%+=1:l%=-1
IF fast% THEN
bn%(ag%)=b%:bo%(ag%)=g%:bp%(ag%)=an%:ag%+=1
ELSE
PROCba(d%)
ENDIF`);
    edit('IF f%>=ad%+24 ad%=f%-23', 'IF f%>=ad%+24 ad%=f%-11');
    edit('LOCAL r$,n$\nCLS', `LOCAL r$,n$
IF NOT fast% THEN
IF ear% AND at% AND NOT bc% AND u%=layout% AND h%=oct% PROCanswer:ENDPROC
ear%=FALSE
CLS`);
    edit('PRINT TAB(0,4);"' + (language === 'de' ? 'Enter Start/Stopp' : 'Return listen/stop'), `ear%=TRUE:layout%=u%:oct%=h%
PROCanswer
ENDPROC
DEF PROCanswer
PRINT TAB(2,14);SPC(37)
IF ah%=m% GCOL 0,0:RECTANGLE FILL 64,696,1152,24
PRINT TAB(0,4);"${language === 'de' ? 'Enter Start/Stopp' : 'Return listen/stop'}`);
    const off = language === 'de' ? 'AUS' : 'OFF';
    edit('n$="' + off + '"', 'ENDIF\nn$="' + off + '"');
    edit('PRINT TAB(0,6);', 'PRINT TAB(0,6);SPC(39);TAB(0,7);SPC(39);TAB(0,6);');
    edit('PROCbi("ZXCVBNM,./","S FG JKL :",b%)', 'IF NOT fast% PROCbi("ZXCVBNM,./","S FG JKL :",b%)');
    edit('PROCbi("ASDFGHJK","WE TYU  ",b%)', 'IF NOT fast% PROCbi("ASDFGHJK","WE TYU  ",b%)');
    edit('PRINT TAB(0,30);r$', `IF bl%>=0 PROCspot
bl%=-1
IF b%>=0 bl%=b%+(ak%-h%)*12+3
IF bl%>16 OR (NOT u% AND (bl%<3 OR bl%>15)) bl%=-1
IF bl%>=0 PROCspot
PRINT TAB(0,30);r$;SPC(39-LEN(r$));
IF fast% ENDPROC`);
    edit('DEF PROCdj', `DEF PROCspot
GCOL 3,1
RECTANGLE FILL kx%(bl%)-12,ky%(bl%)-12,24,24
GCOL 0,1
ENDPROC
DEF PROCdj`);
    edit('PRINT TAB(3,12);', 'PRINT TAB(3,8);');
    edit('PRINT TAB(3,18);', 'PRINT TAB(3,19);');
    edit('FOR cr%=0 TO 1', `IF fast% AND NOT aj% ENDPROC
IF fast% AND ag%=1 PRINT TAB(2,8);SPC(37);TAB(2,19);SPC(37);
IF fast% PROCslot(ag%-1):ENDPROC
FOR cr%=0 TO 1`);
    edit('FOR i%=0 TO ag%-1\nf%=i%+ad%', `FOR i%=0 TO ag%-1
PROCslot(i%)
NEXT
ENDPROC
DEF PROCslot(i%)
LOCAL f%,x%,y%
f%=i%+ad%`);
    edit('IF l%>=0 AND f%>=m%', 'IF l%>=0 IF f%>=m%');
    edit('f%=ap%)\nNEXT\nENDPROC', 'f%=ap%)\nENDPROC');
    // Sound the struck key before any score editing or display work.
    edit('IF at% THEN PROCce(o%) ELSE PROCci(b%,g%)', `PROCcx
IF at% THEN PROCce(o%) ELSE PROCci(b%,g%)
IF NOT aj% AND NOT at% fast%=TRUE
ac%=FALSE:o%=-1`);
    return slim;
}
