// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {gunzipSync} from 'node:zlib';
import catalogue from '../overlay/scratch-gui/src/lib/bw-basic/electron-wasm.json' with {type: 'json'};
import {controllerJourneys, packageElectronWasm} from '../scripts/package-electron-wasm.mjs';
import {runCompiledWasmInWorker} from '../packages/crisp-basic/src/compiled-wasm-session.mjs';
import {GRAPHICS_OPERATIONS as op} from '../packages/crisp-basic/src/graphics-protocol.mjs';

const folder = new URL('../overlay/scratch-gui/static/electron-wasm/', import.meta.url);

test('compiled catalogue matches the pinned compiler, editable listings, generated C, gzip and WASM bytes', async () => {
    const {editions} = await packageElectronWasm({check: true});
    assert.equal(editions.length, 38);
    assert.equal(new Set(editions.map(e => e.sourceSha256)).size, 38);
    assert.equal(new Set(editions.map(e => e.sha256)).size, 38);
    for (const entry of editions) {
        assert.ok(entry.gzipBytes < entry.bytes);
        assert.ok(Object.hasOwn(controllerJourneys, entry.id));
    }
});

// Execute the actual distributed bytes in separate sessions. This checks the
// program side of the ABI and output language. The browser suite covers SDL.
async function play({module}, keys) {
    const bytes = gunzipSync(await readFile(new URL(module, folder)));
    const pitches = [];
    let index = 0;
    const result = await runCompiledWasmInWorker(bytes, {
        timeoutMs: 15000, workspace: {},
        onGraphics(operation, args) {
            if (operation === op.GET || operation === op.INKEY) {
                assert.ok(index < keys.length, 'Unexpected input request ' + module);
                return [keys.charCodeAt(index++)];
            }
            if (operation === op.SOUND) pitches.push(args[2]);
            return [];
        }
    });
    assert.equal(result.exitCode, 0, Buffer.from(result.stderr).toString());
    assert.equal(result.stderr.length, 0);
    assert.equal(index, keys.length);
    return {text: Buffer.from(result.stdout).toString('latin1'), pitches};
}

for (const entry of catalogue.editions) {
    test('compiled Controller journey ' + entry.module, async () => {
        const [keys, en, de, pitch] = controllerJourneys[entry.id];
        const {text, pitches} = await play(entry, keys);
        const expected = entry.language === 'de' ? de : en;
        assert.ok(text.includes(expected), 'Missing localized result ' + expected);
        if (pitch !== undefined) assert.ok(pitches.includes(pitch), 'Missing pitch ' + pitch);
    });
}
