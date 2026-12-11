// SPDX-License-Identifier: BSD-3-Clause
// Data cassettes for single-file editions only. Keep sequential tours
// mounted throughout. Stage records at &6400 in the middle of the cleared
// 10 KiB screen. The display is rebuilt when the file dialogue closes.
const formats = {
    piano: {
        name: 'SCORE', version: 257, limit: 195,
        dispatch: 'PROCcv(a$)', condition: 'a$="!" AND NOT at%',
        redraw: 'fast%=0:ear%=0:bc%=0:PROCz',
        write: `n%=3+c%*2:t%?4=q%:t%?5=h%:t%?6=ABS(u%)
IF c%>0 FOR i%=0 TO c%-1:t%!(7+2*i%)=p%(i%):NEXT`,
        read: `IF n%<3 OR n% MOD 2=0 OR t%?4<40 OR t%?4>240 OR t%?6>1 ok%=0
IF t%?5<3+t%?6 OR t%?5>7 ok%=0
n%=(n%-3) DIV 2
IF n%>0 THEN
FOR i%=0 TO n%-1
z%=t%!(7+2*i%) AND 65535
IF z% MOD 16>13 OR z% DIV 16 MOD 16<3 OR z% DIV 16 MOD 16>8 OR INSTR(",1,2,4,",","+STR$(z% DIV 256)+",")=0 ok%=0
NEXT
ENDIF
IF NOT ok% ENDPROC
PROCcb:ca%=0:c%=n%:d%=c%:q%=t%?4:h%=t%?5:u%=-(t%?6)
IF c%>0 FOR i%=0 TO c%-1:p%(i%)=t%!(7+2*i%) AND 65535:NEXT`
    },
    sketch: {
        name: 'PICTURE', version: 258, limit: 3073,
        dispatch: 'IFa$<>"" AND a$<>"Q" PROCbv(a$)', condition: 'a$="!" AND NOT aa% AND e%=0',
        redraw: 'PROCbi:PROCbj',
        write: `n%=6*f%+1:t%?4=pal%
IF f%>0 FOR i%=0 TO n%-2:t%?(5+i%)=h%?i%:NEXT`,
        read: `IF n% MOD 6<>1 OR t%?4>3 ok%=0
IF n%>1 THEN
FOR i%=t%+5 TO t%+n%+3 STEP 6
IF ?i%<8 OR ?i%>152 OR i%?2<8 OR i%?2>152 OR i%?1<40 OR i%?1>200 OR i%?3<40 OR i%?3>200 ok%=0
z%=i%?4 DIV 4
IF z%>9 OR i%?5>11 OR ((z%=3 OR z%=5) AND i%?1=i%?3) OR ((z%=6 OR z%=7) AND i%?4 MOD 4=0) ok%=0
NEXT
ENDIF
IF NOT ok% ENDPROC
f%=n% DIV 6:au%=f%:pal%=t%?4:ac%=0:s%=0
IF f%>0 FOR i%=0 TO n%-2:h%?i%=t%?(5+i%):NEXT`
    },
    solver: {
        name: 'MAZE', version: 259, limit: 646,
        dispatch: 'IFwalk% THEN PROCkey ELSE PROCedit', condition: 'k$="!" AND NOT walk%',
        redraw: 'PROCclear',
        // Never trust a file to supply the sentinel walls for the 6502.
        write: `n%=6+32*b%:t%?4=b%:t%!5=s%:t%!7=e%:t%?9=0
FOR i%=0 TO n%-7:t%?(10+i%)=w%?(32+i%) AND 128:NEXT`,
        read: `z%=t%?4
IF (z%<>9 AND z%<>20) OR n%<>6+32*z% ok%=0
LOCAL j%,x%,y%,l%,r%
l%=t%!5 AND 65535:r%=t%!7 AND 65535
IF l%=r% ok%=0
IF NOT ok% ENDPROC
j%=15:IF z%=20 j%=30
FOR i%=5 TO 7 STEP 2
x%=t%!i% AND 65535:y%=x% DIV 32
IF x% MOD 32<1 OR x% MOD 32>j% OR y%<1 OR y%>z% ok%=0
NEXT
IF NOT ok% ENDPROC
PROCmap(2-9*(z%=20)):s%=l%:e%=r%:p%=s%
FOR y%=1 TO b%:FOR x%=1 TO a%:i%=32*y%+x%:w%?i%=t%?(i%-22) AND 128:NEXT:NEXT
w%?s%=0:w%?e%=0`
    }
};

// Tokenized BASIC keeps procedure names verbatim and allocates the
// variable names a second time at run time. Give the largest edition
// short symbols, keeping strings, DATA, comments and BASIC tokens intact.
// The 120-character command parser keeps several copies on its stack.
function compactSolver (lines) {
    const symbols = /"[^"]*"|(?:FN|PROC)[a-z]+|[a-z][a-z0-9]*[%$]/g;
    const counts = new Map();
    for (const line of lines) {
        if (/^\d+(REM|DATA)/.test(line)) continue;
        for (const word of line.match(symbols) || []) {
            if (!word.startsWith('"')) counts.set(word, (counts.get(word) || 0) + 1);
        }
    }
    const names = new Map();
    const next = new Map();
    for (const [word] of [...counts].sort((a, b) => b[1] - a[1])) {
        const prefix = word.match(/^(PROC|FN)/)?.[0];
        const kind = prefix || word.at(-1);
        const n = next.get(kind) || 0;
        const short = (n < 26 ? '' : String.fromCharCode(96 + Math.floor(n / 26))) +
            String.fromCharCode(97 + n % 26);
        names.set(word, prefix ? prefix + short : short + kind);
        next.set(kind, n + 1);
    }
    return lines.map(line => /^\d+(REM|DATA)/.test(line) ? line :
        line.replace(symbols, word => names.get(word) || word));
}

export const projectIds = Object.keys(formats);
export function projectEdition (edition) {
    const {id, language, lines} = edition;
    const spec = formats[id];
    const de = language === 'de';
    const start = lines.findIndex(line => line.replace(/^\d+/, '') === spec.dispatch);
    if (start < 0) throw Error('Review data cassette entry for ' + id);
    const listing = lines.slice();
    listing[start] = (start + 1) + 'IF ' + spec.condition + ' THEN PROCfile:' + spec.redraw + ' ELSE ' + spec.dispatch;
    const code = `DEF PROCfile
LOCAL a$,t%,i%,n%,z%,fh%,ok%,ck%,fn$
VDU 22,${edition.mode},23,1,0;0;0;0;
PRINT "${spec.name}"
PRINT "${de ? 'S sichern  L laden' : 'S save  L load'}"
PRINT "${de ? 'Sonst zurueck' : 'Other key cancels'}"
a$=GET$
IF a$="s" a$="S"
IF a$="l" a$="L"
IF a$<>"S" AND a$<>"L" ENDPROC
t%=&6400:ok%=-1:ck%=0:fn$="${spec.name}"
IF a$="S" THEN
${spec.write}
!t%=n%*65536+${spec.version}
fh%=OPENOUT(fn$)
IF fh%=0 ENDPROC
FOR i%=0 TO n%+3:z%=t%?i%:BPUT#fh%,z%:ck%=(33*ck%+z%) AND 65535:NEXT
BPUT#fh%,ck% AND 255:BPUT#fh%,ck% DIV 256:CLOSE#fh%
ELSE
fh%=OPENIN(fn$)
IF fh%=0 ENDPROC
FOR i%=0 TO 3:z%=BGET#fh%:t%?i%=z%:ck%=(33*ck%+z%) AND 65535:NEXT
n%=t%!2 AND 65535
IF (!t% AND 65535)<>${spec.version} OR n%>${spec.limit} OR n%=0 CLOSE#fh%:ok%=0:GOTO bad
FOR i%=4 TO n%+3:z%=BGET#fh%:t%?i%=z%:ck%=(33*ck%+z%) AND 65535:NEXT
z%=BGET#fh%:z%=z%+256*BGET#fh%:CLOSE#fh%
IF z%<>ck% THEN ok%=0 ELSE PROCrestore
ENDIF
IF ok% THEN PRINT "${de ? 'Fertig' : 'Done'}" ELSE PRINT "${de ? 'Falsche Daten' : 'Invalid data'}"
i%=GET
ENDPROC
DEF PROCrestore
${spec.read}
ENDPROC`;
    const block = [];
    const stack = [];
    const target = () => listing.length + block.length + 1;
    for (const line of code.split('\n')) {
        if (line.endsWith(' THEN')) {
            stack.push(block.length);
            block.push('IF (' + line.slice(3, -5) + ')=0 THEN ');
        } else if (line === 'ELSE') {
            const guard = stack.pop();
            stack.push(block.length);
            block.push('GOTO ');
            block[guard] += target();
        } else if (line === 'ENDIF') {
            block[stack.pop()] += target();
        } else block.push(line);
    }
    const bad = listing.length + block.findIndex(line => line.startsWith('IF ok% THEN PRINT')) + 1;
    for (const line of block) listing.push((listing.length + 1) + line.replace('GOTO bad', 'GOTO ' + bad));
    if (stack.length || listing.some(line => line.length > 255 || /[^ -~]/.test(line))) throw Error('Invalid project line');
    return {...edition, lines: id === 'solver' ? compactSolver(listing) : listing, dataName: spec.name};
}
