// SPDX-License-Identifier: BSD-3-Clause
// Source line sites for an ACK DOS (8086 .COM) program built with line
// numbers (`ack -NL`, the packaged compiler's `lineNumbers`). As on CP/M the
// image has no symbol table, and -NL code marks itself:
//
//   PUSH BP ; MOV BP,SP ; ... MOV [hol0+4],"main.c"   a function's FIL record
//   MOV word [hol0],N                                  line N starts here (LIN)
//   INC word [hol0]                                    the next line starts (LNI)
//
// (C7 06 lo hi imm16, FF 06 lo hi.) `hol0` is the address whose +4 receives a
// pointer to the authored file's name; addresses are offsets in the .COM's
// segment, the image loading at offset 0100h. ACK's 8086 functions open with
// PUSH BP; MOV BP,SP (55 89 E5) and leave through a shared epilogue by JMP,
// so a line runs from its marker to the next marker or the next function's
// prologue. The markers are matched as byte patterns: there is no 8086
// decoder here, and an operand that happens to spell one is vanishingly
// unlikely to also name hol0.

const MOV_MEM_IMM = 0xc7;
const INC_MEM = 0xff;
const MODRM_DIRECT = 0x06;
const PROLOGUE = [0x55, 0x89, 0xe5];
const MAX_LINE_BYTES = 4096;

const word = (bytes, at) => bytes[at] | (bytes[at + 1] << 8);

function cString (bytes, at) {
    let end = at;
    while (end < bytes.length && bytes[end] !== 0 && end - at < 256) end++;
    return end < bytes.length && bytes[end] === 0 ? String.fromCharCode(...bytes.subarray(at, end)) : null;
}

const movDirect = (bytes, at) => bytes[at] === MOV_MEM_IMM && bytes[at + 1] === MODRM_DIRECT && at + 6 <= bytes.length;
const incDirect = (bytes, at) => bytes[at] === INC_MEM && bytes[at + 1] === MODRM_DIRECT && at + 4 <= bytes.length;
const prologueAt = (bytes, at) => PROLOGUE.every((byte, k) => bytes[at + k] === byte);

/**
 * The offset of `hol0`: the word whose +4 receives a pointer to the authored
 * file's name, or the target of the most immediate stores when the language
 * records no file. Null when the image has no line stores.
 */
export function ackHol0Address8086 (bytes, {origin = 0x100, file = 'main.c'} = {}) {
    const stores = new Map();
    for (let at = 0; at + 6 <= bytes.length; at++) {
        if (!movDirect(bytes, at)) continue;
        const target = word(bytes, at + 2);
        const pointed = word(bytes, at + 4) - origin;
        if (pointed >= 0 && pointed < bytes.length && file && cString(bytes, pointed) === file) return (target - 4) & 0xffff;
        stores.set(target, (stores.get(target) || 0) + 1);
    }
    // Without a file name to anchor on (ACK BASIC, Algol 68S), the most
    // frequent immediate store target; never for a language that records one.
    if (file) return null;
    let best = null;
    for (const [target, count] of stores) if (count >= 2 && (!best || count > best.count)) best = {target, count};
    return best ? best.target : null;
}

/**
 * @param {Uint8Array} bytes the .COM image
 * @param {{origin?: number, file?: string}} options
 * @returns {{hol0: number|null, sites: Array<{start:number, end:number, line:number, entry:boolean}>}}
 *   site addresses are offsets in the program's segment
 */
export function lineSitesFromAck8086 (bytes, {origin = 0x100, file = 'main.c'} = {}) {
    const hol0 = ackHol0Address8086(bytes, {origin, file});
    if (hol0 === null) return {hol0: null, sites: []};
    const fil = (hol0 + 4) & 0xffff;
    const prologues = [];
    for (let at = 0; at + 3 <= bytes.length; at++) if (prologueAt(bytes, at)) prologues.push(at);
    const markers = [];
    const functionStarts = [];
    let line = null;
    let authored = true;
    for (let at = 0; at < bytes.length; at++) {
        if (movDirect(bytes, at)) {
            const target = word(bytes, at + 2);
            if (target === hol0) {
                line = word(bytes, at + 4);
                if (authored) markers.push({at, line});
                at += 5;
            } else if (target === fil) {
                // The function's entry is the nearest prologue before its FIL store.
                const entry = prologues.filter(start => start <= at && at - start < 32).pop();
                functionStarts.push(entry ?? at);
                const pointed = word(bytes, at + 4) - origin;
                authored = !file || (pointed >= 0 && pointed < bytes.length && cString(bytes, pointed) === file);
                line = null;
                at += 5;
            }
        } else if (incDirect(bytes, at) && word(bytes, at + 2) === hol0 && line !== null) {
            line++;
            if (authored) markers.push({at, line});
            at += 3;
        }
    }
    if (!markers.length) return {hol0, sites: []};
    const authoredStarts = functionStarts.filter(start => markers.some(marker => marker.at >= start &&
        !functionStarts.some(other => other > start && other <= marker.at)));
    const sites = [];
    markers.forEach((marker, index) => {
        const next = markers[index + 1]?.at ?? bytes.length;
        const nextFunction = prologues.find(start => start > marker.at) ?? bytes.length;
        const end = Math.min(next, nextFunction, marker.at + MAX_LINE_BYTES);
        // A function's first line starts at its entry, so a call into it
        // lands on authored code (the prologue runs as part of that line).
        const entry = authoredStarts.filter(at => at <= marker.at).pop();
        const first = entry !== undefined && !markers.some(other => other.at >= entry && other.at < marker.at);
        const start = origin + (first ? entry : marker.at);
        const stop = origin + end;
        const last = sites[sites.length - 1];
        if (last && last.line === marker.line && last.end === start) last.end = stop;
        else sites.push({start, end: stop, line: marker.line, entry: true});
    });
    return {hol0, sites};
}

/** The text a DOS .COM's source map is checked against: the offset it loads at and its bytes. */
export function dosComImageText (bytes, origin = 0x100) {
    const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
    return `dos-com ${(origin & 0xffff).toString(16)}\n${hex}\n`;
}
