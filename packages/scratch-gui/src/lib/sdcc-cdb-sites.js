// SPDX-License-Identifier: BSD-3-Clause
// Source line sites from SDCC's debug records (`sdcc --debug` writes them to
// <stem>.cdb). stc-compiler's z80 target returns the rows that matter with the
// image when asked for `lines` (CrispStrobe/stc-compiler#34):
//
//   L:C$<file>$<line>$<level>_<block>$<blocklevel>:<hex address>
//       the code of a C line starts at the address (sdcc honours #line, so
//       CrispBASIC's lowered C names editor.bas and the BASIC line);
//   L:G$<function>$...:<hex>   a function's entry;
//   L:XG$<function>$...:<hex>  its exit (the address of its last instruction).
//
// A line row's range ends where the next line row of any file starts, and at
// the latest after its function's exit instruction. Several rows of the file
// at one address (a function's header line and its first statement, written
// in either order) are one position, and the highest line is the statement
// that runs there. Consecutive ranges of the
// same line merge. Every row SDCC writes starts a statement, so every site is
// an entry.

const LINE_ROW = /^L:C\$(.+)\$(\d+)\$[^:]*:([0-9a-f]+)$/i;
const FUNCTION_ROW = /^L:(X?)G\$([^$]+)\$[^:]*:([0-9a-f]+)$/i;

/** The function entry and exit addresses SDCC recorded, by name. */
export function sdccCdbFunctions (text) {
    const functions = new Map();
    for (const row of String(text).split(/\r?\n/)) {
        const match = FUNCTION_ROW.exec(row.trim());
        if (!match) continue;
        const entry = functions.get(match[2]) || {name: match[2], start: null, exit: null};
        entry[match[1] ? 'exit' : 'start'] = parseInt(match[3], 16);
        functions.set(match[2], entry);
    }
    return [...functions.values()].filter(fn => fn.start !== null && fn.exit !== null && fn.exit >= fn.start);
}

/**
 * @param {string} text the .cdb rows
 * @param {{file?: string, imageStart?: number, imageEnd?: number, exitLength?: number}} options
 *   file: the authored file the rows must name (main.c, or editor.bas for
 *   BASIC); imageStart/imageEnd: the loaded code's bounds; exitLength: bytes
 *   of the instruction at a function's exit address (RET is one byte).
 * @returns {Array<{start:number, end:number, line:number, entry:boolean}>}
 */
export function lineSitesFromSdccCdb (text, {file = 'main.c', imageStart = 0, imageEnd = 0x10000, exitLength = 1} = {}) {
    const functions = sdccCdbFunctions(text);
    const byAddress = new Map();
    for (const row of String(text).split(/\r?\n/)) {
        const match = LINE_ROW.exec(row.trim());
        if (!match) continue;
        const address = parseInt(match[3], 16);
        if (address < imageStart || address >= imageEnd) continue;
        const rows = byAddress.get(address) || [];
        rows.push({file: match[1].split(/[\\/]/).pop(), line: Number(match[2])});
        byAddress.set(address, rows);
    }
    const starts = [...byAddress.keys()].sort((a, b) => a - b);
    const functionAt = address => functions.find(fn => address >= fn.start && address <= fn.exit);
    const sites = [];
    starts.forEach((start, index) => {
        const lines = byAddress.get(start).filter(row => row.file === file).map(row => row.line);
        const fn = functionAt(start);
        const limit = fn ? fn.exit + exitLength : imageEnd;
        const next = starts[index + 1];
        const end = Math.min(next === undefined ? limit : next, limit);
        if (!lines.length || end <= start) return;
        const line = Math.max(...lines);
        const last = sites[sites.length - 1];
        if (last && last.line === line && last.end === start) last.end = end;
        else sites.push({start, end, line, entry: true});
    });
    return sites;
}
