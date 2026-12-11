// SPDX-License-Identifier: BSD-3-Clause
import {monochrome} from './electron-basic-ii-compact.mjs';
import {locals} from './electron-basic-ii-locals.mjs';

// MODE 6 has 25 text rows and frees 2 KiB compared with MODE 4. Print
// each keyboard row once, then mark just the expected and missed keys.
// A separate Shift / Caps cue leaves space for 12 keys across.
function diagram (tr) {
    return `DEF PROCea(e$)
LOCAL z$,d%,x%,i%,ca$,cb$
ca$=FNal$(e$):cb$=FNal$(w$)
FOR d%=0 TO 3
x%=2
IF d%=0 z$="1234567890-="
IF d%=1 z$="QWERTYUIOP[]"
IF d%=2 z$="ASDFGHJKL;'":x%=3
IF d%=3 z$="ZXCVBNM,./":x%=6
IF b%(7)=2 THEN
IF d%=0 z$="1234567890"
IF d%=1 z$="QWERTZUIOP"
IF d%=2 z$="ASDFGHJKL"
IF d%=3 z$="YXCVBNM,.-"
ENDIF
PRINT TAB(x%+1,13+d%);
FOR i%=1 TO LEN(z$)
PRINT MID$(z$,i%,1);"  ";
NEXT
IF ak% PROCmark(z$,cb$,x%,13+d%,"()")
PROCmark(z$,ca$,x%,13+d%,"[]")
NEXT
PRINT TAB(3,18);"SHIFT    CAPS    ${tr('SPACE', 'LEER ')}    CTRL-I"
IF FNdb(e$) AND f%<>6 AND f%<>5 PRINT TAB(2,18);"[SHIFT]"
IF f%=6 AND (l%=1 OR l%=4) PRINT TAB(11,18);"[CAPS]"
IF ak% AND cb$=" " PRINT TAB(20,18);"(${tr('SPACE','LEER ')})"
IF ca$=" " PRINT TAB(20,18);"[${tr('SPACE','LEER ')}]"
ENDPROC
DEF PROCmark(z$,a$,x%,d%,p$)
LOCAL i%
i%=INSTR(z$,a$)
IF a$="" OR i%=0 ENDPROC
x%=x%+3*(i%-1)
PRINT TAB(x%,d%);LEFT$(p$,1);TAB(x%+2,d%);RIGHT$(p$,1)
ENDPROC
`;
}

// Each day uses a single column. Eight printable glyphs encode non-zero
// heights in the accuracy and speed charts. The numbers above show the
// exact values, including a zero rate or an as-yet unmeasured rate.
const charts = `FOR i%=0 TO v%-1
g%=436+i%*5:x%=34-i%
ac%=FNco(g%):bo%=FNcp(g%)
PRINT TAB(x%,7);
IF ac%>0 VDU 225+INT((ac%-1)*8/100)
PRINT TAB(x%,12);
IF bo%>0 VDU 225+INT((bo%-1)*8/by%)
NEXT
PRINT TAB(34-bx%,8);"^";TAB(34-bx%,13);"^"`;

// A CASE with a single expression per arm doesn't need a final branch.
// The expressions here leave the switch variable unchanged.
function choices (source) {
    return source.replace(/CASE (f%|bf%|bv%|fh%|l%|ao% MOD 4) OF\n((?:WHEN \d+:.*\n)+(?:OTHERWISE:.*\n)?)ENDCASE/g,
        (_, test, arms) => arms.trimEnd().split('\n').map(line => {
            if (line.startsWith('OTHERWISE:')) {
                if (line.startsWith('OTHERWISE:=')) return line.slice(10);
                return 'IF ' + test + '=3 ' + line.slice(10);
            }
            return line.replace(/^WHEN (\d+):/, 'IF ' + test + '=$1 THEN ');
        }).join('\n'));
}

export function keyboard (source, language) {
    const tr = (en, de) => language === 'de' ? de : en;
    if (!source.includes('DIM b%(581),bd%(80),q%(6)')) throw Error('Review KEYBOARD score card');
    const listing = choices(monochrome(source)
        .replace('MODE 1', 'MODE 6')
        .replace(/:PROCce\b|^PROCce\n|^DEF PROCce\nENDPROC\n/gm, '')
        .replace('IF cj%>=b%(581) COLOUR 2\n', '')
        .replace(/^(?:IF .+ )?COLOUR [123]\n/gm, '')
        .replace(/DEF PROCea\(e\$\)[^]*?DEF PROCcc/, diagram(tr)+'DEF PROCcc')
        // The standalone session starts with a fresh score card. D lets
        // learners try successive review days without a clock/calendar.
        .replace(/PRIVATE ee%[^]*?aw\$="/, `LOCAL i%,j%
DIM b%(581),bd%(80),q%(6)
PROCfd
FOR i%=1 TO 8
VDU 23,224+i%
FOR j%=1 TO 8:VDU 126 AND (j%+i%>8):NEXT
NEXT
o%=2
aw$="`)
        .replace(/\nPROCcc\n/g, '\n').replace('OFF\n', 'OFF\nPROCcc\n')
        .replace(':ee%=TRUE', '')
        .replace(/IF o%=1 .*\n/g, '')
        .replace('IF a$="9" THEN', 'IF a$="d" OR a$="D" o%+=1:PROCcd\nIF a$="9" THEN')
        .replace(/PRINT TAB\(1,11\);"[^"]*(?:Q quits|Q Ende)"/,
            'PRINT TAB(1,11);"' + tr('Space 1   D next day   Q quit','Leer 1   D naechster Tag   Q Ende') + '"')
        .replace(/PRINT TAB\(1,28\);"L (?:cycles|wechselt).*\n/, 'PRINT TAB(1,28);"' +
            tr('Shift Lock off. [ ] next, ( ) miss.', 'Shift Lock aus. [ ] Ziel, ( ) Fehler.') + '"\n')
        // Early ENDPROC inside REPEAT would leave a pending UNTIL in BASIC II.
        .replace('d%=0\nREPEAT\nCLS', 'd%=0:a$=""\nWHILE a$<>CHR$(9)\nCLS')
        .replace('UNTIL a$=CHR$(9)\nENDPROC', 'ENDWHILE\nENDPROC')
        .replace('REPEAT\nPRINT TAB(1,11);LEFT$(aa$', 'WHILE TRUE\nPRINT TAB(1,11);LEFT$(aa$')
        .replace('UNTIL FALSE\nENDPROC', 'ENDWHILE\nENDPROC')
        .replace(/REPEAT\na\$=FNal\$\(INKEY\$\(10\)\)\nUNTIL a\$<>""/g, 'a$=FNal$(GET$)')
        .replace(/REPEAT\na\$=INKEY\$\(10\)\nUNTIL a\$<>""/g, 'a$=GET$')
        .replaceAll('INKEY$(10)', 'GET$')
        .replace('IF k<0 k+=4294967296', 'IF k<0 k=0')
        .replace('ca%=TIME\nELSE', 'cu%=k%:ct%=TIME:ca%=ct%\nELSE')
        .replace('the teal key', 'the marked key').replace('Tuerkise Taste', 'Taste in [ ]')
        .replace(/GCOL 0,1\nMOVE 80,612[^]*?\nNEXT/, charts)
        .replace(/m%=2\nIF ac%<95[^]*?COLOUR m%/, 'PRINT TAB(15,d%);STRING$(ac% DIV 15,"=");\nIF ac%<95 PRINT TAB(22,d%);"!"')
        .replace('Amber marks','! marks').replace('Gelb bei','! bei')
        .replace('Ein Fehler fuehrt zurueck an den Anfang.', 'Ein Fehler bringt dich an den Anfang.')
        .replace('Auf/Ab waehlen. Enter uebt diese Taste.', 'Auf/Ab waehlen. Enter uebt die Taste.')
        .replace('d%=9+i%*2', 'd%=9+i%').replace('d%=4+2*i%', 'd%=4+i%')
        .replaceAll('6+i%*2','5+i%')
        .replace(/DEF PROCfi[^]*?DEF PROCfg/, page => page.replace('3,18','3,11').replace('17,18','17,11')
            .replace('1,21','1,14').replace('1,22','1,15'))
        .replace(/DEF PROCfl[^]*?DEF PROCfm/, page => page.replaceAll(',14)',',10)').replaceAll(',23)',',15)').replace(',25)',',17)'))
        .replace(/DEF PROCfm[^]*?DEF FNfq/, page => page.replace(',22)',',15)').replace(',24)',',17)'))
        .replaceAll(',26)',',19)').replaceAll(',27)',',20)').replaceAll(',28)',',21)')
        .replaceAll(',29)',',22)').replaceAll(',30)',',23)'));
    // Reuse the inactive plan editor scratch array to keep the best
    // four keys. A single stable pass is sufficient, including ties.
    return locals(listing
        .replace(/z\$=""\nFOR j%=1 TO 4[^]*?IF j%=1 THEN/, `z$="    "
FOR j%=1 TO 4:q%(j%)=-1:NEXT
FOR i%=1 TO LEN(aw$)
a$=MID$(aw$,i%,1)
c%=8+(i%-1)*4
ay%=FNcm(c%)
IF bj%>=0 THEN IF FNdi(a$)=bj% ay%+=1500000
IF a$=cl$ ay%=3000000
IF ay%>q%(4) THEN
j%=4
WHILE j%>1 AND ay%>q%(j%-1)
q%(j%)=q%(j%-1):j%-=1
ENDWHILE
q%(j%)=ay%
z$=LEFT$(z$,j%-1)+a$+MID$(z$,j%,4-j%)
ENDIF
NEXT
az%=q%(1):t$=LEFT$(z$,1)`)
        .replace('ENDIF\nz$+=t$\nNEXT\nbj%=-1','bj%=-1')
        .replace(/CASE s% OF\nWHEN 1:p\$=[^]*?\nENDCASE\nPROCdu/, page => page
            .replace('CASE s% OF\n','').replace(/WHEN (\d+):/g, 'IF s%=$1 ')
            .replace(/WHEN ([3458])\n/g, 'IF s%=$1 THEN\n')
            .replace(/\n(?=IF s%=(4|5|6|10) |ENDCASE)/g,'\nENDIF\n')
            .replace('ENDIF\nENDCASE\nPROCdu','PROCdu'))
        .replace(/CASE s% OF[^]*?ENDCASE/, `IF s%=10 ai%=TRUE
IF s%=3 OR s%=5 OR s%=7 OR s%=8 ao%+=1
IF s%=1 OR s%=2 OR s%=4 s%+=1
IF s%=6 s%=4`)
        .replace('IF s%<1 OR s%>10 OR s%=9 s%=1\n','')
        .replace('IF LEN(a$)<>1 OR as% OR aq% OR ap% ENDPROC\n','')
        .replace('IF LEN(a$)<>1 OR aq% OR ap% THEN ENDPROC\n','')
        .replace('IF NOT ak% THEN\nl%+=1\nELSE\nau%+=1\nENDIF', 'IF ak% THEN au%+=1 ELSE l%+=1')
        .replace('PRINT TAB(1,6);LEFT$(aj$,l%)\n','')
        .replace(/IF ck% THEN\nIF f%=8 THEN[^]*?PRINT TAB\(1,4\);FNez\$\(e\$\)\nENDIF/, `IF NOT ck% PRINT TAB(1,4);FNez$(e$)
IF ck% AND f%<>8 PRINT TAB(1,4);"${tr('Lesson complete.', 'Geschafft!')}"
IF ck% AND f%=8 THEN
IF NOT bq% PRINT TAB(1,4);"${tr('Try again. Aim for 95%.','Ziel 95%. Noch einmal!')}"
IF bq% AND ba%=9 PRINT TAB(1,4);"${tr('Course complete!', 'Kurs geschafft!')}"
IF bq% AND ba%<9 PRINT TAB(1,4);"${tr('Passed! Next drill unlocked.', 'Naechste Uebung frei.')}"
ENDIF`)
        .replace(/(am\$="[1-6] \/ \w+) +[^"]+"/g, '$1"')
        .replace(/PRINT TAB\(1,4\);"(?:Write a phrase|Schreibe etwas).*\n/,'')
        .replace(/PRINT TAB\(1,22\);"(?:Your line|Der Text).*\n/,'')
        .replace('b%(i%)+=', 'b%(i%)=b%(i%)+')
        .replaceAll(/b%\(c%\+3\)([+-])=/g, 'b%(c%+3)=b%(c%+3)$1')
        .replace(/DEF FNae\$[^]*?DEF FNeh/, `DEF FNae$(e$)
LOCAL i%
i%=FNdi(e$)
IF i%=7 THEN ="${tr('Right little finger. Reach past L.', 'Rechts klein. Neben L.')}"
=FNeh$(i%)+"${tr('. Return to ', '. Zurueck zu ')}"+MID$("ASDFJKL",i%+1,1)+"."
DEF FNeh`)
        .replace(/DEF FNad\([^]*?DEF FNcz/, 'DEF FNcz')
        .replaceAll('FNad(0)','b%(7)').replace('PROCem','b%(7)=(b%(7)+1) MOD 3')
        .replace(/DEF FNfa[^]*?DEF PROCcd/, `DEF FNfa$(e$)
IF f%=5 AND NOT as% THEN ="${tr('Answer to reveal the key.', 'Erst tippen, dann nachsehen.')}"
IF w$="" THEN ="[ ] ${tr('next key, ( ) missed key.', 'Ziel, ( ) falsche Taste.')}"
IF ak% THEN
IF ASC(e$)>=97 AND FNal$(e$)=w$ THEN ="${tr('Try lower case. Check Caps Lock.', 'Klein tippen. Caps Lock aus?')}"
=FNbk$(w$)+"${tr(' typed. Try ', ' getippt. Versuche ')}"+FNbk$(e$)
ENDIF
IF f%=5 THEN =w$+" in "+FNcg$(bt%)
=FNbk$(w$)+"${tr(' matched. Next ', ' richtig. Weiter mit ')}"+FNbk$(e$)
DEF PROCcd`)
        .replace(/IF ck% THEN\nav\$=[^]*?\nELSE\neb\$/, `IF ck% THEN
PRINT TAB(1,21);"${tr('Space continue   R repeat', 'Leer weiter   R wiederholen')}"
PRINT TAB(1,23);"${tr('Tab lessons    Q quit', 'Tab Lektionen    Q Ende')}"
ELSE
eb$`)
        .replace(/CASE a\$ OF\nWHEN CHR\$\(138\)[^]*?ENDCASE/, `IF a$=CHR$(138) d%=(d%+1) MOD 7
IF a$=CHR$(139) d%=(d%+6) MOD 7
IF a$=CHR$(136) PROCej(d%,-1)
IF a$=CHR$(137) PROCej(d%,1)
IF a$="R" q%(0)=1:q%(1)=3:q%(2)=7:q%(3)=14:q%(4)=30:q%(5)=60:q%(6)=2
IF a$=CHR$(13) FOR i%=0 TO 6:b%(575+i%)=q%(i%):NEXT:ENDPROC
IF a$="Q" bh$="Q":ENDPROC`)
        .replace('bd%(80)','bd% 80')
        // The Electron has Ctrl-I (ASCII 9) in place of a Tab key.
        .replaceAll('Tab', 'Ctrl-I')
        .replace('Ctrl-I back to menu', 'Ctrl-I menu')
        .replace('R Defaults    Ctrl-I Cancel    Enter Save', 'R Defaults  Ctrl-I Cancel  Enter Save')
        .replace('R Standard  Ctrl-I Abbruch  Enter Sichern', 'R Reset  Ctrl-I Abbruch  Enter Sichern')
        .replace('7 Coach   P Page   X Reset   Ctrl-I Back', '7 Coach  P Page  X Reset  Ctrl-I Back')
        .replace('7 Ueben  P Seite  X Loeschen  Ctrl-I Menue', '7 Ueben P Seite X Loeschen Ctrl-I Menu')
        .replace(/bd%\(([^)]+)\)=(bd%\(at%-1\)|c%)/g, (_, i, v) => 'bd%?('+i+')='+(v==='c%'?'c% DIV 4':'bd%?(at%-1)'))
        .replace(/bd%\(([^)]+)\)/g, '(bd%?($1)*4)')
        .split(/("[^"\n]*")/).map((part,i) => i%2 ? part : part
            .replace(/([a-z]+%)\+=/g,'$1=$1+').replace(/([a-z]+%)-=/g,'$1=$1-')
            .replace(/([a-z]+)%/g, (m,name) => ['b','bd','q'].includes(name)?m:name)
            .replace(/(?<![a-z]) (OR|AND|DIV|MOD) /g,'$1')
            .replace(/ THEN (?!=|IF )/g, ' ')).join(''));
}
