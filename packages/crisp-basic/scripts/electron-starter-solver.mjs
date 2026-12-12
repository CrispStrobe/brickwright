// SPDX-License-Identifier: BSD-3-Clause
// Array packing for the unminified SOLVER listing.
// Run before the launcher, language and identifier transformations.
// All structures use ordinary signed 32-bit BASIC integers. No pointers,
// native addresses, custom runtime or direct memory access are needed.

export function packSolver(source) {
    source = source.replaceAll('\r\n', '\n');
    // Keep translated prompts, examples and comments out of the rewrites.
    // Reject changed storage contracts rather than silently losing fields.
    if (source.includes('\0')) throw new Error('SOLVER contains an unexpected NUL');
    const literals = [];
    source = source.replace(/^ *REM\b.*$|"(?:[^"\n]|"")*"/gm, text => {
        literals.push(text);
        return '\0';
    });
    for (const guard of [
        'mazeWidth%=30:mazeHeight%=20:', 'op%=0:n%=0:arg$=', 'IF sum%+term%>999 THEN =-1',
        'IF times%<1 OR times%>36 ', 'IF parts%>16 ', 'walkTop%=(walkTop%+1) MOD 512',
        'walkTop%=(walkTop%+511) MOD 512:', 'IF walkCount%<512 ', 'state%=(y%*mazeStride%+x%)*4+direction%'
    ]) {
        if (!source.includes(guard)) throw new Error('Review SOLVER packing bounds for ' + guard);
    }
    if (/\b(?:memory|program|queue|instruction|snapshot|oldGlyph|address|scale)%|DEF (?:FNcell|PROCenqueue|FNwall|PROCwall)\(/.test(source)) {
        throw new Error('SOLVER packing needs unused helper names');
    }

    function replace(pattern, replacement, expected = 1) {
        const count = typeof pattern === 'string' ? source.split(pattern).length - 1 :
            (source.match(pattern)?.length || 0);
        if (count !== expected) throw new Error('Review SOLVER packing for ' + pattern);
        source = source.replace(pattern, replacement);
    }

    // Keep the uncapped per-cell visit counts intact.
    replace(`  DIM maze%(31,21),mazeSeen%(31,21),mazePath%(31,21),mazeParent%(31,21)
  DIM mazeQueueX%(703),mazeQueueY%(703),walkPaint%(31,21),walkHistory%(511)
  DIM walkGlyph%(31,21),walkOldGlyph%(511),walkOldPen%(511),walkOldMark%(511)
  DIM walkOps%(575),walkArgs%(575)
  DIM robotSeen%(2815),robotTrial%(2815),robotOrders$(23),robotScores%(23)`,
        `  DIM maze%(31),memory%(31,21),queue%(234),walkPaint%(31,21),walkHistory%(511)
  DIM program%(287),robotSeen%(90),robotTrial%(90),robotOrders$(23),robotScores%(23)`);

    // Live and trial robots need separate sets of 704 × 4 flags. Use 31
    // bits per word so even the largest mask is a positive integer.
    for (const key of ['robotSeen%', 'robotTrial%']) {
        replace(`IF ${key}(state%) THEN`,
            `IF (${key}(state% DIV 31) AND (1 << (state% MOD 31)))<>0 THEN`);
        replace(`${key}(state%)=1`,
            `${key}(state% DIV 31)=${key}(state% DIV 31) OR (1 << (state% MOD 31))`);
    }

    // Undo keeps all 512 entries. Cell and heading use 13 bits. An old
    // glyph can be -1 or a byte, hence radix 257. Pack the pen and mark
    // above it. Even two full byte values fit the positive signed range.
    replace(`walkHistory%(walkTop%)=(walkY%*mazeStride%+walkX%)*8+walkHeading%
walkOldGlyph%(walkTop%)=walkGlyph%(walkX%,walkY%)
walkOldPen%(walkTop%)=walkPen%:walkOldMark%(walkTop%)=walkMark%`,
        `LOCAL snapshot%
snapshot%=walkMark%*2+ABS(walkPen%)
snapshot%=snapshot%*257+walkGlyph%(walkX%,walkY%)+1
walkHistory%(walkTop%)=snapshot%*8192+(walkY%*mazeStride%+walkX%)*8+walkHeading%`);
    replace(`previous%=walkHistory%(walkTop%):cell%=previous% DIV 8
walkPen%=walkOldPen%(walkTop%):walkMark%=walkOldMark%(walkTop%)`,
        `LOCAL snapshot%,oldGlyph%
previous%=walkHistory%(walkTop%) MOD 8192:cell%=previous% DIV 8
snapshot%=walkHistory%(walkTop%) DIV 8192
oldGlyph%=snapshot% MOD 257-1:snapshot%=snapshot% DIV 257
walkPen%=-(snapshot% MOD 2):walkMark%=snapshot% DIV 2`);
    replace('walkOldGlyph%(walkTop%)', 'oldGlyph%');

    // Commands have arguments 0..999 and opcodes 1..7. The parser starts
    // with zero for PU and PD and fills 36 × 16 slots in order. Overwrite
    // the entire word on every even index to clear stale upper commands.
    replace('walkOps%(walkSize%)=op%:walkArgs%(walkSize%)=n%',
        `IF walkSize% MOD 2=0 THEN
  program%(walkSize% DIV 2)=op%*1024+n%
ELSE
  program%(walkSize% DIV 2)+=(op%*1024+n%)*8192
ENDIF`);
    replace('LOCAL pos%,colon%,part$,i%,n%,times%,body$,parts%', '$&,instruction%');
    replace('n%=walkArgs%(i%)',
        `instruction%=program%(i% DIV 2)
  IF i% MOD 2=0 THEN instruction%=instruction% MOD 8192 ELSE instruction%=instruction% DIV 8192
  n%=instruction% MOD 1024`);
    replace(/walkOps%\(i%\)/g, '(instruction% DIV 1024)', 3);

    // Three ten-bit coordinates per word. BFS appends and the maze carver
    // pushes onto a stack. In both cases, higher slots in the same word
    // are dead when writing. Only lower slots must survive a write.
    replace(/mazeQueueX%\((\w+%?)\)=(\w+%?):mazeQueueY%\(\1\)=(\w+%?)/g, 'PROCenqueue($1,$2,$3)', 4);
    replace(/x%=mazeQueueX%\((\w+%?)\):y%=mazeQueueY%\(\1\)/g, 'x%=FNcell($1) MOD 32:y%=FNcell($1) DIV 32', 2);
    source += `
DEF PROCenqueue(k%,x%,y%)
LOCAL scale%,address%,value%
scale%=1 << ((k% MOD 3)*10)
address%=k% DIV 3:value%=queue%(address%) MOD scale%
queue%(address%)=value%+(x%+32*y%)*scale%
ENDPROC

DEF FNcell(k%)
=queue%(k% DIV 3) DIV (1 << ((k% MOD 3)*10)) MOD 1024
`;

    // memory% bits 0..1 encode unseen, frontier and explored. Bit 2 marks
    // the final path. Bits 3..12 store parent + 1 (0 means no parent).
    // Glyph + 1 lives above bit 12, so restarting BFS preserves drawings.
    replace('mazeSeen%(x%,y%)=0:mazePath%(x%,y%)=0:mazeParent%(x%,y%)=-1',
        'memory%(x%,y%)=memory%(x%,y%) AND -8192');
    replace('mazeSeen%(fromX%,fromY%)=1', 'memory%(fromX%,fromY%)+=1');
    replace('mazeSeen%(x%,y%)=2:mazeCurrent', 'memory%(x%,y%)+=1:mazeCurrent');
    replace('mazeSeen%(nextX%,nextY%)=1\nmazeParent%(nextX%,nextY%)=y%*mazeStride%+x%',
        'memory%(nextX%,nextY%)+=1+8*(y%*mazeStride%+x%+1)');
    replace('mazePath%(x%,y%)=1:mazeLength%', 'memory%(x%,y%)=memory%(x%,y%) OR 4:mazeLength%');
    replace(/mazeParent%\(([^)]+)\)/g, '(memory%($1) MOD 8192 DIV 8-1)', 2);
    replace(/mazeSeen%\(([^)]+)\)/g, '(memory%($1) AND 3)', 3);
    replace(/mazePath%\(([^)]+)\)/g, '(memory%($1) AND 4)');
    replace('walkGlyph%(x%,y%)=0', 'memory%(x%,y%)=memory%(x%,y%) MOD 8192+8192');
    replace('walkGlyph%(walkX%,walkY%)=oldGlyph%',
        'memory%(walkX%,walkY%)=memory%(walkX%,walkY%) MOD 8192+(oldGlyph%+1)*8192');
    replace('IF walkMark%=0 THEN walkGlyph%(walkX%,walkY%)=-1 ELSE walkGlyph%(walkX%,walkY%)=walkMark%',
        'memory%(walkX%,walkY%)=memory%(walkX%,walkY%) MOD 8192\n  IF walkMark%>0 memory%(walkX%,walkY%)+=(walkMark%+1)*8192');
    replace(/walkGlyph%\(([^)]+)\)/g, '(memory%($1) DIV 8192-1)', 4);
    if (/(?:maze(?:Queue[XY]|Seen|Path|Parent)|walk(?:OldGlyph|OldPen|OldMark|Ops|Args|Glyph))%\(/.test(source)) {
        throw new Error('Unconverted SOLVER array reference');
    }

    // One 22-bit wall mask per column, including the closed border.
    // Keep return values 0 or 1 because the editor toggles via 1 - wall.
    replace('maze%(mazeCursorX%,mazeCursorY%)=1-maze%(mazeCursorX%,mazeCursorY%)',
        'PROCwall(mazeCursorX%,mazeCursorY%,1-FNwall(mazeCursorX%,mazeCursorY%))');
    replace(/maze%\(([^)\n]+,[^)\n]+)\)=([01])(?=:|$)/gm, 'PROCwall($1,$2)', 32);
    replace(/maze%\(([^)\n]+,[^)\n]+)\)/g, 'FNwall($1)', 8);
    source += `
DEF PROCwall(x%,y%,flag%)
LOCAL mask%
mask%=1 << y%
IF flag% THEN maze%(x%)=maze%(x%) OR mask% ELSE maze%(x%)=maze%(x%) AND NOT mask%
ENDPROC

DEF FNwall(x%,y%)
=ABS((maze%(x%) AND (1 << y%))<>0)
`;
    let i = 0;
    return source.replaceAll('\0', () => literals[i++]);
}
