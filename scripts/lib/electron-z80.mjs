// SPDX-License-Identifier: BSD-3-Clause
// Build editable listings for BBCBASIC.COM in the Code tab. This handles
// the constructs used by the selected programs, not arbitrary BBC BASIC.
import {slimStarterSource} from '../../packages/crisp-basic/scripts/electron-starter-slim.mjs';

import {liveActivities} from '../../overlay/scratch-gui/src/lib/bw-basic/live-electron-activities.js';
export {liveActivities};

function replaceOnce(source, original, replacement) {
    if (source.split(original).length !== 2) throw new Error('Review Z80 adaptation for ' + original);
    return source.replace(original, () => replacement);
}

// Keep changes to control flow in terms of the source names. The minifier
// is free to choose different aliases when the lesson changes.
function prepare(source, id) {
    if (id === 'greeter') {
        // The Z80 CASE scanner misreads the visitor editor's nested
        // branches as an unterminated CASE. Keep its three decisions.
        source = replaceOnce(source, 'CASE ASC(key$) OF\n    WHEN 8,127',
            'IF ASC(key$)=8 OR ASC(key$)=127 THEN');
        source = replaceOnce(source, 'WHEN 13:ready%=(extra%=0)\n    OTHERWISE',
            'ELSE\nIF ASC(key$)=13 THEN\nready%=(extra%=0)\nELSE');
        source = replaceOnce(source, 'ENDCASE\nUNTIL ready%', 'ENDIF\nENDIF\nUNTIL ready%');
    }
    if (id === 'solver') {
        // A full 704-cell redraw after every BFS step would take minutes.
        // Highlight newly visited cells, yield every 16 steps, pass keys to
        // the normal command handler. N still advances exactly one cell.
        source = replaceOnce(source, 'IF mazeSearch%=0 AND NOT mazePaused% PROCmazeSearchStep',
            `LOCAL action$
IF mazeSearch%<>0 OR mazePaused% ENDPROC
COLOUR 3
PRINT TAB(0,27);FNtr$("Searching   P pause   X stop   Q quit  ","Suche   P Pause   X Stopp   Q Ende     ");
WHILE mazeSearch%=0
  PROCmazeSearchStep
  IF mazeCurrentX%>=0 AND NOT FNmazeEndpoint(mazeCurrentX%,mazeCurrentY%) THEN
    GCOL 0,1
    RECTANGLE FILL mazeLeft%+mazeCurrentX%*mazeCell%+9*mazeUnit%,192+mazeCurrentY%*mazeCell%+9*mazeUnit%,14*mazeUnit%,14*mazeUnit%
  ENDIF
  IF mazeVisited% MOD 16=0 THEN
    PRINT TAB(0,28);FNtr$("Explored ","Besucht ");mazeVisited%;FNtr$("   Frontier ","   Offen ");mazeTail%-mazeHead%;"   ";
    action$=INKEY$(1)
    IF action$<>"" THEN PROCmazeKey(action$):EXIT WHILE
  ENDIF
ENDWHILE`);
    }
    return source;
}

// Work only on text outside string literals. The accepted graphics operands
// never include a call with multiple arguments. Refuse malformed conversions.
function graphics(statement) {
    return statement.replace(/\b(MOVE|DRAW|PLOT|RECTANGLE|CIRCLE) (FILL )?([^:\n]+)/g,
        (token, name, fill, operands) => {
            const args = operands.split(',');
            const count = {MOVE: 2, DRAW: 2, PLOT: 3, RECTANGLE: 4, CIRCLE: 3}[name];
            if (args.length !== count || args.some(value => !value || value.split('(').length !== value.split(')').length)) {
                throw new Error('Review Z80 graphics operands in ' + token);
            }
            const [x, y, w, h] = args;
            if (name === 'PLOT') return `VDU 25,${x},${y};${w};`;
            const move = `VDU 25,${name === 'DRAW' ? 5 : 4},${x};${y};`;
            if (name === 'CIRCLE') return move + `25,${fill ? 153 : 145},${w};0;`;
            if (name !== 'RECTANGLE') return move;
            return move + (fill ? `25,97,${w};${h};` : `25,1,${w};0;25,1,0;${h};25,1,-(${w});0;25,5,${x};${y};`);
        });
}

function lower(code) {
    const result = graphics(code)
        .replace(/^MODE 1$/, 'VDU 22,1')
        .replace(/^OFF$/, 'VDU 4')
        .replace(/\bON(?=:|$)/g, 'VDU 4,13,10')
        .replace(/^COLOUR (\d+),(.+)$/, 'VDU 19,$1,16,$2')
        .replace(/\bCOLOUR /g, 'VDU 17,')
        .replace(/\bGCOL /g, 'VDU 18,')
        .replace(/\bCLS\b/g, 'VDU 12')
        .replace(/(PRINT |;)TAB\(((?:[^()]|\([^()]*\))+)\);/g, (_, prefix, args) =>
            (prefix === ';' ? ';:' : '') + 'VDU 31,' + args + ':PRINT ');
    if (/\b(?:TAB|MODE|PRIVATE|OFF|ON|MOVE|DRAW|LINE|PLOT|COLOUR|CIRCLE|RECTANGLE|SOUND|INPUT|WAIT)\b/.test(result)) {
        throw new Error('Review unsupported BBC Z80 statement in ' + result);
    }
    return result;
}

// BBCZ80 requires loop frames to be popped before returning. EXIT FOR
// also unwinds an enclosed REPEAT. Use local flags so recursive calls do
// not disturb the caller. Only these programs' numeric FN returns occur
// inside loops. Skip strings (including examples of FOR ... NEXT).
function unwindLoops(lines) {
    const result = [];
    const stack = [];
    let begin, action;
    for (let line of lines) {
        const code = line.replace(/"(?:[^"]|"")*"|^REM .*$/g, text => ' '.repeat(text.length));
        if (stack.length) {
            const ret = /\bENDPROC$|(?:THEN |:)=(-?\d+|[a-z]+%)$/.exec(code);
            if (ret) {
                const value = ret[1];
                action = value ? '=liveValue%' : 'ENDPROC';
                const at = value ? code.lastIndexOf('=') : ret.index;
                line = line.slice(0, at) + (value ? 'liveValue%=' + value + ':' : '') +
                    'liveExit%=TRUE:EXIT ' + stack[0];
            }
        }
        for (const [keyword] of code.matchAll(/\b(?:FOR|REPEAT|WHILE|NEXT|UNTIL|ENDWHILE)\b/g)) {
            if (['FOR', 'REPEAT', 'WHILE'].includes(keyword)) {
                if (code.includes('EXIT ' + keyword)) continue;
                if (!stack.length) begin = result.length;
                stack.push(keyword);
            } else {
                if (stack.pop() !== {NEXT: 'FOR', UNTIL: 'REPEAT', ENDWHILE: 'WHILE'}[keyword]) {
                    throw new Error('Unexpected Z80 loop in ' + line);
                }
            }
        }
        result.push(line);
        if (action && !stack.length) {
            result.splice(begin, 0, 'LOCAL liveExit%,liveValue%');
            result.push('IF liveExit% THEN ' + action);
            action = null;
        }
    }
    if (stack.length) throw new Error('Unclosed Z80 loop');
    return result;
}

export function liveListing(source, id, language) {
    if (!liveActivities.includes(id)) throw new Error('No live Z80 edition of ' + id);
    const slim = slimStarterSource(prepare(source.replaceAll('\r\n', '\n'), id), id, language);
    const guards = [...slim.matchAll(/^PRIVATE ([a-z]+%)$/gm)].map(match => match[1]);
    if (!slim.startsWith('REM SPDX-') || /\blive(Exit|Value)%/.test(slim)) throw new Error('Review Z80 entry point');
    const lines = slim.trimEnd().split('\n').filter(line => !/^PRIVATE [a-z]+%$/.test(line))
        .map(line => line.startsWith('REM ') ? line :
            line.split(/("(?:[^"]|"")*")/g).map((part, i) => i % 2 ? part : lower(part)).join(''));
    // Single-shot RUN, no CHAIN. A fresh global allocation guard per program
    // has the same lifetime as the corresponding private flag.
    lines.splice(1, 0, 'REM BW-LIVE', ...guards.map(flag => flag + '=FALSE'));
    return unwindLoops(lines).map((line, index) => {
        const record = (index + 1) + ' ' + line;
        if (record.length > 238 || /[^\x20-\x7e\xa0-\xff]/.test(record)) {
            throw new Error('Review Z80 console record for ' + id + ': ' + record);
        }
        return record;
    }).join('\n') + '\n';
}
