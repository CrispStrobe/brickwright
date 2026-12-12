// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {runCompiledWasm} from '../../packages/crisp-basic/src/compiled-wasm.mjs';
import {graphicsOperation, GRAPHICS_OPERATIONS as op} from '../../packages/crisp-basic/src/graphics-protocol.mjs';
import * as api from '../../packages/crisp-basic/examples/electron-starter/web/learning.mjs';
import {liveListing} from '../../scripts/lib/electron-z80.mjs';
import {LiveBbcZ80Runner} from '../../overlay/scratch-gui/src/lib/bw-basic/live-bbc-z80.js';
import {z80Book} from '../../overlay/scratch-gui/src/lib/bw-basic/z80-work.js';
import {makeWasmRecords} from '../../overlay/scratch-gui/src/lib/bw-basic/electron-wasm-records.js';

const load = path => readFile(new URL('../../' + path, import.meta.url));
const today = new Date(2026, 11, 10);

export function fixture () {
    const data = new Map();
    const open = () => ({getItem: k => data.get(k), setItem: (k, v) => data.set(k, v), removeItem: k => data.delete(k)});
    const reload = () => z80Book(open, api.progressBook(open));
    const read = id => reload().read(id, '1');
    const count = id => reload().results(id, '1')?.count;
    // A new compiled instance and a fresh book every time. Stub the display
    // here to isolate the record protocol. The Controller tests use real SDL.
    async function play(id, keys, {language = 'en', slot = '1', rememberVisitors, tick, save = true} = {}) {
        const binary = await load('overlay/scratch-gui/static/electron-wasm/' + id + '-' + language + '.wasm.bin');
        const {workspace, commit} = makeWasmRecords({book: reload(), slot, id, rememberVisitors, today});
        let index = 0;
        const result = await runCompiledWasm(gunzipSync(binary), {workspace, onGraphics(operation) {
            if (operation === op.INKEY || operation === op.GET) {
                assert.ok(index < keys.length, 'Extra keyboard read in ' + id);
                tick?.();
                return [keys.charCodeAt(index++) || -1];
            }
            return Array(graphicsOperation(operation).resultsCount).fill(0);
        }});
        assert.equal(result.exitCode, 0, id + ': ' + Buffer.from(result.stderr).toString());
        assert.equal(index, keys.length);
        if (save) commit(result.workspace);
        return result.workspace;
    }
    async function z80(id, keys) {
        const [com, source] = await Promise.all([load('overlay/scratch-gui/static/roms/bbcbasic.com'),
            load('packages/crisp-basic/examples/electron-starter/' + id + '.bas')]);
        const runner = new LiveBbcZ80Runner({com, now: () => 1000}).start(liveListing(source.toString(), id, 'en'),
            {learner: {book: reload(), id, slot: '1', today}});
        for (const key of keys) assert.ok(runner.feedKey(key.charCodeAt(0)));
        const result = runner.runToCompletion();
        assert.ok(result.waiting, result.reason);
    }
    return {data, reload, play, z80, read, count, context: (slot = '1', id = 'intro') => ({book: reload(), api, open, slot, id})};
}
