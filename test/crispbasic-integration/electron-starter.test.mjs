// SPDX-License-Identifier: BSD-3-Clause
// The CrispBASIC integration job already installs the pinned Emscripten SDK.
// Keep the ordinary source suite independent of a local C toolchain.
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
import {compiled, run} from '../helpers/electron-starter.mjs';

const emcc = fileURLToPath(new URL('../../packages/crisp-basic/.build/emsdk/upstream/emscripten/emcc', import.meta.url));
const local = process.env.WASI_SDK_PATH || process.env.WASI_CC || process.env.EMCC;

test('Starter data crosses the real source, WASI and Brickwright workers', {
    skip: !local && !existsSync(emcc), timeout: 240000
}, async t => {
    if (!local) {
        process.env.EMCC = emcc;
        t.after(() => { delete process.env.EMCC; });
    }
    let seed = {};
    for (const [id, start, edit] of [
        ['piano', 'A SQ', 'DQ'],
        ['keyboard', '1xas\tQ', '1as\tQ'],
        ['patterns', '34SFQ', 'BQ'],
        ['turtle', 'SQUARE\nGRID\nF 3\nQ\n', 'R 90; F 5\nQ\n']
    ]) {
        const en = id + '-en-expanded', de = id + '-de-expanded';
        const original = run(en, start, seed);
        const first = await compiled(de, id === 'turtle' ? 'Q\n' : 'Q', 'wasm32-wasi', original);
        assert.deepEqual(first.state[id], original.state[id], id + ' reopen');
        const second = await compiled(en, edit, 'wasm32-brickwright', first);
        const expected = run(en, edit, first);
        assert.deepEqual(second.state[id], expected.state[id], id + ' edit');
        seed = {state: JSON.parse(JSON.stringify(second.state))};
    }
    assert.equal(seed.state.piano['pianoTotal%'], 4);
    assert.equal(seed.state.keyboard['learn%'][1], 4);
    assert.equal(seed.state.patterns['patternPair$'], '34');
    assert.equal(seed.state.turtle.turtleX, 6);
    assert.equal(seed.state.turtle.turtleY, 4);
});
