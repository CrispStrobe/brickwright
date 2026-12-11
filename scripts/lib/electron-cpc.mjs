// SPDX-License-Identifier: BSD-3-Clause
// Source editions for the open CPC 6128 and CrispBASIC CPC's BBC MOS ROM.
// Let BBC BASIC handle the menu, the calculations and the drawing commands.
import {asciiText} from '../probe-electron-profiles.mjs';
import {liveListing} from './electron-z80.mjs';
import {menuCall} from '../../overlay/scratch-gui/src/lib/bw-basic/live-electron-activities.js';
import {cpcBoot, number} from '../../overlay/scratch-gui/src/lib/bw-basic/electron-cpc-boot.js';
export {cpcBoot};

const transfers = [
    'DEF FNzz(zz%)', '!&AFF0=&4000+4*zz%:CALL &AF00:=!&AFF4',
    'DEF PROCzz(zz%,zy%)', '!&AFF0=&4000+4*zz%:!&AFF4=zy%:CALL &AF10:ENDPROC',
    'DEF PROCzy(zz%,zy%)', '!&AFF0=&4000+4*zz%:!&AFF4=4*zy%-1:CALL &AF40:ENDPROC'
];

// Review the exact slim array declarations on supplier changes. Reserve
// consecutive 32-bit words in the extra 16 KiB. The first subscript varies
// fastest. A stamp page swaps with the drawing page by toggling zx%.
const layouts = {
    sketch: ['h%(511,7)'],
    dodgems: ['cq%(246)', 'cr%(246)', 'dn%(139)', 'do%(139)'],
    turtle: ['dd%(511)', 'de%(511)', 'ez%(511)', 'fa%(511)', 'ck%(575)', 'df%(650)'],
    solver: ['p%(31,21)', 'dg%(31,21)', 'eb%(511)', 'ea%(234)', 'ec%(287)']
};

function banked (lines, id) {
    const layout = layouts[id];
    if (!layout) return lines;
    const fields = new Map();
    let count = 0;
    for (const declaration of layout) {
        const [, name, width, height = 0] = /^(\w+%)\((\d+)(?:,(\d+))?\)$/.exec(declaration);
        const stride = Number(width) + 1;
        const size = stride * (Number(height) + 1);
        fields.set(name, {declaration, stride, size, offset: count, found: false});
        count += size;
    }
    if (count > 4096 || lines.some(line => /\bz[xyz]%|(?:PROC|FN)z[xyz]/.test(line))) {
        throw new Error('Review CPC storage for ' + id);
    }
    const access = new RegExp('\\b(' + [...fields.keys()].join('|') + ')\\(([^()]*)\\)', 'g');
    const address = (name, args) => {
        const {offset, stride, size} = fields.get(name);
        const [x, y] = args.split(',');
        if (!x || Boolean(y) !== (size !== stride)) throw new Error('Review CPC access ' + name + '(' + args + ')');
        const page = id === 'turtle' && (name === 'dd%' || name === 'de%') ? 'zx%+' : '';
        return page + (offset ? offset + '+' : '') + x + (y ? '+' + stride + '*(' + y + ')' : '');
    };
    const read = expr => expr.replace(access, (_, name, args) => 'FNzz(' + address(name, args) + ')');
    const statement = text => {
        if (text.startsWith('DIM ')) {
            const keep = [];
            for (const declaration of text.slice(4).split(/,(?=[a-z])/)) {
                const field = fields.get(declaration.split('(')[0]);
                if (!field) keep.push(declaration);
                else if (field.declaration === declaration && !field.found) field.found = true;
                else throw new Error('Review CPC DIM ' + declaration);
            }
            return keep.length ? 'DIM ' + keep.join(',') : '';
        }
        if (id === 'turtle') {
            if (text === 'SWAP dd%(),ez%()') return 'zx%=1024-zx%';
            if (text === 'SWAP de%(),fa%()') return '';
            if (text === 'df%()=0') return 'PROCzy(' + fields.get('df%').offset + ',651)';
        }
        const write = /^(IF (?:bg%|by%>0) )?([a-z]+%)\(([^()]*)\)([+-]?)=(.+)$/.exec(text);
        if (!write || !fields.has(write[2])) return read(text);
        const [, guard = '', name, args, operation, value] = write;
        const index = address(name, args);
        return guard + 'PROCzz(' + index + ',' + (operation ? 'FNzz(' + index + ')' + operation : '') + read(value) + ')';
    };
    const result = lines.map(line => {
        if (line === 'PROCmain') return 'PROCzy(0,' + count + '):' + (id === 'turtle' ? 'zx%=0:' : '') + line;
        if (line.startsWith('REM ')) return line;
        if (id === 'sketch' && line === 'IF NOT bm% DIM h%(511,7):bm%=TRUE') line = 'DIM h%(511,7)';
        return line.split(/("(?:[^"]|"")*")/g).map((part, i) => i % 2 ? part :
            part.split(':').map(statement).join(':')).join('');
    }).filter(Boolean);
    if ([...fields.values()].some(field => !field.found) || result.some(line => line.match(access))) {
        throw new Error('Review CPC bank layout for ' + id);
    }
    return [...result, ...transfers];
}

// CPC transfer speed matters on the large 32 by 22 board. Check the slim
// compiler's exact loop shapes before specializing any of them.
function solver (lines) {
    let source = lines.join('\n');
    if (/\bzw%/.test(source)) throw new Error('Review CPC SOLVER scratch variable');
    const edit = (from, to) => {
        if (source.split(from).length !== 2) throw new Error('Review CPC SOLVER block ' + from);
        source = source.replace(from, () => to);
    };
    // One word per column. All columns have both horizontal borders.
    // The outside columns have every bit from 0 through height+1 set.
    edit([
        'FOR y%=0 TO am%+1', 'FOR x%=0 TO an%+1',
        'PROCg(x%,y%,0)', 'IF x%=0 OR x%=an%+1 OR y%=0 OR y%=am%+1 THEN PROCg(x%,y%,1)',
        'NEXT', 'NEXT'
    ].join('\n'), [
        'FOR x%=1 TO an%:cn%(x%)=1 OR (1 << (am%+1)):NEXT',
        'cn%(0)=(1 << (am%+2))-1:cn%(an%+1)=cn%(0)'
    ].join('\n'));
    // Tunnels starts with every interior column solid, just like the border.
    edit('FOR y%=1 TO 20\nFOR x%=1 TO 30:PROCg(x%,y%,1):NEXT\nNEXT',
        'FOR x%=1 TO 30:cn%(x%)=cn%(0):NEXT');
    // A fresh board has no walker annotations to preserve. When there
    // is an active drawing, keep every glyph above the low 13 BFS bits.
    const forget = [
        'FOR y%=0 TO am%+1', 'FOR x%=0 TO an%+1',
        'PROCzz(x%+32*(y%),FNzz(x%+32*(y%)) AND -8192)', 'NEXT', 'NEXT'
    ].join('\n');
    edit(forget, 'IF bn% THEN\n' + forget + '\nELSE\nPROCzy(0,704)\nENDIF');
    // BASIC evaluates both sides of AND. Read the packed state at most
    // once per drawn cell and skip bank switches for an idle editor.
    const start = 'aq%=cd%+x%*s%:ar%=192+y%*s%';
    const end = 'IF FNdd(x%,y%) THEN';
    const body = source.slice(source.indexOf(start), source.indexOf(end, source.indexOf(start)));
    const read = 'FNzz(x%+32*(y%))';
    if (body.split(read).length !== 7) throw new Error('Review CPC SOLVER renderer');
    edit(body, body.replaceAll(read, 'zw%')
        .replace(start, start + '\nzw%=0:IF ak% OR t%<>-1 zw%=' + read));
    return source.split('\n');
}

// The CPC starts each KEYBOARD session with a fresh, zero-filled DIM.
// There is no learner-file import on this machine. Do not scan the new
// array to discard invalid values from an external history. Keep all 582
// words available. Join short, unconditional statements to save the cost
// of a record header. Branches, loops and procedure boundaries stay put.
function keyboardSpace (lines) {
    const validation = [
        'FOR i%=0 TO 574', 'IF b%(i%)<0 OR b%(i%)>99999999 b%(i%)=0', 'NEXT',
        'IF o%<b%(435) o%=b%(435)', 'IF b%(6)>9 b%(6)=0', 'IF b%(7)>2 b%(7)=0',
        'FOR j%=8 TO 324 STEP 4', 'IF b%(j%+2)>6000 b%(j%+2)=0',
        'IF b%(j%+3)>12 b%(j%+3)=0', 'NEXT'
    ];
    const start = lines.indexOf(validation[0]);
    if (start < 0 || lines[start - 3] !== 'DIM b%(581),bd%(80),q%(6)' ||
        validation.some((line, i) => line !== lines[start + i])) {
        throw new Error('Review CPC KEYBOARD initialization');
    }
    lines = [...lines.slice(0, start), ...lines.slice(start + validation.length)];
    const simple = line => line.replace(/"(?:[^"]|"")*"/g, '').split(':').every(statement =>
        /^(?:[a-z]+[%$]?[+-]?=|PROC[a-z]+|VDU |PRINT |DIM )/.test(statement));
    const compact = [];
    for (const line of lines) {
        const previous = compact.at(-1);
        if (previous && previous.length + line.length < 150 && simple(previous) && simple(line)) {
            compact[compact.length - 1] += ':' + line;
        } else compact.push(line);
    }
    return compact;
}

// BBC VDU 31 maps row y to floor(25*y/32). For each separate drawing
// procedure, keep the preferred rows where possible, move collisions
// down, and reserve enough rows for every subsequent label. Row 24 is
// for the bottom line with a suppressed newline only.
function fitRows (lines, id) {
    const rows = /(\bVDU 31,[^,:]+,)(\d+)(?=:|$)/g;
    const code = (line, apply) => line.split(/("(?:[^"]|"")*")/g)
        .map((part, i) => i % 2 ? part : apply(part)).join('');
    const project = (part, fn) => {
        part = part.replace(rows, fn);
        if (id === 'island') part = part.replace(/(PROCb\()(\d+)(?=,)/g, fn);
        if (id === 'gomoku') part = part.replace(/(PROCcn\()(\d+)(?=\))/g, fn);
        return part;
    };
    const result = [];
    for (let start = 0, end; start < lines.length; start = end) {
        end = start + 1;
        while (end < lines.length && !/^(?:DEF |VDU 12\b)/.test(lines[end])) end++;
        const block = lines.slice(start, end);
        // The cassette index draws its 14 names in a loop. Physical rows
        // 2..9 and 11..16 hold names. Leave 1 and 10 for the two headings.
        // The four book entries reuse the first four of those rows.
        const tour = id === 'intro' && block.includes('r%=4+i%-f%');
        if (tour) {
            const at = block.indexOf('r%=4+i%-f%');
            if (block[at + 1] !== 'IF f%=1 AND i%>=9 r%+=2') throw new Error('Review CPC tour table');
            block.splice(at, 2, 'r%=2+i%-f%', 'IF f%=1 AND i%>=9 r%+=1', 'r%=(r%*32+24) DIV 25');
        }
        const requested = new Set();
        for (const line of block) code(line, part =>
            project(part, (match, prefix, y) => {
                requested.add(Number(y));
                return match;
            }));

        // These routines share the screen with the main drawing procedure.
        if (id === 'sketch' && requested.has(1) && requested.has(28)) requested.add(0);
        if (id === 'island' && requested.has(1)) requested.add(0);
        if (id === 'rivergame' && requested.has(2) && requested.has(3)) {
            requested.add(0);
            requested.add(1);
        }
        if (id === 'bugzap' && requested.size === 1 && (requested.has(4) || requested.has(2))) {
            for (const y of [0, 1, 2, 3]) requested.add(y);
        }
        if (['solver', 'planets', 'marslander', 'turtle'].includes(id) &&
            requested.has(27) && requested.has(28)) {
            for (const y of [27, 28, 29, 30]) requested.add(y);
        }
        if (id === 'turtle' && requested.has(27)) {
            for (const y of [25, 26, 27, 28, 29, 30]) requested.add(y);
        }
        const order = [...requested].sort((a, b) => a - b);
        const available = requested.has(31) ? 25 : 24;
        if (order.length > available) throw new Error('Too many CPC rows for ' + id);
        const remap = new Map();
        let next = 0;
        for (const [i, y] of order.entries()) {
            let preferred = Math.floor(y * 25 / 32);
            if (tour && y === 3) preferred = 1;
            if (tour && y >= 21) preferred = Math.max(17, preferred);
            if (id === 'keyboard' && requested.has(9) && requested.has(10)) preferred--;
            const physical = Math.min(Math.max(next, preferred), available - order.length + i);
            next = physical + 1;
            remap.set(y, physical === Math.floor(y * 25 / 32) ? y : Math.ceil(physical * 32 / 25));
        }
        for (const line of block) result.push(code(line, part =>
            project(part, (match, prefix, y) => prefix + remap.get(Number(y)))));
    }
    return result;
}

// Wide-palette lessons have four CPC inks. Preserve ink zero for erasing
// and wrap each of the three foreground inks without landing on paper.
function inks (line) {
    return line.replace(/VDU 17,6\b/g, 'VDU 17,2')
        .replace(/VDU 17,i%/g, 'VDU 17,1+(i%-1) MOD 3')
        .replace(/VDU 18,0,i%/g, 'VDU 18,0,1+(i%-1) MOD 3')
        .replace(/(VDU 18,0,1\+[^:\n]+ MOD )6/g, (_, prefix) => prefix + '3')
        .replace(/VDU 18,0,aa%/g, 'VDU 18,0,1+(aa%-1) MOD 3')
        .replace(/VDU 18,0,(l%|h%\([^)]*\))/g, 'VDU 18,0,FNzi($1)');
}

// The ROM scales BBC rows onto the CPC's 25 text lines. Give the menu
// distinct rows for every item on both pages, including the tenth item.
// VDU 5 does not draw glyphs on this ROM. Snap labels to the text grid.
function display (lines, id) {
    let graphicsText = false;
    const row = y => Math.ceil(y * 32 / 25);
    const menuRows = {0: 0, 1: 1, 3: 2, 17: 14, 19: 15, 21: 16, 24: 18, 25: 19, 26: 20, 27: 21, 29: 22, 30: 23};
    const widePalette = lines.includes('VDU 22,9');
    return lines.map((line, index) => {
        if (id === 'intro' && index >= 152 && index < 210) {
            if (line === 'r%=5+c%-o%*9') return 'r%=((3+c%-o%*9)*32+24) DIV 25';
            line = line.replace(/VDU 31,(\d+),(\d+):/g, (cmd, x, y) =>
                menuRows[y] === undefined ? cmd : 'VDU 31,' + x + ',' + row(menuRows[y]) + ':')
                .replaceAll(';506;', ';475;').replaceAll(';284;', ';308;');
        }
        if (id === 'piano' && index >= 394 && index <= 411) {
            line = line.replace(/VDU 31,0,([2-6]):/, (_, y) => 'VDU 31,0,' + row(y - 1) + ':');
        }
        if (widePalette) {
            line = inks(line);
            // The CPC has four inks in 40 columns. Never let a bright
            // upper palette entry redefine paper or make a label invisible.
            line = line.replace(/VDU 19,(\d+),16,\d+,\d+,\d+/g, (cmd, ink) => {
                if (Number(ink) === 7) return 'VDU 19,3,16,255,255,255';
                if (Number(ink) > 3) return 'VDU 4';
                return cmd;
            }).replace(/VDU 17,(7|8|9)\b/g, (_, ink) => 'VDU 17,' + ({7: 3, 8: 1, 9: 2})[ink])
                .replace(/VDU 18,0,(\d+)(?=:|$)/g, (cmd, ink) =>
                    Number(ink) > 3 ? 'VDU 18,0,' + (1 + (ink - 1) % 3) : cmd);
        }
        if (/\bVDU 5\b/.test(line)) graphicsText = true;
        if (graphicsText) {
            line = line.replace(/VDU 25,4,([^;]+);([^;]+);(?=:|$)/g, (_, x, y) =>
                'VDU 31,(' + x + ') DIV 32,31-((' + y + ') DIV 32)')
                .replace(/VDU 5\b/g, 'VDU 17,1');
            if (/\bVDU 4\b/.test(line)) graphicsText = false;
        }
        return line;
    });
}

// CPC KM READ CHAR returns &F0..&FB in up, down, left, right order
// (including shifts). BBC INKEY$ and GET$ use left, right, down, up.
const keyboard = [
    'DEF FNzk$(zk$)', 'IF ASC(zk$)<240 OR ASC(zk$)>251 THEN =zk$',
    '=CHR$(136+VAL(MID$("3201",1+(ASC(zk$) MOD 4),1)))'
];

export function cpcListing ({readable, id, language}) {
    const source = asciiText(liveListing(readable, id, language, {records: false}));
    const lines = source.trimEnd().split('\n').map(line => line.replace(/^\d+ /, ''));
    const other = language === 'en' ? 'de' : 'en';
    let calls = 0;
    const adapted = fitRows(display(lines, id), id).map(line => {
        line = line.replace('Ein Fehler fuehrt zurueck an den Anfang.', 'Ein Fehler fuehrt zum Anfang zurueck.')
            .replace('Max. 120 Zeichen. Ruecktaste loescht.    ', 'Max. 120 Zeichen. Ruecktaste loescht.  ');
        if (line === 'REM BW-LIVE') return 'REM CPC 6128 - start with BOOT';
        if (line === 'SOUND OFF') return 'SOUND 17,0,0,1:SOUND 18,0,0,1:SOUND 19,0,0,1';
        if (line === menuCall) return ++calls === 1 ? 'CHAIN "' + language + '"+bq$' : 'CHAIN "' + other + 'intro"';
        if (line === 'END' && id !== 'intro') return 'IF Z%=&454C53 CHAIN "' + language + 'intro"\nEND';
        return line;
    }).join('\n');
    if (/\bCALL 5\b|\bSOUND OFF\b/.test(adapted) || calls !== (id === 'intro' ? 2 : 0) ||
        (id === 'intro' && !adapted.includes('DEF PROCam(bq$)'))) throw new Error('Review CPC handoff for ' + id);
    const keys = adapted.split('\n').map(line => line.split(/("(?:[^"]|"")*")/g)
        .map((part, i) => i % 2 ? part : part.replace(/\b(?:GET\$|INKEY\$\(\d+\))/g, 'FNzk$($&)')).join(''));
    let result = banked(keys, id);
    if (id === 'keyboard') result = keyboardSpace(result);
    if (id === 'solver') result = solver(result);
    if (id === 'sketch') result.push('DEF FNzi(zi%)', 'IF zi%=0 THEN =0', '=1+(zi%-1) MOD 3');
    return number([...result, ...keyboard]);
}
