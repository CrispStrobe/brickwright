// SPDX-License-Identifier: BSD-3-Clause
// Version 1 of the compiled graphics ABI. No DOM, Node or renderer dependency.
export const GRAPHICS_ABI_VERSION = 1;
export const DEFAULT_GRAPHICS_REQUESTS = 100000;
export const MAX_GRAPHICS_REQUESTS = 1000000;
export const GRAPHICS_OPERATIONS = Object.freeze({
    POINT: 1, TINT: 2, INKEY: 3, GET: 4, MOUSE: 5, WAIT: 6,
    SOUND: 7, ENVELOPE: 8, SOUND_OFF: 9, MOUSE_ON: 10, MOUSE_OFF: 11, MOUSE_TO: 12
});
const counts = [[2, 1], [2, 1], [1, 1], [0, 1], [0, 3], [1, 0],
    [4, 0], [14, 0], [0, 0], [1, 0], [0, 0], [2, 0]];
export function graphicsOperation(operation) {
    if (!Number.isInteger(operation) || operation < 1 || operation > counts.length)
        throw new RangeError('Unknown compiled graphics operation');
    const [argumentsCount, resultsCount] = counts[operation - 1];
    return {argumentsCount, resultsCount};
}
export function graphicsValues(values, count, label = 'graphics values') {
    if ((!Array.isArray(values) && !(values instanceof Int32Array)) || values.length !== count)
        throw new TypeError(`${label} must contain exactly ${count} signed 32-bit integers`);
    const snapshot = Array.from(values);
    if (snapshot.some(value => !Number.isInteger(value) || value < -2147483648 || value > 2147483647))
        throw new TypeError(`${label} must contain exactly ${count} signed 32-bit integers`);
    return snapshot;
}
