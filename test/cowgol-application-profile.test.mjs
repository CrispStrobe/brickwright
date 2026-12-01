// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {assertCowgolMemory} from '../overlay/scratch-gui/static/cowgol-application/memory.mjs';
import {createCowgolWasmWorkerSource} from '../overlay/scratch-gui/src/lib/code-execution-workers.js';

test('the Cowgol command host is the source pinned on main', async () => {
    const pin = new URL('../overlay/scratch-gui/static/cowgol-application/application-host.mjs', import.meta.url);
    assert.equal(createHash('sha256').update(await readFile(pin)).digest('hex'),
        'c7f07eee7034874f02e9b2facb1a7f3ed8241045da5dda3514e0ab57d4e7178f');
    const source = createCowgolWasmWorkerSource('http://bw.test/project/editor.html');
    assert.match(source, /http:\/\/bw.test\/project\/static\/cowgol-application\/application-host.mjs/);
});

test('Cowgol validates a fixed bounded memory before instantiating the guest', () => {
    const wasm = memory => Uint8Array.of(0, 97, 115, 109, 1, 0, 0, 0, 5, memory.length, ...memory);
    assert.doesNotThrow(() => assertCowgolMemory(wasm([1, 1, 1, 1])));
    assert.throws(() => assertCowgolMemory(wasm([1, 0, 1])), /fixed/);
    assert.throws(() => assertCowgolMemory(wasm([1, 1, 1, 2])), /fixed/);
    assert.throws(() => assertCowgolMemory(wasm([1, 1, 129, 4, 129, 4])), /32 MiB/);
    assert.throws(() => assertCowgolMemory(wasm([1, 1, 128])), /Malformed/);
});
