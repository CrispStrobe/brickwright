/* An example that ships a ROM boots it — the lite half of D7.
 *
 * sb3-creator's three machine benches used to extract a machine cleanly and
 * then boot with ZERO ROM bytes: the bus extract was never the problem, there
 * was simply no image. sb3-creator now builds and declares them
 * (`files.rom` in examples/index.json). This gate covers the other end: when
 * such an example loads, the tab must actually fetch that image and put it on
 * the established media path, instead of leaving the learner to pick a
 * generic preset out of the loader.
 *
 * WHAT THIS FILE DOES NOT DO is restate the rule. An earlier gate in this
 * campaign passed its own rule into the sweep it was auditing, so reverting
 * the code under test left it green. Here the dispatch block is EXTRACTED
 * FROM THE SHIPPED SOURCE and EXECUTED, with fetch and window faked. Delete
 * the block and this file goes red because there is nothing left to run.
 */
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {balancedFrom, scopeAfter} from './helpers/js-scope.mjs';
import {ControllerPanel} from 'bw-board/controller.js';
import {clearControllerPanel, installControllerLayout} from '../overlay/scratch-gui/src/lib/controller-inputs.js';
import {circuitGalleryBindings} from './helpers/circuit-gallery-bindings.mjs';

const ROOT = join(import.meta.dirname, '..');
const TAB = join(ROOT, 'overlay/scratch-gui/src/components/tw-pseudocode/circuit-tab.jsx');

/** The ROM-load block, lifted verbatim out of circuit-tab.jsx. */
function extractBlock () {
    const src = readFileSync(TAB, 'utf8');
    const anchor = src.indexOf('const romPath = ex.files && ex.files.rom;');
    assert.ok(anchor > 0, 'the ROM autoload block is gone from circuit-tab.jsx');
    // Take the WHOLE try/catch, not just the body: the catch is what makes a
    // missing image non-fatal, and a harness that supplied its own would be
    // testing the harness.
    const setupStart = src.indexOf('const circuitFirmware = opts?.circuitFirmware;');
    const setupEnd = src.indexOf('const microtronicPart', setupStart);
    const start = src.lastIndexOf('let wiredMedia = circuitFirmware || null;', anchor);
    const tryStart = src.lastIndexOf('try {', anchor);
    const warn = src.indexOf("console.warn('[brickwright] example ROM load failed'", anchor);
    assert.ok(start > 0 && tryStart > start && warn > anchor, 'the block no longer sits in its own try/catch');
    const end = src.indexOf('}', src.indexOf('\n', warn)) + 1;
    assert.ok(setupStart > 0 && setupEnd > setupStart, 'the wired boot decision is missing');
    const avrStart = src.indexOf('const avrImage = isAtmega328pCircuitFirmware(ex);');
    const avrEnd = src.indexOf(';', avrStart) + 1;
    assert.ok(avrStart > 0 && avrEnd > avrStart && avrEnd < setupStart, 'the AVR image decision is missing');
    const boardMatcher = scopeAfter(src, 'const matchesFirmwareBoard = (part, device) => {');
    return `const matchesFirmwareBoard = (part, device) => ${boardMatcher};
` +
        src.slice(avrStart, avrEnd) + src.slice(setupStart, setupEnd) + src.slice(start, end);
}

/** Run the ROM preparation block against an example and its circuit. */
async function runBlock ({ex, parts, romBytes, romOk = true, supportsWiredExampleBoot = false, circuitFirmware, opts = {}}) {
    const fetched = [];
    const fetch = async (url) => {
        fetched.push(url);
        return {ok: romOk, status: romOk ? 200 : 404,
            arrayBuffer: async () => Uint8Array.from(romBytes || []).buffer};
    };
    const body = extractBlock();
    // eslint-disable-next-line no-new-func
    const warnings = [];
    const fakeConsole = {warn: (...a) => warnings.push(a.join(' '))};
    const fn = new Function('ex', 'data', 'fetch', 'console', 'supportsWiredExampleBoot', 'opts',
        ...Object.keys(circuitGalleryBindings),
        `return (async function () {
            const isCurrent = () => true;
            const pick = normalizeDeviceId(opts.device);
            ${body};
            return {wiredMedia, directMedia, mediaError};
        }).call({state: {Designer: {supportsWiredExampleBoot}}});`);
    const result = await fn(ex, {parts}, fetch, fakeConsole, supportsWiredExampleBoot, {...opts, circuitFirmware},
        ...Object.values(circuitGalleryBindings));
    return {fetched, warnings, ...result};
}

describe('an example that declares a ROM loads it', () => {
    test('a shared ATmega328P HEX is staged for the selected Nano', async () => {
        const hexImage = new TextEncoder().encode(':00000001FF\n');
        const {directMedia, fetched} = await runBlock({
            ex: {id: 'avr-lesson', authored: 'arduino-uno', firmwareChip: 'atmega328p',
                files: {rom: 'avr-lesson/program.hex'}},
            parts: [{kind: 'arduino_nano'}],
            opts: {device: 'arduino-nano'},
            romBytes: hexImage
        });
        assert.deepEqual(fetched, ['examples/avr-lesson/program.hex']);
        assert.deepEqual(directMedia, {format: 'firmware', kind: 'avr8js', keepCircuitView: true, startPaused: true,
            firmware: {name: 'program.hex', device: 'arduino-nano', bytes: hexImage}});
    });

    test('a 6502 bench stages its own image for the direct media path', async () => {
        const {directMedia, fetched} = await runBlock({
            ex: {id: 'eater6502-blink', files: {rom: 'eater6502-blink/rom.bin'}},
            parts: [{kind: 'w65c02'}, {kind: '6522'}],
            romBytes: [0xA9, 0x01, 0x8D],
        });
        assert.deepEqual(fetched, ['examples/eater6502-blink/rom.bin'],
            'the path must come from files.rom, not be rebuilt from the id');
        const d = directMedia;
        assert.equal(d.slotId, 'rom');
        assert.equal(d.kind, 'eater6502');
        assert.equal(d.name, 'rom.bin');
        assert.deepEqual([...d.bytes], [0xA9, 0x01, 0x8D], 'the fetched bytes, unaltered');
    });

    test('a z80 bench is recognised as a z80, off the parts and not the id', async () => {
        const {directMedia} = await runBlock({
            ex: {id: 'z80-pd-bench', files: {rom: 'z80-pd-bench/rom.bin'}},
            parts: [{kind: '74hc374'}, {kind: 'z80'}, {kind: '62256'}],
            romBytes: [0x3E, 0x01],
        });
        assert.equal(directMedia.kind, 'z80');
    });

    test('a wired 6502 boot hands the declared ROM to the designer without dispatching a second boot', async () => {
        const {directMedia, fetched, wiredMedia, warnings} = await runBlock({
            ex: {id: 'eater6502-blink', files: {rom: 'eater6502-blink/rom.bin'}},
            parts: [{kind: 'w65c02'}],
            romBytes: [0xA9, 0x01, 0x8D],
            supportsWiredExampleBoot: true
        });
        assert.deepEqual(fetched, ['examples/eater6502-blink/rom.bin']);
        assert.equal(directMedia, null);
        assert.deepEqual(warnings, []);
        assert.deepEqual(wiredMedia, {slotId: 'rom', bytes: Uint8Array.of(0xA9, 0x01, 0x8D),
            kind: 'eater6502', profile: null, name: 'rom.bin', startPaused: true});
    });

    test('a paired Z80 lesson passes its selected ROM to the designer without fetching a second image', async () => {
        const circuitFirmware = {kind: 'z80', slotId: 'rom', bytes: Uint8Array.of(0x3e, 3)};
        const {directMedia, fetched, wiredMedia, warnings} = await runBlock({
            ex: {id: 'z80-pd-bench', files: {rom: 'z80-pd-bench/rom.bin'}},
            parts: [{kind: 'z80'}],
            supportsWiredExampleBoot: true,
            circuitFirmware
        });
        assert.equal(directMedia, null);
        assert.deepEqual(fetched, []);
        assert.deepEqual(warnings, []);
        assert.equal(wiredMedia, circuitFirmware);
    });

    for (const [id, cpu, machine] of [
        ['eater6502-crtc80', 'w65c02', 'eater6502'],
        ['eater6502-vdp-hello', 'w65c02', 'eater6502'],
        ['eater6502-blink', 'w65c02', 'eater6502'],
        ['eater6502-bench', 'w65c02', 'eater6502'],
        ['aurora65-workstation', 'w65c02', 'eater6502'],
        ['z80-pd-bench', 'z80', 'z80']
    ]) {
        test(`${id} stages its firmware on the loaded circuit and waits for Run`, async () => {
            const args = {ex: {id, files: {rom: `${id}/rom.bin`}}, parts: [{kind: cpu}],
                romBytes: [0xa9, 0x01], supportsWiredExampleBoot: true};
            const gallery = await runBlock(args);
            assert.equal(gallery.wiredMedia.kind, machine);
            assert.equal(gallery.wiredMedia.startPaused, true);
            assert.equal(gallery.directMedia, null);
            const codeOrMachines = await runBlock({...args, opts: {activateCircuit: true}});
            assert.equal(codeOrMachines.wiredMedia.startPaused, undefined);
        });
    }

    test('8086 Blink stages the ROM for its wired machine at reset', async () => {
        const {directMedia, wiredMedia} = await runBlock({ex: {id: 'i8086-blink', files: {rom: 'i8086-blink/rom.bin'}},
            parts: [{kind: 'i8086'}, {kind: 'i8255'}], romBytes: [0xfa], supportsWiredExampleBoot: true});
        assert.equal(directMedia, null);
        assert.deepEqual(wiredMedia, {slotId: 'rom', kind: 'i8086', name: 'rom.bin', profile: 'blink',
            startPaused: true, wiredExample: true, bytes: Uint8Array.of(0xfa)});
    });

    test('an explicit 6502 firmware keeps precedence over the gallery LCD fallback', async () => {
        const circuitFirmware = {slotId: 'rom', bytes: Uint8Array.of(0xff), kind: 'eater6502', name: 'Selected ROM'};
        const {wiredMedia, directMedia} = await runBlock({
            ex: {id: 'eater6502-full-build', files: {circuit: 'eater6502-full-build/circuit.json'}},
            parts: [{kind: 'w65c02'}], supportsWiredExampleBoot: true, circuitFirmware
        });
        assert.equal(wiredMedia, circuitFirmware);
        assert.equal(directMedia, null);
    });

    test('an example with no ROM dispatches nothing', async () => {
        const {directMedia, fetched} = await runBlock({
            ex: {id: 'z80-bench', files: {circuit: 'z80-bench/circuit.json'}},
            parts: [{kind: 'z80'}],
        });
        assert.deepEqual(fetched, [], 'nothing to fetch');
        assert.equal(directMedia, null, 'and nothing to dispatch');
    });

    test('a board with no retro CPU is left alone', async () => {
        // The kind is decided by the silicon. A ROM declared on a board with
        // no 6502 and no Z80 has no machine to boot on, and guessing one
        // would put an image somewhere it cannot run.
        const {directMedia, fetched} = await runBlock({
            ex: {id: 'made-up', files: {rom: 'made-up/rom.bin'}},
            parts: [{kind: 'atmega328p'}, {kind: 'led'}],
            romBytes: [1, 2, 3],
        });
        assert.deepEqual(fetched, []);
        assert.equal(directMedia, null);
    });

    test('a missing image leaves the circuit available and reports the failure', async () => {
        // Non-fatal on purpose: a machine with no image is still the machine
        // the example wires, and the preset loader stays available.
        const {directMedia, warnings, mediaError} = await runBlock({
            ex: {id: 'eater6502-blink', files: {rom: 'eater6502-blink/rom.bin'}},
            parts: [{kind: 'w65c02'}],
            romOk: false,
        });
        assert.equal(directMedia, null, 'a 404 must not put an empty image on the bench');
        assert.equal(warnings.length, 1, 'and it must say so rather than failing silently');
        assert.match(warnings[0], /HTTP 404/, 'the reason must survive into the warning');
        assert.equal(mediaError, 'HTTP 404');
        const required = await runBlock({ex: {id: 'i8086-blink', files: {rom: 'i8086-blink/rom.bin'}},
            parts: [{kind: 'i8086'}], romOk: false, supportsWiredExampleBoot: true});
        assert.equal(required.mediaError, 'HTTP 404');
    });
});

test('replacing a queued wired 6502 or Z80 launch cancels it and clears its timeout', async () => {
    const source = readFileSync(TAB, 'utf8');
    const start = source.indexOf('            const waitForAttachment =');
    const end = source.indexOf('            const nextState =', start);
    assert.ok(start >= 0 && end > start);
    // The firmware path: no wired source to prepare (16e78a228 added that second path), no abort signal.
    const install = new Function('circuitFirmware', 'wiredMedia', 'circuitData', 'wiredBoot', 'setTimeout', 'clearTimeout',
        `const prepareWiredSource = null, opts = undefined, isCurrent = () => true;
        const wiredFirmware = null, directMedia = null; let sourceAttachment = null;
        ${source.slice(start, end)} return attachment;`);
    const host = {};
    const timers = new Map();
    const first = {kind: 'eater6502'};
    const second = {kind: 'z80'};
    const begin = media => install.call(host, media, media, {}, true,
        fn => { const id = Symbol(); timers.set(id, fn); return id; },
        id => timers.delete(id));
    const old = begin(first);
    const oldCompletion = host._wiredExample.media.bootCompletion;
    const latest = begin(second);
    assert.equal(timers.size, 1, 'replacing the staged circuit clears the old timeout');
    assert.equal(await old, false);
    oldCompletion.reject(new Error('late attach failure'));
    const staged = host._wiredExample.media;
    assert.equal(staged.kind, 'z80');
    assert.equal(second.bootCompletion, undefined, 'launch-specific callbacks stay off the supplied media');
    staged.bootCompletion.resolve();
    assert.equal(await latest, true);
    assert.equal(timers.size, 0);
});

test('the debugger can cancel a media launch with a legacy completion object', async () => {
    const source = readFileSync(join(ROOT, 'overlay/scratch-gui/src/components/tw-pseudocode/debug-panel.jsx'), 'utf8');
    const start = source.indexOf('    async _bootFromMedia (e) {');
    const end = source.indexOf('        if (!ownsLaunch()) return cancelLaunch();', start);
    assert.ok(start >= 0 && end > start);
    const body = source.slice(source.indexOf('{', start) + 1, source.indexOf('\n', end));
    const boot = new Function('e', `return (async () => {${body}})();`);
    const host = {_ownsCodeMedia: () => true};
    assert.equal(await boot.call(host, {detail: {bytes: Uint8Array.of(0), launchControl: {cancelled: true},
        bootCompletion: {resolve () {}, reject () {}}}}), false);
});

function wiredGalleryHost (onDispatch = () => {}) {
    const source = readFileSync(TAB, 'utf8');
    const body = scopeAfter(source, 'handleWiredBootReady = (data, board, result) => {');
    const events = [];
    const handler = new Function('data', 'board', 'result', 'window', 'CustomEvent', body.slice(1, -1));
    const host = {props: {vm: {runtime: {}}}, state: {},
        setState(patch) { Object.assign(this.state, patch); }};
    const window = {dispatchEvent(event) {
        events.push(event);
        onDispatch(event, host);
    }};
    const ready = (data, board, result = {ok: true}) => handler.call(host, data, board, result, window, CustomEvent);
    return {events, host, ready};
}

for (const [label, kind, boardKey, paired] of [
    ['gallery Z80', 'z80', 'wiredZ80Board', false],
    ['paired Z80 lesson', 'z80', 'wiredZ80Board', true],
    ['gallery 65C02', 'eater6502', 'wired6502Board', false],
    ['gallery 8086', 'i8086', 'wired8086Board', false]
]) {
    test(`the ${label} ROM stays bound to its extracted board`, () => {
        const {events, host, ready} = wiredGalleryHost();
        const data = {};
        const board = {};
        const completion = {resolve() {}, reject() {}};
        const media = {kind, slotId: 'rom', startPaused: !paired,
            ...(paired ? {bootCompletion: completion} : {})};
        host.state.circuitData = data;
        host._wiredExample = {data, media};
        ready({}, {}, {ok: true});
        assert.deepEqual(events, [], 'an earlier circuit cannot deliver the queued ROM');
        ready(data, board);
        assert.equal(host.props.vm.runtime.circuitBoard, board);
        assert.deepEqual(events.map(event => event.type), ['bw-board-ready', 'bw-machine-media-load']);
        assert.equal(events[1].detail, media);
        assert.equal(media[boardKey], board);
        assert.equal(media.startPaused, !paired);
        if (paired) assert.equal(media.bootCompletion, completion);
        else assert.equal(typeof media.bootCompletion.reject, 'function');
    });
}

for (const [label, replace] of [
    ['the board', host => { host.props.vm.runtime.circuitBoard = {}; }],
    ['the committed example', host => { host.state.circuitData = {}; }],
    ['the VM', host => { host.props.vm = {runtime: {...host.props.vm.runtime}}; }]
]) {
    test(`board-ready listeners that replace ${label} cancel the queued ROM and source attachment`, () => {
        const {events, host, ready} = wiredGalleryHost((event, owner) => {
            if (event.type === 'bw-board-ready') replace(owner);
        });
        const data = host.state.circuitData = {};
        const cancelled = [];
        const attachment = {resolve: () => assert.fail('obsolete source attachment resolved'),
            cancel: () => cancelled.push('source')};
        const media = {kind: 'eater6502', bootCompletion: {cancel: () => cancelled.push('ROM')}};
        host._wiredExample = {data, media, attachment, isCurrent: () => true};
        ready(data, {});
        assert.deepEqual(events.map(event => event.type), ['bw-board-ready']);
        assert.deepEqual(cancelled, ['source', 'ROM']);
    });
}

test('a queued circuit replaced before extraction cannot publish its board or ROM', () => {
    const {events, host, ready} = wiredGalleryHost();
    const data = host.state.circuitData = {};
    let cancelled = 0;
    const media = {kind: 'i8086', bootCompletion: {cancel: () => cancelled++}};
    host._wiredExample = {data, media, isCurrent: () => false};
    ready(data, {});
    assert.deepEqual(events, []);
    assert.equal(host.props.vm.runtime.circuitBoard, undefined);
    assert.equal(cancelled, 1);
});

test('a refused Z80 extraction reports the reason without dispatching the ROM', () => {
    const {events, host, ready} = wiredGalleryHost();
    const data = {};
    host.state.circuitData = data;
    host._wiredExample = {data, media: {kind: 'z80', slotId: 'rom'}};
    ready(data, {}, {ok: false, reasons: ['missing ROM select']});
    assert.deepEqual(events, []);
    assert.equal(host.state.examplesError, 'missing ROM select');
    assert.equal(host.props.vm.runtime.circuitBoard, undefined);
});

test('wired gallery boot errors are reported only for the circuit that is still open', () => {
    const {events, host, ready} = wiredGalleryHost();
    const board = {};
    const stage = kind => {
        const data = {};
        host.state.circuitData = data;
        host._wiredExample = {data, media: {kind}};
        ready(data, board);
        const event = events.at(-1);
        assert.equal(event.type, 'bw-machine-media-load');
        return event.detail.bootCompletion;
    };
    const stale = stage('eater6502');
    const active = stage('z80');
    stale.reject(new Error('previous ROM failed'));
    assert.equal(host.state.examplesError, undefined);
    active.reject(new Error('ROM does not fit the wired map'));
    assert.match(host.state.examplesError, /ROM does not fit the wired map/);
    const cancelled = stage('i8086');
    cancelled.cancel();
    cancelled.reject(new Error('late attachment failure'));
    assert.doesNotMatch(host.state.examplesError, /late attachment failure/);
});


function galleryLayoutBody(source) {
    const signature = 'async applyControllerLayout (example, opts = {}) ';
    const start = source.indexOf(signature);
    assert.ok(start >= 0);
    return balancedFrom(source, start + signature.length, '{', '}');
}

function applyGalleryLayout(response, files = {controller: 'retro/controller.json'}, options) {
    const body = galleryLayoutBody(readFileSync(TAB, 'utf8'));
    const apply = new Function('fetch', 'clearControllerPanel', 'installControllerLayout', `return async function (example, opts = {}) ${body};`)(
        response, clearControllerPanel, installControllerLayout);
    const panel = new ControllerPanel();
    panel.addWidget('Previous reset', 'button', {toggle: true});
    panel.bindToPart('Previous reset', 'reset');
    panel.setHideBindings(true);
    panel.setMode('play');
    const stc = {controller: panel.toJSON()};
    const host = {props: {vm: {runtime: {controllerPanel: panel, stc}}}};
    return {panel, stc, result: apply.call(host, {files}, options)};
}

for (const [label, response, error] of [
    ['missing file', async () => ({ok: false, status: 404}), /controller: HTTP 404/],
    ['invalid layout', async () => ({ok: true, json: async () => ({widgets: {}})}), /Controller layout/]
]) {
    test(`a gallery Controller ${label} clears the old controls and saved layout`, async () => {
        const {panel, stc, result} = applyGalleryLayout(response);
        await assert.rejects(result, error);
        assert.deepEqual(panel.getWidgetNames(), []);
        assert.equal(panel.mode, 'edit');
        assert.equal(panel.hideBindings, false);
        assert.equal(stc.controller, undefined);
    });
}

test('a required layout fetch failure leaves the existing Controller untouched', async () => {
    const {panel, stc, result} = applyGalleryLayout(async () => ({ok: false, status: 404}), undefined, {required: true});
    await assert.rejects(result, /HTTP 404/);
    assert.deepEqual(panel.getWidgetNames(), ['Previous reset']);
    assert.equal(stc.controller.widgets[0].name, 'Previous reset');
});

test('switching to an example without a Controller layout clears the saved layout', async () => {
    const {panel, stc, result} = applyGalleryLayout(() => assert.fail('no file to fetch'), {});
    assert.equal(await result, false);
    assert.deepEqual(panel.getWidgetNames(), []);
    assert.equal(stc.controller, undefined);
});

test('a valid gallery Controller layout replaces the old controls and enters Play', async () => {
    const layout = {widgets: [{name: 'LCD', type: 'lcd', binding: {target: 'part', partId: 'lcd'}}], mode: 'play'};
    const {panel, stc, result} = applyGalleryLayout(async () => ({ok: true, json: async () => layout}));
    assert.equal(await result, true);
    assert.deepEqual(panel.getWidgetNames(), ['LCD']);
    assert.deepEqual(panel.getWidget('LCD').binding, {target: 'part', partId: 'lcd'});
    assert.equal(panel.mode, 'play');
    assert.deepEqual(stc.controller, {version: 1, mode: 'play',
        widgets: [{...layout.widgets[0], layout: {}, config: {}}]});
});


for (const outcome of ['layout success', 'layout failure', 'ROM success', 'ROM failure']) {
    test(`an older gallery ${outcome} leaves the newer circuit, Controller and title in place`, async () => {
        const source = readFileSync(TAB, 'utf8');
        const program = new Function('fetch', 'clearControllerPanel', 'installControllerLayout', ...Object.keys(circuitGalleryBindings), 'window',
            `class Gallery {
                async loadExample (ex, opts) ${scopeAfter(source, 'async loadExample (ex, opts) {')}
                retireCircuitDebugger (projectReplaced = false) ${scopeAfter(source, 'retireCircuitDebugger (projectReplaced = false) {')}
                async applyControllerLayout (example, opts = {}) ${galleryLayoutBody(source)}
            } return new Gallery();`);
        const gate = Promise.withResolvers();
        const started = Promise.withResolvers();
        const old = {id: 'old', title: 'Old', files: {circuit: 'old/circuit.json', controller: 'old/controller.json', rom: 'old/rom.bin'}};
        const latest = {id: 'latest', title: 'Latest', authored: 'eater6502',
            benches: {eater6502: 'latest/circuit.json'}, files: {controller: 'latest/controller.json'}};
        const delayed = outcome.startsWith('ROM') ? 'old/rom.bin' : 'old/controller.json';
        const events = [];
        const fetch = async path => {
            const file = path.replace(/^examples\//, '');
            const id = file.split('/')[0];
            if (file === delayed) {
                started.resolve();
                await gate.promise;
                if (outcome.endsWith('failure')) return {ok: false, status: 404};
            }
            if (file.endsWith('controller.json')) return {ok: true,
                json: async () => ({mode: 'play', widgets: [{type: 'bargraph', name: id + ' lamp'}]})};
            if (file.endsWith('rom.bin')) return {ok: true, arrayBuffer: async () => Uint8Array.of(42).buffer};
            return {ok: true, json: async () => ({parts: [{id, kind: 'w65c02'}], wires: []})};
        };
        const host = program(fetch, clearControllerPanel, installControllerLayout, ...Object.values(circuitGalleryBindings),
            {dispatchEvent: event => events.push(event)});
        const controllerPanel = new ControllerPanel();
        host.props = {vm: {runtime: {controllerPanel, stc: {}}}};
        host.state = {};
        host.setState = state => Object.assign(host.state, state);
        host.selectKim1 = host.activateCp1Circuit = host.showControllerDock = () => {};
        host.readStc = () => null;
        host.publishExampleTitle = example => { host.title = example.title; };
        const abandoned = host.loadExample(old);
        try {
            await Promise.race([started.promise, abandoned.then(() => {
                assert.fail(`The older load settled before fetching ${delayed}`);
            })]);
            assert.equal((await host.loadExample(latest)).ok, true);
            assert.equal(host.title, 'Latest');
        } finally {
            gate.resolve();
        }
        assert.deepEqual(await abandoned, {ok: false, cancelled: true});
        assert.equal(host.title, 'Latest');
        assert.equal(host.state.circuitData.parts[0].id, 'latest');
        assert.deepEqual(controllerPanel.getWidgetNames(), ['latest lamp']);
        assert.deepEqual(events, []);
        assert.equal(host.state.examplesError, null);
    });
}

test('optional gallery faceplates keep usable widgets and report invalid entries', async () => {
    const warnings = [];
    const {panel, stc, result} = applyGalleryLayout(async () => ({ok: true, json: async () => ({
        mode: 'play', widgets: [{name: 'New button', type: 'button'}, {name: 'New display', type: 'unavailable'}]
    })}), undefined, {onWarning: warning => warnings.push(warning)});
    assert.equal(await result, true);
    assert.deepEqual(panel.getWidgetNames(), ['New button']);
    assert.equal(stc.controller.widgets.length, 1);
    assert.match(warnings[0], /New display/);
});

test('required gallery faceplates leave the current Controller intact if any widget is missing', async () => {
    const {panel, stc, result} = applyGalleryLayout(async () => ({ok: true, json: async () => ({
        mode: 'play', widgets: [{name: 'New button', type: 'button'}, {name: 'New display', type: 'unavailable'}]
    })}), undefined, {required: true});
    await assert.rejects(result, /New display/);
    assert.deepEqual(panel.getWidgetNames(), ['Previous reset']);
    assert.equal(stc.controller.widgets[0].name, 'Previous reset');
});
