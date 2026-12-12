// SPDX-License-Identifier: BSD-3-Clause
// Data cassettes for single-file editions only. Keep sequential tours
// mounted throughout. Stage records at &6400 in the middle of the cleared
// 8 or 10 KiB screen. The display is rebuilt when the file dialogue closes.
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
    },
    patterns: {
        name: 'DESIGN', version: 260, limit: 26,
        dispatch: 'IF a$<>"" AND a$<>"Q" PROCcb(a$)', condition: 'a$="!" AND NOT ah%',
        redraw: 'PROCbq',
        // A first save creates a bookmark if the learner has none yet.
        // PROCcn swaps the live and bookmarked recipes without redrawing.
        write: `IF NOT bp% PROCcd
n%=26
FOR i%=t%+4 TO t%+17 STEP 13
?i%=b%:i%?1=f%:i%?2=h%:i%?3=r%:i%?4=ABS(m%):i%?5=c%:i%?6=0
IF v$<>"" i%?6=1+VAL(v$)
i%!7=k:i%!9=INT(z*1E8+0.5):PROCcn:NEXT`,
        read: `IF n%<>26 ok%=0:ENDPROC
FOR i%=t%+4 TO t%+17 STEP 13
IF ?i%<1 OR ?i%>8 OR i%?1<1 OR i%?1>30 OR i%?2<1 OR i%?2>30 OR i%?3<1 OR i%?3>4 ok%=0
IF i%?4>1 OR i%?5>160 OR i%?6>100 OR (i%?6<>0 AND ?i%<>4) ok%=0
z%=i%!7 AND 65535
IF z%<281 OR z%>336 OR i%!9<0 OR i%!9>628318531 ok%=0
NEXT
IF NOT ok% ENDPROC
FOR i%=t%+17 TO t%+4 STEP -13
b%=?i%:f%=i%?1:h%=i%?2:r%=i%?3:m%=-(i%?4):c%=i%?5:v$=""
IF i%?6 v$=RIGHT$("0"+STR$(i%?6-1),2)
k=i%!7 AND 65535:z=i%!9/1E8
IF i%=t%+17 PROCcd
NEXT
ac%=(c%+15) DIV 16:q%=FALSE:s$="":ai$=""`
    },
    turtle: {
        name: 'PATHS', version: 261, limit: 2084, compact: true,
        dispatch: 'g$=FNaf(g$):IFg$="" ENDPROC', condition: 'g$="!"',
        redraw: 'ENDPROC',
        // Marshal FREE before GRID regardless of which page is showing.
        // The two histories are stored at opposite ends of one array.
        write: `t%?4=ABS(q%):t%?5=bk%:n%=36
LOCAL j%,v%
FOR i%=t%+6 TO t%+23 STEP 17
PROCcp(i%>t%+6):v%=1:IF NOT q% v%=1E6
!i%=ag%:i%?2=ABS(ap%):i%?3=bc%:i%?4=as%
i%!5=INT(n*v%+0.5):i%!9=INT(o*v%+0.5):i%!13=INT(s*v%+0.5)
IF ag%>0 FOR j%=0 TO ag%-1:t%!(4+n%)=a%(j% EOR (q% AND 511)):n%=n%+4:NEXT
NEXT
PROCcp(-(t%?4))`,
        // A malformed PAINT stride could trap the BASIC drawing loop.
        // Check *both* pages completely before clearing either undo stack.
        read: `LOCAL j%,v%,x%,y%,d%,e%,p%,r%,m%
p%=t%!6 AND 65535:r%=t%!23 AND 65535
IF t%?4>1 OR t%?5>4 OR p%+r%>512 OR n%<>36+4*(p%+r%) ok%=0:ENDPROC
FOR i%=t%+6 TO t%+23 STEP 17
m%=i%?4
IF i%?2>1 OR i%?3<1 OR i%?3>3 OR (m%>0 AND m%<32) OR m%>126 ok%=0
x%=i%!5:y%=i%!9:d%=i%!13
IF i%=t%+6 THEN
IF x%<32E6 OR x%>1248E6 OR y%<224E6 OR y%>928E6 OR d%<0 OR d%>360E6 ok%=0
ELSE
IF x%<1 OR x%>30 OR y%<1 OR y%>20 OR d%<0 OR d%>=360 OR d% MOD 45 ok%=0
ENDIF
NEXT
IF n%>36 THEN
FOR i%=0 TO p%+r%-1
z%=t%!(40+4*i%)
IF i%<p% THEN
IF z%<0 z%=NOT z%:IF z%>=&40000000 ok%=0
z%=z% AND &3FFFFFFF
FOR j%=1 TO 2
x%=z% MOD 32768:z%=z% DIV 32768
IF x% MOD 160<3 OR x% MOD 160>156 OR x% DIV 160>176 ok%=0
NEXT
ELSE
m%=z% DIV 1024 MOD 128
IF z%<&8000000 OR z%>=&20000000 OR (m%>0 AND m%<32) OR m%>126 ok%=0
x%=z% AND 31:y%=z% DIV 32 AND 31:z%=z% DIV 131072
d%=z% AND 31:e%=z% DIV 32 AND 31
IF x%<1 OR x%>30 OR y%<1 OR y%>20 OR d%<1 OR d%>30 OR e%<1 OR e%>20 ok%=0
x%=ABS(x%-d%):y%=ABS(y%-e%)
IF x%+y%=0 OR (x%>0 AND y%>0 AND x%<>y%) ok%=0
ENDIF
NEXT
ENDIF
IF NOT ok% ENDPROC
n%=40:PROCbk(t%?5)
FOR i%=t%+6 TO t%+23 STEP 17
PROCcp(i%>t%+6):v%=1:IF NOT q% v%=1E6
ag%=!i% AND 65535:ap%=-(i%?2):bc%=i%?3:as%=i%?4:w%=0:bl$=""
n=i%!5/v%:o=i%!9/v%:s=i%!13/v%
IF ag%>0 FOR j%=0 TO ag%-1:a%(j% EOR (q% AND 511))=t%!n%:n%=n%+4:NEXT
NEXT
PROCcp(-(t%?4))`
    },
    keyboard: {
        name: 'TYPING', version: 262, limit: 2332, compact: true,
        dispatch: 'IFa$="d"ORa$="D" o=o+1:PROCcd', condition: 'a$="!"',
        otherwise: 'IF(a$="d"ORa$="D")AND o<999999 o=o+1:PROCcd',
        redraw: 'PROCcd',
        write: `n%=2332:t%!4=o:FOR i%=0 TO 581:t%!(8+i%*4)=b%(i%):NEXT`,
        read: `IF n%<>2332 OR t%!4<1 OR t%!4>999999 OR t%!32>9 OR t%!36>2 ok%=0
FOR i%=8 TO 2332 STEP 4:z%=t%!i%:IF z%<0 OR z%>99999999 ok%=0
NEXT
FOR i%=48 TO 1312 STEP 16:IF t%!i%>6000 OR t%!(i%+4)>12 ok%=0
NEXT
FOR i%=1320 TO 1636 STEP 4:z%=t%!i%
IF z%<>0 AND (z%<11 OR z%>10000596 OR z% MOD 10<1 OR z% MOD 10>6) ok%=0
NEXT
z%=t%!4+1
FOR i%=1748 TO 2304 STEP 20
IF t%!i%<>0 AND t%!i%>=z% ok%=0
z%=t%!i%:IF z%=0 AND (t%!(i%+4) OR t%!(i%+8) OR t%!(i%+12) OR t%!(i%+16))<>0 ok%=0
NEXT
FOR i%=2308 TO 2328 STEP 4:z%=t%!i%:IF z%<1 OR z%>60 OR (i%>2308 AND z%<t%!(i%-4)) ok%=0
NEXT
IF t%!2332<1 OR t%!2332>20 ok%=0
IF NOT ok% ENDPROC
o=t%!4:FOR i%=0 TO 581:b%(i%)=t%!(8+i%*4):NEXT`
    },
    dodgems: {
        name: 'BEST', version: 263, limit: 10,
        dispatch: 'IFa$="Q" THEN dl=TRUE:ENDPROC', condition: 'a$="!" AND NOT ar AND NOT br',
        redraw: 'n=TRUE:ENDPROC',
        write: 'n%=10:t%?4=ABS(z):t%?5=l:t%!6=bq:t%!10=dp',
        read: `IF n%<>10 OR t%?4>1 OR t%?5<1 OR t%?5>9 OR t%!6<0 OR t%!6>99999999 OR t%!10<0 OR t%!10>99999999 ok%=0:ENDPROC
z=-(t%?4):l=t%?5:bq=t%!6:dp=t%!10:aa=0:PROCbp`
    }
};

// Tokenized BASIC keeps procedure names verbatim and allocates the
// variable names a second time at run time. Give the larger editions
// short symbols, keeping strings, DATA, comments and BASIC tokens intact.
// The 120-character command parser keeps several copies on its stack.
export function shortSymbols (lines) {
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

// Single-letter numeric slots for integral flags, loop counters and
// indices. BASIC II reals hold their full range. Keep the packed line
// array, pixel rounding and bit fields as integers. The command parser
// needs several nested frames even for a short user procedure.
function tighten (lines, turtle) {
    const names = turtle ? new Map(['i%', 'f%', 'v%', 'h%', 'u%', 'q%', 'z%', 'ag%', 'w%', 'ap%', 'bc%', 'j%', 'ak%', 'as%']
        .map((name, i) => [name, 'abcdefghijlmqu'[i]])) : new Map();
    return lines.map(line => /^\d+(REM|DATA)/.test(line) ? line : line.split(/("[^"]*")/).map((part, i) => i % 2 ? part :
        part.replace(/(?:PROC|FN)[a-z]+|[a-z]+[$%]?/g, word => names.get(word) || word)
            .replace(/(?<![a-z]) (OR|AND|DIV|MOD|EOR|TO|STEP) /g, '$1')
            .replace(/(THEN|GOTO|LOCAL|IF|VDU|FOR|PRINT|DRAW|MOVE|NOT|ELSE|DEF) /g, '$1')
            .replace(/([%$)0-9]) (?=THEN|GOTO|ELSE|ENDPROC|PROC)/g, '$1')).join(''));
}

export const projectIds = Object.keys(formats);
export function projectEdition (edition) {
    const {id, language, lines} = edition;
    const spec = formats[id];
    const de = language === 'de';
    const start = lines.findIndex(line => line.replace(/^\d+/, '') === spec.dispatch);
    if (start < 0) throw Error('Review data cassette entry for ' + id);
    const listing = lines.slice();
    listing[start] = (start + 1) + 'IF ' + spec.condition + ' THEN PROCfile:' + spec.redraw + ' ELSE ' + (spec.otherwise || spec.dispatch);
    const code = `DEF PROCfile
LOCAL a$,t%,i%,n%,z%,fh%,ok%,crc%,fn$
VDU 22,${edition.mode},23,1,0;0;0;0;
PRINT "${spec.name}"
PRINT "${de ? 'S sichern  L laden' : 'S save  L load'}"
PRINT "${de ? 'Sonst zurueck' : 'Other key cancels'}"
a$=GET$
IF a$="s" a$="S"
IF a$="l" a$="L"
IF a$<>"S" AND a$<>"L" ENDPROC
t%=&6400:ok%=-1:crc%=0:fn$="${spec.name}"
IF a$="S" THEN
${spec.write}
!t%=n%*65536+${spec.version}
fh%=OPENOUT(fn$)
IF fh%=0 ENDPROC
FOR i%=0 TO n%+3:z%=t%?i%:BPUT#fh%,z%:crc%=(33*crc%+z%) AND 65535:NEXT
BPUT#fh%,crc% AND 255:BPUT#fh%,crc% DIV 256:CLOSE#fh%
ELSE
fh%=OPENIN(fn$)
IF fh%=0 ENDPROC
FOR i%=0 TO 3:z%=BGET#fh%:t%?i%=z%:crc%=(33*crc%+z%) AND 65535:NEXT
n%=t%!2 AND 65535
IF (!t% AND 65535)<>${spec.version} OR n%>${spec.limit} OR n%=0 CLOSE#fh%:ok%=0:GOTO bad
FOR i%=4 TO n%+3:z%=BGET#fh%:t%?i%=z%:crc%=(33*crc%+z%) AND 65535:NEXT
z%=BGET#fh%:z%=z%+256*BGET#fh%:CLOSE#fh%
IF z%<>crc% THEN ok%=0 ELSE PROCrestore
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
    // PATTERNS already uses ck% for the bookmarked stroke count. Avoid
    // shadowing it during the page swaps. Keep existing project bytes stable.
    const fileCode = id === 'patterns' ? code : code.replaceAll('crc%', 'ck%');
    for (const line of fileCode.split('\n')) {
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
    const source = spec.compact ? tighten(listing, id === 'turtle') : listing;
    return {...edition, lines: id === 'solver' || spec.compact ? shortSymbols(source) : source, dataName: spec.name};
}
