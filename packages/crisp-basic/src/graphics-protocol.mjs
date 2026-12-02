// SPDX-License-Identifier: BSD-3-Clause
// Append-only operation revisions of the compiled graphics ABI. No DOM, Node
// or renderer dependency; the five-i32 import signature remains version 1.
export const GRAPHICS_ABI_VERSION = 1;
export const GRAPHICS_ABI_REVISION = 2;
export const DEFAULT_GRAPHICS_REQUESTS = 100000;
export const MAX_GRAPHICS_REQUESTS = 1000000;
export const MAX_GRAPHICS_TEXT_BYTES = 65536;
export const GRAPHICS_OPERATIONS = Object.freeze({
    POINT: 1, TINT: 2, INKEY: 3, GET: 4, MOUSE: 5, WAIT: 6,
    SOUND: 7, ENVELOPE: 8, SOUND_OFF: 9, MOUSE_ON: 10, MOUSE_OFF: 11, MOUSE_TO: 12,
    POS: 13, VPOS: 14, SCREEN_GET: 15, WIDTH: 16
});
const counts = [[2, 1], [2, 1], [1, 1], [0, 1], [0, 3], [1, 0],
    [4, 0], [14, 0], [0, 0], [1, 0], [0, 0], [2, 0], [0, 1], [0, 1], [2, 1], [null, 1]];
export function graphicsOperation(operation) {
    if (!Number.isInteger(operation) || operation < 1 || operation > counts.length)
        throw new RangeError('Unknown compiled graphics operation');
    const [argumentsCount, resultsCount] = counts[operation - 1];
    return {argumentsCount, resultsCount, ...(operation === GRAPHICS_OPERATIONS.WIDTH
        ? {argumentType: 'bytes', maxArguments: MAX_GRAPHICS_TEXT_BYTES} : {})};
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
