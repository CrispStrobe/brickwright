// SPDX-License-Identifier: BSD-3-Clause
// Source editions for the open CPC 6128 and CrispBASIC CPC's BBC MOS ROM.
// Let BBC BASIC handle the menu, the calculations and the drawing commands.
import {asciiText} from '../probe-electron-profiles.mjs';
import {liveListing} from './electron-z80.mjs';
import {menuCall} from '../../overlay/scratch-gui/src/lib/bw-basic/live-electron-activities.js';

const number = lines => lines.map((line, i) => {
    const record = (i + 1) + ' ' + line;
    if (record.length > 238 || /[^ -~]/.test(record)) throw new Error('Review CPC record ' + record);
    return record;
}).join('\n') + '\n';

// The &AF00 page is unused static RAM in this particular ROM pair.
// Map expansion bank 4 over &4000..&7FFF only during the transfer. The
// code, arguments and data live above that window. No firmware calls or
// stack access with the bank selected. C0 restores the ordinary map.
// The boot file is separate so that CHAIN releases the assembler source.
export function cpcBoot (name) {
    if (!/^(en|de)[a-z]+$/.test(name)) throw new Error('Invalid CPC activity');
    return number([
        'REM SPDX-License-Identifier: BSD-3-Clause',
        'P%=&AF00',
        '[OPT 0', 'LD HL,(&AFF0)', 'LD DE,&AFF4', 'JP &AF20', ']',
        'P%=&AF10',
        '[OPT 0', 'LD DE,(&AFF0)', 'LD HL,&AFF4', 'JP &AF20', ']',
        'P%=&AF20',
        '[OPT 0', 'DI', 'LD BC,&7FC4', 'OUT (C),C', 'LD BC,4', 'LDIR', 'LD BC,&7FC0', 'OUT (C),C', 'EI', 'RET', ']',
        'P%=&AF40',
        '[OPT 0', 'DI', 'LD BC,&7FC4', 'OUT (C),C', 'LD HL,(&AFF0)', 'LD (HL),0', 'LD D,H', 'LD E,L', 'INC DE',
        'LD BC,(&AFF4)', 'LDIR', 'LD BC,&7FC0', 'OUT (C),C', 'EI', 'RET', ']',
        'Z%=0:CHAIN "' + name + '"'
    ]);
}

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
    const adapted = display(lines, id).map(line => {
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
    return number([...banked(keys, id), ...keyboard]);
}
