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
 * `.ds <bytes>`. Locals that SDCC keeps in registers have no address and are
 * not listed; runtime symbols (a second leading underscore) are skipped.
 *
 * @returns {{name:string, space:'iram'|'xram', addr:number, size:number}[]}
 */
export function sdccDataSymbols (text) {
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
            pending = label[2].startsWith('_') ? null : {name: label[2], space, addr: parseInt(label[1], 16)};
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
        normalized.push({start: site.start, end: site.end, line: site.line, bytes,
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
        if (!byLine.has(site.line)) byLine.set(site.line, []);
        byLine.get(site.line).push(site);
    }
    const lines = Object.freeze([...byLine.keys()].sort((a, b) => a - b));
    const starts = new Set(frozenSites.map(site => site.start));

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
                exact: address === site.start, site});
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
