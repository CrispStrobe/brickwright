// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {waitForBrowserFrame} from '../scripts/browser-frame.mjs';

const pixels = [[0, 255, 0, 255], [17, 34, 51, 255], [255, 255, 255, 255]];
const complete = {width: 320, height: 200, sha256: 'a'.repeat(64), pixel: pixels[0], pixels};
const partial = {...complete, sha256: 'b'.repeat(64), pixels: [pixels[0], [0, 0, 0, 255], [0, 0, 0, 255]]};

test('two identical incomplete frames do not satisfy the required screenshot anchors', async () => {
    const captures = [partial, partial, complete];
    let calls = 0;
    const result = await waitForBrowserFrame(async () => captures[calls++], {pixels});
    assert.equal(calls, 3);
    assert.equal(result.attempts, 3);
    assert.equal(result.frame, complete);
});

test('persistent wrong anchors exhaust the bound and retain the last frame and mismatch', async () => {
    const last = {...partial, sha256: 'c'.repeat(64)};
    const captures = [partial, partial, last];
    let calls = 0;
    await assert.rejects(waitForBrowserFrame(async () => captures[calls++], {pixels, attempts: 3, label: 'palette'}), error => {
        assert.ok(error instanceof assert.AssertionError);
        assert.match(error.message, /^palette: RGBA anchors did not match after 3 captures(?:\n|$)/);
        assert.equal(error.actual, last.pixels);
        assert.equal(error.expected, pixels);
        assert.equal(error.lastFrame, last);
        return true;
    });
    assert.equal(calls, 3);
});

test('required anchors must coexist in one captured frame', async () => {
    const captures = [
        {...complete, pixels: [pixels[0], [0, 0, 0, 255], pixels[2]]},
        {...complete, pixels: [[0, 0, 0, 255], pixels[1], pixels[2]]}
    ];
    let calls = 0;
    await assert.rejects(waitForBrowserFrame(async () => captures[calls++], {pixels, attempts: 2}), error => {
        assert.ok(error instanceof assert.AssertionError);
        assert.equal(error.lastFrame, captures[1]);
        return true;
    });
    assert.equal(calls, 2);
});

test('matching anchors cannot hide a different full hash or any other reference-frame field', async () => {
    for (const changed of [
        {sha256: 'd'.repeat(64)}, {width: 640}, {height: 400}, {pixel: [1, 2, 3, 255]}
    ]) {
        const wrong = {...complete, ...changed};
        let calls = 0;
        await assert.rejects(waitForBrowserFrame(async () => { calls++; return wrong; },
            {pixels, expectedFrame: complete, attempts: 2, label: 'compiled palette'}), error => {
            assert.ok(error instanceof assert.AssertionError);
            assert.match(error.message, /^compiled palette: complete frame did not match after 2 captures(?:\n|$)/);
            assert.equal(error.actual, wrong);
            assert.equal(error.expected, complete);
            assert.equal(error.lastFrame, wrong);
            return true;
        });
        assert.equal(calls, 2);
    }
});

test('a transient full-hash mismatch can advance to an exact complete frame', async () => {
    const captures = [{...complete, sha256: 'e'.repeat(64)}, structuredClone(complete)];
    let calls = 0;
    const result = await waitForBrowserFrame(async () => captures[calls++], {pixels, expectedFrame: complete});
    assert.equal(calls, 2);
    assert.equal(result.attempts, 2);
    assert.equal(result.frame, captures[1]);
    assert.deepEqual(result.frame, complete);
});

test('capture failure propagates immediately without a retry or replacement error', async () => {
    const failure = new Error('browser screenshot failed');
    let calls = 0;
    await assert.rejects(waitForBrowserFrame(async () => {
        calls++;
        if (calls === 1) return partial;
        throw failure;
    }, {pixels}), error => error === failure);
    assert.equal(calls, 2);
});

test('the default capture budget is eight even when incomplete frames stay identical', async () => {
    let calls = 0;
    await assert.rejects(waitForBrowserFrame(async () => { calls++; return partial; }, {pixels}),
        /browser frame: RGBA anchors did not match after 8 captures/);
    assert.equal(calls, 8);
});

test('invalid capture budgets are refused before capturing a screenshot', async () => {
    for (const attempts of [0, -1, 1.5, NaN, Infinity, -Infinity, '2', null, Number.MAX_SAFE_INTEGER + 1]) {
        let called = false;
        await assert.rejects(waitForBrowserFrame(async () => { called = true; return complete; }, {pixels, attempts}),
            {name: 'RangeError', message: 'Browser frame attempts must be a positive safe integer'});
        assert.equal(called, false);
    }
});
