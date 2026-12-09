// SPDX-License-Identifier: BSD-3-Clause
// Append-only operation revisions of the compiled graphics ABI. No DOM, Node
// or renderer dependency; the five-i32 import signature remains version 1.
export const GRAPHICS_ABI_VERSION = 1;
export const GRAPHICS_ABI_REVISION = 6;
export const DEFAULT_GRAPHICS_REQUESTS = 100000;
export const MAX_GRAPHICS_REQUESTS = 1000000;
export const MAX_GRAPHICS_TEXT_BYTES = 65536;
export const MAX_GRAPHICS_KEY_BYTES = 1024;
export const GRAPHICS_OPERATIONS = Object.freeze({
    POINT: 1, TINT: 2, INKEY: 3, GET: 4, MOUSE: 5, WAIT: 6,
    SOUND: 7, ENVELOPE: 8, SOUND_OFF: 9, MOUSE_ON: 10, MOUSE_OFF: 11, MOUSE_TO: 12,
    POS: 13, VPOS: 14, SCREEN_GET: 15, WIDTH: 16, ESCAPE: 17, SYS_FLAGS: 18, FLAGS: 19, KEY: 20,
    ESCAPE_REPORT: 21, SYS: 22, EVENT_TRAP: 23, EVENT_POLL: 24,
    // Revision 5 host OS services (ops 40 and up; 22 is SYS, 23-39 belong to
    // event handlers): 40 runs the reference oscli() on raw command bytes
    // and returns its error number; 41 reads host text [selector, offset] ->
    // [length, 8 bytes]; 42 sets the directory for later operation-40 names.
    OS_COMMAND: 40, HOST_TEXT: 41, HOST_DIRECTORY: 42,
    // Revision 5 renderer memory (ops 50 and up): the VDU variables, the
    // palette and blocks the renderer allocated live in the renderer process.
    // 50 opens the window [6 words: the program's reservation base and limit
    // and its static block, as int64 pairs] -> [@vdu% and @hpal%, int64
    // pairs]; 51 reads [address int64, length 1-64] -> 16 words of bytes;
    // 52 writes bytes [address int64, then the bytes]; 53 measures a string
    // [address int64, terminator] -> [length to the terminator, -1 if none
    // within the region].
    MEMORY_OPEN: 50, MEMORY_READ: 51, MEMORY_WRITE: 52, MEMORY_STRING: 53,
    // Revision 6: host text [selector, offset] -> [length, 60 bytes].
    HOST_TEXT_WIDE: 54,
    // Revision 5 program transfer (ops 80 and up, native SDL renderer only):
    // 80 CHAIN [encoded state and file name bytes] -> [BASIC error number, 0
    // when the renderer's interpreter has accepted the file and now runs it].
    CHAIN: 80
});
/** Revision 5 event trap kinds (operation 23's first argument), in the
 * reference's stavar order: timtrp, clotrp, siztrp, systrp, moutrp. */
export const GRAPHICS_EVENT_KINDS = Object.freeze({TIME: 1, CLOSE: 2, MOVE: 3, SYS: 4, MOUSE: 5});
export const MAX_GRAPHICS_MEMORY_READ = 64;
export const MAX_GRAPHICS_MEMORY_WRITE = 4096;
export const MAX_GRAPHICS_DIRECTORY_BYTES = 4096;
const hostOSCounts = {40: [null, 1], 41: [2, 3], 42: [null, 1], 54: [2, 16]};
const memoryCounts = {50: [6, 4], 51: [3, 16], 52: [null, 0], 53: [3, 1], 80: [null, 1]};
const counts = [[2, 1], [2, 1], [1, 1], [0, 1], [0, 3], [1, 0],
    [4, 0], [14, 0], [0, 0], [1, 0], [0, 0], [2, 0], [0, 1], [0, 1], [2, 1], [null, 1], [1, 0], [1, 0], [0, 1], [null, 0], [1, 0],
    // Revision 5: 22 SYS (encoded request bytes -> 64-bit value), 23
    // EVENT_TRAP (kind, id), 24 EVENT_POLL -> [id, msg, wparam, lparam].
    [null, 2], [2, 0], [0, 4]];
/** First revision that defines each operation: 1–12, 13–16, 17–20, 21, and 22–24 plus 40–42, 50–53 and 80 (revision 5), then 54 (revision 6). */
export function graphicsOperationRevision(operation) {
    graphicsOperation(operation);
    return operation === GRAPHICS_OPERATIONS.HOST_TEXT_WIDE ? 6 : operation > 21 ? 5 : operation > 20 ? 4 : operation > 16 ? 3 : operation > 12 ? 2 : 1;
}
/** Revision 4: a request may complete with BASIC error 17 (Escape) instead
 * of results. A host returns {status: 17} only while ESCAPE_REPORT is on. */
export const GRAPHICS_STATUS_ESCAPE = 17;
/** Normalize a host reply to {status, results}. An array is a successful
 * reply; {status: 17} reports Escape and carries no results. */
export function graphicsReply(reply, count, label = 'graphics results') {
    if (reply && typeof reply === 'object' && !Array.isArray(reply) && !(reply instanceof Int32Array)) {
        if (reply.status === GRAPHICS_STATUS_ESCAPE) return {status: GRAPHICS_STATUS_ESCAPE, results: new Array(count).fill(0)};
        if (reply.status !== undefined && reply.status !== 0)
            throw new TypeError(`${label}: unsupported graphics reply status`);
        return {status: 0, results: graphicsValues(reply.results, count, label)};
    }
    return {status: 0, results: graphicsValues(reply, count, label)};
}
export function graphicsOperation(operation) {
    if (!Number.isInteger(operation) || operation < 1 || (operation > counts.length && !hostOSCounts[operation] && !memoryCounts[operation]))
        throw new RangeError('Unknown compiled graphics operation');
    const [argumentsCount, resultsCount] = hostOSCounts[operation] ?? memoryCounts[operation] ?? counts[operation - 1];
    // WIDTH carries string bytes; KEY carries its key number then the
    // already parsed *KEY bytes (a physical line is far below the limit).
    // SYS (revision 5) carries an encoded call for the native renderer.
    return {argumentsCount, resultsCount, ...(argumentsCount === null
        ? {argumentType: 'bytes', maxArguments: operation === GRAPHICS_OPERATIONS.KEY ? MAX_GRAPHICS_KEY_BYTES
            : operation === GRAPHICS_OPERATIONS.HOST_DIRECTORY ? MAX_GRAPHICS_DIRECTORY_BYTES
            : operation === GRAPHICS_OPERATIONS.MEMORY_WRITE ? 8 + MAX_GRAPHICS_MEMORY_WRITE : MAX_GRAPHICS_TEXT_BYTES} : {})};
}
/** Validate the count before touching a guest pointer or allocating a copy. */
export function graphicsArgumentByteLength(operation, count) {
    const shape = graphicsOperation(operation);
    if (!Number.isInteger(count) || count < 0 || (shape.argumentType === 'bytes'
        ? count > shape.maxArguments : count !== shape.argumentsCount))
        throw new RangeError('Invalid compiled graphics argument count');
    return count * (shape.argumentType === 'bytes' ? 1 : 4);
}
/** Own every request payload. WIDTH carries bytes, never JavaScript text or a
 * pointer into guest memory; NUL/high bytes and typed-array subviews survive. */
export function graphicsArguments(operation, values) {
    const shape = graphicsOperation(operation);
    if (shape.argumentType !== 'bytes') return graphicsValues(values, shape.argumentsCount, 'graphics arguments');
    if ((!Array.isArray(values) && !(values instanceof Uint8Array)) || values.length > shape.maxArguments)
        throw new TypeError(`graphics text must contain at most ${shape.maxArguments} bytes`);
    const snapshot = Array.from(values);
    if (snapshot.some(value => !Number.isInteger(value) || value < 0 || value > 255))
        throw new TypeError('graphics text must contain unsigned bytes');
    return Uint8Array.from(snapshot);
}
export function graphicsValues(values, count, label = 'graphics values') {
    if ((!Array.isArray(values) && !(values instanceof Int32Array)) || values.length !== count)
        throw new TypeError(`${label} must contain exactly ${count} signed 32-bit integers`);
    const snapshot = Array.from(values);
    if (snapshot.some(value => !Number.isInteger(value) || value < -2147483648 || value > 2147483647))
        throw new TypeError(`${label} must contain exactly ${count} signed 32-bit integers`);
    return snapshot;
}
