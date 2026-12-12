// SPDX-License-Identifier: BSD-3-Clause
// Build editable listings for BBCBASIC.COM in the Code tab. This handles
// the constructs used by the selected programs, not arbitrary BBC BASIC.
import {packSolver} from '../../packages/crisp-basic/scripts/electron-starter-solver.mjs';
import {slimStarterSource} from '../../packages/crisp-basic/scripts/electron-starter-slim.mjs';

import {liveActivities} from '../../overlay/scratch-gui/src/lib/bw-basic/live-electron-activities.js';
import {prepareIntro} from './electron-z80-intro.mjs';
import {prepareTurtle} from './electron-z80-turtle.mjs';
import {prepareMusic} from './electron-z80-music.mjs';
import {prepareMotion} from './electron-z80-motion.mjs';
import {prepareRender} from './electron-z80-render.mjs';
import {prepareRecords} from './electron-z80-records.mjs';
export {liveActivities};

function replaceOnce(source, original, replacement) {
    if (source.split(original).length !== 2) throw new Error('Review Z80 adaptation for ' + original);
    return source.replace(original, () => replacement);
}

// The CP/M CASE scanner can lose the end of a block while skipping
// palette data or a key handler with no matching key. ISLAND has flat,
// disjoint cases with literal labels and a stable selector in each block.
function islandCases(source) {
    let blocks = 0;
    const result = source.replace(/^CASE (islandLight%|islandView%|waveTask%|sailHint%|key\$) OF\n([\s\S]*?)^ENDCASE$/gm,
        (_, selector, body) => {
            blocks++;
            const tests = [];
            const branches = body.trimEnd().split(/(?=^  (?:WHEN |OTHERWISE))/m);
            return branches.map(branch => {
                const match = /^  (?:WHEN ([^:\n]+)|OTHERWISE)(?::|\n)([\s\S]+)$/.exec(branch);
                if (!match) throw new Error('Review ISLAND branch for ' + selector);
                const [, labels, commands] = match;
                let condition;
                if (labels) {
                    condition = labels.split(',').map(value => {
                        if (!/^(?:\d+|CHR\$\(\d+\)|"[^"]")$/.test(value)) throw new Error('Review key ' + value);
                        return selector + '=' + value;
                    }).join(' OR ');
                    tests.push(condition);
                } else condition = 'NOT (' + tests.join(' OR ') + ')';
                return 'IF ' + condition + ' THEN\n' + commands.trim() + '\nENDIF';
            }).join('\n');
        });
    if (blocks !== 7 || /^CASE /m.test(result)) throw new Error('Review ISLAND cases');
    return result;
}

// Keep changes to control flow in terms of the source names. The minifier
// is free to choose different aliases when the lesson changes.
function prepare(source, id) {
    if (id === 'intro') return prepareIntro(source);
    if (id === 'turtle') return prepareTurtle(source);
    if (['piano', 'bye', 'gomoku'].includes(id)) return prepareMusic(source, id);
    if (['marslander', 'dodgems', 'bugzap'].includes(id)) return prepareMotion(source, id);
    if (id === 'clock') {
        // Make both early FN returns visible to the loop unwinder.
        source = replaceOnce(source, 'IF FNclockUpper$(value$)="Q" =-1', 'IF FNclockUpper$(value$)="Q" THEN =-1');
        source = replaceOnce(source, 'IF value$="" AND maximum%=23 =-2', 'IF value$="" AND maximum%=23 THEN =-2');
        source = replaceOnce(source, 'INPUT LINE value$', 'INPUT LINE "" value$');
    }
    if (id === 'biorhythms') {
        source = replaceOnce(source, ';period%;"d ";', ';STR$(period%);"d ";');
        source = replaceOnce(source, 'IF offset%=first% MOVE x%,y% ELSE DRAW x%,y%',
            'IF offset%=first% THEN\nMOVE x%,y%\nELSE\nDRAW x%,y%\nENDIF');
        source = replaceOnce(source, 'IF dateReveal% WAIT 1', 'IF dateReveal% THEN dateTick%=TIME:REPEAT:UNTIL TIME<>dateTick%');
        source = replaceOnce(source, 'CIRCLE FILL 640,624+INT(192*FNcycle(elapsed%,period%)),10',
            'y%=624+INT(192*FNcycle(elapsed%,period%))\nCIRCLE FILL 640,y%,10');
        // EXIT REPEAT targets the nearest loop. Propagate quits to the outer date editor.
        source = replaceOnce(source, 'IF datePointer%<0 ENDPROC', 'IF datePointer%<0 THEN quit%=TRUE:EXIT REPEAT');
        source = replaceOnce(source, '        IF NOT FNdateGuide THEN ON:ENDPROC', 'IF NOT FNdateGuide THEN quit%=TRUE:EXIT REPEAT');
        source = replaceOnce(source, 'MID$(text$,i%,1))=0 THEN =FALSE', 'MID$(text$,i%,1))=0 THEN =0');
    }
    if (id === 'island' || id === 'planets') source = prepareRender(source, id);
    if (id === 'island') source = islandCases(source);
    if (id === 'sketch') {
        // This VDU is write-only. Its flood routine checks the seed pixel.
        source = replaceOnce(source, 'COLOUR 0,0\n', 'COLOUR 0,0,0,0\n');
        source = replaceOnce(source,
            'IF sketchStream% =TRUE\nON ERROR LOCAL IF ERR=255 THEN sketchStream%=TRUE:=TRUE ELSE RESTORE ERROR:ERROR ERR,REPORT$\n=POINT(x%,y%)=0',
            '=TRUE');
    }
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
    return statement.replace(/\b(MOVE|DRAW|LINE|PLOT|RECTANGLE|CIRCLE) (FILL )?([^:\n]+?)(?= ELSE |:|$)/g,
        (token, name, fill, operands) => {
            const args = operands.split(',');
            const count = {MOVE: 2, DRAW: 2, LINE: 4, PLOT: 3, RECTANGLE: 4, CIRCLE: 3}[name];
            if (args.length !== count || args.some(value => !value || value.split('(').length !== value.split(')').length)) {
                throw new Error('Review Z80 graphics operands in ' + token);
            }
            const [x, y, w, h] = args;
            if (name === 'PLOT') return `VDU 25,${x},${y};${w};`;
            const move = `VDU 25,${name === 'DRAW' ? 5 : 4},${x};${y};`;
            if (name === 'LINE') return move + `25,5,${w};${h};`;
            if (name === 'CIRCLE') return move + `25,${fill ? 153 : 145},${w};0;`;
            if (name !== 'RECTANGLE') return move;
            return move + (fill ? `25,97,${w};${h};` : `25,1,${w};0;25,1,0;${h};25,1,-(${w});0;25,5,${x};${y};`);
        });
}

function lower(code) {
    const result = graphics(code)
        .replace(/^MODE ([19])$/, 'VDU 22,$1')
        .replace(/^OFF$/, 'VDU 4')
        .replace(/\bON(?=:|$)/g, 'VDU 4,13,10')
        .replace(/\bCOLOUR (\d+),(\d+,\d+,\d+)(?=:|$)/g, 'VDU 19,$1,16,$2')
        .replace(/\bCOLOUR /g, 'VDU 17,')
        .replace(/\bGCOL /g, 'VDU 18,')
        .replace(/\bCLS\b/g, 'VDU 12')
        .replace(/(PRINT |;)TAB\(((?:[^()]|\([^()]*\))+)\);/g, (_, prefix, args) =>
            (prefix === ';' ? ';:' : '') + 'VDU 31,' + args + ':PRINT ');
    // INPUT LINE before a quoted prompt is native to the interpreter.
    const check = result.replace(/\bSOUND OFF\b/g, '').replace(/\bINPUT LINE $/, '');
    if (/\b(?:TAB|MODE|PRIVATE|OFF|ON|MOVE|DRAW|LINE|PLOT|COLOUR|CIRCLE|RECTANGLE|INPUT|WAIT)\b/.test(check)) {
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

export function liveListing(source, id, language, {records = true} = {}) {
    if (!liveActivities.includes(id)) throw new Error('No live Z80 edition of ' + id);
    const prepared = prepare(source.replaceAll('\r\n', '\n'), id);
    // Bind checkpoints to the actual packed wall, paint and history arrays.
    // Pass an explicit edition name so the slim generator packs SOLVER only once.
    const packed = records && id === 'solver';
    const listing = packed ? packSolver(prepared) : prepared;
    const slim = slimStarterSource(records ? prepareRecords(listing, id) : listing, packed ? 'packed-solver' : id, language);
    const guards = [...slim.matchAll(/^PRIVATE ([a-z]+%)$/gm)].map(match => match[1]);
    if (!slim.startsWith('REM SPDX-') || /\blive(Exit|Value)%/.test(slim)) throw new Error('Review Z80 entry point');
    const lines = slim.trimEnd().split('\n').filter(line => !/^PRIVATE [a-z]+%$/.test(line))
        .map(line => line.startsWith('REM ') ? line :
            line.split(/("(?:[^"]|"")*")/g).map((part, i) => i % 2 ? part : lower(part)).join(''));
    // Each activity gets a new interpreter. A fresh allocation guard per program
    // has the same lifetime as the corresponding private flag.
    lines.splice(1, 0, 'REM BW-LIVE', ...guards.map(flag => flag + '=FALSE'));
    if (id === 'intro') lines.splice(2, 0, 'REM BW-INTRO ' + language);
    return unwindLoops(lines).map((line, index) => {
        const record = (index + 1) + ' ' + line;
        if (record.length > 238 || /[^\x20-\x7e\xa0-\xff]/.test(record)) {
            throw new Error('Review Z80 console record for ' + id + ': ' + record);
        }
        return record;
    }).join('\n') + '\n';
}
