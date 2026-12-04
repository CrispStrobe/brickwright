/**
 * CP/M-80 BDOS service layer for a bare Z80 machine — the Z80/CP/M twin of
 * `bw-board/src/i8086-dos.js`.
 *
 * WHY THIS EXISTS. bw-board's Z80 machine is HARDWARE: 64K of RAM and (on the
 * CP/M preset) a serial ACIA, and nothing that answers a `CALL 5`. A real
 * CP/M `.COM` calls the BDOS through address 0x0005 for every character it
 * prints and every file it touches; with no BDOS behind that vector it loads,
 * jumps to 0x0100, and immediately executes open bus. This module is the BDOS
 * — a service layer emulated behind a trap, exactly as i8086-dos.js emulates
 * INT 21h behind a trap page — so a Z80 CP/M program runs with no CP/M image
 * on disk and no pin bump: it wraps the pinned bw-board Z80 machine.
 *
 * THE TRAP, mirrored from i8086-dos.js. Page zero is laid out the way CP/M
 * lays it out: 0x0000 = `JP` warm-boot (here a HALT the layer also reads as
 * "terminate"), 0x0005 = `JP BDOS`, and 0x0006/7 hold the BDOS entry address
 * so a program that peeks there to size the TPA sees a plausible top of
 * memory. BDOS itself sits at {@link BDOS} and holds one instruction: `JR $`
 * (0x18 0xFE), the Z80 twin of the 8086 layer's `jmp $`. When the CPU lands
 * on BDOS, `service()` reads the function number from C, does the work, writes
 * the result into A/HL, and emulates the `RET` back to the caller — BEFORE the
 * hardware machine ever executes the `JR $`. If `service()` declines (a
 * blocking read with nothing to read), the `JR $` runs instead and the CPU
 * spins in place, burning cycles so time still passes and the next step asks
 * again. That decline-to-spin is the same trick i8086-dos.js uses, and it is
 * why servicing before the step is always safe.
 *
 * WHAT IT ANSWERS. The console group a CP/M program needs for output (1/2/6/9
 * console I/O, 10 buffered read, 11 status, 12 version) and the sequential
 * FCB file group against a `Map<name, Uint8Array>` disk (13 reset, 15 open,
 * 16 close, 17/18 search, 19 delete, 20 read, 21 write, 22 make, 23 rename,
 * 26 set-DMA, 32 user code, plus 33/34/40 random). The supplied Map is user 0
 * on drive A. Mount inputs and read back outputs there as with the `files` Map
 * in i8086-dos.js. Other user areas stay local to this bench.
 *
 * @module
 */

/** BDOS entry / trap address. Also the value written at 0x0006-7, so a program
 *  that reads it as "first byte the transient program may NOT use" sees the top
 *  of the TPA. Matches bw-board z80-adapter.js's interactive CP/M console. */
export const BDOS = 0xfe00;
/** Where a `.COM` loads: the CP/M Transient Program Area base. */
export const TPA = 0x0100;
/** Default DMA (disk transfer) address CP/M sets at cold start. */
export const DEFAULT_DMA = 0x0080;
const IOBYTE = 0x0003;                // page-zero byte exposed by BDOS 7/8
const MAX_COM_BYTES = BDOS - TPA - 2;  // leave the initial return address on the stack
const MAX_FILE_RECORDS = 0x10000; // CP/M 2.2 addresses up to 8 MiB in 128-byte records
/**
 * A human name — a machine title, an upload's filename — as a CP/M 8.3 key.
 *
 * CP/M has ONE dot, at most 8 characters before it and 3 after, uppercase, and
 * nothing outside [A-Z0-9]. The naive sanitiser (strip the illegal characters,
 * then append `.COM` if what is left has no extension) is wrong for any name
 * carrying a dot of its own: "CP/M 2.2 live" survives as `CPM2.2LIVE`, whose
 * tail `.2LIVE` is not an extension, so `.COM` is appended to the first eight
 * characters — `CPM2.2LI.COM`, TWO dots, which the boot rejects by name and the
 * machine never starts. That is a title a person would plausibly type.
 *
 * So split on the LAST dot first, then sanitise each half on its own: the base
 * can no longer smuggle a dot into the result, and the extension is whatever
 * followed the final dot, capped at three.
 *
 * @param {string} name any human name (may be empty)
 * @param {string} [defaultExt='COM'] the extension when the name carries none
 * @returns {string} a valid uppercase 8.3 CP/M filename, always
 */
export function cpmFileName (name, defaultExt = 'COM') {
    const clean = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    const raw = String(name == null ? '' : name);
    const dot = raw.lastIndexOf('.');
    // A leading dot is not an extension separator ('.PROFILE' has no base), a
    // trailing one leaves nothing after it, and a tail longer than three
    // characters is not an extension at all — it is part of the name, which is
    // what "2 live" in "CP/M 2.2 live" is. Reading it as one would turn a
    // sentence into `CPM2.2LI`: legal, but not what anyone typed.
    const tail = dot > 0 && dot < raw.length - 1 ? raw.slice(dot + 1) : null;
    const hasExt = tail !== null && tail.length <= 3 && clean(tail).length > 0;
    const base = (clean(hasExt ? raw.slice(0, dot) : raw) || 'PROG').slice(0, 8);
    const ext = (clean(hasExt ? tail : defaultExt) || 'COM').slice(0, 3);
    return `${base}.${ext}`;
}

// Allow room for the leading space and the final CR in the 128-byte tail area.
export function normalizeComArguments (value = '') {
    if (typeof value !== 'string' || /[^\x20-\x7e]/.test(value)) {
        throw new Error('COM program arguments must use printable ASCII.');
    }
    const args = value.trim();
    if (args.length > 125) throw new Error('COM program arguments must fit 125 characters.');
    return args;
}

function fcbField (text, width) {
    const star = text.indexOf('*');
    return star < 0 ? text.slice(0, width).padEnd(width) : text.slice(0, Math.min(star, width)).padEnd(width, '?');
}

function writeDefaultFcb (memory, address, word = '') {
    const [, drive, name = '', extension = ''] = /^(?:([A-P]):)?([^.:/"\\]*)(?:\.([^.:/"\\]*))?$/.exec(word) ?? [];
    memory[address] = drive ? drive.charCodeAt(0) - 0x40 : 0;
    memory.set(new TextEncoder().encode(fcbField(name, 8) + fcbField(extension, 3)), address + 1);
}

function writeCommandTail (memory, args) {
    const upper = args.toUpperCase();
    const [first, second] = upper.split(/[ ,;=<>\[\]]+/).filter(Boolean);
    writeDefaultFcb(memory, 0x005c, first);
    writeDefaultFcb(memory, 0x006c, second);

    const tail = upper ? ` ${upper}` : '';
    memory[DEFAULT_DMA] = tail.length;
    memory.set(new TextEncoder().encode(tail + '\r'), DEFAULT_DMA + 1);
}

/** The trap stub placed at BDOS: `JR $` — the Z80 twin of 8086 `jmp $`. */
const JR_SELF = [0x18, 0xfe];
/** How much captured console output is retained (see i8086-dos.js for why a cap). */
const MAX_STDOUT = 1 << 20;

/**
 * @param {object} machine a bw-board Z80Machine (flat `mem`, `cpu`, `step()`)
 * @param {{files?: Map<string,Uint8Array>, keys?: number[],
 *          onChar?: (ch: string) => void, blockOnKey?: boolean}} [io]
 * @returns {object} the serviceable CP/M layer
 */
export function createCpm80(machine, io = {}) {
    const cpu = machine.cpu;
    const mem = machine.mem;                 // Z80Machine keeps a flat Uint8Array(65536)
    if (!mem || mem.length < 0x10000) {
        throw new Error('createCpm80 needs a Z80 machine with a flat 64K memory (machine.mem)');
    }
    const onChar = io.onChar || null;
    const blockOnKey = io.blockOnKey === true;
    /** Pending keystrokes as ASCII bytes; funcs 1/6/10 drink here. */
    const keys = io.keys ? [...io.keys] : [];
    /** The host mount is user 0. Other user areas belong to this bench. */
    const userZeroFiles = io.files || new Map();
    const userDisks = new Map([[0, userZeroFiles]]);
    let currentUser = 0;

    let terminated = false;
    let exitCode = 0;
    let dma = DEFAULT_DMA;
    let directorySearch = null;
    let stdout = '';
    let stdoutChars = 0;
    let keyRequests = 0;
    let consoleColumn = 0;
    let lineCount = 0;
    let lineStartColumn = null;
    const unsupported = new Map();           // "fn" -> count

    const rd8 = (a) => mem[a & 0xffff];
    const wr8 = (a, v) => { mem[a & 0xffff] = v & 0xff; };
    const rd16 = (a) => rd8(a) | (rd8(a + 1) << 8);

    const toTabStop = () => 8 - (consoleColumn % 8);
    const emit = (byte) => {
        const b = byte & 0xff;
        // The BDOS column counter is a byte and resets on line feed.
        if (b === 10) consoleColumn = 0;
        else if (b === 8) consoleColumn = Math.max(0, consoleColumn - 1);
        else if (b === 9) consoleColumn = (consoleColumn + toTabStop()) & 0xff;
        else if (b >= 0x20 && b !== 0x7f) consoleColumn = (consoleColumn + 1) & 0xff;
        const ch = String.fromCharCode(b);
        stdoutChars++;
        if (stdout.length < MAX_STDOUT) stdout += ch;
        if (onChar) onChar(ch);
    };
    const emitConsole = (byte) => {
        if (byte !== 9) { emit(byte); return; }
        const spaces = toTabStop();
        for (let i = 0; i < spaces; i++) emit(0x20);
    };
    const consoleNewline = () => { emit(13); emit(10); };
    // Return a byte in A and L, and clear the high byte of the BDOS result in B and H.
    const setA = value => {
        cpu.hl = value & 0xff;
        cpu.a = cpu.l;
        cpu.b = 0;
    };
    const note = (fn) => unsupported.set(String(fn), (unsupported.get(String(fn)) || 0) + 1);
    const warmBoot = () => { terminated = true; exitCode = 0; };
    const eraseInput = (count) => {
        lineCount -= count;
        for (let i = 0; i < count; i++) {
            emit(0x08); emit(0x20); emit(0x08);
        }
    };

    /** Read the 8.3 filename out of an FCB at `p` into an uppercase "NAME.EXT" key. */
    const fcbName = (p) => {
        let name = '';
        for (let i = 1; i <= 8; i++) {
            const c = mem[(p + i) & 0xffff] & 0x7f;
            if (c !== 0x20 && c !== 0) name += String.fromCharCode(c);
        }
        let ext = '';
        for (let i = 9; i <= 11; i++) {
            const c = mem[(p + i) & 0xffff] & 0x7f;
            if (c !== 0x20 && c !== 0) ext += String.fromCharCode(c);
        }
        return (ext ? `${name}.${ext}` : name).toUpperCase();
    };
    // Both the default drive (0) and explicit drive A (1) use the active user area.
    const mountedFileName = p => rd8(p) <= 1 ? fcbName(p) : null;
    const recordCount = data => Math.min(MAX_FILE_RECORDS, Math.ceil(data.length / 128));

    function* matchingFiles(p, scanAll = false) {
        if (!scanAll && rd8(p) > 1) return;
        const pattern = scanAll ? null : Array.from({length: 11}, (_, i) =>
            String.fromCharCode((rd8(p + i + 1) & 0x7f) || 0x20).toUpperCase());
        const areas = scanAll ? userDisks : [[currentUser, userDisks.get(currentUser)]];
        for (const [user, area] of areas) {
            for (const [key, data] of area) {
                const [base, ext = '', extra] = key.toUpperCase().split('.');
                if (!base || base.length > 8 || ext.length > 3 || extra !== undefined) continue;
                const name = base.padEnd(8) + ext.padEnd(3);
                if (!pattern || pattern.every((char, i) => char === '?' || char === name[i])) yield {key, name, data, user};
            }
        }
    }

    const fileCandidates = (p, fileName, files) =>
        fileName?.includes('?') ? matchingFiles(p) : [{data: files.get(fileName)}];

    function* directoryEntries(p) {
        const scanAll = rd8(p) === 0x3f;
        const requestedExtent = rd8(p + 12);
        const allExtents = scanAll || requestedExtent === 0x3f;
        if (!allExtents) wr8(p + 14, 0); // Search First resets the module for a definite extent.
        for (const {name, data, user} of matchingFiles(p, scanAll)) {
            const records = recordCount(data);
            const extents = Math.max(1, Math.ceil(records / 128));
            for (let extent = 0; extent < extents; extent++) {
                if (!allExtents && extent !== (requestedExtent & 0x1f)) continue;
                yield {name, extent, user, records: Math.min(128, records - extent * 128)};
            }
        }
    }

    const nextDirectoryEntry = () => {
        const entry = directorySearch?.next().value;
        if (!entry) {
            directorySearch = null;
            setA(0xff);
            return;
        }
        // The Map has no physical directory sectors or allocation blocks.
        // Return a synthetic DMA record with the match in slot 0 and three unused slots.
        for (let i = 0; i < 128; i++) wr8(dma + i, 0);
        for (let i = 32; i < 128; i += 32) wr8(dma + i, 0xe5);
        wr8(dma, entry.user);
        for (let i = 0; i < 11; i++) wr8(dma + i + 1, entry.name.charCodeAt(i));
        wr8(dma + 12, entry.extent & 0x1f);
        wr8(dma + 14, (entry.extent >> 5) & 0x3f);
        wr8(dma + 15, entry.records);
        setA(0);
    };

    /** Record number encoded as extent (S2:EX) and current record (CR). */
    const seqRecord = (p) => {
        const ex = rd8(p + 12) & 0x1f;
        const s2 = rd8(p + 14) & 0x3f;
        const cr = rd8(p + 32) & 0x7f;
        return (s2 << 12) | (ex << 7) | cr;
    };
    const setSeqRecord = (p, rec) => {
        wr8(p + 32, rec & 0x7f);
        wr8(p + 12, (rec >> 7) & 0x1f);
        wr8(p + 14, (rec >> 12) & 0x3f);
    };
    const setRandomRecord = (p, rec) => {
        wr8(p + 33, rec);
        wr8(p + 34, rec >> 8);
        wr8(p + 35, rec >> 16);
    };
    /** A blocking call with nothing to give it — declined in service() so the JR $ can spin. */
    const waitingForKey = (fn) => {
        if (keys.length) return false;
        if (fn === 1 || fn === 10) return true;
        if (fn === 6) { const e = cpu.e & 0xff; return e === 0xfd; }  // 0xFF/0xFE are polls
        return false;
    };

    /** BDOS dispatch. Return false to keep a buffered read pending at the trap. */
    const bdos = (fn) => {
        const files = userDisks.get(currentUser);
        switch (fn) {
        case 0:  warmBoot(); return;                                  // System Reset
        case 1: {                                                      // Console Input (echo)
            keyRequests++;
            const c = keys.length ? keys.shift() : 0;
            if (c) emitConsole(c);
            setA(c);
            return;
        }
        case 2:  emitConsole(cpu.e); return;                           // Console Output
        case 3:  setA(0x1a); return;                                  // Reader In → EOF
        case 4:  return;                                              // Punch Out → sink
        case 5:  emit(cpu.e); return;                                  // List Out → console
        case 6: {                                                     // Direct Console I/O
            const e = cpu.e & 0xff;
            if (e === 0xff) { keyRequests++; setA(keys.length ? keys.shift() : 0); }
            else if (e === 0xfe) setA(keys.length ? 0xff : 0);        // status
            else if (e === 0xfd) { keyRequests++; setA(keys.length ? keys.shift() : 0); }
            else emit(e);
            return;
        }
        case 7:  setA(rd8(IOBYTE)); return;                           // Get IOBYTE
        case 8:  wr8(IOBYTE, cpu.e); return;                          // Set IOBYTE
        case 9: {                                                     // Print $-terminated String
            let a = cpu.de;
            for (let i = 0; i < 0x10000; i++) {
                const ch = rd8(a);
                if (ch === 0x24) break;                               // '$'
                emitConsole(ch);
                a = (a + 1) & 0xffff;
            }
            return;
        }
        case 10: {                                                    // Read Console Buffer
            const buf = cpu.de & 0xffff;
            const max = rd8(buf);
            lineStartColumn ??= consoleColumn;
            let ended = false;
            while (lineCount < max && keys.length) {
                const ch = keys.shift();
                if (ch === 13 || ch === 10) {
                    ended = true;
                    break;
                }
                if (ch === 0x03 && lineCount === 0) {                 // Ctrl-C at the input prompt
                    warmBoot();
                    return;
                }
                if (ch === 0x05) {                                    // Ctrl-E moves the display only
                    consoleNewline();
                    lineStartColumn = 0;
                    continue;
                }
                if (ch === 0x15 || ch === 0x18) {                      // Ctrl-U / Ctrl-X clear the line
                    eraseInput(lineCount);
                    continue;
                }
                if (ch === 0x08 || ch === 0x7f) {
                    if (lineCount > 0) eraseInput(1);
                    continue;
                }
                if (ch === 0x12) {                                    // Ctrl-R retypes the current buffer
                    emit(0x23);
                    consoleNewline();
                    for (let i = 0; i < lineStartColumn; i++) emit(0x20);
                    for (let i = 0; i < lineCount; i++) emit(rd8(buf + 2 + i));
                    continue;
                }
                wr8(buf + 2 + lineCount, ch);
                lineCount++;
                emit(ch);
            }
            if (blockOnKey && !ended && lineCount < max) return false;
            wr8(buf + 1, lineCount);
            lineCount = 0;
            lineStartColumn = null;
            keyRequests++;
            consoleNewline();
            return;
        }
        case 11: setA(keys.length ? 0xff : 0); return;                // Console Status
        case 12: setA(0x22); return;                                  // Version → CP/M 2.2
        case 13:                                                     // Reset Disk System
            dma = DEFAULT_DMA;
            directorySearch = null;
            setA(0);
            return;
        case 14: setA(0); return;                                     // Select Disk
        case 15: {                                                    // Open File
            const p = cpu.de & 0xffff;
            const fileName = mountedFileName(p);
            const extentStart = seqRecord(p) & ~0x7f;
            for (const {name, data} of fileCandidates(p, fileName, files)) {
                if (!data) continue;
                const remainingRecords = recordCount(data) - extentStart;
                if (extentStart && remainingRecords <= 0) continue;
                // Replace a wildcard name with the concrete match so later I/O opens the same file.
                if (name) {
                    for (let i = 0; i < name.length; i++) wr8(p + i + 1, name.charCodeAt(i));
                }
                wr8(p + 13, 0); // S1 is reserved by BDOS.
                wr8(p + 15, Math.min(128, remainingRecords));
                setA(0);
                return;
            }
            setA(0xff);
            return;
        }
        case 16:                                                      // Close File (Map already holds it)
            setA(files.has(mountedFileName(cpu.de & 0xffff)) ? 0 : 0xff);
            return;
        case 17:                                                     // Search First
            directorySearch = directoryEntries(cpu.de & 0xffff);
            nextDirectoryEntry();
            return;
        case 18: nextDirectoryEntry(); return;                        // Search Next
        case 19: {                                                    // Delete File
            let result = 0xff;
            for (const {key} of matchingFiles(cpu.de & 0xffff)) {
                files.delete(key);
                result = 0;
            }
            setA(result);
            return;
        }
        case 20: {                                                    // Read Sequential
            const p = cpu.de & 0xffff;
            const data = files.get(mountedFileName(p));
            const rec = seqRecord(p);
            const off = rec * 128;
            if (!data || rec >= MAX_FILE_RECORDS || off >= data.length) { setA(1); return; } // EOF
            for (let i = 0; i < 128; i++) {
                wr8(dma + i, (off + i) < data.length ? data[off + i] : 0x1a);
            }
            setSeqRecord(p, rec + 1);
            setA(0);
            return;
        }
        case 21: {                                                    // Write Sequential
            const p = cpu.de & 0xffff;
            const name = mountedFileName(p);
            let data = files.get(name);
            const rec = seqRecord(p);
            if (!data || rec >= MAX_FILE_RECORDS) { setA(1); return; }
            const off = rec * 128;
            if (off + 128 > data.length) {
                const grown = new Uint8Array(off + 128);
                grown.set(data);
                data = grown;
            }
            for (let i = 0; i < 128; i++) data[off + i] = rd8(dma + i);
            files.set(name, data);
            setSeqRecord(p, rec + 1);
            setA(0);
            return;
        }
        case 22: {                                                    // Make File
            const p = cpu.de & 0xffff;
            const name = mountedFileName(p);
            if (name === null || files.has(name)) { setA(0xff); return; }
            files.set(name, new Uint8Array(0));
            // The new extent has no records or allocation blocks.
            for (let i = 12; i <= 32; i++) wr8(p + i, 0);
            setA(0);
            return;
        }
        case 23: {                                                    // Rename File
            const p = cpu.de & 0xffff;
            const source = mountedFileName(p);
            // CP/M selects the drive from the first filename and ignores the second drive byte.
            const destination = fcbName(p + 16);
            const data = files.get(source);
            // The bench models a single directory entry per name.
            if (!data || (destination !== source && files.has(destination))) {
                setA(0xff);
                return;
            }
            if (destination !== source) {
                files.set(destination, data);
                files.delete(source);
            }
            setA(0);
            return;
        }
        case 24: setA(0x01); return;                                  // Login Vector (drive A)
        case 25: setA(0); return;                                     // Current Disk → A
        case 26: dma = cpu.de & 0xffff; return;                       // Set DMA Address
        case 32:                                                      // Get/Set User
            if (cpu.e === 0xff) { setA(currentUser); return; }
            currentUser = cpu.e & 0x0f;
            if (!userDisks.has(currentUser)) userDisks.set(currentUser, new Map());
            setA(0);
            return;
        // CP/M 2.2 random I/O accepts records 0 through 65535.
        case 33: {                                                    // Read Random
            const p = cpu.de & 0xffff;
            if (rd8(p + 35) !== 0) { setA(6); return; }
            const data = files.get(mountedFileName(p));
            if (!data) { setA(1); return; }
            const rec = rd16(p + 33);
            const off = rec * 128;
            if (off >= data.length) { setA(1); return; }
            for (let i = 0; i < 128; i++) wr8(dma + i, (off + i) < data.length ? data[off + i] : 0x1a);
            setSeqRecord(p, rec);
            setA(0);
            return;
        }
        case 34:                                                      // Write Random
        case 40: {                                                    // Write Random with Zero Fill
            const p = cpu.de & 0xffff;
            if (rd8(p + 35) !== 0) { setA(6); return; }
            const name = mountedFileName(p);
            let data = files.get(name);
            if (!data) { setA(4); return; }
            const rec = rd16(p + 33);
            const off = rec * 128;
            // Growing the Map-backed file already zero-fills newly allocated bytes.
            if (off + 128 > data.length) { const g = new Uint8Array(off + 128); g.set(data); data = g; }
            for (let i = 0; i < 128; i++) data[off + i] = rd8(dma + i);
            files.set(name, data);
            setSeqRecord(p, rec);
            setA(0);
            return;
        }
        case 35: {                                                    // Compute File Size
            const p = cpu.de & 0xffff;
            const name = mountedFileName(p);
            if (name === null) { setA(0xff); return; }
            let recs = 0;
            for (const {data} of fileCandidates(p, name, files)) {
                if (data) recs = Math.max(recs, recordCount(data));
            }
            setRandomRecord(p, recs);
            setA(0);
            return;
        }
        case 36: {                                                    // Set Random Record
            const p = cpu.de & 0xffff;
            setRandomRecord(p, seqRecord(p));
            setA(0);
            return;
        }
        case 37: setA(0); return;                                     // Reset Drive
        default: note(fn); setA(0xff); return;                        // unimplemented: fail, and say so
        }
    };

    return {
        machine,
        /** Where this layer put its BDOS trap. Tests read it rather than assuming. */
        bdosAddr: BDOS,

        /**
         * Lay down page zero (warm-boot HALT, `JP BDOS`, BDOS pointer) and the
         * `JR $` trap stub, and confirm the trap page is writable.
         */
        install() {
            wr8(0x0000, 0x76);                       // warm boot → HALT (also trapped as terminate)
            wr8(IOBYTE, 0);                          // default logical device assignments
            wr8(0x0005, 0xc3);                       // JP BDOS
            wr8(0x0006, BDOS & 0xff);
            wr8(0x0007, (BDOS >> 8) & 0xff);
            wr8(BDOS, JR_SELF[0]);
            wr8(BDOS + 1, JR_SELF[1]);
            if (rd8(BDOS) !== JR_SELF[0] || rd8(BDOS + 1) !== JR_SELF[1]) {
                throw new Error(
                    `the BDOS trap at ${BDOS.toString(16)}h is not writable: this machine must map `
                    + 'RAM there. CPM64K (all-RAM) does; a ROM preset does not.');
            }
            return this;
        },

        /**
         * Load a `.COM` at the TPA (0x0100) the way CP/M's loader does: image at
         * 0x0100, DMA at 0x0080, SP just below BDOS with the warm-boot address
         * (0x0000) pushed so a bare `RET` returns to CP/M and terminates.
         * Optional arguments initialize the command tail and the two default FCBs.
         */
        loadCom(bytes, {args} = {}) {
            const command = args === undefined ? undefined : normalizeComArguments(args);
            if (bytes.length > MAX_COM_BYTES) {
                throw new Error(`CP/M .COM image too large for the transient program area (maximum ${MAX_COM_BYTES} bytes)`);
            }
            for (let i = 0; i < bytes.length; i++) wr8(TPA + i, bytes[i]);
            // The optional FCBs and tail share page zero with the default DMA buffer.
            mem.fill(0, 0x005c, TPA);
            if (command !== undefined) writeCommandTail(mem, command);
            dma = DEFAULT_DMA;
            directorySearch = null;
            lineCount = 0;
            lineStartColumn = null;
            cpu.pc = TPA;
            cpu.sp = BDOS & 0xffff;                  // top of the transient stack, just under BDOS
            cpu._push16(0x0000);                     // RET-to-0000 trapdoor (warm boot → terminate)
            cpu.halted = 0;
            terminated = false; exitCode = 0;
            return this;
        },

        /** Type into the machine; funcs 1/6/10 read this queue. Works on a live run. */
        type(text) {
            for (const ch of String(text)) keys.push(ch.charCodeAt(0) & 0xff);
            return this;
        },

        /**
         * If the CPU is parked on the BDOS trap (or has warm-booted to 0x0000),
         * service it and emulate the RET. Idempotent and safe to call before the
         * machine steps.
         * @returns {number|null} the BDOS function serviced (or 0 for terminate), else null
         */
        service() {
            if (terminated) return null;
            if (cpu.pc === 0x0000) { warmBoot(); return 0; }
            if (cpu.pc !== BDOS) return null;
            const fn = cpu.c & 0xff;
            // Decline a blocking read with nothing to read: leave the CPU on the
            // JR $ so it spins, time passes, and the next step asks again.
            if (blockOnKey && waitingForKey(fn)) return null;
            if (bdos(fn) === false) return null;
            if (!terminated) cpu.pc = cpu._pop16();   // RET back past the CALL 5
            return fn;
        },

        /** One unit of progress: service a pending trap, else run one instruction. */
        step() {
            if (this.service() !== null) return 0;
            return machine.step();
        },

        /** Run until the program warm-boots or the budget runs out. */
        run(maxSteps = 5_000_000) {
            let i = 0;
            while (!terminated && i < maxSteps) { this.step(); i++; }
            return { terminated, exitCode, steps: i, exhausted: i >= maxSteps };
        },

        get terminated() { return terminated; },
        get exitCode() { return exitCode; },
        get stdout() { return stdout; },
        get stdoutChars() { return stdoutChars; },
        get files() { return userZeroFiles; },

        /** The console stream as lines (CP/M is a teletype, not a text page). */
        screenText() {
            return stdout.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
        },

        /** What was asked for and refused, so a failure names itself. */
        report() {
            return {
                unsupported: [...unsupported].map(([fn, count]) => ({ fn: parseInt(fn, 10), count })),
                stdout,
                stdoutChars,
                stdoutTruncated: stdoutChars > stdout.length,
                terminated,
                exitCode,
                keyRequests,
            };
        },
    };
}

export default createCpm80;
