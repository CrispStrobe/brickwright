// SPDX-License-Identifier: BSD-3-Clause
// Source line sites from cc65's debug file (`cc65 -g`, `ca65 -g`,
// `ld65 --dbgfile`). The rows that matter:
//
//   seg   id=N,name="CODE",start=0x8000,size=...
//   span  id=N,seg=S,start=OFFSET,size=BYTES
//   file  id=N,name="main.c",...
//   line  id=N,file=F,line=L,type=1,span=A+B     (type=1: a C source line)
//   scope id=N,name="_main",...,type=scope,size=...,span=...
//
// A span's address is its segment's start plus its offset. A C line owns the
// bytes of its spans; where spans of two lines overlap, the shorter (the more
// specific statement) wins. Consecutive ranges of one line merge. cc65 starts
// every line record at a statement, so every site is an entry.

const ROW = /^(\w+)\t(.*)$/;

function fields (text) {
    const out = {};
    for (const part of text.match(/(\w+)=("(?:[^"\\]|\\.)*"|[^,]*)/g) || []) {
        const at = part.indexOf('=');
        const value = part.slice(at + 1);
        out[part.slice(0, at)] = value.startsWith('"') ? value.slice(1, -1) : value;
    }
    return out;
}

const number = value => (/^0x/i.test(value) ? parseInt(value, 16) : Number(value));

/** The parsed records of a cc65 debug file, by kind and id. */
export function parseCc65Dbg (text) {
    const records = {seg: new Map(), span: new Map(), file: new Map(), line: [], scope: []};
    for (const row of String(text).split(/\r?\n/)) {
        const match = ROW.exec(row);
        if (!match) continue;
        const kind = match[1];
        const record = fields(match[2]);
        if (kind === 'line' || kind === 'scope') records[kind].push(record);
        else if (records[kind] instanceof Map) records[kind].set(record.id, record);
    }
    return records;
}

/**
 * @param {string} text the .dbg file
 * @param {{file?: string, imageStart?: number, imageEnd?: number}} options
 *   file: the authored file (main.c, or the file C's #line names);
 *   imageStart/imageEnd: the loaded image's address bounds.
 * @returns {Array<{start:number, end:number, line:number, entry:boolean}>}
 */
export function lineSitesFromCc65Dbg (text, {file = 'main.c', imageStart = 0, imageEnd = 0x10000} = {}) {
    const {seg, span, file: files, line} = parseCc65Dbg(text);
    const fileIds = new Set([...files.values()]
        .filter(entry => entry.name.split(/[\\/]/).pop() === file).map(entry => entry.id));
    const ranges = [];
    for (const row of line) {
        if (row.type !== '1' || !fileIds.has(row.file) || !row.span) continue;
        for (const id of row.span.split('+')) {
            const part = span.get(id);
            const base = part && seg.get(part.seg);
            if (!base) continue;
            const start = number(base.start) + number(part.start);
            const end = start + number(part.size);
            if (end <= start || start < imageStart || end > imageEnd) continue;
            ranges.push({start, end, line: number(row.line)});
        }
    }
    // Each byte belongs to the narrowest range covering it.
    ranges.sort((a, b) => (a.end - a.start) - (b.end - b.start) || a.start - b.start);
    const owner = new Map();
    for (const range of ranges) {
        for (let address = range.start; address < range.end; address++) {
            if (!owner.has(address)) owner.set(address, range.line);
        }
    }
    const sites = [];
    for (const address of [...owner.keys()].sort((a, b) => a - b)) {
        const lineNo = owner.get(address);
        const last = sites[sites.length - 1];
        if (last && last.line === lineNo && last.end === address) last.end = address + 1;
        else sites.push({start: address, end: address + 1, line: lineNo, entry: true});
    }
    return sites;
}
