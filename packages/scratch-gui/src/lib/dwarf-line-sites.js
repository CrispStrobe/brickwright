// SPDX-License-Identifier: BSD-3-Clause
// Source line sites from a GCC image's DWARF line table, as
// `objdump --dwarf=decodedline` prints it. Shared by the compile services
// (services/basic-firmware-lines.mjs) and by Code, which parses the table a
// RISC-V C service returns (bw-debug/riscv-compile.js).
//
// For BASIC, the generated C carries `#line <basic line> "<basicFile>"` before
// every C line of a statement (basic-source-lines.js), so the table names the
// BASIC file; for C, it names the C file. `-g` adds only debug sections: the
// loaded image is unchanged.
//
// Each row starts an address range that ends where the next row of the same
// sequence starts. Two spellings of a sequence's end are read:
//   - binutils 2.33 and later: a row whose line is `-`;
//   - binutils 2.32 (stc-compiler's RISC-V bundle): a row with the last line,
//     followed by a blank line and then directly by the next sequence's row.
//     There, a blank line followed by a `<file>:[++]` header is only a change
//     of file inside the same sequence.
// A `CU:` header starts a new unit. Only ranges whose row names `file` become
// sites. At -Os GCC interleaves inlined helpers with a statement, so the rows
// of a statement alternate with rows of other files. Sequences of sections
// that --gc-sections dropped stay in the table near address 0: a range outside
// the image's segments is discarded.
//
// One statement is then several ranges with other code between them. A
// breakpoint on each would stop several times per execution, and a statement
// step would stop inside the statement, so consecutive ranges of the same line
// within one sequence (one function under -ffunction-sections) with no other
// line of `file` between them become one site, gap included.
//
// Where a statement is ENTERED is a separate fact. GCC hoists a statement's
// loop-invariant first instructions out of a loop and moves rare paths out of
// line, so the lowest address of a line is not where each execution of it
// begins. The table's `Stmt` column marks the rows a debugger may stop at
// (is_stmt); an is_stmt row of `file` whose previous row of `file` in the same
// sequence had another line is an entry; when it covers no bytes (the next
// row has the same address), the entry is the line's next range. A site is
// split where an entry falls
// inside it, and a site that starts at no entry is marked `entry: false`: it
// still locates the PC, but a breakpoint or a statement step does not stop
// there. A table without is_stmt marks for a line keeps every site of that
// line as an entry.

const ROW = /^(\S+)\s+(\d+|-)\s+0x([0-9a-f]+)(?:\s|$)/i;
const FILE_SWITCH = /^\S.*:\[\+\+\]\s*$/;

/**
 * @param {string} text objdump --dwarf=decodedline output
 * @param {{file?: string, segments?: Array<{addr:number, data:{length:number}}>}} options
 * @returns {Array<{start:number, end:number, line:number}>} sorted, merged sites
 */
export function lineSitesFromDecodedLines (text, {file = 'editor.bas', segments = null} = {}) {
    const inImage = (start, end) => !segments || segments.some(({addr, data}) =>
        start >= addr && end <= addr + data.length);
    const ranges = [];
    const entries = new Set();
    const linesWithMarks = new Set();
    let pendingEntry = null; // the line whose entry row has not yet covered a byte
    let previous = null;
    let previousLineOfFile = null;
    let sequence = 0;
    let blank = false;
    for (const raw of String(text).split('\n')) {
        if (!raw.trim()) { blank = true; continue; }
        if (raw.startsWith('CU:')) {
            previous = null; previousLineOfFile = null; pendingEntry = null; sequence++; blank = false; continue;
        }
        if (FILE_SWITCH.test(raw)) { blank = false; continue; }
        const match = raw.match(ROW);
        if (!match) { blank = false; continue; }
        const [, name, lineText, addressText] = match;
        const address = Number.parseInt(addressText, 16);
        if (blank && previous) {
            // binutils 2.32: the row before the blank line was the sequence's end.
            previous = null;
            previousLineOfFile = null;
            pendingEntry = null;
            sequence++;
        }
        blank = false;
        if (previous && address > previous.address && previous.name === file) {
            if (pendingEntry === previous.line) {
                entries.add(`${previous.line}@${previous.address}`);
                pendingEntry = null;
            }
            if (inImage(previous.address, address)) {
                ranges.push({start: previous.address, end: address, line: previous.line, sequence});
            }
        }
        if (name === file && lineText !== '-') {
            const line = Number(lineText);
            if (line !== previousLineOfFile && pendingEntry !== line) pendingEntry = null;
            if (/\sx\s*$/.test(raw)) {
                linesWithMarks.add(line);
                if (line !== previousLineOfFile) pendingEntry = line;
            }
            previousLineOfFile = line;
        }
        if (lineText === '-') { sequence++; previousLineOfFile = null; pendingEntry = null; }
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
    const isEntry = (line, address) => !linesWithMarks.has(line) || entries.has(`${line}@${address}`);
    const out = [];
    for (const {start, end, line} of sites) {
        // Split at every entry inside the site; each piece starts at an entry or is not one.
        const cuts = [start];
        for (const key of entries) {
            const [entryLine, at] = key.split('@').map(Number);
            if (entryLine === line && at > start && at < end) cuts.push(at);
        }
        cuts.sort((a, b) => a - b);
        cuts.forEach((at, index) => {
            const piece = {start: at, end: index + 1 < cuts.length ? cuts[index + 1] : end, line};
            out.push(isEntry(line, at) ? piece : {...piece, entry: false});
        });
    }
    return out;
}
