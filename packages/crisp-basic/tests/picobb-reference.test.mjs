// The PicoBB qualification anchors, checked against the real WASM interpreter
// and the deterministic reference host restricted to the pins the PicoBB
// route admits. This leg needs the built engine; a missing build fails.
import assert from 'node:assert/strict';
import {access, readFile} from 'node:fs/promises';
import test from 'node:test';
import {createWasmSession, createTargetSimulationHost} from '../browser.mjs';
import {PICOBB_CRISPBASIC_PINS} from '../pico/picobb-library.mjs';
import {PICOBB_CORPUS, referenceTransitions} from '../pico/qualification-corpus.mjs';

const moduleURL = new URL('../.build/wasm/crispbasic.mjs', import.meta.url);

test('the reference leg requires the actual built WASM engine', async () => {
    await access(moduleURL);
});

for (const entry of PICOBB_CORPUS) {
    test(`${entry.id}: reference output, pad transitions and delay deadlines match the fixed anchors`, async t => {
        const source = await readFile(new URL('../' + entry.file, import.meta.url), 'utf8');
        let host;
        const session = createWasmSession({moduleURL, simulation: {createHost () {
            host = createTargetSimulationHost('pico', {schemaVersion: 1, pins: [...PICOBB_CRISPBASIC_PINS],
                inputs: entry.inputs});
            return host;
        }}});
        t.after(() => session.dispose());
        const result = await session.run(source, {filename: entry.file.split('/').pop()});
        assert.equal(result.status, 'completed', JSON.stringify(result.error));
        assert.equal(result.text, entry.text);
        assert.deepEqual(referenceTransitions(host.trace), entry.transitions);
        assert.deepEqual(host.trace.filter(event => event.type === 'delay' && event.milliseconds > 0)
            .map(event => event.atMs), entry.deadlines);
    });
}
