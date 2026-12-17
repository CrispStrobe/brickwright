// SPDX-License-Identifier: BSD-3-Clause
// Append-only operation revisions of the compiled graphics ABI. No DOM, Node
// or renderer dependency; the five-i32 import signature remains version 1.
export const GRAPHICS_ABI_VERSION = 1;
export const GRAPHICS_ABI_REVISION = 24;
export const SDL_WEB_MAILBOX_REVISION = 27;
export const NATIVE_GRAPHICS_ABI_REVISION = 6;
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
    // Revision 7: SDL web display origin. An axis is 0 for x or 1 for y.
    DISPLAY_ORIGIN_GET: 55, DISPLAY_ORIGIN_SET: 56,
    // Revision 8: SDL web audio lifecycle. The renderer owns the device.
    AUDIO_DEVICE_GET: 57, AUDIO_DEVICE_CLOSE: 58, AUDIO_DEVICE_CLEAR: 59,
    // Revision 9: SDL web pan and zoom. Fields 0–2 are pan x, pan y and zoom.
    DISPLAY_TRANSFORM_GET: 60, DISPLAY_TRANSFORM_SET: 61,
    // Revision 10: SDL web window controls and selected VDU fields.
    WINDOW_FLAGS: 62, WINDOW_FULLSCREEN: 63, VDU_FIELD_GET: 64, VDU_FIELD_SET: 65,
    // Revision 11: stage tokenized BASIC and launch it when the stream closes.
    WEB_CHAIN: 66,
    // Revision 12: SDLIDE's browser startup calls.
    WINDOW_TITLE: 67, PERFORMANCE_COUNTER: 68, RENDER_SCALE_QUALITY: 69,
    // Revision 13: aligned words in the SDL palette, addressed by byte offset.
    PALETTE_WORD_GET: 70, PALETTE_WORD_SET: 71,
    VDU_STATUS_GET: 72,
    // Revision 14: call the SDL backend's mouse capture operation.
    MOUSE_CAPTURE: 73,
    // Revision 15: compare a BASIC integer word with the SDL window identity.
    WINDOW_MATCH: 74,
    // Revision 16: the JavaScript host accepts a workspace BASIC program
    // for a separate session. The renderer mailbox does not execute this.
    WEB_RUN: 75,
    WEB_OPEN_URL: 76,
    // Revision 17: atomically save and clear a writable VDU scalar for LOCAL.
    VDU_FIELD_LOCAL: 77,
    // Revision 18: read one keyboard queue index or enqueue one raw byte.
    KEY_QUEUE_INDEX: 78,
    KEY_QUEUE_PUSH: 79,
    // Revision 5 program transfer (ops 80 and up, native SDL renderer only):
    // 80 CHAIN [encoded state and file name bytes] -> [BASIC error number, 0
    // when the renderer's interpreter has accepted the file and now runs it].
    CHAIN: 80,
    // Revision 19: save and clear or retire a scoped character metric.
    VDU_METRIC_SCOPE: 81,
    // Revision 20: capture, restore or release the renderer's VDU state.
    VDU_SNAPSHOT: 82,
    // Revision 21: copy the message-box palette and clipping rectangle.
    VDU_REGION_GET: 83, VDU_REGION_SET: 84, VDU_RESOURCE: 85,
    // Revision 23: SDL blend mode composition and sizing with the active font.
    COMPOSE_BLEND_MODE: 86, FONT_SIZE_UTF8: 87,
    // Revision 24: render a font surface and manipulate the owned texture chain.
    FONT_SURFACE_UTF8: 88, TEXT_TEXTURE: 89,
    // Revision 25: report whether a *KEY expansion still has bytes.
    KEY_EXPANSION_ACTIVE: 90,
    // Revision 26: four display strings separated by three NUL bytes.
    WIDTH_BATCH: 91,
    // Revision 27: retain or restore a rectangle in the SDL render target.
    VDU_BACKDROP: 92
});
/** Revision 5 event trap kinds (operation 23's first argument), in the
 * reference's stavar order: timtrp, clotrp, siztrp, systrp, moutrp. */
export const TEXT_TEXTURE_ACTIONS = Object.freeze({CREATE: 0, FREE: 1, QUERY: 2, BLEND: 3, COPY: 4, COPY_CROP: 5, DESTROY: 6});
export const GRAPHICS_EVENT_KINDS = Object.freeze({TIME: 1, CLOSE: 2, MOVE: 3, SYS: 4, MOUSE: 5});
export const MAX_GRAPHICS_MEMORY_READ = 64;
export const MAX_GRAPHICS_MEMORY_WRITE = 4096;
export const MAX_GRAPHICS_DIRECTORY_BYTES = 4096;
const hostOSCounts = {40: [null, 1], 41: [2, 3], 42: [null, 1], 54: [2, 16], 66: [null, 1], 75: [null, 1], 76: [null, 1]};
const memoryCounts = {50: [6, 4], 51: [3, 16], 52: [null, 0], 53: [3, 1], 80: [null, 1]};
const displayOriginCounts = {55: [1, 1], 56: [2, 0]};
const audioDeviceCounts = {57: [0, 1], 58: [0, 0], 59: [0, 0]};
const displayTransformCounts = {60: [1, 1], 61: [2, 0]};
const webDisplayCounts = {62: [0, 1], 63: [1, 1], 64: [1, 1], 65: [2, 0], 77: [1, 1]};
const webStartupCounts = {67: [null, 1], 68: [0, 2], 69: [null, 1]};
const webRevision13Counts = {70: [1, 1], 71: [2, 0], 72: [1, 1]};
const webCaptureCounts = {73: [1, 1]};
const webWindowMatchCounts = {74: [1, 1]};
const webKeyQueueCounts = {78: [1, 1], 79: [1, 0]};
const webMetricScopeCounts = {81: [2, 1]};
const webVduSnapshotCounts = {82: [2, 1]};
const webVduRegionCounts = {83: [2, 4], 84: [null, 1], 85: [2, 1]};
const webTextPreparationCounts = {86: [6, 1], 87: [null, 3]};
const webTextTextureCounts = {88: [null, 1], 89: [10, 3]};
const webKeyExpansionCounts = {90: [0, 1]};
const webWidthBatchCounts = {91: [null, 4]};
const webVduBackdropCounts = {92: [6, 1]};
const counts = [[2, 1], [2, 1], [1, 1], [0, 1], [0, 3], [1, 0],
    [4, 0], [14, 0], [0, 0], [1, 0], [0, 0], [2, 0], [0, 1], [0, 1], [2, 1], [null, 1], [1, 0], [1, 0], [0, 1], [null, 0], [1, 0],
    // Revision 5: 22 SYS (encoded request bytes -> 64-bit value), 23
    // EVENT_TRAP (kind, id), 24 EVENT_POLL -> [id, msg, wparam, lparam].
    [null, 2], [2, 0], [0, 4]];
/** First revision that defines an operation, across the native and web transports. */
export function graphicsOperationRevision(operation) {
    graphicsOperation(operation);
    if (webVduBackdropCounts[operation]) return 27;
    if (webWidthBatchCounts[operation]) return 26;
    if (webKeyExpansionCounts[operation]) return 25;
    if (webTextTextureCounts[operation]) return 24;
    if (webTextPreparationCounts[operation]) return 23;
    if (webVduRegionCounts[operation]) return 21;
    if (webVduSnapshotCounts[operation]) return 20;
    if (webMetricScopeCounts[operation]) return 19;
    if (webKeyQueueCounts[operation]) return 18;
    if (operation === GRAPHICS_OPERATIONS.VDU_FIELD_LOCAL) return 17;
    if (operation === GRAPHICS_OPERATIONS.WEB_RUN || operation === GRAPHICS_OPERATIONS.WEB_OPEN_URL) return 16;
    if (webWindowMatchCounts[operation]) return 15;
    if (webCaptureCounts[operation]) return 14;
    if (webRevision13Counts[operation]) return 13;
    if (webStartupCounts[operation]) return 12;
    if (operation === GRAPHICS_OPERATIONS.WEB_CHAIN) return 11;
    if (webDisplayCounts[operation]) return 10;
    if (displayTransformCounts[operation]) return 9;
    if (audioDeviceCounts[operation]) return 8;
    if (displayOriginCounts[operation]) return 7;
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
    if (!Number.isInteger(operation) || operation < 1 || (operation > counts.length && !hostOSCounts[operation] &&
        !memoryCounts[operation] && !displayOriginCounts[operation] && !audioDeviceCounts[operation] &&
        !displayTransformCounts[operation] && !webDisplayCounts[operation] && !webStartupCounts[operation] &&
        !webRevision13Counts[operation] && !webCaptureCounts[operation] && !webWindowMatchCounts[operation] &&
        !webKeyQueueCounts[operation] && !webMetricScopeCounts[operation] && !webVduSnapshotCounts[operation] &&
        !webVduRegionCounts[operation] && !webTextPreparationCounts[operation] && !webTextTextureCounts[operation] &&
        !webKeyExpansionCounts[operation] && !webWidthBatchCounts[operation] && !webVduBackdropCounts[operation]))
        throw new RangeError('Unknown compiled graphics operation');
    const [argumentsCount, resultsCount] = hostOSCounts[operation] ?? memoryCounts[operation] ??
        displayOriginCounts[operation] ?? audioDeviceCounts[operation] ?? displayTransformCounts[operation] ??
        webDisplayCounts[operation] ?? webStartupCounts[operation] ?? webRevision13Counts[operation] ??
        webCaptureCounts[operation] ?? webWindowMatchCounts[operation] ?? webKeyQueueCounts[operation] ??
        webMetricScopeCounts[operation] ?? webVduSnapshotCounts[operation] ?? webVduRegionCounts[operation] ??
        webTextPreparationCounts[operation] ?? webTextTextureCounts[operation] ?? webKeyExpansionCounts[operation] ??
        webWidthBatchCounts[operation] ?? webVduBackdropCounts[operation] ?? counts[operation - 1];
    // WIDTH carries string bytes; KEY carries its key number then the
    // already parsed *KEY bytes (a physical line is far below the limit).
    // SYS (revision 5) carries an encoded call for the native renderer.
    return {argumentsCount, resultsCount, ...(argumentsCount === null
        ? {argumentType: 'bytes', maxArguments: operation === GRAPHICS_OPERATIONS.KEY ? MAX_GRAPHICS_KEY_BYTES
            : operation === GRAPHICS_OPERATIONS.HOST_DIRECTORY ? MAX_GRAPHICS_DIRECTORY_BYTES
            : operation === GRAPHICS_OPERATIONS.WEB_RUN ? 255
            : operation === GRAPHICS_OPERATIONS.WEB_OPEN_URL ? 4096
            : operation === GRAPHICS_OPERATIONS.VDU_REGION_SET ? 65
            : (operation === GRAPHICS_OPERATIONS.FONT_SIZE_UTF8 || operation === GRAPHICS_OPERATIONS.FONT_SURFACE_UTF8) ? 65534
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
    if (shape.argumentType !== 'bytes') {
        const args = graphicsValues(values, shape.argumentsCount, 'graphics arguments');
        if (displayOriginCounts[operation] && args[0] !== 0 && args[0] !== 1)
            throw new RangeError('SDL display origin axis must be 0 (x) or 1 (y)');
        if (displayTransformCounts[operation] && (args[0] < 0 || args[0] > 2))
            throw new RangeError('SDL display transform field must be 0 (pan x), 1 (pan y) or 2 (zoom)');
        if ([GRAPHICS_OPERATIONS.VDU_FIELD_GET, GRAPHICS_OPERATIONS.VDU_FIELD_SET,
            GRAPHICS_OPERATIONS.VDU_FIELD_LOCAL].includes(operation) &&
            !webVduFieldWidth(args[0], operation !== GRAPHICS_OPERATIONS.VDU_FIELD_GET))
            throw new RangeError('SDL VDU field is outside the browser mailbox');
        if ((operation === 70 || operation === 71) && (args[0] < 0 || args[0] > 1020 || args[0] % 4))
            throw new RangeError('SDL palette byte offset must be an aligned word from 0 to 1020');
        if (operation === 72 && !webVduStatusOffset(args[0]))
            throw new RangeError('SDL VDU status byte is outside the browser mailbox');
        if (operation === GRAPHICS_OPERATIONS.KEY_QUEUE_INDEX && (args[0] < 0 || args[0] > 1))
            throw new RangeError('SDL keyboard queue index must select the write or read cursor');
        if (operation === GRAPHICS_OPERATIONS.KEY_QUEUE_PUSH && (args[0] < 0 || args[0] > 255))
            throw new RangeError('SDL keyboard queue byte must be between 0 and 255');
        if (operation === GRAPHICS_OPERATIONS.VDU_METRIC_SCOPE &&
            (!webVduMetricOffset(args[0]) || args[1] === -2147483648))
            throw new RangeError('Invalid SDL character metric scope request');
        if (operation === GRAPHICS_OPERATIONS.VDU_SNAPSHOT &&
            (args[0] < 0 || args[0] > 2 || (args[0] === 0 ? args[1] !== 0 : args[1] <= 0)))
            throw new RangeError('Invalid SDL VDU snapshot request');
        if (operation === GRAPHICS_OPERATIONS.VDU_REGION_GET &&
            (args[0] < 0 || args[0] > 1 || args[1] < 0 || args[1] > (args[0] === 0 ? 3 : 0)))
            throw new RangeError('Invalid SDL VDU region or block');
        if (operation === GRAPHICS_OPERATIONS.VDU_RESOURCE &&
            (args[0] < 0 || args[0] > 1 || args[1] < 0 || args[1] > 1))
            throw new RangeError('Invalid SDL VDU resource request');
        if (operation === GRAPHICS_OPERATIONS.TEXT_TEXTURE &&
            (args[0] < TEXT_TEXTURE_ACTIONS.CREATE || args[0] > TEXT_TEXTURE_ACTIONS.DESTROY || args[1] < 0))
            throw new RangeError('Invalid SDL text texture action or ticket');
        return args;
    }
    if ((!Array.isArray(values) && !(values instanceof Uint8Array)) || values.length > shape.maxArguments)
        throw new TypeError(`graphics text must contain at most ${shape.maxArguments} bytes`);
    const snapshot = Array.from(values);
    if (snapshot.some(value => !Number.isInteger(value) || value < 0 || value > 255))
        throw new TypeError('graphics text must contain unsigned bytes');
    if (operation === GRAPHICS_OPERATIONS.VDU_REGION_SET &&
        !((snapshot[0] === 0 && snapshot.length === 65) || (snapshot[0] === 1 && snapshot.length === 17)))
        throw new RangeError('Invalid SDL VDU region payload');
    if (operation === GRAPHICS_OPERATIONS.FONT_SIZE_UTF8 && snapshot.includes(0))
        throw new RangeError('SDL font measurement requires UTF-8 bytes without embedded NULs');
    if (operation === GRAPHICS_OPERATIONS.WIDTH_BATCH) {
        let separators = 0;
        const invalid = 'Batched SDL WIDTH needs four display strings separated by NUL bytes';
        for (const byte of snapshot) {
            if (byte === 0) separators++;
            else if (byte < 32) throw new RangeError(invalid);
        }
        if (separators !== 3)
            throw new RangeError(invalid);
    }
    if (operation === GRAPHICS_OPERATIONS.FONT_SURFACE_UTF8 &&
        (snapshot.length < 10 || snapshot[0] > 1 || snapshot.includes(0, 9)))
        throw new RangeError('Invalid SDL font surface payload');
    return Uint8Array.from(snapshot);
}

/** Width of a pinned browser VDU field, shared with the compiler parser.
 * Frame and font dimensions are read-only. No renderer pointers are exposed. */
export function webVduFieldWidth(offset, writing = false) {
    if ([68, 69, 72, 73, 74, 78].includes(offset)) return 1;
    if ([8, 12, 16, 20, 48, 52, 64, 252].includes(offset)) return 4;
    if (!writing && [0, 4, 208, 212, 216, 220].includes(offset)) return 4;
    return 0;
}
export function webVduFieldRevision(offset) {
    if (offset === 0 || offset === 4) return 22;
    return [16, 20, 64].includes(offset) ? 17 : 10;
}
export function webVduMetricOffset(offset) {
    return offset === 216 || offset === 220;
}
export function webVduStatusOffset(offset) {
    return [65, 70, 71, 207].includes(offset);
}
export function graphicsValues(values, count, label = 'graphics values') {
    if ((!Array.isArray(values) && !(values instanceof Int32Array)) || values.length !== count)
        throw new TypeError(`${label} must contain exactly ${count} signed 32-bit integers`);
    const snapshot = Array.from(values);
    if (snapshot.some(value => !Number.isInteger(value) || value < -2147483648 || value > 2147483647))
        throw new TypeError(`${label} must contain exactly ${count} signed 32-bit integers`);
    return snapshot;
}
