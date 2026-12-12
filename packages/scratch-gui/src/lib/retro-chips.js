// SPDX-License-Identifier: BSD-3-Clause
// Real 8-bit machines on the floooh/chips WebAssembly core (static/chips/,
// zlib): a Commodore 64 on open ROMs, an Amstrad CPC 6128 on open ROMs
// (Open CPC firmware + CrispBASIC CPC), and a CPC 6128 on ROMs the user
// supplies. A session boots the machine, types the editor's BASIC
// listing in through the machine's own keyboard path, runs it and streams
// RGBA frames to the Code tab. No Commodore or Amstrad code ships here.

const C64 = 2;
const CPC6128 = 1;
// Ordinary 6128 RAM, clear of the BASIC startup program and firmware workspace.
export const CPC_ASSEMBLY_ORIGIN = 0x8000;
export const CPC_ASSEMBLY_CAPACITY = 0x2000;
const FRAME_US = 20000;          // one PAL frame
const BOOT_FRAMES = 150;         // both machines reach READY well within 3 s
const MAX_LINE = 64;             // the CPC edit-line helper copies at most 64 chars

// Messages a session can raise to the Code tab. Errors carry `code` so the
// caller can show the German text from the same table.
export const RETRO_MESSAGES = Object.freeze({
    en: {
        romSize: name => `The CPC ${name} ROM must be exactly 16 KiB.`,
        noStart: 'The machine did not start.',
        upperRom: slot => `The CPC could not load upper ROM ${slot}.`,
        typingTimeout: 'Typing the program into the C64 timed out.',
        cpcTypingTimeout: 'Typing the program into the CPC timed out.',
        lineNumber: line => `Every line needs a line number: "${line}"`,
        cpcLine: (max, line) => `CPC lines are limited to ${max} characters here: "${line}…"`,
        basicLine: line => `BASIC lines are limited to 238 characters: "${line}…"`,
        c64Line: line => `C64 BASIC lines are limited to 80 characters: "${line}…"`
    },
    de: {
        romSize: name => `Das CPC-${name}-ROM muss genau 16 KiB groß sein.`,
        noStart: 'Die Maschine ist nicht gestartet.',
        upperRom: slot => `Der CPC konnte das Erweiterungs-ROM ${slot} nicht laden.`,
        typingTimeout: 'Das Eintippen des Programms in den C64 hat zu lange gedauert.',
        cpcTypingTimeout: 'Das Eintippen des Programms in den CPC hat zu lange gedauert.',
        lineNumber: line => `Jede Zeile braucht eine Zeilennummer: "${line}"`,
        cpcLine: (max, line) => `CPC-Zeilen sind hier auf ${max} Zeichen begrenzt: "${line}…"`,
        basicLine: line => `BASIC-Zeilen sind auf 238 Zeichen begrenzt: "${line}…"`,
        c64Line: line => `C64-BASIC-Zeilen sind auf 80 Zeichen begrenzt: "${line}…"`
    }
});
const retroError = (code, ...args) => {
    const text = RETRO_MESSAGES.en[code];
    return Object.assign(new Error(typeof text === 'function' ? text(...args) : text), {code, args});
};
/** The message of a retro-chips error in the given locale ('de' or English). */
export const retroErrorMessage = (error, locale) => {
    const text = (locale === 'de' ? RETRO_MESSAGES.de : RETRO_MESSAGES.en)[error?.code];
    if (!text) return error?.message || String(error);
    return typeof text === 'function' ? text(...(error.args || [])) : text;
};

export const RETRO_PROFILES = Object.freeze({
    'c64-basic': {machine: 'c64', label: 'Commodore 64 BASIC (open ROMs)',
        labelDe: 'Commodore-64-BASIC (offene ROMs)'},
    'compact-c64': {machine: 'c64', compact: true, label: 'CrispBASIC Compact C64 (open ROMs)',
        labelDe: 'CrispBASIC Compact C64 (offene ROMs)'},
    'crispbasic-cpc': {machine: 'cpc6128', open: true, label: 'CrispBASIC CPC (open ROMs)',
        labelDe: 'CrispBASIC CPC (offene ROMs)'},
    'compact-cpc': {machine: 'cpc6128', open: true, compact: true, label: 'CrispBASIC Compact CPC (open ROMs)',
        labelDe: 'CrispBASIC Compact CPC (offene ROMs)'},
    'cpc6128-basic': {machine: 'cpc6128', label: 'Amstrad CPC 6128 BASIC (your ROMs)',
        labelDe: 'Amstrad-CPC-6128-BASIC (eigene ROMs)'}
});

export const isRetroProfile = id => Object.prototype.hasOwnProperty.call(RETRO_PROFILES, id);

let corePromise = null;
export function loadChipsCore (baseURI = globalThis.document?.baseURI) {
    if (!corePromise) {
        const url = new URL('static/chips/bw-chips.mjs', baseURI).href;
        corePromise = import(/* webpackIgnore: true */ url)
            .then(({default: create}) => create({locateFile: file => new URL(`static/chips/${file}`, baseURI).href}))
            .catch(error => {
                corePromise = null;
                throw error;
            });
    }
    return corePromise;
}

async function fetchBytes (path, baseURI) {
    const response = await fetch(new URL(path, baseURI));
    if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
    return new Uint8Array(await response.arrayBuffer());
}

/** The open C64 set: Pascual's BASIC and KERNAL (MIT) plus our character ROM. */
export async function loadOpenC64Roms (baseURI = globalThis.document?.baseURI) {
    const [kernal, basic, chars] = await Promise.all(['kernal.bin', 'basic.bin', 'chargen.bin']
        .map(file => fetchBytes(`static/c64-open/${file}`, baseURI)));
    return {kernal, basic, chars};
}

/** The open C64 set plus CrispBASIC Compact as a program (PRG at $0801), started from Pascual's BASIC. */
export async function loadCompactC64Roms (baseURI = globalThis.document?.baseURI) {
    const [roms, prg] = await Promise.all([loadOpenC64Roms(baseURI),
        fetchBytes('static/c64-open/compact-c64.prg', baseURI)]);
    return {...roms, prg};
}

/** ASCII to PETSCII for the C64's lower/upper-case character set (CrispBASIC Compact). */
export function petsciiMixed (code) {
    if (code === 10) return 13;
    if (code >= 0x61 && code <= 0x7A) return code - 0x20;
    if (code >= 0x41 && code <= 0x5A) return code + 0x80;
    return code & 0x7F;
}

// C64 listings: the {CLR}-style placeholders of magazine type-ins and petcat,
// for control codes and graphics characters, typed as the keys that give
// them (inside quotes the screen editor stores them as reverse symbols).
const PETSCII_NAMES = {
    CLR: 147, CLEAR: 147, CLS: 147, 'SHIFT-CLR/HOME': 147, 'SHIFT-HOME': 147, HOME: 19, 'CLR/HOME': 19,
    DOWN: 17, DN: 17, 'CRSR DN': 17, 'CRSR DOWN': 17, CD: 17, UP: 145, 'CRSR UP': 145, CU: 145,
    LEFT: 157, LFT: 157, 'CRSR LEFT': 157, CL: 157, RIGHT: 29, RGHT: 29, RT: 29, 'CRSR RIGHT': 29, CR: 29,
    'RVS ON': 18, RVSON: 18, RVS: 18, REV: 18, 'REV ON': 18, 'REVERSE ON': 18, REVERSE: 18, RON: 18, RVON: 18,
    'RVS OFF': 146, RVSOFF: 146, 'REV OFF': 146, 'REVERSE OFF': 146, ROFF: 146, RVOF: 146, OFF: 146,
    BLK: 144, BLACK: 144, WHT: 5, WHITE: 5, RED: 28, CYN: 159, CYAN: 159, PUR: 156, PURPLE: 156,
    GRN: 30, GREEN: 30, BLU: 31, BLUE: 31, YEL: 158, YELLOW: 158, ORNG: 129, ORG: 129, ORANGE: 129,
    BRN: 149, BROWN: 149, LRED: 150, 'LT RED': 150, 'LIGHT RED': 150, PINK: 150,
    GRY1: 151, GRY: 152, GRAY1: 151, GREY1: 151, DGRY: 151, 'DK GRAY': 151, 'DARK GRAY': 151,
    GRY2: 152, GRAY2: 152, GREY2: 152, MGRY: 152, 'MED GRAY': 152, GRAY: 152, GREY: 152,
    LGRN: 153, 'LT GREEN': 153, 'LIGHT GREEN': 153, LBLU: 154, 'LT BLUE': 154, 'LIGHT BLUE': 154,
    GRY3: 155, GRAY3: 155, GREY3: 155, LGRY: 155, 'LT GRAY': 155, 'LIGHT GRAY': 155,
    F1: 133, F3: 134, F5: 135, F7: 136, F2: 137, F4: 138, F6: 139, F8: 140,
    INST: 148, INS: 148, SPACE: 32, SPACES: 32, SPC: 32, 'SHIFT-SPACE': 160, 'SHIFT SPACE': 160,
    'SHIFT-SPACES': 160, 'SHIFT SPACES': 160, PI: 0xDE,
    'SHIFT-RETURN': 141, 'UP ARROW': 0x5E, 'LEFT ARROW': 0x5F, POUND: 0x5C, LOWER: 14, UPPER: 142,
    'SWLC': 14, 'SWUC': 142, SRET: 141, DISH: 8, ENSH: 9, STOP: 3
};
// keys with the Commodore key held (C= A .. Z, + - * @ £)
const CBM_KEYS = {
    A: 0xB0, B: 0xBF, C: 0xBC, D: 0xAC, E: 0xB1, F: 0xBB, G: 0xA5, H: 0xB4, I: 0xA2, J: 0xB5, K: 0xA1,
    L: 0xB6, M: 0xA7, N: 0xAA, O: 0xB9, P: 0xAF, Q: 0xAB, R: 0xB2, S: 0xAE, T: 0xA3, U: 0xB8, V: 0xBE,
    W: 0xB3, X: 0xBD, Y: 0xB7, Z: 0xAD, '+': 0xA6, '-': 0xDC, '*': 0xDF, '@': 0xA4, '£': 0xA8, POUND: 0xA8
};
// keys with SHIFT held, besides the letters ($C1-$DA)
const SHIFT_KEYS = {'*': 0xC0, '+': 0xDB, '-': 0xDD, '@': 0xBA, '£': 0xA9, POUND: 0xA9, '^': 0xDE, '↑': 0xDE};
const UNICODE_PETSCII = {'£': 0x5C, '↑': 0x5E, '←': 0x5F, 'π': 0xDE, 'Π': 0xDE};

function placeholderCodes (body) {
    // "LT. RED", "DK. GRAY": Compute!'s Gazette writes the abbreviations with a full stop
    const name = body.trim().toUpperCase().replace(/\.(?=\s|$)/g, '').replace(/\s+/g, ' ');
    // {147}: a PETSCII code in decimal (several magazines and converters print these)
    if (/^\d{1,3}$/.test(name)) return Number(name) < 256 ? [Number(name)] : null;
    const repeat = /^(\d+)\s*(.+)$/.exec(name) || /^(.+?)\s*[*X]\s*(\d+)$/.exec(name);
    if (repeat) {
        const [count, inner] = /^\d/.test(repeat[1]) ? [repeat[1], repeat[2]] : [repeat[2], repeat[1]];
        const codes = placeholderCodes(inner);
        return codes && Array.from({length: Math.min(Number(count), 80)}, () => codes).flat();
    }
    if (PETSCII_NAMES[name] !== undefined) return [PETSCII_NAMES[name]];
    if (name === 'DEL') return [148, 20];       // INST, then DEL is stored, not obeyed
    const key = /^(SHIFT|SHFT|S|CBM|CMDR|COMM|C=|COMMODORE|C)[- ]?(.+)$/.exec(name);
    if (key) {
        const [, mod, ch] = key;
        if (/^(SHIFT|SHFT|S)$/.test(mod)) {
            if (/^[A-Z]$/.test(ch)) return [ch.charCodeAt(0) + 0x80];
            if (SHIFT_KEYS[ch] !== undefined) return [SHIFT_KEYS[ch]];
        } else if (CBM_KEYS[ch] !== undefined) return [CBM_KEYS[ch]];
    }
    if (/^\$?[0-9A-F]{2}$/.test(name) && name.startsWith('$')) return [parseInt(name.slice(1), 16)];
    return null;
}

/**
 * One line for CrispBASIC Compact on the C64 (lower/upper case set): ASCII
 * as petsciiMixed, and the control-code placeholders ({CLR}, {HOME},
 * cursor keys, colours, {RVS ON} ...), which Compact prints through the
 * KERNAL as they are. Graphics placeholders stay text.
 */
export function compactC64Bytes (line) {
    const bytes = [];
    for (let i = 0; i < line.length; i++) {
        if (line[i] === '{') {
            const end = line.indexOf('}', i);
            const codes = end > i ? placeholderCodes(line.slice(i + 1, end)) : null;
            if (codes && codes.every(c => c < 0x20 || (c >= 0x80 && c < 0xA0))) {
                bytes.push(...codes);
                i = end;
                continue;
            }
        }
        bytes.push(petsciiMixed(line.charCodeAt(i)));
    }
    return bytes;
}

/** One line of a C64 BASIC listing as the PETSCII the keyboard would type (upper case set). */
export function c64ListingBytes (line) {
    const bytes = [];
    for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '{') {
            const end = line.indexOf('}', i);
            const codes = end > i ? placeholderCodes(line.slice(i + 1, end)) : null;
            if (codes) {
                bytes.push(...codes);
                i = end;
                continue;
            }
        }
        if (UNICODE_PETSCII[ch] !== undefined) bytes.push(UNICODE_PETSCII[ch]);
        else bytes.push(ch.toUpperCase().charCodeAt(0) & 0x7F);
    }
    return bytes;
}

// The keywords in the order of the BASIC tokenizer's table: a keyword may be
// typed as its first letter(s) and the next one shifted ("P" SHIFT-O =
// POKE), which fits long magazine lines into the 80 characters of the
// C64 screen editor.
const C64_KEYWORDS = ['END', 'FOR', 'NEXT', 'DATA', 'INPUT#', 'INPUT', 'DIM', 'READ', 'LET', 'GOTO', 'RUN', 'IF',
    'RESTORE', 'GOSUB', 'RETURN', 'REM', 'STOP', 'ON', 'WAIT', 'LOAD', 'SAVE', 'VERIFY', 'DEF', 'POKE', 'PRINT#',
    'PRINT', 'CONT', 'LIST', 'CLR', 'CMD', 'SYS', 'OPEN', 'CLOSE', 'GET', 'NEW', 'TAB(', 'TO', 'FN', 'SPC(', 'THEN',
    'NOT', 'STEP', '+', '-', '*', '/', '^', 'AND', 'OR', '>', '=', '<', 'SGN', 'INT', 'ABS', 'USR', 'FRE', 'POS',
    'SQR', 'RND', 'LOG', 'EXP', 'COS', 'SIN', 'TAN', 'ATN', 'PEEK', 'LEN', 'STR$', 'VAL', 'ASC', 'CHR$', 'LEFT$',
    'RIGHT$', 'MID$', 'GO'];
const C64_ABBREVIATIONS = (() => {
    const out = new Map([['PRINT', [0x3F]]]);
    C64_KEYWORDS.forEach((kw, k) => {
        if (out.has(kw) || kw.length < 3 || !/^[A-Z]{2}/.test(kw)) return;
        for (let n = 1; n < kw.length - 1; n++) {
            const prefix = kw.slice(0, n + 1);
            if (C64_KEYWORDS.slice(0, k).some(other => other.startsWith(prefix))) continue;
            if (!/[A-Z]/.test(kw[n])) break;
            out.set(kw, [...kw.slice(0, n)].map(c => c.charCodeAt(0)).concat(kw.charCodeAt(n) + 0x80));
            break;
        }
    });
    return out;
})();

/** Shorten a typed C64 line (PETSCII bytes) with keyword abbreviations outside strings, REM and DATA. */
export function c64Abbreviate (bytes) {
    const out = [];
    let quote = false;
    let data = false;
    let i = 0;
    while (i < bytes.length && bytes[i] >= 0x30 && bytes[i] <= 0x39) out.push(bytes[i++]);
    while (i < bytes.length) {
        const c = bytes[i];
        if (c === 0x22) quote = !quote;
        if (data && !quote && c === 0x3A) data = false;
        if (!quote && !data) {
            const rest = String.fromCharCode(...bytes.slice(i, i + 8));
            const kw = C64_KEYWORDS.find(word => rest.startsWith(word));
            if (kw) {
                out.push(...(C64_ABBREVIATIONS.get(kw) || bytes.slice(i, i + kw.length)));
                i += kw.length;
                if (kw === 'REM') return out.concat(bytes.slice(i));
                if (kw === 'DATA') data = true;
                continue;
            }
        }
        out.push(c);
        i++;
    }
    return out;
}

// The line as BASIC's tokenizer reads it: keywords, other characters, spaces
// dropped outside strings, REM and DATA.
function c64Tokens (bytes) {
    const out = [];
    let quote = false;
    let data = false;
    for (let i = 0; i < bytes.length;) {
        const c = bytes[i];
        if (c === 0x22) quote = !quote;
        if (data && !quote && c === 0x3A) data = false;
        if (!quote && !data) {
            const rest = String.fromCharCode(...bytes.slice(i, i + 8));
            const kw = C64_KEYWORDS.find(word => rest.startsWith(word));
            if (kw) {
                out.push(kw);
                i += kw.length;
                if (kw === 'REM') return out.concat(bytes.slice(i));
                if (kw === 'DATA') data = true;
                continue;
            }
            if (c === 0x20) { i++; continue; }
        }
        out.push(c);
        i++;
    }
    return out;
}

// Spaces outside strings, REM and DATA, unless dropping them joins letters
// into a keyword ("IF X=F OR A" must not become "IFX=FORA").
function c64Unspace (bytes) {
    const out = [];
    let quote = false;
    let data = false;
    let rem = false;
    for (let i = 0; i < bytes.length; i++) {
        const c = bytes[i];
        if (c === 0x22) quote = !quote;
        if (data && !quote && c === 0x3A) data = false;
        const rest = String.fromCharCode(...bytes.slice(i, i + 4));
        const afterNumber = out.every(b => b >= 0x30 && b <= 0x39);     // keep the space after the line number
        if (!quote && !data && !rem && c === 0x20 && i > 0 && !afterNumber) continue;
        if (!quote && rest.startsWith('DATA')) data = true;
        if (!quote && !data && rest.startsWith('REM')) rem = true;
        out.push(c);
    }
    const same = (x, y) => x.length === y.length && x.every((t, k) => t === y[k]);
    return same(c64Tokens(out), c64Tokens(bytes)) ? out : bytes;
}

/** The bytes to type for one C64 listing line, at most 80 screen columns. */
export function c64TypedLine (line) {
    let bytes = c64ListingBytes(line);
    const width = b => b.filter(c => c !== 148).length;     // INST takes no column
    if (width(bytes) > 80) {
        // COMPUTE!'s proofreader checksums (":REM 123") are not typed
        const text = String.fromCharCode(...bytes);
        const m = /:\s*REM\s*\d+\s*$/.exec(text);
        if (m && (text.slice(0, m.index).split('"').length % 2)) bytes = bytes.slice(0, m.index);
    }
    if (width(bytes) > 80) {
        const short = c64Abbreviate(bytes);
        bytes = width(short) <= 80 ? short : c64Abbreviate(c64Unspace(bytes));
    }
    if (width(bytes) > 80) {
        throw new Error(`C64 BASIC lines are limited to 80 characters (also with keyword abbreviations): "${
            line.slice(0, 40)}…"`);
    }
    return bytes;
}

async function cpcOpenManifest (baseURI) {
    try {
        const response = await fetch(new URL('static/cpc-open/manifest.json', baseURI));
        return response.ok ? await response.json() : null;
    } catch {
        return null;
    }
}

// The Open CPC firmware's extension ROM (maths pack, screen pack, key
// expansions) sits in upper slot 7, where a 6128 has AMSDOS; a foreground
// program starts it with KL ROM WALK.
const CPC_EXT_SLOT = 7;

/**
 * CrispBASIC Compact (clean-room C89 interpreter) on the Open CPC firmware:
 * three upper ROMs, all required (slot 0 is the BASIC ROM, slots 1 and 2
 * hold the cold code and the machine keywords with the common code), plus the
 * firmware's extension ROM in slot 7.
 */
export async function loadCompactCpcRoms (baseURI = globalThis.document?.baseURI) {
    const [os, slot0, slot1, slot2, ext, manifest] = await Promise.all([...['cpc-firmware.rom', 'compact-cpc-slot0.rom',
        'compact-cpc-slot1.rom', 'compact-cpc-slot2.rom', 'cpc-ext.rom'].map(file => fetchBytes(`static/cpc-open/${file}`, baseURI)),
    cpcOpenManifest(baseURI)]);
    return {os, basic: slot0, amsdos: null, fileBlock: cpcFileBlock(manifest),
        upper: [{slot: 1, bytes: slot1}, {slot: 2, bytes: slot2}, {slot: CPC_EXT_SLOT, bytes: ext}]};
}

/**
 * The open CPC set: Open CPC firmware as the lower ROM and CrispBASIC CPC
 * (BBCZ80 interpreter + CPC layer) as the BASIC ROM in slot 0. Slot 1 holds
 * the BBC MOS layer (VDU driver, OSBYTE, OSWORD, OSCLI) and the inline
 * assembler; the interpreter calls into it, so it is required. Slot 7 holds
 * the firmware's extension ROM.
 */
export async function loadOpenCpcRoms (baseURI = globalThis.document?.baseURI) {
    const [os, basic, mos, ext, manifest] = await Promise.all([...['cpc-firmware.rom', 'crispbasic-cpc.rom',
        'crispbasic-cpc-asm.rom', 'cpc-ext.rom'].map(file => fetchBytes(`static/cpc-open/${file}`, baseURI)),
    cpcOpenManifest(baseURI)]);
    return {os, basic, amsdos: null, upper: [{slot: 1, bytes: mos}, {slot: CPC_EXT_SLOT, bytes: ext}],
        hostBlock: cpcHostBlock(manifest), fileBlock: cpcFileBlock(manifest)};
}

const manifestAddress = (value, fallback) => {
    const address = typeof value === 'string' ? parseInt(value, 16) : value;
    return Number.isInteger(address) && address > 0 && address < 0x10000 ? address : fallback;
};

// CrispBASIC CPC's file doorbell: a request block with status &FE (pending),
// served between frames. Its address follows the ROM's RAM map: &AE90 since
// the 6128 memory map (HIMEM &AB7F), &B790 before. The vendoring script
// records the shipped ROM's address in cpc-open/manifest.json.
export const CPC_HOST_BLOCK = 0xAE90;
export const cpcHostBlock = manifest => manifestAddress(manifest?.['crispbasic-cpc.rom']?.host_block, CPC_HOST_BLOCK);

// The Open CPC firmware's own doorbell (cassette/AMSDOS file entries, src/cassette.s FH_BLK).
export const CPC_FILE_BLOCK = 0xB580;
export const cpcFileBlock = manifest => manifestAddress(manifest?.['cpc-firmware.rom']?.file_block, CPC_FILE_BLOCK);

/**
 * Serve one file request block (the Open CPC firmware's test/hostfiles.mjs
 * protocol, which CrispBASIC CPC's block shares):
 *   +0 op  +1 status (&FE pending)  +2 name pointer (CR-terminated)
 *   +4 address  +6 length  +8 result  +10 offset  +12 file size  +14 flags (bit 0: empty first)
 * Ops: 1 LOAD, 2 SAVE, 3 CAT, 4 READ at an offset, 5 WRITE at an offset.
 * Status: 0 done, 1 not found, 2 too long, 3 failed.
 */
export function serveFileBlock (block, rd, wr, files) {
    const w = a => rd(a) | rd(a + 1) << 8;
    const put16 = (a, v) => { wr(a, v & 255); wr(a + 1, (v >> 8) & 255); };
    const op = rd(block);
    const ptr = w(block + 2), addr = w(block + 4), len = w(block + 6), off = w(block + 10);
    let name = '';
    for (let i = 0; i < 64 && rd(ptr + i) !== 13; i++) name += String.fromCharCode(rd(ptr + i));
    name = name.trim().replace(/^"|"$/g, '').toUpperCase();
    let status = 3;
    let result = 0;
    try {
        const data = name ? files.get(name) : null;
        if (op === 1) {
            status = !data ? 1 : data.length > len ? 2 : 0;
            if (status === 0) {
                data.forEach((b, i) => wr(addr + i, b));
                result = data.length;
            }
        } else if (op === 2 && name) {
            files.set(name, Uint8Array.from({length: len}, (_, i) => rd(addr + i)));
            status = 0;
        } else if (op === 3) {
            const text = files.names().join('  ').slice(0, Math.max(0, len - 1));
            [...text].forEach((ch, i) => wr(addr + i, ch.charCodeAt(0)));
            wr(addr + text.length, 13);
            status = 0;
        } else if (op === 4) {
            if (!data) status = 1;
            else {
                const part = data.subarray(Math.min(off, data.length), Math.min(off + len, data.length));
                part.forEach((b, i) => wr(addr + i, b));
                result = part.length;
                put16(block + 12, Math.min(data.length, 0xFFFF));
                status = 0;
            }
        } else if (op === 5 && name) {
            const old = rd(block + 14) & 1 ? new Uint8Array(0) : (data || new Uint8Array(0));
            const out = new Uint8Array(Math.max(old.length, off + len));
            out.set(old);
            for (let i = 0; i < len; i++) out[off + i] = rd(addr + i);
            files.set(name, out);
            result = len;
            status = 0;
        }
    } catch {
        status = 3;
    }
    put16(block + 8, result);
    wr(block + 1, status);
    return status;
}

// Files for CrispBASIC CPC, kept in this browser: name -> bytes.
const CPC_FILES_KEY = 'bw-crispbasic-cpc-files-v1';
export function cpcFileStore (storage = globalThis.localStorage) {
    const load = () => {
        try { return JSON.parse(storage?.getItem(CPC_FILES_KEY) || '{}'); } catch { return {}; }
    };
    return {
        get: name => { const v = load()[name]; return v === undefined ? null : fromBase64(v); },
        set: (name, bytes) => { const all = load(); all[name] = toBase64(bytes); storage?.setItem(CPC_FILES_KEY, JSON.stringify(all)); },
        names: () => Object.keys(load()).sort()
    };
}

// Speakers: stream the core's mono samples through Web Audio (none in Node).
function createAudioOut (sampleRate) {
    const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Context) return null;
    let ctx;
    try { ctx = new Context({sampleRate}); } catch { try { ctx = new Context(); } catch { return null; } }
    const ring = new Float32Array(1 << 15);
    const mask = ring.length - 1;
    let read = 0, write = 0;
    const step = sampleRate / ctx.sampleRate;
    let frac = 0;
    let node;
    const close = () => {
        try { node?.disconnect(); } catch { /* Already disconnected. */ }
        try { ctx.close()?.catch(() => {}); } catch { /* Already closed. */ }
    };
    try {
        node = ctx.createScriptProcessor(2048, 0, 1);
        node.onaudioprocess = event => {
            const out = event.outputBuffer.getChannelData(0);
            for (let i = 0; i < out.length; i++) {
                if (read === write) { out[i] = 0; continue; }
                out[i] = ring[read];
                frac += step;
                while (frac >= 1 && read !== write) { read = (read + 1) & mask; frac -= 1; }
            }
        };
        node.connect(ctx.destination);
        ctx.resume?.()?.catch(() => {});
    } catch (error) {
        close();
        throw error;
    }
    return {
        push (samples) {
            for (let i = 0; i < samples.length; i++) {
                ring[write] = samples[i];
                write = (write + 1) & mask;
                if (write === read) read = (read + 1) & mask;   // drop the oldest
            }
        },
        close
    };
}

const CPC_ROM_KEY = 'bw-cpc6128-roms-v1';
const toBase64 = bytes => btoa(String.fromCharCode(...bytes));
const fromBase64 = text => Uint8Array.from(atob(text), ch => ch.charCodeAt(0));

/** CPC ROMs the user loaded earlier in this browser, or null. */
export function storedCpcRoms (storage = globalThis.localStorage) {
    try {
        const saved = JSON.parse(storage?.getItem(CPC_ROM_KEY) || 'null');
        if (!saved?.os || !saved?.basic) return null;
        return {os: fromBase64(saved.os), basic: fromBase64(saved.basic), amsdos: saved.amsdos ? fromBase64(saved.amsdos) : null};
    } catch {
        return null;
    }
}

export function storeCpcRoms (roms, storage = globalThis.localStorage) {
    validateCpcRoms(roms);
    storage?.setItem(CPC_ROM_KEY, JSON.stringify({os: toBase64(roms.os), basic: toBase64(roms.basic),
        ...(roms.amsdos && {amsdos: toBase64(roms.amsdos)})}));
}

export function forgetCpcRoms (storage = globalThis.localStorage) {
    storage?.removeItem(CPC_ROM_KEY);
}

export function validateCpcRoms ({os, basic, amsdos}) {
    for (const [name, rom] of [['OS', os], ['BASIC', basic], ['AMSDOS', amsdos]]) {
        if (name === 'AMSDOS' && !rom) continue;
        if (!(rom instanceof Uint8Array) || rom.length !== 16384) {
            throw retroError('romSize', name);
        }
    }
}

// Keyboard: chips takes ASCII-style key codes. Printable characters pass
// through unchanged (case selects shift on both machines).
const SPECIAL_KEYS = {
    Enter: 0x0D, Backspace: 0x01, Delete: 0x01, ArrowLeft: 0x08, ArrowRight: 0x09,
    ArrowDown: 0x0A, ArrowUp: 0x0B, Home: 0x0C, Escape: 0x03
};
// The C64's RESTORE key is wired to the NMI line, not the keyboard matrix;
// the face sends it as 'Restore', the browser keyboard as Page Up (VICE's key).
const C64_RESTORE = 0xFF;
export function chipsKeyCode (key, machine = 'cpc6128') {
    if (machine === 'c64' && (key === 'Restore' || key === 'PageUp')) return C64_RESTORE;
    if (SPECIAL_KEYS[key] !== undefined) return SPECIAL_KEYS[key];
    if (key.length !== 1 || key.charCodeAt(0) < 0x20 || key.charCodeAt(0) >= 0x7F) return null;
    // chips' C64 key map has the unshifted letter keys as upper-case ASCII
    // and their shifted (PETSCII graphics) as lower case: swap so typing
    // "print" gives the BASIC keyword, not graphics.
    if (machine === 'c64' && /[a-z]/i.test(key)) {
        return (key === key.toLowerCase() ? key.toUpperCase() : key.toLowerCase()).charCodeAt(0);
    }
    return key.charCodeAt(0);
}

// Joystick bits as bw_joystick takes them (chips' CPC_JOYSTICK_* / C64_JOYSTICK_*).
export const JOYSTICK = Object.freeze({up: 1, down: 2, left: 4, right: 8, fire: 16});

/** Joystick ports a machine has: the CPC's one (in the keyboard matrix), the C64's two CIA ports. */
export const joystickPorts = machine => (machine === 'c64' ? [2, 1] : [1]);

// Key events go through one queue, one per frame: a key stays down for at
// least KEY_HOLD_FRAMES and the next key goes down only KEY_GAP_FRAMES after
// the previous release, so quick or overlapping presses (and doubled
// letters) reach a machine that scans its keyboard once per frame.
const KEY_HOLD_FRAMES = 2;
const KEY_GAP_FRAMES = 2;

/** BASIC source lines, normalised for typing into the machine. */
export function basicLines (source, machine, {keyboard = false, keepCase = false} = {}) {
    const lines = String(source || '').replace(/\r\n?/g, '\n').split('\n')
        .map(line => line.replace(/\s+$/, ''))
        .filter(line => line.trim());
    for (const line of lines) {
        if (!/^\s*\d+/.test(line)) throw retroError('lineNumber', line.slice(0, 40));
        if (machine === 'cpc6128' && !keyboard && line.length > MAX_LINE) {
            throw retroError('cpcLine', MAX_LINE, line.slice(0, 40));
        }
        if (keyboard && line.length > 238) {
            throw retroError('basicLine', line.slice(0, 40));
        }
        if (machine === 'c64' && keepCase && compactC64Bytes(line).filter(c => c !== 148).length > 80) {
            throw retroError('c64Line', line.slice(0, 40));
        }
        if (machine === 'c64' && !keepCase) c64TypedLine(line);   // placeholders, abbreviations, 80 columns
    }
    // The C64 screen editor reads unshifted letters as BASIC keywords and names.
    return machine === 'c64' && !keepCase ? lines.map(line => line.toUpperCase()) : lines;
}

/**
 * Boot a machine, type the program in, RUN it and stream frames.
 * Returns {stop, keyDown, keyUp, promise}. The promise rejects if a scheduled frame fails.
 */
export async function createRetroSession ({profile, source, cpcAssembly, roms, onFrame, onStatus = () => {},
    files = profile === 'crispbasic-cpc' || profile === 'compact-cpc' ? cpcFileStore() : null, audio = true,
    core: coreModule, now = null, schedule = fn => setInterval(fn, FRAME_US / 1000),
    unschedule = clearInterval}) {
    const spec = RETRO_PROFILES[profile];
    if (!spec) throw new Error(`Unknown machine profile ${profile}`);
    if (cpcAssembly !== undefined && (profile !== 'crispbasic-cpc' || source !== undefined ||
        !(cpcAssembly instanceof Uint8Array) || !cpcAssembly.length || cpcAssembly.length > CPC_ASSEMBLY_CAPACITY)) {
        throw new Error('The open CPC needs a nonempty assembly image that fits in &8000–&9FFF.');
    }
    const listing = cpcAssembly ? `10 CALL &${CPC_ASSEMBLY_ORIGIN.toString(16)}` : source;
    const lines = basicLines(listing, spec.machine, {keyboard: Boolean(spec.open), keepCase: Boolean(spec.compact)});
    const M = coreModule || await loadChipsCore();
    const copy = bytes => {
        if (!bytes || !bytes.length) return [0, 0];
        const ptr = M._malloc(bytes.length);
        if (!ptr) throw new Error('Could not allocate emulator memory.');
        try {
            M.HEAPU8.set(bytes, ptr);
            return [ptr, bytes.length];
        } catch (error) {
            M._free(ptr);
            throw error;
        }
    };
    const withBytes = (bytes, use) => {
        const [ptr, size] = copy(bytes);
        try { return use(ptr, size); }
        finally { if (ptr) M._free(ptr); }
    };
    const c64 = spec.machine === 'c64';
    const parts = c64 ? [roms.kernal, roms.basic, roms.chars] : [roms.os, roms.basic, roms.amsdos];
    const ptrs = [];
    let handle;
    try {
        for (const bytes of parts) ptrs.push(copy(bytes));
        handle = M._bw_create(c64 ? C64 : CPC6128, ...ptrs.flat(), 44100);
    } finally {
        for (const [ptr] of ptrs) if (ptr) M._free(ptr);
    }
    if (!handle) {
        const detail = M.UTF8ToString(M._bw_last_error());
        throw detail ? new Error(detail) : retroError('noStart');
    }
    try {
        for (const {slot, bytes} of c64 ? [] : roms.upper || []) {
            const loaded = withBytes(bytes, (ptr, size) => M._bw_cpc_set_upper_rom(handle, slot, ptr, size));
            if (!loaded) throw retroError('upperRom', slot);
        }
    } catch (error) {
        M._bw_destroy(handle);
        throw error;
    }

    let stopped = false;
    let timer = null;
    let frameNo = 0;
    const keyQueue = [];         // {code, down}
    const downAt = new Map();    // chips key code -> frame it went down
    let lastUp = -KEY_GAP_FRAMES;
    let holdFrames = KEY_HOLD_FRAMES;
    const pumpKeys = () => {
        while (keyQueue.length) {
            const {code, down} = keyQueue[0];
            const press = (value, pressed) => {
                if (c64 && value === C64_RESTORE) M._bw_c64_restore(handle, pressed ? 1 : 0);
                else if (pressed) M._bw_key_down(handle, value);
                else M._bw_key_up(handle, value);
            };
            if (down) {
                if (downAt.has(code)) { keyQueue.shift(); continue; }
                if (frameNo - lastUp < KEY_GAP_FRAMES) return;
                press(code, true);
                downAt.set(code, frameNo);
                keyQueue.shift();
                return;
            }
            if (!downAt.has(code)) { keyQueue.shift(); continue; }
            if (frameNo - downAt.get(code) < holdFrames) return;
            press(code, false);
            downAt.delete(code);
            lastUp = frameNo;
            keyQueue.shift();
            return;
        }
    };
    // Joystick masks per port (C64: 1 and 2; CPC: 1). They reach the machine
    // directly, not through the key queue: a game polls the port every frame.
    const joy = {1: 0, 2: 0};
    const setJoystick = (port, mask) => {
        if (stopped || !joystickPorts(spec.machine).includes(port)) return;
        joy[port] = mask & 0x1F;
        M._bw_joystick(handle, joy[1], joy[2]);
    };
    let finish, reject;
    const promise = new Promise((resolve, onError) => { finish = resolve; reject = onError; });
    const frame = () => {
        const ptr = M._bw_rgba(handle);
        const width = M._bw_screen_width(handle);
        const height = M._bw_screen_height(handle);
        onFrame?.({width, height, pixels: new Uint8ClampedArray(M.HEAPU8.slice(ptr, ptr + width * height * 4)),
            aspect: c64 ? width / height : width / (height * 2)});
    };
    // File doorbells served between frames from `files`: CrispBASIC CPC's
    // (see cpcHostBlock) and the Open CPC firmware's cassette/AMSDOS entries
    // (see cpcFileBlock). Both use the same block layout (serveFileBlock).
    const rd = a => M._bw_mem_read(handle, a);
    const wr = (a, v) => M._bw_mem_write(handle, a, v);
    const fileBlocks = c64 || !spec.open ? [] : [
        ...(roms.basic && profile === 'crispbasic-cpc' ? [roms.hostBlock ?? CPC_HOST_BLOCK] : []),
        roms.fileBlock ?? CPC_FILE_BLOCK
    ];
    let speaker = null;
    const run = frames => {
        for (let i = 0; i < frames; i++) {
            pumpKeys();
            M._bw_exec(handle, FRAME_US);
            frameNo++;
            if (files) for (const block of fileBlocks) if (rd(block + 1) === 0xFE) serveFileBlock(block, rd, wr, files);
        }
        if (speaker) {
            const count = M._bw_audio_count(handle);
            const ptr = M._bw_audio_ptr(handle) >> 2;
            speaker.push(M.HEAPF32.subarray(ptr, ptr + count));
        }
        M._bw_audio_clear(handle);
    };
    const release = () => {
        if (stopped) return false;
        stopped = true;
        try {
            if (timer !== null) unschedule(timer);
        } finally {
            try { speaker?.close(); }
            finally { M._bw_destroy(handle); }
        }
        return true;
    };
    const releaseAfterFailure = () => {
        try { release(); } catch { /* Keep the original error. */ }
    };
    const tick = () => {
        if (stopped) return;
        try {
            run(1);
            frame();
        } catch (error) {
            releaseAfterFailure();
            reject(error);
        }
    };

    try {
        speaker = audio ? createAudioOut(44100) : null;
        // Typing timeouts count emulated time (frames), so a loaded host only slows them down.
        const clock = now || (() => frameNo * FRAME_US / 1000);
        onStatus('boot');
        run(BOOT_FRAMES);
        if (cpcAssembly) cpcAssembly.forEach((value, offset) => wr(CPC_ASSEMBLY_ORIGIN + offset, value));
        frame();
        onStatus('typing');
        // Type the listing through the machine's own input path, faster than
        // real time, then RUN it.
        const typed = [...lines, 'RUN'];
        if (c64 && roms.prg) {
            // CrispBASIC Compact: load the program at $0801 and RUN it from
            // Pascual's BASIC (its stub SYSes into the interpreter).
            const loaded = withBytes(roms.prg, (ptr, size) => M._bw_quickload(handle, ptr, size, 0));
            if (!loaded) throw new Error('CrispBASIC Compact could not be loaded.');
            M._bw_c64_basic_run(handle);
            run(25);
        }
        if (c64) {
            const bytes = [];
            for (const line of typed) {
                if (spec.compact) bytes.push(...compactC64Bytes(line));
                else bytes.push(...c64TypedLine(line));
                bytes.push(0x0D);
            }
            let at = 0;
            const started = clock();
            while (at < bytes.length && !stopped) {
                if (M._bw_mem_read(handle, 0xC6) === 0) {
                    // Compact reads a whole line through CHRIN: one line per fill.
                    const end = spec.compact ? bytes.indexOf(0x0D, at) + 1 : at + 10;
                    const chunk = bytes.slice(at, Math.min(at + 10, end || at + 10));
                    chunk.forEach((value, i) => M._bw_mem_write(handle, 0x0277 + i, value));
                    M._bw_mem_write(handle, 0xC6, chunk.length);
                    at += chunk.length;
                }
                run(1);
                if (clock() - started > 20000 + 20 * bytes.length) throw retroError('typingTimeout');
            }
        } else if (spec.open) {
            // The open firmware reads the keyboard matrix, so type key by key;
            // it reports a key once it has stayed down across a 300 Hz tick.
            // Scripted keys need one frame down (several firmware ticks); the
            // gap before the next key stays, so doubled letters survive.
            holdFrames = 1;
            const started = clock();
            const budget = 20000 + 100 * typed.join('').length;
            for (const line of typed) {
                for (const code of [...[...line].map(ch => ch.charCodeAt(0)), 0x0D]) {
                    if (stopped) break;
                    keyQueue.push({code, down: true}, {code, down: false});
                    while (keyQueue.length && !stopped) run(1);
                }
                run(2);
                if (clock() - started > budget) throw retroError('cpcTypingTimeout');
            }
            holdFrames = KEY_HOLD_FRAMES;
        } else {
            for (const line of typed) {
                const text = new TextEncoder().encode(`${line}\0`);
                withBytes(text, ptr => M._bw_cpc_basic_command(handle, ptr));
                run(4);
            }
        }
        onStatus('running');
        frame();
        timer = schedule(tick);
        // An injected scheduler may call the first tick before returning its timer.
        if (stopped && timer !== null) unschedule(timer);
    } catch (error) {
        releaseAfterFailure();
        throw error;
    }
    return {
        promise,
        stop () {
            try { if (release()) finish('stopped'); }
            catch (error) { reject(error); }
        },
        keyDown: key => {
            const code = chipsKeyCode(key, spec.machine);
            if (code !== null && !stopped) keyQueue.push({code, down: true});
        },
        keyUp: key => {
            const code = chipsKeyCode(key, spec.machine);
            if (code !== null && !stopped) keyQueue.push({code, down: false});
        },
        /** Set the joystick on `port` (C64: 2 or 1; CPC: 1) to a JOYSTICK bit mask. */
        joystick: setJoystick,
        joystickPorts: joystickPorts(spec.machine),
        peek: address => stopped ? undefined : rd(address),
        // CPC screen memory (&C000-&FFFF, RAM bank 3) as stored, also while an
        // upper ROM covers it for the CPU
        screen: address => stopped ? undefined : M.HEAPU8[M._bw_ram_ptr(handle) + 3 * 0x4000 + (address - 0xC000)]
    };
}
