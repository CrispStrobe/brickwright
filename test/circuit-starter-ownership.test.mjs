// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {setImmediate as nextTurn} from 'node:timers/promises';
import {createMachineLaunchControl} from '../overlay/scratch-gui/src/lib/bw-machines/machine-launch-control.js';
import {circuitGalleryExample, isAtmega328pCircuitFirmware, normalizeDeviceId} from '../overlay/scratch-gui/src/lib/example-bench.js';
import {balancedFrom} from './helpers/js-scope.mjs';

const source = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/circuit-tab.jsx', import.meta.url), 'utf8');
const cancelled = {ok: false, cancelled: true};
const wired = {id: 'wired', files: {circuit: 'wired/circuit.json'}};
const led = {id: 'led', files: {circuit: 'led/circuit.json'}};
const lego = {id: 'lego', files: {program: 'lego/program.bw', controller: 'lego/controller.json'}};
const responses = url => ({ok: true, json: async () => ({parts: [{id: url.split('/')[1], kind: 'led'}], wires: []})});

const methods = ['loadStarterJourney', 'loadExample', 'loadProgramOnlyStarter', 'loadExampleProgram',
    'applyControllerLayout', 'loadCardiacExample'].map(name => {
    const start = source.indexOf(`    async ${name} (`);
    assert.ok(start >= 0);
    const brace = source.indexOf(') {', start) + 2;
    return source.slice(start, brace) + balancedFrom(source, brace, '{', '}');
});
const readyStart = source.indexOf('    handleWiredBootReady = (data, board, result) => {');
assert.ok(readyStart >= 0);
const readyBody = source.indexOf('{', readyStart);
methods.push(source.slice(readyStart, readyBody) + balancedFrom(source, readyBody, '{', '}') + ';');

function fixture (options = {}) {
    const events = [];
    const window = {dispatchEvent: event => events.push(event)};
    const host = new Function('window', 'fetch', 'confirmAsync', 'navigator', 'circuitGalleryExample', 'isAtmega328pCircuitFirmware', 'normalizeDeviceId',
        'createMachineLaunchControl', `return new class {${methods.join('\n')}};`)(window, options.fetch || responses, options.confirm || (() => true),
        {language: 'en'}, circuitGalleryExample, isAtmega328pCircuitFirmware, normalizeDeviceId, createMachineLaunchControl);
    host.state = {};
    host.load = options.load || (async () => {});
    host.loadExamples = options.catalog || (async () => [wired, lego]);
    if (!options.useProgramLoader) {
        host.loadExampleProgram = options.program || (async () => assert.fail('superseded program imported'));
    }
    if (!options.useControllerLoader) host.applyControllerLayout = options.controller || (async () => false);
    host.readStc = () => null;
    host.activateCp1Circuit = host.selectKim1 = host.retireCircuitDebugger = host.showControllerDock = () => {};
    host.publishExampleTitle = example => { host.title = example.id; };
    host.setState = (patch, callback) => {
        Object.assign(host.state, typeof patch === 'function' ? patch(host.state) : patch);
        callback?.();
    };
    const journey = async (exampleId, options) => {
        let result;
        await host.loadStarterJourney({detail: {exampleId, ...options, onResult: detail => { result = detail; }}});
        return result;
    };
    return {host, events, journey};
}

for (const stage of ['catalog', 'designer']) {
    test(`a starter waiting for the ${stage} cannot replace a newer gallery circuit`, async () => {
        const ready = Promise.withResolvers();
        const waiting = Promise.withResolvers();
        const wait = () => { waiting.resolve(); return ready.promise; };
        const {host, journey} = fixture(stage === 'catalog' ? {catalog: wait} : {load: wait});
        const older = journey('wired', stage === 'designer' ? {prepareWiredSource: true} : {});
        await waiting.promise;
        try {
            assert.equal((await host.loadExample(led)).ok, true);
        } finally {
            ready.resolve([wired, lego]);
        }
        assert.deepEqual(await older, cancelled);
        assert.equal(host.title, 'led');
        assert.equal(host.state.circuitData.parts[0].id, 'led');
        assert.equal(host.state.examplesError, null);
    });
}

for (const outcome of ['ready', 'superseded', 'failed']) {
    test(`opening a native gallery ROM waits for the designer when ${outcome}`, async () => {
        const native = new URL('../overlay/scratch-gui/native-examples/', import.meta.url);
        const id = outcome === 'ready' ? 'crisplib-via-gpio-peripherals-ack-basic' :
            'crisplib-via-spi-sensors-crispbasic';
        const example = JSON.parse(readFileSync(new URL('index.json', native))).find(row => row.id === id);
        const image = Uint8Array.from(readFileSync(new URL(example.files.rom, native)));
        const ready = Promise.withResolvers();
        const waiting = Promise.withResolvers();
        const romRequests = [];
        let designerLoad;
        const {host, events, journey} = fixture({
            catalog: async () => [example],
            load: () => {
                waiting.resolve();
                return (designerLoad ??= ready.promise.then(() => {
                    if (outcome === 'failed') host.state.error = 'Circuit designer unavailable';
                    else host.state.Designer = {supportsWiredExampleBoot: true};
                }));
            },
            fetch: url => {
                if (url === `examples/${example.files.circuit}`) {
                    return {ok: true, json: async () => JSON.parse(readFileSync(new URL(example.files.circuit, native)))};
                }
                if (url === `examples/${example.files.rom}`) {
                    romRequests.push(url);
                    return {ok: true, arrayBuffer: async () => image.buffer};
                }
                return responses(url);
            }
        });
        const opening = journey(example.id);
        await waiting.promise;
        await nextTurn();
        try {
            assert.deepEqual(romRequests, []);
            assert.deepEqual(events, []);
            if (outcome === 'superseded') assert.equal((await host.loadExample(led)).ok, true);
        } finally { ready.resolve(); }
        const result = await opening;
        assert.deepEqual(events, []);
        if (outcome === 'ready') {
            assert.deepEqual(result, {ok: true});
            assert.equal(romRequests.length, 1);
            assert.equal(host._wiredExample.data, host.state.circuitData);
            assert.equal(host._wiredExample.media.kind, 'eater6502');
            assert.equal(host._wiredExample.media.machinePreset, 'ack-eater65c02');
            assert.deepEqual(host._wiredExample.media.bytes, image);
            assert.equal(host._wiredExample.media.startPaused, true);
        } else {
            assert.deepEqual(romRequests, []);
            assert.ok(!host._wiredExample);
            if (outcome === 'superseded') {
                assert.deepEqual(result, cancelled);
                assert.equal(host.title, 'led');
            } else {
                assert.deepEqual(result, {ok: false, error: 'Circuit designer unavailable'});
                assert.equal(host.title, undefined);
            }
        }
    });
}

const galleryRom = {id: 'wired-rom', files: {circuit: 'wired-rom/board.json', rom: 'wired-rom/boot.rom'}};
const romBoard = {parts: [{id: 'cpu', kind: 'z80'}], wires: []};

function romFixture (options = {}) {
    return fixture({
        catalog: async () => [galleryRom, wired, lego],
        fetch: url => {
            if (url.endsWith('board.json')) return {ok: true, json: async () => romBoard};
            if (url.endsWith('boot.rom')) {
                options.onRom?.();
                return options.missingRom ? {ok: false, status: 404} :
                    {ok: true, arrayBuffer: async () => Uint8Array.of(0x76).buffer};
            }
            return responses(url);
        }
    });
}

test('Machines wired launch refuses a functional ROM fallback before applying the example', async () => {
    const {host, events, journey} = romFixture({onRom: () => assert.fail('requested fallback ROM')});
    host.state.Designer = {supportsWiredExampleBoot: false};
    const oldBoard = host.state.circuitData = {parts: [{id: 'previous-board'}]};
    assert.deepEqual(await journey(galleryRom.id, {requireWired: true}), {
        ok: false, cancelled: false, error: 'This example has no available wired firmware route.'
    });
    assert.equal(host.state.circuitData, oldBoard);
    assert.deepEqual(events, []);
});

test('legacy Circuit gallery ROM can still boot functional media', async () => {
    const {host, events, journey} = romFixture();
    host.state.Designer = {supportsWiredExampleBoot: false};
    assert.deepEqual(await journey(galleryRom.id), {ok: true});
    assert.equal(events.find(event => event.type === 'bw-machine-media-load')?.detail.kind, 'z80');
});

test('Machines wired launch can open a bare circuit and refuses program-only handoffs', async () => {
    const {host, events, journey} = romFixture();
    assert.deepEqual(await journey('wired', {requireWired: true}), {ok: true});
    const oldBoard = host.state.circuitData;
    const error = 'A wired launch requires a Circuit example.';
    assert.deepEqual(await journey('lego', {requireWired: true}), {ok: false, cancelled: false, error});
    assert.deepEqual(await journey('wired', {requireWired: true, mode: 'program-only'}), {ok: false, error});
    assert.equal(host.state.circuitData, oldBoard);
    assert.deepEqual(events, []);
});

test('Machines wired ROM reports the failed download before installing the circuit', async () => {
    const {host, events, journey} = romFixture({missingRom: true});
    host.state.Designer = {supportsWiredExampleBoot: true};
    assert.deepEqual(await journey(galleryRom.id, {requireWired: true}), {
        ok: false, cancelled: false, error: 'Could not load wired firmware (HTTP 404)'
    });
    assert.equal(host.state.circuitData, undefined);
    assert.deepEqual(events, []);
});

for (const outcome of ['attached', 'failed', 'cancelled']) {
    test(`Machines wired ROM completes when attachment is ${outcome}`, async () => {
        const {host, events, journey} = romFixture();
        const aborter = new AbortController();
        host.state.Designer = {supportsWiredExampleBoot: true};
        host.props = {vm: {runtime: {}}};
        let ended = false;
        const opening = journey(galleryRom.id, {requireWired: true, signal: aborter.signal})
            .then(result => { ended = true; return result; });
        try {
            await nextTurn();
            assert.ok(host._wiredExample);
            assert.equal(ended, false);
            const board = {};
            if (outcome === 'failed') {
                host.handleWiredBootReady(host.state.circuitData, null, {ok: false, reasons: ['ROM socket disconnected']});
                assert.deepEqual(await opening, {ok: false, cancelled: false, error: 'ROM socket disconnected'});
                assert.deepEqual(events, []);
            } else {
                host.handleWiredBootReady(host.state.circuitData, board, {ok: true});
                const media = events.find(event => event.type === 'bw-machine-media-load')?.detail;
                assert.equal(media?.wiredZ80Board, board);
                assert.equal(ended, false);
                if (outcome === 'attached') media.bootCompletion.resolve();
                else aborter.abort();
                assert.deepEqual(await opening, outcome === 'attached' ? {ok: true} : cancelled);
            }
            assert.equal(host.title, outcome === 'attached' ? galleryRom.id : undefined);
        } finally {
            aborter.abort();
        }
    });
}

test('closing Machines aborts the Circuit example download without reporting a load error', async () => {
    const request = new AbortController();
    const fetching = Promise.withResolvers();
    const {host, journey} = fixture({fetch: (_url, {signal}) => {
        assert.equal(signal, request.signal);
        const download = new Promise((resolve, reject) => {
            signal.addEventListener('abort', () => reject(signal.reason), {once: true});
        });
        fetching.resolve();
        return download;
    }});
    const opening = journey('wired', {signal: request.signal, isCurrent: () => !request.signal.aborted});
    await Promise.race([fetching.promise, opening.then(() => assert.fail('download did not receive the signal'))]);
    request.abort();
    assert.deepEqual(await opening, cancelled);
    assert.equal(host.state.loadingExample, null);
    assert.equal(host.state.examplesError, null);
    assert.equal(host.title, undefined);
});

for (const [mode, file] of [
    ['program-only', 'program'], ['program-only', 'controller'],
    ['wired', 'program'], ['wired', 'controller'], ['wired', 'cardiac'], ['wired', 'deck']
]) {
    test(`aborting a ${mode} starter stops its ${file} download`, async () => {
        const request = new AbortController();
        const fetching = Promise.withResolvers();
        const files = mode === 'wired' ? {circuit: 'board.json'} : {program: 'program.bw'};
        if (file === 'cardiac' || file === 'deck') files.cardiac = 'listing.txt';
        files[file] ||= `${file}.json`;
        const target = `examples/${files[file]}`;
        const example = {id: 'abort-download', files};
        const {host, events, journey} = fixture({
            catalog: async () => [example],
            useProgramLoader: file === 'program',
            useControllerLoader: file === 'controller',
            program: async () => {},
            fetch: (url, {signal}) => {
                if (url !== target) {
                    if (url === 'examples/listing.txt') return {ok: true, text: async () => '000 001'};
                    assert.equal(url, 'examples/board.json');
                    return responses(url);
                }
                assert.equal(signal, request.signal);
                const download = new Promise((resolve, reject) => {
                    signal.addEventListener('abort', () => reject(signal.reason), {once: true});
                });
                fetching.resolve();
                return download;
            }
        });
        host.props = {vm: {runtime: {}, loadProject: () => assert.fail('cancelled program imported')}};
        const launchMode = mode === 'program-only' ? mode : undefined;
        const opening = journey(example.id, {mode: launchMode, signal: request.signal});
        await Promise.race([fetching.promise, opening.then(() => assert.fail('download did not receive the signal'))]);
        request.abort();
        assert.deepEqual(await opening, cancelled);
        assert.equal(host.state.loadingExample, null);
        assert.equal(host.state.examplesError, null);
        assert.equal(host.state.circuitData, undefined);
        assert.deepEqual(events, []);
    });
}

test('wired firmware already sent to the debugger keeps the Machines abort signal', async () => {
    const request = new AbortController();
    const {host, events, journey} = fixture({fetch: async () => ({ok: true,
        json: async () => ({parts: [{id: 'cpu', kind: 'z80'}], wires: []})})});
    host.state.Designer = {supportsWiredExampleBoot: true};
    host.props = {vm: {runtime: {}}};
    const pending = journey('wired', {circuitFirmware: {kind: 'z80', slotId: 'rom', bytes: Uint8Array.of(0)},
        signal: request.signal, isCurrent: () => !request.signal.aborted});
    try {
        await nextTurn();
        assert.ok(host._wiredExample);
        const board = {};
        host.handleWiredBootReady(host.state.circuitData, board, {ok: true});
        const media = events.find(event => event.type === 'bw-machine-media-load')?.detail;
        assert.equal(media?.wiredZ80Board, board);
        const control = media.launchControl;
        assert.equal(control?.signal, request.signal);
        request.abort();
        assert.deepEqual(await pending, cancelled);
        assert.equal(control.cancelled, true);
        assert.equal(control.signal, null);
        assert.equal(control.isCurrent, null);
        assert.equal(host.title, undefined);
    } finally { request.abort(); }
});

test('clicking a starter claims ownership before its catalog request completes', async () => {
    const circuit = Promise.withResolvers();
    const catalog = Promise.withResolvers();
    const {host, journey} = fixture({catalog: () => catalog.promise,
        fetch: url => url === 'examples/led/circuit.json' ? circuit.promise : responses(url)});
    const older = host.loadExample(led);
    const newer = journey('wired');
    circuit.resolve(responses('examples/led/circuit.json'));
    try {
        assert.deepEqual(await older, cancelled);
    } finally {
        catalog.resolve([wired]);
    }
    assert.deepEqual(await newer, {ok: true});
    assert.equal(host.title, 'wired');
});

test('a Code variant can open a child circuit under its existing gallery request', async () => {
    const {host, journey} = fixture();
    const galleryRequest = host._galleryExampleRequest = {};
    const isCurrent = () => host._galleryExampleRequest === galleryRequest;
    assert.deepEqual(await journey('wired', {galleryRequest, isCurrent}), {ok: true});
    assert.equal(host._galleryExampleRequest, galleryRequest);
    assert.equal(host.title, 'wired');
    assert.deepEqual(await journey('lego', {galleryRequest: {}}), cancelled);
    assert.equal(host._galleryExampleRequest, galleryRequest);
    assert.equal(host.title, 'wired');
});

for (const outcome of ['declined', 'download failed', 'opened']) {
    test(`a Circuit example ends the previous Controller session only when it is committed (${outcome})`, async () => {
        const actions = [];
        const {host, journey} = fixture({
            catalog: async () => [{...wired, files: {...wired.files, program: 'program.bw'}}],
            confirm: () => { actions.push('confirm'); return outcome !== 'declined'; },
            fetch: url => {
                actions.push('download');
                return outcome === 'download failed' ? {ok: false, status: 404} : responses(url);
            },
            program: async () => {}
        });
        host.announceMachineChange = () => actions.push('stop previous Controller');
        assert.equal((await journey(wired.id)).ok, outcome === 'opened');
        assert.deepEqual(actions, outcome === 'declined' ? ['confirm'] : outcome === 'download failed' ?
            ['confirm', 'download'] : ['confirm', 'download', 'stop previous Controller']);
    });
}

test('accepting a superseded LEGO replacement prompt does not import the program', async () => {
    const dialog = Promise.withResolvers();
    const prompted = Promise.withResolvers();
    const {host, journey} = fixture({confirm: () => { prompted.resolve(); return dialog.promise; }});
    const older = journey('lego', {mode: 'program-only'});
    await prompted.promise;
    try {
        assert.equal((await host.loadExample(led)).ok, true);
    } finally {
        dialog.resolve(true);
    }
    assert.deepEqual(await older, cancelled);
    assert.equal(host.title, 'led');
    assert.equal(host.state.examplesError, null);
});

test('a late program-only Controller layout cannot change the newer dock or report an old error', async () => {
    const layout = Promise.withResolvers();
    const loading = Promise.withResolvers();
    const {host, events, journey} = fixture({program: async () => {}, controller: async (example, {isCurrent} = {}) => {
        if (example !== lego) return false;
        loading.resolve();
        await layout.promise;
        if (isCurrent?.() !== false) throw new Error('old layout failed');
    }});
    const older = journey('lego', {mode: 'program-only'});
    await loading.promise;
    try {
        assert.equal((await host.loadExample(led)).ok, true);
    } finally {
        layout.resolve();
    }
    assert.deepEqual(await older, cancelled);
    assert.equal(host.state.examplesError, null);
    assert.equal(host.title, 'led');
    assert.deepEqual(events, []);
});

test('caller cancellation reaches a program-only import while its source is pending', async () => {
    const program = Promise.withResolvers();
    const started = Promise.withResolvers();
    let current = true;
    const {host, events, journey} = fixture({program: async (example, pick, isCurrent) => {
        started.resolve();
        await program.promise;
        assert.equal(isCurrent?.(), false);
    }});
    const opening = journey('lego', {mode: 'program-only', isCurrent: () => current});
    await started.promise;
    current = false;
    program.resolve();
    assert.deepEqual(await opening, cancelled);
    assert.equal(host.state.loadingExample, null);
    assert.equal(host.title, undefined);
    assert.deepEqual(events, []);
});

test('the current LEGO starter applies its program and opens its Controller', async () => {
    const {host, events, journey} = fixture({
        program: async (example, pick, isCurrent) => {
            assert.equal(example, lego);
            assert.equal(pick, null);
            assert.equal(isCurrent(), true);
        },
        controller: async (example, {required, isCurrent}) => {
            assert.equal(example, lego);
            assert.equal(required, true);
            assert.equal(isCurrent(), true);
            return true;
        }
    });
    assert.deepEqual(await journey('lego', {mode: 'program-only'}), {ok: true});
    assert.equal(host.title, 'lego');
    assert.equal(host.state.loadingExample, null);
    assert.deepEqual(events.map(event => event.detail), [
        {key: 'bw-stage-circuit', value: '1'}, {key: 'bw-debug-dock', value: 'controller'}
    ]);
});

test('starting a newer journey releases a pending Microtronic handoff before the catalog arrives', async () => {
    const catalog = Promise.withResolvers();
    const {host, journey} = fixture({catalog: () => catalog.promise});
    let cancelledHandoffs = 0;
    host._cancelMicrotronicExample = () => {
        cancelledHandoffs++;
        host._cancelMicrotronicExample = null;
    };
    assert.deepEqual(await journey('wired', {isCurrent: () => false}), cancelled);
    assert.equal(cancelledHandoffs, 0);
    const loading = journey('wired');
    assert.equal(cancelledHandoffs, 1);
    catalog.resolve([wired]);
    assert.deepEqual(await loading, {ok: true});
});
