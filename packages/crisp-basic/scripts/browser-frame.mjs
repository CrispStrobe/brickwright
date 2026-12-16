// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {isDeepStrictEqual} from 'node:util';

/** Wait for required anchors and, when supplied, the exact reference frame.
 * Each capture must return all pixels and the hash from the same screenshot.
 * Stable partial frames are not evidence of completed browser presentation.
 */
export async function waitForBrowserFrame(capture, {pixels, expectedFrame, attempts = 8, label = 'browser frame'}) {
    if (!Number.isSafeInteger(attempts) || attempts < 1)
        throw new RangeError('Browser frame attempts must be a positive safe integer');
    let frame;
    for (let count = 1; count <= attempts; ++count) {
        frame = await capture();
        if (isDeepStrictEqual(frame.pixels, pixels) &&
            (expectedFrame === undefined || isDeepStrictEqual(frame, expectedFrame)))
            return {frame, attempts: count};
    }
    try {
        assert.deepEqual(frame.pixels, pixels, `${label}: RGBA anchors did not match after ${attempts} captures`);
        assert.deepEqual(frame, expectedFrame, `${label}: complete frame did not match after ${attempts} captures`);
    } catch (error) {
        // Keep the entire last screenshot receipt even when the assertion's
        // focused diff is between its anchor arrays.
        error.lastFrame = frame;
        throw error;
    }
}
