// SPDX-License-Identifier: BSD-3-Clause
// Source editions for the open CPC 6128 and CrispBASIC CPC's BBC MOS ROM.
// Let BBC BASIC handle the menu, the calculations and the drawing commands.
import {asciiText} from '../probe-electron-profiles.mjs';
import {clockDisplay} from './electron-cpc-clock.mjs';
import {compactKeyboard, keyboardDisplay} from './electron-cpc-keyboard.mjs';
import {cpcWorkListing} from './electron-cpc-work.mjs';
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

// Only the book's validated KEYBOARD values can overwrite the new DIM.
// Keep all 582 words and the practice-day guard, skip the redundant scan.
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
    return joinSimple([...lines.slice(0, start), ...lines.slice(start + validation.length)]);
}

// Save record headers for the two tightest programs. Keep branches,
// loop headers and procedure boundaries on their own lines.
function joinSimple (lines) {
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
    return result.map(line => viewport(line, id));
}

// The CPC has 40.96 graphics units per text row. Keep the lesson's
// coordinates in memory, including the positions in saved drawings.
// Adapt only the display side of the slim listing.
function viewport (line, id) {
    switch (id) {
    case 'piano':
        // PROCdk writes the edit mode under the octave/tempo line.
        // Fit both staves between the edit label and the piano. Keep
        // the note, playback and loop markers on the same staff.
        // Leave a gap between the ear-test bar and the miss count below.
        return line.replace('VDU 31,0,7:PRINT n$;', 'VDU 31,0,8:PRINT n$;')
            .replace('y%=680-cr%*200', 'y%=644-cr%*176')
            .replace('y%=668-(i% DIV 12)*200', 'y%=632-(i% DIV 12)*176')
            .replaceAll('%-90;', '%-70;').replace(';188;', ';168;').replace('y%-97;', 'y%-78;')
            .replaceAll(';696;', ';704;');
    case 'clock':
        return line.replace(/(VDU 31,(?:2|12|25),)28:/, (_, start) => start + '29:');
    case 'marslander':
        // Keep the table heading on row 3 and the four pads on 4..7.
        return line.replace('ab%=5+p%:VDU', 'ab%=((3+p%)*32+24) DIV 25:VDU');
    case 'patterns':
        // Use rows 4..19 for both the regular and four-fan drawings.
        return line.replace('bk%=176:bl%=1230:bm%=662', 'bk%=212:bl%=1230:bm%=640')
            .replace('e=1:d=496', 'e=0.93:d=532');
    case 'planets':
        // Overlap meter shares the percentage row, above the step keys.
        return line.replace('25,4,512;108;', '25,4,512;138;');
    case 'island':
        // In dusk and night palettes the original ink 2 quantizes to
        // black on this gate array, including the selected time of day.
        return line.replace('16,22,67,128', '16,0,128,255').replace('16,32,111,68', '16,0,255,128')
            .replace('16,58,49,104', '16,128,0,128').replace('16,24,47,58', '16,255,128,128')
            .replace('16,12,31,64', '16,0,0,128').replace('16,7,21,43', '16,128,255,255')
            .replace(/^VDU 17,1$/, 'VDU 17,3');
    case 'solver':
        // The 22-row maze reaches into physical text row 3. Use the
        // spare last row for the fourth line of controls. Avoid scroll.
        if (line.startsWith('VDU 31,0,4:PRINT "')) return line.replace(',4:', ',31:') + ';';
        break;
    case 'bugzap':
        // Leave the rail and launcher visible above the two key legends.
        if (line.includes('VDU 31,0,30:PRINT')) return line.replace(',30:', ',31:').replace(/;?$/, ';');
        return line.replace('VDU 31,0,29:PRINT', 'VDU 31,0,30:PRINT');
    case 'sketch':
        // Project the drawing and all cursor overlays into y=176..764.
        if (line === 'LOCAL ag%,ah%') return line + '\ny%=50+y%*7 DIV 8:w%=50+w%*7 DIV 8';
        if (line === 'DEF PROCbh(x%,y%)') return line + '\ny%=50+y%*7 DIV 8';
        if (line.startsWith('VDU 25,4,b%') || line.startsWith('IF e%>0 VDU 25,4,q%')) {
            return line.replaceAll(';c%', ';50+c%*7 DIV 8').replaceAll(';r%', ';50+r%*7 DIV 8');
        }
        return line.replaceAll('48;144;', '48;176;').replace('25,1,0;672;', '25,1,0;588;')
            .replace('50;146;25,97,1180;668;', '52;180;25,97,1176;580;')
            .replace('ay%*32+68;104;', 'ay%*32+68;134;');
    case 'turtle':
        // FREE has three header and seven footer rows. Apply the
        // projection to both endpoints, the pen and the bounding box.
        return line.replaceAll('32;224;', '32;299;').replace('25,1,0;704;', '25,1,0;594;')
            .replace('25,4,cy%;cz%;', '25,4,cy%;110+cz%*27 DIV 32;')
            .replace('25,5,bl%;bm%;', '25,5,bl%;110+bm%*27 DIV 32;')
            .replace('y=FNbi(n+16*SIN(as*PI/180),224,928)', 'y=110+FNbi(n+16*SIN(as*PI/180),224,928)*27/32')
            // GRID keeps all 30 x 20 points. At a pitch of 28 graphics
            // units the column labels fit on row 17 above pose and goal.
            .replaceAll('144;272;', '144;334;').replace('25,1,0;672;', '25,1,0;588;')
            .replace('272+32*bu%', '334+28*bu%').replace('272+ax%*32', '334+ax%*28')
            .replace('272+32*cz%', '334+28*cz%').replace('272+32*bm%', '334+28*bm%')
            .replace('272+n*32', '334+n*28')
            .replace('23-bu%', '22-(bu%*7+7) DIV 8')
            .replace('5+bk%-LEN(bv$),24:', '5+bk%-LEN(bv$),22:')
            .replace('31-((288+y%*32) DIV 32)', '22-(y%*7+7) DIV 8');
    case 'gomoku':
        // 19 x 32 units between the column letters and the status line.
        // Label alternate ranks so two numbers never share a text row.
        if (line === 'VDU 31,(222) DIV 32,31-((FNax(y%)+16) DIV 32)') {
            return 'IF y% MOD 2=0 THEN\nVDU 31,6,((5+((16+32*y%)*25 DIV 1024))*32+24) DIV 25';
        }
        if (line === 'PRINT RIGHT$(" "+STR$(y%+1),2);') return line + '\nENDIF';
        return line.replace('=848-y%*36-18', '=814-y%*32-16').replace('=848-y%*36', '=814-y%*32')
            .replace('h%;164;25,5,h%;848;', 'h%;206;25,5,h%;814;')
            .replace('(FNaw(x%)-14) DIV 32,31-((883) DIV 32)', 'FNaw(x%) DIV 32,6');
    case 'dodgems':
        // Six header rows and five footer rows leave a 14-row road.
        // Keep the 19 columns, with a 42-unit pitch along the vertical
        // axis for the streets, rings, cars, arrows and collision preview.
        if (line.startsWith('VDU 31,1,8:PRINT')) return line.replace(',8:', ',31:') + ';';
        return line.replaceAll(';168;', ';216;').replace('25,1,0;616;', '25,1,0;544;')
            .replaceAll('168+af%(i%)*48', '216+af%(i%)*42')
            .replace('228+af%(y%)*48', '276+af%(y%)*42')
            .replace('h%=(af%(y%+1)-af%(y%))*48', 'h%=(af%(y%+1)-af%(y%))*42')
            .replace('y%=188+i%*96', 'y%=236+i%*84').replace('h%=576-i%*192', 'h%=504-i%*168')
            .replace('v%=476+f%(am%)*288', 'v%=488+f%(am%)*252')
            .replace('r%=v%-f%(am%)*96', 'r%=v%-f%(am%)*84')
            .replaceAll('174+cz%*48', '222+cz%*42')
            .replace(/188\+([vcy]%\*)48/g, (_, y) => '236+' + y + '42');
    }
    return line;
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
        if (id === 'marslander' && line.startsWith('VDU 31,1,4:PRINT')) {
            line = line.replace(',4:', ',3:');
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
    // Name the browser key that actually reaches this firmware. A few
    // labels already fill their row, so recover one space there.
    const usesHome = ['intro', 'piano', 'keyboard'].includes(id);
    const home = language === 'de' ? 'Pos1' : 'Home';
    const adapted = fitRows(display(lines, id), id).map(line => {
        line = line.replace('Ein Fehler fuehrt zurueck an den Anfang.', 'Ein Fehler fuehrt zum Anfang zurueck.')
            .replace('Max. 120 Zeichen. Ruecktaste loescht.    ', 'Max. 120 Zeichen. Ruecktaste loescht.  ');
        if (usesHome) line = line.replace('  Tab ', ' Tab ')
            .replace('Tab switches layouts, keeps the score.', 'Tab swaps layouts and keeps the tune.')
            .replace(/\bTab\b/g, home).replace('"TAB"', '"' + home.toUpperCase() + '"');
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
    if (id === 'clock') result = clockDisplay(result);
    if (id === 'keyboard') result = compactKeyboard(keyboardSpace(keyboardDisplay(result)));
    if (id === 'solver') result = solver(result);
    if (id === 'sketch') result.push('DEF FNzi(zi%)', 'IF zi%=0 THEN =0', '=1+(zi%-1) MOD 3');
    result = cpcWorkListing(result, id);
    if (id === 'solver') result = joinSimple(result);
    // Tab moves focus in the browser. The open keyboard reports Home
    // as 16. Let the three Tab-driven activities use it as a substitute.
    const keysForActivity = usesHome ?
        [keyboard[0], 'IF ASC(zk$)=16 THEN =CHR$(9)', ...keyboard.slice(1)] : keyboard;
    return number([...result, ...keysForActivity]);
}
