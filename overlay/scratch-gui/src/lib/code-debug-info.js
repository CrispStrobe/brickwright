// SPDX-License-Identifier: BSD-3-Clause
// Debug information shared by every source-debug route: which authored source
// span an executable location belongs to, and where a source line can stop.
//
// This is deliberately NOT an executable IR. A compiler, assembler or
// interpreter produces these records about the program it actually built; an
// execution owner (CPU emulator, interpreter) consumes them. The two lookups
// have different shapes and are kept separate:
//
//   gutter -> machine: resolveLine(line) answers "where can this line stop?",
//     possibly several disjoint sites, possibly an adjusted line, possibly none.
//   machine -> gutter: locate(address) answers "which source span is this?",
//     possibly mid-statement (exact:false), possibly unmapped (null).
//
// A record is bound to one source revision (digest) and one loaded image
// (digest). A paused location may be shown in the editor only while the
// editor still holds that exact source.

export const DEBUG_INFO_SCHEMA = 1;

/** FNV-1a over UTF-16 code units, twice with different offsets, plus length. */
export function sourceDigest (text) {
    const value = String(text ?? '');
    let a = 0x811c9dc5;
    let b = 0x01000193 ^ 0x5bd1e995;
    for (let i = 0; i < value.length; i++) {
        const c = value.charCodeAt(i);
        a = Math.imul(a ^ c, 0x01000193) >>> 0;
        b = Math.imul(b ^ c ^ (i & 0xff), 0x01000193) >>> 0;
    }
    return `fnv1a:${a.toString(16).padStart(8, '0')}${b.toString(16).padStart(8, '0')}:${value.length}`;
}

const freezeAll = list => Object.freeze(list.map(item => Object.freeze(item)));

/**
 * Strict reader for SDCC/sdas relocated listings (.rst). Only rows that carry
 * instruction or data bytes are code: equates (`ar7 = 0x07`) and label rows
 * also print an address, but describe no byte the CPU executes. Source
 * attribution comes from SDCC's `; path:line: text` comments and ends at an
 * area change, so a later vector table or data area never inherits the last
 * function's line.
 *
 * @returns {{addr:number,size:number,path:string,file:string,line:number}[]}
 */
export function sdccListingRows (text) {
    const rows = [];
    let path = null;
    let line = null;
    for (const raw of String(text || '').split('\n')) {
        const row = raw.replace(/\r$/, '');
        // Address column, then (single space) the emitted bytes. A label row
        // has only spaces after its address; an equate prints its value at a
        // different column and is followed by spaces, not a byte pair.
        const code = row.match(/^\s{0,8}([0-9A-Fa-f]{4,6}) ([0-9A-Fa-f]{2}(?: [0-9A-Fa-f]{2})*)(?=\s|$)/);
        if (code) {
            if (path !== null) {
                const bytes = code[2].split(' ').map(pair => parseInt(pair, 16));
                rows.push({addr: parseInt(code[1], 16), size: bytes.length, bytes,
                    path, file: path.split(/[\\/]/).pop(), line});
            }
            continue;
        }
        const source = row.match(/;\s*([^;:\s][^;]*?):(\d+):\s/);
        if (source) {
            path = source[1].trim();
            line = Number(source[2]);
            continue;
        }
        if (/^\s*(?:\d+\s+)?\.area\s/.test(row) || /\s\.area\s/.test(row)) {
            path = null;
            line = null;
        }
    }
    return rows;
}

const DATA_AREAS = Object.freeze({DSEG: 'iram', ISEG: 'iram', OSEG: 'iram', XSEG: 'xram', PSEG: 'xram', XISEG: 'xram'});

/**
 * Program variables with a fixed address, from the same relocated listing:
 * each global or static is a `_name::` label in a data area followed by
 * `.ds <bytes>`. Runtime symbols (a second leading underscore) are skipped,
 * and so are a function's own locals and parameters: SDCC gives those a data
 * label too (`_main_big_10000_4`, `_add_PARM_2`), but they belong to that
 * function's activation and are read by sdccLocalSymbols instead.
 *
 * @returns {{name:string, space:'iram'|'xram', addr:number, size:number}[]}
 */
export function sdccDataSymbols (text) {
    const owned = new Set(sdccLocalAllocations(text).flatMap(fn => fn.locals)
        .map(local => local.label).filter(Boolean));
    const symbols = [];
    let space = null;
    let pending = null;
    for (const raw of String(text || '').split('\n')) {
        const row = raw.replace(/\r$/, '');
        const area = row.match(/\.area\s+(\w+)/);
        if (area) {
            space = DATA_AREAS[area[1]] || null;
            pending = null;
            continue;
        }
        if (!space) continue;
        const label = row.match(/^\s{0,8}([0-9A-Fa-f]{4,6})\s+\d+\s+_(\w+)::?\s*$/);
        if (label) {
            pending = label[2].startsWith('_') || owned.has(`_${label[2]}`) ? null :
                {name: label[2], space, addr: parseInt(label[1], 16)};
            continue;
        }
        const reserve = row.match(/\.ds\s+(\d+)/);
        if (reserve && pending) {
            const size = Number(reserve[1]);
            if (size > 0 && size <= 4) symbols.push({...pending, size});
            pending = null;
        }
    }
    return symbols;
}

const CODE_ROW = /^\s{0,8}([0-9A-Fa-f]{4,6})((?:\s[0-9A-Fa-f]{2})+)\s+\[\d+\]/;
const CODE_LABEL = /^\s{0,8}([0-9A-Fa-f]{4,6})\s+\d+\s+_(\w+):\s*$/;

/**
 * Each function's locals as SDCC allocated them, from the comment block it
 * writes ahead of every function in the listing:
 *
 *     ;b      Allocated with name '_add_PARM_2'
 *     ;a      Allocated to registers r6 r7
 *     ;sum    Allocated to registers
 *
 * `home` is 'memory' (a data label, valid for the whole activation),
 * 'registers' (R0-R7 of the active bank, LSB first; valid only where SDCC
 * keeps the variable live), 'stack' (reentrant code: offset and size from
 * SDCC's frame pointer _bp) or 'none'
 * (optimised away). Compiler temporaries (sloc*) are not the user's.
 */
function sdccLocalAllocations (text) {
    const functions = [];
    let block = null;
    for (const raw of String(text || '').split('\n')) {
        const row = raw.replace(/\r$/, '');
        const head = row.match(/;Allocation info for local variables in function '(\w+)'/);
        if (head) {
            block = {function: head[1], locals: []};
            functions.push(block);
            continue;
        }
        if (!block) continue;
        const entry = row.match(/;(\w+)\s+Allocated (.*)$/);
        if (entry) {
            const [, name, how] = entry;
            if (/^sloc\d+$/.test(name)) continue;
            const label = how.match(/with name '(_\w+)'/);
            if (label) block.locals.push({name, home: 'memory', label: label[1]});
            else if (/^to registers/.test(how)) {
                const registers = [...how.matchAll(/\br([0-7])\b/g)].map(match => Number(match[1]));
                block.locals.push(registers.length ? {name, home: 'registers', registers} : {name, home: 'none'});
            } else if (/^to stack/.test(how)) {
                // "Allocated to stack - _bp +1 +4": offset from _bp, then size.
                const place = how.match(/_bp\s*([+-]\d+)\s*\+(\d+)/);
                block.locals.push(place ? {name, home: 'stack', offset: Number(place[1]), size: Number(place[2])} :
                    {name, home: 'stack'});
            }
            continue;
        }
        if (/;\s+function \w+/.test(row)) block = null;
    }
    return functions;
}

const STDINT = Object.freeze({int8_t: [1, true], uint8_t: [1, false], int16_t: [2, true], uint16_t: [2, false],
    int32_t: [4, true], uint32_t: [4, false], bool: [1, false], _Bool: [1, false]});
const C_QUALIFIER = /^(?:signed|unsigned|const|volatile|static|register|__data|__idata|__pdata|__xdata|__code|__near|__far)$/;

/**
 * The declared C type of each parameter and local of `name`, read from the
 * authored text: just enough to decode bytes honestly (signed or not, float,
 * pointer). SDCC's plain char is unsigned. Unknown names stay untyped.
 */
export function cFunctionLocalTypes (source, name) {
    const text = String(source || '').replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ' ')
        .replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, '0');
    const head = new RegExp(`\\b${name}\\s*\\(([^)]*)\\)[^;{]*\\{`).exec(text);
    const types = new Map();
    if (!head) return types;
    let depth = 0;
    let end = head.index + head[0].length - 1;
    for (; end < text.length; end++) {
        if (text[end] === '{') depth++;
        else if (text[end] === '}' && --depth === 0) break;
    }
    const body = text.slice(head.index + head[0].length, end);
    const pieces = [...head[1].split(','), ...body.split(/[;{}]/)];
    for (const piece of pieces) {
        const words = piece.replace(/^\s*for\s*\(/, '').trim();
        const match = words.match(/^((?:\w+\s+)*?)(char|short|int|long|float|double|__bit|bit|u?int(?:8|16|32)_t|bool|_Bool)\b(?:\s+(?:int|long))*\s*(.*)$/s);
        if (!match) continue;
        const qualifiers = match[1].trim().split(/\s+/).filter(Boolean);
        if (!qualifiers.every(word => C_QUALIFIER.test(word))) continue;
        const base = match[2];
        const unsigned = qualifiers.includes('unsigned');
        const float = base === 'float' || base === 'double';
        const signed = STDINT[base] ? STDINT[base][1] :
            float || (base === 'char' ? qualifiers.includes('signed') : !unsigned && !/bit$/.test(base));
        let level = 0;
        let declarator = '';
        const declarators = [];
        for (const ch of match[3]) {
            if (ch === '(' || ch === '[') level++;
            else if (ch === ')' || ch === ']') level--;
            if (ch === ',' && level === 0) { declarators.push(declarator); declarator = ''; } else declarator += ch;
        }
        declarators.push(declarator);
        for (const item of declarators) {
            const decl = item.match(/^\s*(\*?)\s*(?:__\w+\s+)*(\w+)\s*(\[)?/);
            if (!decl || types.has(decl[2])) continue;
            types.set(decl[2], decl[1] ? {pointer: true, signed: false, float: false} :
                decl[3] ? {array: true, signed, float} : {signed, float});
        }
    }
    return types;
}

/**
 * Where each function of this image lives and where its locals are, from the
 * relocated listing of exactly that image. A function spans from its code
 * label to the next function's (the last one to the module's last code byte).
 * Given the authored text, each local also carries its declared type.
 *
 * @returns {{function:string, start:number, end:number, locals:object[]}[]}
 */
export function sdccLocalSymbols (text, {source = null} = {}) {
    const labels = new Map();
    const starts = new Map();
    let space = null;
    let pending = null;
    let banner = null;
    let codeEnd = 0;
    let bpAddress = null;
    const frameSet = [];
    const frameDrop = [];
    for (const raw of String(text || '').split('\n')) {
        const row = raw.replace(/\r$/, '');
        const area = row.match(/\.area\s+(\w+)/);
        if (area) {
            space = DATA_AREAS[area[1]] || null;
            pending = null;
            continue;
        }
        const named = row.match(/;\s+function (\w+)\s*$/);
        if (named) { banner = named[1]; continue; }
        const code = row.match(CODE_ROW);
        if (code) {
            const address = parseInt(code[1], 16);
            const bytes = code[2].trim().split(/\s+/).map(byte => parseInt(byte, 16));
            codeEnd = Math.max(codeEnd, address + bytes.length);
            // A reentrant function's frame: `push _bp` names _bp's address;
            // `mov _bp,a` makes the frame current, `mov sp,_bp` drops it.
            if (/\tpush\s+_bp\s*$/.test(row) && bytes[0] === 0xc0) bpAddress = bytes[1];
            else if (/\tmov\s+_bp,a\s*$/.test(row)) frameSet.push(address + bytes.length);
            else if (/\tmov\s+sp,_bp\s*$/.test(row)) frameDrop.push(address);
            continue;
        }
        const label = row.match(/^\s{0,8}([0-9A-Fa-f]{4,6})\s+\d+\s+(_\w+)::?\s*$/);
        if (label && space) { pending = {label: label[2], space, addr: parseInt(label[1], 16)}; continue; }
        const codeLabel = row.match(CODE_LABEL);
        if (codeLabel && banner && codeLabel[2] === banner) {
            starts.set(banner, parseInt(codeLabel[1], 16));
            banner = null;
            continue;
        }
        const reserve = row.match(/\.ds\s+(\d+)/);
        if (reserve && pending) {
            labels.set(pending.label, {space: pending.space, addr: pending.addr, size: Number(reserve[1])});
            pending = null;
        }
    }
    const ordered = [...starts.entries()].sort((a, b) => a[1] - b[1]);
    const result = [];
    for (const fn of sdccLocalAllocations(text)) {
        const start = starts.get(fn.function);
        if (!Number.isSafeInteger(start)) continue;
        const next = ordered.find(([, address]) => address > start);
        const types = source === null ? new Map() : cFunctionLocalTypes(source, fn.function);
        const locals = [];
        for (const local of fn.locals) {
            const type = types.get(local.name) || null;
            if (local.home === 'memory') {
                const place = labels.get(local.label);
                if (!place || place.size < 1 || place.size > 4) continue;
                locals.push(Object.freeze({name: local.name, home: 'memory', ...place, type}));
            } else {
                locals.push(Object.freeze({...local, ...(local.registers ? {registers: Object.freeze(local.registers)} : {}), type}));
            }
        }
        const end = next ? next[1] : Math.max(codeEnd, start + 1);
        const set = frameSet.find(address => address > start && address < end);
        const drop = frameDrop.filter(address => address > start && address < end);
        const frame = bpAddress !== null && set !== undefined && drop.length ?
            Object.freeze({bp: bpAddress, from: set, to: Math.max(...drop)}) : null;
        result.push(Object.freeze({function: fn.function, start, end, locals: Object.freeze(locals), frame}));
    }
    return Object.freeze(result);
}

const decodeBytes = (bytes, type) => {
    const size = bytes.length;
    if (type?.float && size === 4) {
        return new DataView(Uint8Array.from(bytes).buffer).getFloat32(0, true);
    }
    let raw = 0;
    for (let i = size - 1; i >= 0; i--) raw = (raw * 256) + (bytes[i] & 0xff);
    const top = 2 ** (8 * size);
    return type?.signed && raw >= top / 2 ? raw - top : raw;
};

const functionAt = (table, address) => (table || []).find(item => address >= item.start && item.end > address);

/**
 * The C callers of the stopped function on the 8051, innermost first.
 *
 * The 8051 stack grows up; LCALL and ACALL leave the return address at
 * iram[a-1] (low) and iram[a] (high). Code also pushes temporaries there, so
 * a stack slot counts as a frame only when the code before that address is
 * an LCALL or ACALL to the start of one of this image's C functions. SDCC
 * turns a call in tail position into LJMP, which leaves no return address:
 * when the verified call targets another function than the one the walk is
 * in, the frame is marked `elided` (tail calls in between left no trace).
 * A call through a pointer or an interrupt entry ends the walk: nothing is
 * guessed past it.
 *
 * SDCC saves the caller's live registers with `push arN` right before the
 * call, so they sit directly below the return address, the last push
 * nearest. When the code before the call is an unbroken run of such pushes,
 * `saved` maps each register number to the byte it held at the call.
 *
 * @returns {{function:string, callAt:number, returnTo:number, slot:number, elided:boolean,
 *     saved:Object<number, number>}[]}
 */
export function walkSdccFrames (table, {pc, sp, readMem, maxDepth = 32}) {
    const frames = [];
    let callee = functionAt(table, pc);
    let slot = sp & 0xff;
    const byte = (space, address) => (readMem(space, address & 0xffff, 1) || [])[0] ?? 0;
    while (callee && frames.length < maxDepth) {
        let found = null;
        for (let a = slot; a >= 0x08 && !found; a--) {
            const returnTo = byte('iram', a - 1) | (byte('iram', a) << 8);
            const caller = functionAt(table, returnTo - 1);
            if (!caller) continue;
            let callAt = null;
            let targetAddress = null;
            if (returnTo >= 3 && byte('code', returnTo - 3) === 0x12) {
                callAt = returnTo - 3;
                targetAddress = (byte('code', returnTo - 2) << 8) | byte('code', returnTo - 1);
            } else if (returnTo >= 2 && (byte('code', returnTo - 2) & 0x1f) === 0x11) {
                callAt = returnTo - 2;
                targetAddress = (returnTo & 0xf800) | ((byte('code', returnTo - 2) & 0xe0) << 3) |
                    byte('code', returnTo - 1);
            }
            const target = callAt === null ? null : (table || []).find(item => item.start === targetAddress);
            if (target) found = {caller, callAt, returnTo, slot: a, elided: target !== callee};
        }
        if (!found) break;
        const saved = {};
        let pushes = 0;
        for (let at = found.callAt; at >= 2 && byte('code', at - 2) === 0xc0 && byte('code', at - 1) < 0x20; at -= 2) {
            const register = byte('code', at - 1) & 7;
            if (!(register in saved)) saved[register] = byte('iram', found.slot - 2 - pushes);
            pushes++;
        }
        frames.push({function: found.caller.function, callAt: found.callAt, returnTo: found.returnTo,
            slot: found.slot, elided: found.elided, saved});
        callee = found.caller;
        slot = found.slot - 2 - pushes;
    }
    return frames;
}

/**
 * The locals of the function that holds `pc`, decoded at this stop.
 * `regs` is the target's register view (`r`: R0-R7 of the active bank);
 * `readMem(space, addr, size)` reads the same paused machine. For a caller
 * frame (`caller: true`) its registers now belong to the functions it
 * called: a register local is read only from the bytes the caller saved on
 * the stack before the call (`saved`, from walkSdccFrames).
 */
export function readSdccLocals (table, {pc, regs, readMem, caller = false, saved = {}, bp = null}) {
    const fn = functionAt(table, pc);
    if (!fn) return null;
    const variables = fn.locals.map(local => {
        const base = {name: local.name, home: local.home};
        if (local.home === 'memory') {
            const bytes = Array.from(readMem(local.space, local.addr, local.size) || []);
            return {...base, value: decodeBytes(bytes, local.type),
                where: `${local.space} 0x${local.addr.toString(16).toUpperCase()}`};
        }
        if (local.home === 'registers' && caller) {
            const where = local.registers.map(n => `R${n}`).join(':');
            return local.registers.every(n => n in saved)
                ? {...base, value: decodeBytes(local.registers.map(n => saved[n]), local.type), where, saved: true}
                : {...base, value: null, where};
        }
        if (local.home === 'registers' && Array.isArray(regs?.r)) {
            return {...base, value: decodeBytes(local.registers.map(n => regs.r[n]), local.type),
                where: local.registers.map(n => `R${n}`).join(':')};
        }
        if (local.home === 'stack' && Number.isInteger(bp) && Number.isInteger(local.offset) && local.size >= 1 &&
            local.size <= 4) {
            const address = (bp + local.offset) & 0xff;
            return {...base, value: decodeBytes(Array.from(readMem('iram', address, local.size) || []), local.type),
                where: `stack _bp${local.offset >= 0 ? '+' : ''}${local.offset} (iram 0x${address.toString(16).toUpperCase()})`};
        }
        return {...base, value: null, where: local.home === 'stack' ? 'stack' : null};
    });
    return {function: fn.function, variables};
}

/**
 * Group listing rows into stopping sites: a contiguous run of code that SDCC
 * attributed to one source line, begun by that line's comment. One line can
 * own several sites (a `for` header's initialisation and its increment/test);
 * each site start is a location where execution is "about to run" that line.
 */
export function sitesFromRows (rows) {
    const sites = [];
    let current = null;
    for (const row of rows) {
        const sameRun = current && current.path === row.path && current.line === row.line &&
            row.addr === current.end;
        if (sameRun) {
            current.end = row.addr + row.size;
            if (current.bytes && row.bytes) current.bytes.push(...row.bytes);
            else current.bytes = null;
            continue;
        }
        current = {start: row.addr, end: row.addr + row.size, path: row.path, file: row.file, line: row.line,
            bytes: Array.isArray(row.bytes) ? [...row.bytes] : null};
        sites.push(current);
    }
    return sites;
}

/**
 * The same debug facts with every site moved by `delta`: a map built at a
 * program's own offsets, bound where the loader put it (a DOS .COM at its
 * segment's linear base). The image identity is unchanged.
 */
export function relocateSourceDebugInfo (info, delta) {
    if (!delta) return info;
    const authored = new Set(info.sites.filter(site => site.origin === 'authored').map(site => site.path ?? ''));
    return createSourceDebugInfo({source: info.source, image: info.image, space: info.space,
        architecture: info.architecture, producer: info.producer, isAuthored: path => authored.has(path ?? ''),
        sites: info.sites.map(site => ({start: site.start + delta, end: site.end + delta, line: site.line,
            column: site.column, path: site.path, entry: site.entry, ...(site.bytes && {bytes: [...site.bytes]})}))});
}

/**
 * Normalize one route's debug facts.
 *
 * @param {object} spec
 * @param {{id:string, digest:string, path?:string}} spec.source authored source identity
 * @param {{digest:string, format?:string}} spec.image the image this map describes
 * @param {Array<{start:number,end:number,line:number,path?:string,column?:number}>} spec.sites
 * @param {string} [spec.space] executable address space, e.g. 'code'
 * @param {string} [spec.architecture] e.g. 'mcs51'
 * @param {(path:string) => boolean} [spec.isAuthored] which paths are the editor's file
 */
export function createSourceDebugInfo ({source, image, sites, space = 'code', architecture = null,
    producer = null, isAuthored = () => true, adjustLimit = 16}) {
    if (!source || typeof source.id !== 'string' || typeof source.digest !== 'string') {
        throw new TypeError('debug information needs the exact source identity it describes');
    }
    if (!image || typeof image.digest !== 'string') {
        throw new TypeError('debug information needs the identity of the image it describes');
    }
    const normalized = [];
    for (const site of sites || []) {
        if (!Number.isSafeInteger(site.start) || !Number.isSafeInteger(site.end) || site.end <= site.start ||
            !Number.isSafeInteger(site.line) || site.line < 1) continue;
        // The bytes the producer emitted for this site, when it knows them,
        // so an owner can refuse a location whose live memory has changed.
        const bytes = Array.isArray(site.bytes) && site.bytes.length === site.end - site.start &&
            site.bytes.every(value => Number.isInteger(value) && value >= 0 && value <= 0xff)
            ? Object.freeze([...site.bytes]) : null;
        // `entry: false`: code of the line that a breakpoint or a statement
        // step does not stop at (a hoisted prefix, an out-of-line block).
        normalized.push({start: site.start, end: site.end, line: site.line, bytes, entry: site.entry !== false,
            column: Number.isSafeInteger(site.column) ? site.column : null,
            path: site.path || source.path || null,
            origin: isAuthored(site.path || source.path || '') ? 'authored' : 'other'});
    }
    normalized.sort((left, right) => left.start - right.start || left.end - right.end);
    // Overlapping ranges would make locate() ambiguous; keep the first claim.
    const ordered = [];
    for (const site of normalized) {
        const previous = ordered[ordered.length - 1];
        if (previous && site.start < previous.end) continue;
        ordered.push(site);
    }
    const frozenSites = freezeAll(ordered);
    const authored = frozenSites.filter(site => site.origin === 'authored');
    const byLine = new Map();
    for (const site of authored) {
        if (!site.entry) continue;
        if (!byLine.has(site.line)) byLine.set(site.line, []);
        byLine.get(site.line).push(site);
    }
    const lines = Object.freeze([...byLine.keys()].sort((a, b) => a - b));
    const starts = new Set(frozenSites.filter(site => site.entry).map(site => site.start));

    const siteAt = address => {
        let low = 0;
        let high = frozenSites.length - 1;
        while (low <= high) {
            const middle = (low + high) >> 1;
            const site = frozenSites[middle];
            if (address < site.start) high = middle - 1;
            else if (address >= site.end) low = middle + 1;
            else return site;
        }
        return null;
    };

    return Object.freeze({
        schema: DEBUG_INFO_SCHEMA,
        source: Object.freeze({id: source.id, digest: source.digest, path: source.path || null}),
        image: Object.freeze({digest: image.digest, format: image.format || null}),
        space, architecture, producer,
        sites: frozenSites,
        /** Authored lines that own at least one stopping site, ascending. */
        lines,
        siteAt,
        isSiteStart: address => starts.has(address),
        /** Machine -> source. `exact` means "about to execute this line". */
        locate (address) {
            const site = siteAt(address);
            if (!site) return null;
            return Object.freeze({line: site.line, column: site.column, path: site.path, origin: site.origin,
                exact: address === site.start && site.entry, site});
        },
        /**
         * Source -> machine, for a breakpoint or run-to-cursor request.
         * A line without code binds to the next line with code (`adjusted`),
         * like a native debugger; past adjustLimit lines it stays `unbound`.
         */
        resolveLine (line) {
            if (!Number.isSafeInteger(line) || line < 1) return Object.freeze({requested: line, status: 'invalid', line: null, sites: []});
            if (byLine.has(line)) {
                return Object.freeze({requested: line, status: 'bound', line, sites: byLine.get(line)});
            }
            const next = lines.find(candidate => candidate > line && candidate - line <= adjustLimit);
            if (next !== undefined) {
                return Object.freeze({requested: line, status: 'adjusted', line: next, sites: byLine.get(next)});
            }
            return Object.freeze({requested: line, status: 'unbound', line: null, sites: []});
        },
        /** The editor may show this map's locations only for the exact source. */
        describes (candidate) {
            return Boolean(candidate && candidate.id === source.id && candidate.digest === source.digest);
        }
    });
}

/**
 * Build debug information for authored C compiled by SDCC from the relocated
 * listing that came back WITH the image. The compiler writes the editor text
 * verbatim to one file (`/work/main.c` locally), so that file's lines are the
 * editor's lines; anything else (headers, runtime) is `other`.
 */
export function sdccSourceDebugInfo (listing, {source, imageText, authoredFile = 'main.c', statementStride = 0}) {
    const asm = listing && typeof listing.asm === 'string' ? listing.asm : '';
    if (!asm) throw new Error('the compiler returned no relocated listing for this image');
    // A lowering that numbers further statements of one line as
    // `line + k * stride` keeps them separate sites; decode after grouping.
    const sites = sitesFromRows(sdccListingRows(asm)).map(site => statementStride > 0 && site.line > statementStride
        ? {...site, line: site.line % statementStride, statement: Math.floor(site.line / statementStride)} : site);
    const authoredName = String(authoredFile).split(/[\\/]/).pop();
    const info = createSourceDebugInfo({
        source: {...source, path: authoredName},
        image: {digest: sourceDigest(imageText || ''), format: 'ihx'},
        sites,
        space: 'code', architecture: 'mcs51', producer: 'sdcc-rst',
        isAuthored: path => String(path).split(/[\\/]/).pop() === authoredName
    });
    if (!info.lines.length) throw new Error('the listing maps no machine code to the authored source');
    return info;
}

/**
 * Debug information from line sites a firmware compiler returned beside its
 * Intel HEX (for example the Calliope BASIC service, read from GCC's DWARF
 * line table). Every site belongs to the authored file.
 */
export function firmwareLineDebugInfo (sites, {source, imageText, authoredFile = 'editor.bas',
    architecture = 'thumb', producer = 'gcc-dwarf', imageFormat = 'ihex'}) {
    const authoredName = String(authoredFile).split(/[\\/]/).pop();
    const info = createSourceDebugInfo({
        source: {...source, path: authoredName},
        image: {digest: sourceDigest(imageText || ''), format: imageFormat},
        sites: (sites || []).map(site => ({...site, path: authoredName})),
        space: 'code', architecture, producer
    });
    if (!info.lines.length) throw new Error('the compiler mapped no machine code to the authored source');
    return info;
}

/**
 * What Inspect shows for authored C: the stopped function's locals and its
 * verified callers, innermost first, each with the line of its call (from
 * `info`, the loaded image's map) and the locals it keeps in memory. SDCC's
 * non-reentrant functions keep memory locals at one fixed address, so an
 * outer activation of a function that is also active deeper would show the
 * deeper one's values; those are marked `shared` instead.
 */
export function readSdccCallStack (table, {pc, regs, readMem, info = null}) {
    const byte = address => (readMem('iram', address & 0xff, 1) || [])[0] ?? 0;
    const here = functionAt(table, pc);
    // _bp is the current frame's only inside a reentrant function's body,
    // between its prologue's `mov _bp,a` and its epilogue's `mov sp,_bp`.
    const bpFor = (fn, address, value) => fn?.frame && address >= fn.frame.from && address < fn.frame.to ? value : null;
    // _bp holds the innermost reentrant activation's frame; functions that
    // are not reentrant leave it alone.
    const bpAddress = (table || []).find(fn => fn.frame)?.frame.bp;
    let bp = Number.isInteger(bpAddress) ? byte(bpAddress) : null;
    const current = readSdccLocals(table, {pc, regs, readMem, bp: bpFor(here, pc, bp)});
    if (!current) return null;
    const deeper = new Set([current.function]);
    let callee = here;
    const frames = walkSdccFrames(table, {pc, sp: regs.sp, readMem}).map(frame => {
        const at = info?.locate(frame.callAt);
        const shared = deeper.has(frame.function);
        deeper.add(frame.function);
        // A reentrant callee pushed its caller's _bp right above the return
        // address; any other callee left _bp as the caller had it.
        if (callee?.frame && bp !== null) bp = byte(frame.slot + 1);
        const fn = functionAt(table, frame.callAt);
        callee = fn;
        const variables = readSdccLocals(table, {pc: frame.callAt, regs, readMem, caller: true, saved: frame.saved,
            bp: bpFor(fn, frame.callAt, bp)})
            .variables
            .map(local => shared && local.home === 'memory' ? {...local, home: 'shared', value: null} : local);
        return {function: frame.function, line: at && at.origin === 'authored' ? at.line : null,
            elided: frame.elided, variables};
    });
    return {...current, frames};
}
