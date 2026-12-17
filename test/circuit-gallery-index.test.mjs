// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {circuitGalleryExample, normalizeDeviceId, resolveExampleBench} from '../overlay/scratch-gui/src/lib/example-bench.js';
import {crispLibCircuitExamples} from '../overlay/scratch-gui/src/lib/code-example-stage.js';
import {crispLibExampleGallery, resolveCrispLibGalleryChoice} from '../overlay/scratch-gui/src/lib/crisplib-example-gallery.js';
import {scopeAfter} from './helpers/js-scope.mjs';

const source = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/circuit-tab.jsx', import.meta.url), 'utf8');
const body = scopeAfter(source, 'async loadExamples ()');
const circuitCLI = new URL('../scripts/circuit-examples.mjs', import.meta.url);
const circuitRoot = new URL('../overlay/scratch-gui/examples/', import.meta.url);

test('every Circuit gallery chip choice points to a persistent circuit paired with the example', () => {
    const catalog = JSON.parse(readFileSync(new URL('index.json', circuitRoot)));
    const examples = catalog.map(circuitGalleryExample).filter(Boolean);
    for (const example of examples) {
        const {id, authored, devices, files} = example;
        if (files.cardiac) continue;
        for (const chip of devices.length ? devices : [null]) {
            const bench = resolveExampleBench(example, chip, authored);
            assert.ok(bench.path, `${id} has a bench for ${chip}`);
            const circuit = JSON.parse(readFileSync(new URL(bench.path, circuitRoot)));
            assert.ok(Array.isArray(circuit.parts), `${id} has circuit parts for ${chip}`);
        }
    }
    assert.deepEqual(examples.find(example => example.id === 'pico01-blink').devices, ['pico']);
    assert.deepEqual(examples.find(example => example.id === '79-a2-sampler').devices,
        ['stc89c52rc', 'stc12c5a60s2', 'stc15f2k60s2']);
    assert.equal(examples.some(example => example.id === 'mb01-display'), false);
});

test('CrispLib circuit cards group the same wired language variants used by the Code editor', () => {
    const examples = crispLibCircuitExamples();
    assert.deepEqual(examples.find(example => example.id === 'crisplib-pwm').variants.map(variant => variant.label),
        ['CrispBASIC', 'ACK EM BASIC', 'CrispLogo', 'Cowgol', 'ACK Pascal']);
    for (const example of examples) {
        for (const {codeExample} of example.variants) {
            assert.ok(example.devices.includes(codeExample.machine), codeExample.id);
            assert.ok(codeExample.source.trim(), codeExample.id);
            const circuit = JSON.parse(readFileSync(new URL(
                `../overlay/scratch-gui/${example.artworkSource}`, import.meta.url)));
            assert.ok(Array.isArray(circuit.parts) && circuit.parts.length > 0, codeExample.circuitPath);
        }
    }
});

test('the scrolling MAX7219 example offers Pseudocode and the five editable language routes', () => {
    const catalog = JSON.parse(readFileSync(new URL('index.json', circuitRoot)));
    const examples = catalog.map(circuitGalleryExample).filter(Boolean);
    const gallery = crispLibExampleGallery(examples, crispLibCircuitExamples());
    const card = gallery.find(example => example.id === 'disp-led-matrix');
    assert.equal(gallery.some(example => example.id === 'crisplib-max7219-scroll'), false);
    assert.deepEqual(card.variants.map(variant => variant.label),
        ['Pseudocode', 'CrispBASIC', 'ACK EM BASIC', 'CrispLogo', 'Cowgol', 'ACK Pascal']);
    const pseudocode = resolveCrispLibGalleryChoice(card, {device: 'pico', variant: 'pseudocode'});
    assert.equal(pseudocode.example.files.program, 'disp-led-matrix/program.bw');
    assert.equal(resolveExampleBench(pseudocode.example, 'pico').path, 'disp-led-matrix/circuit.pico.json');
    for (const variant of card.variants.slice(1)) {
        assert.match(variant.codeExample.source, /matrixrow/i);
        for (const device of variant.availableDevices) {
            const route = resolveCrispLibGalleryChoice(card, {device, variant: variant.id});
            assert.equal(route.example, card, route.error);
            assert.equal(route.options.device, device);
            assert.equal(route.options.variant, variant.id);
        }
        assert.match(resolveCrispLibGalleryChoice(card, {device: 'attiny85', variant: variant.id}).error, /no .* route/);
    }
});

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

test('Circuit Gallery skips malformed and duplicate rows and retries a synchronous fetch failure', async () => {
    const first = {id: 'blink', title: 'First'};
    const second = {id: 'button', title: 'Second'};
    let requests = 0;
    const loadExamples = new Function('fetch', 'pt', `return async function () ${body}`)(() => {
        if (++requests === 1) throw new Error('Fetcher unavailable');
        return {ok: true, json: async () => [null, first, {id: 'blink'}, {id: 42}, {id: ''}, {id: 'bad', devices: {}}, second]};
    }, (_locale, key, {message}) => `${key}: ${message}`);
    const host = {props: {locale: 'en'}, state: {}, _markReactUpdate () {}, setState (update) {
        Object.assign(this.state, typeof update === 'function' ? update(this.state) : update);
    }};

    assert.equal(await loadExamples.call(host), null);
    assert.match(host.state.examplesError, /Fetcher unavailable/);
    assert.deepEqual(await loadExamples.call(host), [first, second]);
    assert.equal(host.state.examplesError, null);
});
