// SPDX-License-Identifier: BSD-3-Clause
// Source line sites for an ACK CP/M (8080) program built with line numbers
// (`ack -NL`, the packaged compiler's `lineNumbers`). The image carries no
// symbol table, but -NL code marks itself:
//
//   CALL prologue ; LXI H,"main.c" ; SHLD hol0+4     a function's FIL record
//   LXI H,N ; SHLD hol0                              line N starts here (LIN)
//   LHLD hol0 ; INX H ; SHLD hol0                    the next line starts (LNI)
//
// `hol0` is the address whose +4 receives a pointer to the authored file's
// name. A function's first line starts at its entry (the prologue CALL), so
// stepping into a call lands on authored code. Each line's code runs from its marker to the next marker, the next
// function, or the function's exit: a RET, or a JMP out of the program's own
// code into the runtime's return helper. Instructions are decoded with the
// 8080 length table, so operand bytes are never read as opcodes.

const LENGTH3 = new Set([0x01, 0x11, 0x21, 0x31, 0x22, 0x2a, 0x32, 0x3a,
    0xc2, 0xc3, 0xc4, 0xca, 0xcc, 0xcd, 0xd2, 0xd4, 0xda, 0xdc, 0xe2, 0xe4, 0xea, 0xec, 0xf2, 0xf4, 0xfa, 0xfc]);
const LENGTH2 = new Set([0x06, 0x0e, 0x16, 0x1e, 0x26, 0x2e, 0x36, 0x3e,
    0xc6, 0xce, 0xd3, 0xd6, 0xdb, 0xde, 0xe6, 0xee, 0xf6, 0xfe]);
const LXI_H = 0x21;
const SHLD = 0x22;
const LHLD = 0x2a;
const INX_H = 0x23;
const CALL = 0xcd;
const JMP = 0xc3;
const RET = 0xc9;
const MAX_LINE_BYTES = 4096;

/** Length of the 8080 instruction starting with `op`. */
export const i8080Length = op => (LENGTH3.has(op) ? 3 : LENGTH2.has(op) ? 2 : 1);

const word = (bytes, at) => bytes[at] | (bytes[at + 1] << 8);

function cString (bytes, at) {
    let end = at;
    while (end < bytes.length && bytes[end] !== 0 && end - at < 256) end++;
    return end < bytes.length && bytes[end] === 0 ? String.fromCharCode(...bytes.subarray(at, end)) : null;
}

/**
 * The address of `hol0`: the store target whose +4 receives a pointer to the
 * authored file's name, or (for languages that record no file, ACK BASIC)
 * the target of the most LXI H/SHLD pairs. Null when the image has no lines.
 */
export function ackHol0Address (bytes, {origin = 0x100, file = 'main.c'} = {}) {
    const stores = new Map();
    for (let at = 0; at + 6 <= bytes.length; at++) {
        if (bytes[at] !== LXI_H || bytes[at + 3] !== SHLD) continue;
        const target = word(bytes, at + 4);
        const value = word(bytes, at + 1);
        const pointed = value - origin;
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
 * @returns {{hol0: number|null, prologues: number[],
 *   sites: Array<{start:number, end:number, line:number, entry:boolean}>}}
 *   prologues: the runtime helpers each function's entry CALLs (they return
 *   by PCHL with SP lowered, so a stepper must not treat them as calls).
 */
export function lineSitesFromAck8080 (bytes, {origin = 0x100, file = 'main.c'} = {}) {
    const hol0 = ackHol0Address(bytes, {origin, file});
    if (hol0 === null) return {hol0: null, prologues: [], sites: []};
    // Walk the image as instructions once, from the first marker on.
    const markers = [];
    const functionStarts = [];
    let line = null;
    // Library modules built with line numbers record their own files; only
    // the authored file's lines are sites. A language that records no file
    // (ACK BASIC) leaves every line authored.
    let authored = true;
    for (let at = 0; at < bytes.length;) {
        const op = bytes[at];
        if (op === LXI_H && bytes[at + 3] === SHLD && at + 6 <= bytes.length) {
            const target = word(bytes, at + 4);
            if (target === hol0) {
                line = word(bytes, at + 1);
                if (authored) markers.push({at, line});
            } else if (target === ((hol0 + 4) & 0xffff)) {
                functionStarts.push(at >= 3 && bytes[at - 3] === CALL ? at - 3 : at);
                const pointed = word(bytes, at + 1) - origin;
                authored = !file || (pointed >= 0 && pointed < bytes.length && cString(bytes, pointed) === file);
                line = null;
            }
            at += 6;
            continue;
        }
        if (op === LHLD && word(bytes, at + 1) === hol0 && bytes[at + 3] === INX_H &&
            bytes[at + 4] === SHLD && word(bytes, at + 5) === hol0 && line !== null) {
            line++;
            if (authored) markers.push({at, line});
            at += 7;
            continue;
        }
        at += i8080Length(op);
    }
    const prologues = [...new Set(functionStarts.filter(at => bytes[at] === CALL)
        .map(at => word(bytes, at + 1)))];
    if (!markers.length) return {hol0, prologues, sites: []};
    const lastMarker = markers[markers.length - 1].at;
    // The authored file's functions only: library functions end its last line.
    const authoredStarts = functionStarts.filter(start => markers.some(marker => marker.at >= start &&
        !functionStarts.some(other => other > start && other <= marker.at)));
    const sites = [];
    markers.forEach((marker, index) => {
        const next = markers[index + 1]?.at ?? bytes.length;
        const nextFunction = functionStarts.find(start => start > marker.at) ?? bytes.length;
        let end = Math.min(next, nextFunction, marker.at + MAX_LINE_BYTES);
        // The function's exit ends a line early: RET, or a JMP past the
        // program's last marker (the runtime's return helper).
        for (let at = marker.at; at < end;) {
            const op = bytes[at];
            const length = i8080Length(op);
            if (op === RET || (op === JMP && word(bytes, at + 1) - origin > lastMarker)) { end = at + length; break; }
            at += length;
        }
        // A function's first line starts at its entry, so a call into it
        // lands on authored code (its prologue runs as part of that line).
        const entry = authoredStarts.filter(at => at <= marker.at).pop();
        const first = entry !== undefined && !markers.some(other => other.at >= entry && other.at < marker.at);
        const start = origin + (first ? entry : marker.at);
        const stop = origin + end;
        const last = sites[sites.length - 1];
        if (last && last.line === marker.line && last.end === start) last.end = stop;
        else sites.push({start, end: stop, line: marker.line, entry: true});
    });
    return {hol0, prologues, sites};
}
