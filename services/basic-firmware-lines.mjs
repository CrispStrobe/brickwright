// SPDX-License-Identifier: BSD-3-Clause
// BASIC line sites from a GCC firmware's DWARF line table.
//
// The generated C carries `#line <basic line> "<basicFile>"` before every C
// line that belongs to a BASIC statement (basic-source-lines.js), so GCC's
// `-g` line table attributes each machine address to the line the user wrote.
// `-g` adds only debug sections: the flashed image is unchanged.
//
// Input is `objdump --dwarf=decodedline` text. Each row starts an address
// range that ends where the next row of the same sequence starts; a row
// whose line is `-` ends the sequence. At -Os GCC inlines runtime helpers,
// so a statement's code is interleaved with rows of program.c: only the
// ranges whose row names the BASIC file become sites. Sequences of sections
// that --gc-sections dropped stay in the table near address 0, so a range
// outside the image's segments is discarded.
//
// One statement is then several ranges with inlined helper code between
// them. A breakpoint on each would stop several times per execution, and a
// statement step would stop inside the statement, so consecutive ranges of
// the same line within one sequence (one function under -ffunction-sections)
// with no other BASIC line between them become one site, gap included.

const ROW = /^(\S+)\s+(\d+|-)\s+0x([0-9a-f]+)(?:\s|$)/i;

/**
 * @param {string} text objdump --dwarf=decodedline output
 * @param {{file?: string, segments?: Array<{addr:number, data:{length:number}}>}} options
 * @returns {Array<{start:number, end:number, line:number}>} sorted, merged sites
 */
export function basicSitesFromDecodedLines (text, {file = 'editor.bas', segments = null} = {}) {
    const inImage = (start, end) => !segments || segments.some(({addr, data}) =>
        start >= addr && end <= addr + data.length);
    const ranges = [];
    let previous = null;
    let sequence = 0;
    for (const raw of String(text).split('\n')) {
        const match = raw.match(ROW);
        if (!match) continue;
        const [, name, lineText, addressText] = match;
        const address = Number.parseInt(addressText, 16);
        if (previous && address > previous.address && previous.name === file) {
            if (inImage(previous.address, address)) {
                ranges.push({start: previous.address, end: address, line: previous.line, sequence});
            }
        }
        if (lineText === '-') sequence++;
        previous = lineText === '-' ? null : {name, line: Number(lineText), address};
    }
    ranges.sort((a, b) => a.start - b.start || a.end - b.end);
    const sites = [];
    for (const range of ranges) {
        const last = sites[sites.length - 1];
        if (last && last.line === range.line && (range.start <= last.end || range.sequence === last.sequence)) {
            last.end = Math.max(last.end, range.end);
        } else if (!last || range.start >= last.end) {
            sites.push({...range});
        }
    }
    return sites.map(({start, end, line}) => ({start, end, line}));
}
