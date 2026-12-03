// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {normalizeDeviceId} from '../overlay/scratch-gui/src/lib/example-bench.js';
import {scopeAfter} from './helpers/js-scope.mjs';

const source = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/circuit-tab.jsx', import.meta.url), 'utf8');
const body = scopeAfter(source, 'async loadExamples ()');
const circuitCLI = new URL('../scripts/circuit-examples.mjs', import.meta.url);

test('the checked-in Circuit Gallery uses the same loader as the overlay', () => {
    const mirror = readFileSync(new URL('../packages/scratch-gui/src/components/tw-pseudocode/circuit-tab.jsx', import.meta.url), 'utf8');
    assert.equal(scopeAfter(mirror, 'async loadExamples ()'), body);
});

test('the Circuit CLI device filter includes the authored bench when no variant is indexed', () => {
    const cli = readFileSync(circuitCLI, 'utf8');
    const selectBenches = new Function('join', 'normalizeDeviceId',
        `return function (catalog, id, selectedDevice) ${scopeAfter(cli, 'function selectBenches')}`)(join, normalizeDeviceId);
    const catalog = JSON.parse(readFileSync(new URL('../overlay/scratch-gui/examples/index.json', import.meta.url)));

    const [authored] = selectBenches(catalog, '06-active-low-high', ' STC12C5A60S2 ');
    assert.equal(authored.file, '06-active-low-high/circuit.json');
    assert.equal(authored.expected, '06-active-low-high/EXPECTED.md');
    assert.equal(authored.device, null, 'keep the original audit-ledger identity');
    assert.deepEqual(selectBenches(catalog, '06-active-low-high', 'arduino-uno'), []);

    for (const id of ['05-counter', 'arduino-sk-p09-motorized-pinwheel']) {
        const {authored: target, benches} = catalog.find(entry => entry.id === id);
        const rows = selectBenches(catalog, id, target);
        assert.deepEqual(rows.map(({device, file}) => [device, file]), [[target, benches[target]]]);
    }

    const shared = {id: 'shared', authored: 'arduino-uno', files: {circuit: 'shared.json'}, benches: {'arduino-nano': 'shared.json'}};
    assert.deepEqual(selectBenches([shared], 'shared', 'arduino-uno').map(row => row.file), ['shared.json']);
    assert.deepEqual(selectBenches([shared], 'shared').map(row => row.device), ['arduino-nano']);
});

test('the Circuit CLI refuses a blank device filter before starting any benches', () => {
    const result = spawnSync(process.execPath, [fileURLToPath(circuitCLI), 'test', '--device', '   '], {encoding: 'utf8'});
    assert.equal(result.status, 2);
    assert.match(result.stderr, /--device must name a device/);
});

test('a malformed Circuit Gallery index is reported and the next open retries it', async () => {
    const example = {id: '01-blink'};
    for (const [badIndex, restoredIndex] of [
        [{message: 'temporarily unavailable'}, [example]],
        [{examples: {length: 1}}, {examples: [example]}],
        [null, [example]]
    ]) {
        let requests = 0;
        const loadExamples = new Function('fetch', 'pt', `return async function () ${body}`)(async url => {
            assert.equal(url, 'examples/index.json');
            return {ok: true, json: async () => requests++ ? restoredIndex : badIndex};
        }, (_locale, key, {message}) => `${key}: ${message}`);
        const host = {props: {locale: 'en'}, state: {}, _markReactUpdate () {}, setState (update) {
            Object.assign(this.state, typeof update === 'function' ? update(this.state) : update);
        }};

        assert.equal(await loadExamples.call(host), null);
        assert.match(host.state.examplesError, /^examples\.notVendored:/);
        assert.equal(host.state.examples, undefined);
        assert.deepEqual(await loadExamples.call(host), [example]);
        assert.equal(host.state.examplesError, null);
        assert.deepEqual(await loadExamples.call(host), [example]);
        assert.equal(requests, 2);
    }
});
