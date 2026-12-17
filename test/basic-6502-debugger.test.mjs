// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import * as screenSession from '../overlay/scratch-gui/src/lib/screen-session.js';
import * as nativeDialog from '../overlay/scratch-gui/src/lib/native-dialog.js';
import * as live from '../overlay/scratch-gui/src/lib/basic-electron-live.js';
import * as video from '../overlay/scratch-gui/src/lib/basic-electron-video.js';
import {createAssemblySession} from '../packages/crisp-basic/src/assembler/session.mjs';

const gui = createRequire(process.env.BW_INTEGRATED_ROOT ?
    pathToFileURL(resolve(process.env.BW_INTEGRATED_ROOT, 'package.json')) :
    new URL('../packages/scratch-gui/package.json', import.meta.url));
const React = gui('react'), {create, act} = gui('react-test-renderer');
const code = gui('@babel/core').transformSync(readFileSync(new URL(
    '../overlay/scratch-gui/src/components/tw-pseudocode/basic-6502-debugger.jsx', import.meta.url), 'utf8'), {
    filename: 'basic-6502-debugger.jsx', babelrc: false, configFile: false,
    presets: [gui.resolve('@babel/preset-react')],
    plugins: [gui.resolve('@babel/plugin-transform-modules-commonjs')]
}).code;
const module = {exports: {}};
new Function('require', 'module', 'exports', code)(
    name => name === '../../lib/basic-electron-video.js' ? video :
        name === '../../lib/basic-electron-live.js' ? live :
            name === '../../lib/screen-session.js' ? screenSession :
                name === '../../lib/native-dialog.js' ? nativeDialog : gui(name), module, module.exports);
const Panel = module.exports.default;
const text = node => typeof node === 'string' ? node : node.children.map(text).join('');

function mount (t) {
    const requests = [], lines = [], ref = React.createRef();
    let view;
    const props = {ref, snapshot: null, busy: false, locale: 'en',
        onResume: (...args) => requests.push(args), onLine: line => lines.push(line), onStop: () => requests.push('stop')};
    const update = patch => act(() => {
        const element = React.createElement(Panel, Object.assign(props, patch));
        if (view) view.update(element);
        else view = create(element);
    });
    update({});
    t.after(() => { act(() => view.unmount()); });
    const find = id => view.root.findByProps({'data-testid': 'bw-6502-' + id});
    const change = (id, value) => act(() => { find(id).props.onChange({target: {value}}); });
    const click = id => act(() => { find(id).props.onClick(); });
    return {requests, lines, ref, update, find, change, click};
}

test('6502 keyboard commands and buttons share validated stop lists, input and busy guards', t => {
    const {requests, ref, update, find, change, click} = mount(t);
    click('toggle-input');
    change('input', '42\n-7');
    change('watches', '&0000, ffff &0700');
    for (const invalid of ['&', '10000', '-1', '5000,', 'X', '0 '.repeat(1025)]) {
        change('addresses', invalid);
        assert.equal(find('addresses').props['aria-invalid'], true);
        assert.equal(find('continue').props.disabled, true);
        ref.current.resume('continue');
    }
    change('addresses', '2000 &2007, 2000');
    change('watches', '00ZZ');
    assert.equal(find('basic').props.disabled, true);
    ref.current.resume('basic');
    change('watches', '&0000, ffff &0700');
    update({busy: true});
    assert.equal(find('step').props.disabled, true);
    assert.equal(find('stop').props.disabled, false);
    ref.current.resume('step');
    assert.deepEqual(requests, []);
    click('stop');
    update({busy: false});
    click('step');
    ref.current.resume('continue');
    const options = {addresses: [0x2000, 0x2007], watches: [0, 0xffff, 0x0700], input: '42\n-7'};
    assert.deepEqual(requests, ['stop', ['step', options], ['continue', options]]);
});

test('6502 CALL pause exposes live guest RAM, source links and the BASIC values before and after copy-back', async t => {
    const basic = readFileSync(new URL('../packages/crisp-basic/examples/assembler/nmos6502/parameters.bas',
        import.meta.url), 'utf8');
    const worker = await createAssemblySession(basic);
    t.after(() => worker.stop());
    const {requests, lines, find, change, click, update} = mount(t);
    change('watches', '0700');
    click('continue');
    const snapshot = await worker.resume(...requests[0]);
    update({snapshot, locale: 'de-DE'});
    assert.match(text(find('status')), /Schreibzugriff.*&0700 ← 2A/);
    assert.equal(find('status').props['data-line'], snapshot.lastStep.source.line);
    assert.match(text(find('registers')), /A 2A/);
    assert.equal(find('ram').findByType('input').props.value, '&0700');
    assert.equal(text(find('ram').findByProps({title: '&0700 = 42'})), '2A');
    assert.match(text(find('variables')), /total% = 0/);
    const [stop, source] = find('listing').findAllByType('button');
    act(() => { stop.props.onClick(); source.props.onClick(); });
    assert.equal(find('addresses').props.value, '&2000');
    assert.deepEqual(lines, [10]);
    click('basic');
    update({snapshot: await worker.resume(...requests[1])});
    assert.match(text(find('variables')), /total% = 42.*scores%\(2\) = \[18,24,42\]/);
    assert.equal(text(find('ram').findByProps({title: '&0700 = 0'})), '00');
    click('continue');
    update({snapshot: await worker.resume(...requests[2])});
    assert.equal(find('stop').props.disabled, true);
    assert.equal(text(find('continue')), 'Start');
});

test('6502 changed code shows live bytes and no current source link for the modified instruction', async t => {
    const worker = await createAssemblySession('DIM c% 8\nP%=c%\n[OPT 2:LDA #1:RTS]\nc%?1=42\nPRINT USR(c%) AND 255');
    t.after(() => worker.stop());
    const {find, update} = mount(t);
    update({snapshot: await worker.resume('continue', {addresses: [0x2000]})});
    assert.equal(find('status').props['data-line'], undefined);
    assert.match(text(find('status')), /No matching source/);
    assert.match(text(find('listing')), /\* A9 2A.*Changed since assembly/);
    assert.match(find('listing').findAllByType('button')[1].props.title, /Assembled A9 01/);
});

test('the W65C02 panel identifies its CPU and links a bit branch to the live source and register values', async t => {
    const source = readFileSync(new URL('../packages/crisp-basic/examples/assembler/w65c02/flag.bas',
        import.meta.url), 'utf8');
    const session = await createAssemblySession(source, {assembler: 'w65c02'});
    t.after(() => session.stop());
    const {find, update, change, click, requests, lines} = mount(t);
    assert.equal(find('debugger').props['aria-label'], 'NMOS 6502 debugger');
    update({cpuLabel: 'W65C02'});
    assert.equal(find('debugger').props['aria-label'], 'W65C02 debugger');
    change('addresses', '2004');
    change('watches', '203F');
    click('continue');
    update({snapshot: await session.resume(...requests[0]), locale: 'de'});
    assert.equal(find('debugger').props['aria-label'], 'W65C02-Debugger');
    assert.equal(find('status').props['data-line'], 8);
    assert.match(text(find('registers')), /BBS3.*PC 200B/);
    const link = find('listing').findAllByType('button').find(node => text(node).includes('BF 70 04'));
    act(() => { link.props.onClick(); });
    assert.deepEqual(lines, [8]);
    click('continue');
    update({snapshot: await session.resume(...requests[1])});
    assert.match(text(find('status')), /Zeile 13.*&203F ← 2A.*6 Befehle.*22 Takte/);
    assert.equal(text(find('ram').findByProps({title: '&203F = 42'})), '2A');
});

test('Z80 instruction stop shows EXX, both register banks, T-states and a live BASIC source link', async t => {
    const basic = readFileSync(new URL('../packages/crisp-basic/examples/assembler/z80/multiply.bas',
        import.meta.url), 'utf8');
    const session = await createAssemblySession(basic, {assembler: 'z80'});
    t.after(() => session.stop());
    const {find, update, change, click, requests, lines} = mount(t);
    update({cpuLabel: 'Z80'});
    assert.equal(find('debugger').props['aria-label'], 'Z80 debugger');
    assert.equal(find('watches').props.placeholder, '&2023');
    change('addresses', '200B');
    click('continue');
    update({snapshot: await session.resume(...requests[0])});
    assert.match(text(find('status')), /Instruction stop.*Line 9.*16 instructions.*170 T/);
    assert.equal(find('status').props['data-line'], 9);
    const registers = text(find('registers'));
    assert.match(registers, /&200B EXX \(\+4 T\).*PC 200C.*SP FFFC.*IX 0600.*IY 2000/);
    assert.match(registers, /AF 0000.*BC 0000.*DE 0000.*HL 0000/);
    assert.match(registers, /AF′ 0000.*BC′ 0000.*DE′ 0007.*HL′ 002A.*I 00.*R 10/);
    assert.equal(text(find('registers').findByProps({title: 'H′ = &00 · L′ = &2A'})), 'HL′ 002A');
    const line = find('listing').findAllByType('button').find(node => text(node).includes('D9'));
    act(() => { line.props.onClick(); });
    assert.deepEqual(lines, [9]);
    click('basic');
    update({snapshot: await session.resume(...requests[1]), locale: 'de-DE'});
    assert.equal(find('debugger').props['aria-label'], 'Z80-Debugger');
    assert.match(text(find('status')), /BASIC.*Zeile 13.*18 Befehle.*190 T/);
});

test('Z80 Stack follows a relocated SP through PUSH and POP, highlights writes and displays F flags', async t => {
    const source = `DIM code% 63
P%=code%
[OPT 2
LD SP,&3010
LD HL,&1234
PUSH HL
POP DE
LD SP,&FFFC
XOR A
RET
]
CALL code%
END`;
    const session = await createAssemblySession(source, {assembler: 'z80'});
    t.after(() => session.stop());
    const {find, update, change, click, requests} = mount(t);
    update({cpuLabel: 'Z80', snapshot: await session.resume('continue', {lines: [12]})});
    click('stack');
    assert.equal(find('stack').props['aria-pressed'], true);
    const page = () => find('ram').findByType('input').props.value;
    assert.equal(page(), '&FFE0');
    change('watches', '300E');
    click('continue');
    update({snapshot: await session.resume(...requests[0])});
    assert.match(text(find('status')), /Write.*&300E ← 34/);
    assert.equal(page(), '&3000');
    const pointer = find('ram').findByProps({title: '&300E = 52 · SP'});
    assert.equal(text(pointer), '34');
    for (const mark of ['pointer', 'watched', 'written']) assert.ok(pointer.props.className.split(' ').includes(mark));
    assert.equal(text(find('ram').findByProps({title: '&300F = 18'})), '12');
    update({snapshot: await session.resume('step')});
    assert.equal(page(), '&3008');
    assert.match(text(find('registers')), /SP 3010.*DE 1234/);
    assert.equal(text(find('ram').findByProps({title: '&3010 = 0 · SP'})), '00');
    update({snapshot: await session.resume('step')});
    assert.equal(page(), '&FFE0');
    update({snapshot: await session.resume('step')});
    assert.equal(text(find('flags')), 'SZ5H3P/VNC');
    assert.deepEqual(find('flags').findAllByProps({className: 'flag set'}).map(text), ['Z', 'P/V']);
    assert.equal(text(find('flags').findByProps({title: 'Parity / overflow · 1'})), 'P/V');
    click('code');
    assert.equal(find('stack').props['aria-pressed'], false);
    assert.equal(page(), '&2000');
    click('stack');
    act(() => { find('ram').findByType('input').props.onChange({target: {value: '&3000'}}); });
    assert.equal(find('stack').props['aria-pressed'], false);
    update({snapshot: await session.resume('step')});
    assert.equal(page(), '&3000');
});

test('a gallery input stays editable until Run and the MOS read shows a service stop and cursor', async t => {
    const source = readFileSync(new URL('../packages/crisp-basic/examples/assembler/nmos6502/line.bas',
        import.meta.url), 'utf8');
    const {requests, find, update, change, click} = mount(t);
    update({exampleInput: {value: 'Ada\n'}});
    assert.equal(find('input').props.value, 'Ada\n');
    change('input', 'Grace\n');
    change('watches', '0710');
    click('continue');
    assert.equal(requests[0][1].input, 'Grace\n');
    const [command, {input, ...stops}] = requests[0];
    const session = await createAssemblySession(source, {input});
    t.after(() => session.stop());
    const snapshot = await session.resume(command, stops);
    update({snapshot, locale: 'de'});
    assert.equal(find('input').props.disabled, true);
    assert.equal(find('input').props.value, 'Grace\n');
    assert.match(text(find('status')), /Schreibzugriff.*OSWORD.*&0710 ← 47/);
    assert.match(text(find('screen')), /MODE 7.*40×25.*Cursor \(0, 1\).*MOS-Aufrufe 1/);
    update({snapshot: await session.resume(), locale: 'en'});
    assert.equal(find('input').props.disabled, false);
    assert.match(text(find('screen')), /Cursor \(0, 3\).*MOS calls 1/);
    update({exampleInput: {value: ''}, snapshot: null});
    assert.equal(find('toggle-input').props['aria-expanded'], false);
});

test('Electron panel latches simultaneous keys, renders the store and lets the learner inspect neighbouring bytes', async t => {
    const source = readFileSync(new URL('../packages/crisp-basic/examples/assembler/electron/pixels.bas',
        import.meta.url), 'utf8');
    const session = await createAssemblySession(source, {machine: 'electron'});
    t.after(() => session.stop());
    const {requests, update, change, click, find} = mount(t);
    update({machine: 'electron', cpuLabel: 'Acorn Electron'});
    assert.equal(find('watches').props.placeholder, '&3000');
    change('watches', '&3000');
    click('key-1');
    click('key-66');
    click('continue');
    assert.deepEqual(requests[0][1].keys, [-1, -66]);
    const snapshot = await session.resume(...requests[0]);
    update({snapshot, locale: 'de-DE'});
    assert.equal(text(find('key-1')), 'Umschalt');
    assert.equal(find('key-66').props['aria-pressed'], true);
    assert.match(text(find('electron')), /MODE 0.*640×256.*Gedrückt -1, -66/);
    assert.match(text(find('pixel')), /&3000 = FF.*RGB 7/);
    const canvas = find('electron-canvas');
    assert.equal(canvas.props.width, 640);
    assert.equal(canvas.props.height, 256);
    act(() => canvas.props.onKeyDown({key: 'ArrowDown', preventDefault () {}}));
    assert.match(text(find('pixel')), /&3001 = 00.*RGB 0/);
    act(() => canvas.props.onClick({clientX: 2, clientY: 0,
        currentTarget: {getBoundingClientRect: () => ({width: 160, height: 120, top: 0, left: 0})}}));
    assert.match(text(find('pixel')), /&3008 = 00/);
    click('release');
    click('step');
    assert.deepEqual(requests[1][1].keys, []);
    update({snapshot: await session.resume(...requests[1])});
    assert.equal(find('key-66').props['aria-pressed'], false);
    update({busy: true});
    assert.equal(find('key-1').props.disabled, true);
});

test('the canvas maps physical RGB bits independently and the inspector distinguishes blank scan lines', () => {
    const frame = {mode: 3, start: 0x4000, width: 640, height: 250,
        pixels: new Uint8Array(640 * 250)};
    frame.pixels.set([1, 2, 4, 7]);
    const context = {
        createImageData: (width, height) => ({data: new Uint8ClampedArray(width * height * 4)}),
        putImageData (image) { this.image = image; }, drawImage (...args) { this.args = args; }
    };
    const canvas = {getContext: () => context, width: 640, height: 250};
    video.paintDisplay(canvas, frame);
    const expected = new Uint8ClampedArray(frame.pixels.length * 4);
    for (let alpha = 3; alpha < expected.length; alpha += 4) expected[alpha] = 255;
    expected.set([255, 0, 0, 255, 0, 255, 0, 255,
        0, 0, 255, 255, 255, 255, 255, 255]);
    assert.deepEqual(context.image.data, expected);
    assert.equal(video.inspectPixel(frame, [], {x: 0, y: 9}).addr, null);
    assert.equal(video.inspectPixel(frame, [], {x: 0, y: 10}).addr, 0x4280);
    assert.deepEqual(video.inspectPixel(frame, [{address: 0x4289}, {address: 0xfe07}]),
        {x: 8, y: 11, addr: 0x4289, colour: 0});
    video.paintDetail({getContext: () => context, width: 32, height: 12}, canvas, 639, 249);
    assert.deepEqual(context.args, [canvas, 608, 238, 32, 12, 0, 0, 32, 12]);
});

test('a ULA watch exposes a 400 ms tone preview only after an explicit click, and releases the audio device', async t => {
    const source = readFileSync(new URL('../packages/crisp-basic/examples/assembler/electron/tone.bas',
        import.meta.url), 'utf8');
    const session = await createAssemblySession(source, {machine: 'electron'});
    t.after(() => session.stop());
    const {update, find} = mount(t);
    const calls = [];
    class AudioContext {
        constructor () { this.currentTime = 3; calls.push('open'); }
        async resume () { calls.push('resume'); }
        async close () { calls.push('close'); }
        createOscillator () {
            return {frequency: {}, connect () {}, start (time) { calls.push([this.type, this.frequency.value, time]); },
                stop (time) { calls.push(['stop', time]); }};
        }
        createGain () {
            return {gain: {setValueAtTime () {}, linearRampToValueAtTime () {}}, connect () {}};
        }
    }
    const previous = globalThis.window;
    t.after(() => {
        if (previous === undefined) delete globalThis.window;
        else globalThis.window = previous;
    });
    globalThis.window = {AudioContext};
    update({machine: 'electron', cpuLabel: 'Acorn Electron', locale: 'de',
        snapshot: await session.resume('continue', {watches: [0xfe07]})});
    assert.match(text(find('preview')), /Ton abspielen.*440\.14 Hz/);
    assert.deepEqual(calls, []);
    await act(async () => { await find('preview').props.onClick(); });
    assert.deepEqual(calls, ['open', 'resume', ['square', 31250 / 71, 3], ['stop', 3.4]]);
    update({snapshot: null});
    assert.equal(calls.at(-1), 'close');
});

test('Live captures short taps and overlapping switches without trapping Tab, and releases on blur', async () => {
    const requests = [], calls = [];
    const sink = {
        start: () => true, update: () => calls.push('tick'), stop: () => calls.push('mute'),
        finish: () => calls.push('drain')
    };
    const player = live.createLiveDisplay(() => {
        if (requests.length === 1) player.release();
    }, sink);
    const event = (key, code) => ({key, code, preventDefault () { this.prevented = true; }, stopPropagation () {}});
    player.start(undefined, [-99]);
    const tab = event('Tab', 'Tab');
    player.key(tab, true);
    assert.equal(tab.prevented, undefined);
    player.sendTab();
    player.key(event('Shift', 'ShiftLeft'), true);
    player.key({...event('A'), nativeEvent: event('A', 'KeyA')}, true);
    player.key({...event('a'), nativeEvent: event('a', 'KeyA')}, false);
    player.key(event('S', 'KeyS'), true);
    const mock = {resume: async (command, options) => {
        requests.push(options);
        assert.equal(command, 'continue');
        return {reason: requests.length === 1 ? 'input' : 'end'};
    }};
    await player.play(mock, {watches: [0x72]}, () => true);
    assert.deepEqual(requests[0].keys, [-99, -1, -82, -66]);
    assert.equal(requests[0].input, '\tAS');
    assert.deepEqual(requests[1].keys, [-99]);
    assert.equal(requests[1].input, '');
    assert.deepEqual(calls, ['tick', 'drain']);
    player.start(undefined, []);
    await assert.rejects(player.play({resume: async () => { throw new Error('worker error'); }}, {}, () => true),
        /worker error/);
    assert.equal(calls.at(-1), 'mute');
});

test('a paused live panel offers valid one-byte edits and links the video heatmap to RAM', async t => {
    const source = readFileSync(new URL('../packages/crisp-basic/examples/assembler/electron/pixels.bas',
        import.meta.url), 'utf8').replace(/\r?\n/g, '\r\n');
    const session = await createAssemblySession(source, {machine: 'electron', live: true});
    t.after(() => session.stop());
    const snapshot = await session.resume('continue', {watches: [0x3000]});
    const {update, find, click, change, requests} = mount(t);
    update({source, snapshot: {...snapshot, live: true}, machine: 'electron', cpuLabel: 'Acorn Electron'});
    assert.equal(find('back').props.disabled, false);
    const options = find('operand').findAllByType('option');
    const slot = options.findIndex(node => text(node).includes('LDA #&FF'));
    assert.ok(slot >= 0);
    act(() => find('operand').props.onChange({target: {selectedIndex: slot}}));
    change('byte', '256');
    assert.equal(find('apply').props.disabled, true);
    change('byte', '&AA');
    click('apply');
    assert.equal(requests[0][0], 'patch');
    assert.equal(requests[0][1].patch, source.replace('#&FF', '#&AA'));
    const pages = find('heat').findAllByType('button');
    assert.equal(pages.length, 80);
    assert.match(pages[0].props.title, /^&3000 · [1-9]/);
    act(() => pages[2].props.onClick());
    assert.equal(find('ram').findByType('input').props.value, '&3200');
    const patch = await session.resume('patch', {source: requests[0][1].patch});
    assert.equal(patch.reason, 'patch');
    assert.equal(patch.memory[0x200a], 0xaa);
    update({snapshot: {...patch, live: true}, source: requests[0][1].patch, locale: 'de'});
    assert.equal(find('back').props.disabled, true);
    assert.match(text(find('status')), /Operand geändert/);
});

test('checkpoints are explicit and carry the address stops and held keys back into the panel', async t => {
    const source = 'a%=GET:END';
    const worker = await createAssemblySession(source, {machine: 'electron', live: true});
    t.after(() => worker.stop());
    const snapshot = {...await worker.resume(), live: true};
    const {update, find, change, click, requests} = mount(t);
    update({source, machine: 'electron', locale: 'de', snapshot});
    change('addresses', '&2001');
    change('watches', '&72');
    click('key-1');
    click('checkpoint');
    const [command, request] = requests.pop();
    assert.equal(command, 'checkpoint');
    assert.deepEqual(request.addresses, [0x2001]);
    assert.deepEqual(request.watches, [0x72]);
    assert.deepEqual(request.keys, [-1]);
    const record = {addresses: [0x2009], watches: [0x73], keys: [-66], visits: 4};
    update({checkpoint: record, snapshot: null});
    assert.equal(requests.length, 0);
    assert.equal(text(find('restore')), 'Stand laden');
    click('restore');
    assert.deepEqual(requests.pop(), ['restore']);
    update({snapshot: {...snapshot, reason: 'restored'}});
    assert.equal(find('addresses').props.value, '&2009');
    assert.equal(find('watches').props.value, '&0073');
    assert.equal(find('key-66').props['aria-pressed'], true);
    assert.equal(find('key-1').props['aria-pressed'], false);
    click('forget');
    assert.deepEqual(requests.pop(), ['forget']);
    update({snapshot: {...snapshot, canCheckpoint: false}});
    assert.equal(find('checkpoint').props.disabled, true);
});

function setIsolation (t, isolated) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, 'crossOriginIsolated');
    Object.defineProperty(globalThis, 'crossOriginIsolated', {value: isolated, configurable: true});
    t.after(() => {
        if (previous) Object.defineProperty(globalThis, 'crossOriginIsolated', previous);
        else delete globalThis.crossOriginIsolated;
    });
}

// Render the parent's actual JSX with its own compiler import. The source-method
// fixture joins importer/actions imports, which can hide a missing render binding.
function importerPanel (compiler) {
    const source = readFileSync(new URL(
        '../overlay/scratch-gui/src/components/tw-pseudocode/pseudocode-importer.jsx', import.meta.url), 'utf8');
    const ast = gui('@babel/parser').parse(source, {sourceType: 'module', plugins: ['jsx']});
    const imports = ast.program.body.filter(node => node.type === 'ImportDeclaration' &&
        node.source.value === '../../lib/crispbasic-wasm-build.js');
    const panels = [];
    gui('@babel/traverse').default(ast, {JSXElement (path) {
        if (path.node.openingElement.name.name === 'Basic6502Debugger') panels.push(path.node);
    }});
    assert.equal(imports.length, 1, 'one compiler import in the rendered importer module');
    assert.equal(panels.length, 1, 'one inline CPU panel in the importer render');
    const excerpt = `${source.slice(imports[0].start, imports[0].end)}
        export default function (inlineCpu, standaloneProfile, academyReadOnly) {
            return ${source.slice(panels[0].start, panels[0].end)};
        }`;
    const code = gui('@babel/core').transformSync(excerpt, {
        filename: 'pseudocode-importer-panel.jsx', babelrc: false, configFile: false,
        presets: [gui.resolve('@babel/preset-react')],
        plugins: [gui.resolve('@babel/plugin-transform-modules-commonjs')]
    }).code;
    const module = {exports: {}};
    new Function('require', 'module', 'exports', 'React', 'Basic6502Debugger', code)(
        name => {
            assert.equal(name, '../../lib/crispbasic-wasm-build.js');
            return compiler;
        }, module, module.exports, React, Panel);
    const editor = {state: {}, props: {locale: 'en'}, activeCode: () => 'END', ideEditorIdentity: () => 'electron'};
    return () => module.exports.default.call(editor,
        {machine: 'electron', label: 'Acorn Electron'}, {id: 'electron6502'}, false);
}

test('the Electron importer render binds compiler availability in offline and configured builds', async t => {
    setIsolation(t, true);
    const previousEndpoint = process.env.BW_CRISPBASIC_WASM_ENDPOINT;
    const previousPolicy = process.env.BW_REMOTE_TOOLCHAINS_POLICY;
    t.after(() => {
        if (previousEndpoint === undefined) delete process.env.BW_CRISPBASIC_WASM_ENDPOINT;
        else process.env.BW_CRISPBASIC_WASM_ENDPOINT = previousEndpoint;
        if (previousPolicy === undefined) delete process.env.BW_REMOTE_TOOLCHAINS_POLICY;
        else process.env.BW_REMOTE_TOOLCHAINS_POLICY = previousPolicy;
    });
    process.env.BW_REMOTE_TOOLCHAINS_POLICY = 'allow';
    for (const available of [false, true]) {
        if (available) process.env.BW_CRISPBASIC_WASM_ENDPOINT = 'http://127.0.0.1:18087/compile';
        else delete process.env.BW_CRISPBASIC_WASM_ENDPOINT;
        const compiler = await import('../overlay/scratch-gui/src/lib/crispbasic-wasm-build.js?importer-render=' + available);
        const ImporterPanel = importerPanel(compiler);
        let view;
        try {
            act(() => { view = create(React.createElement(ImporterPanel)); });
            const backend = view.root.findByProps({'data-testid': 'bw-6502-backend'});
            assert.equal(backend.props.value, 'source');
            assert.deepEqual(backend.findAllByType('option').map(option => [option.props.value, option.props.disabled]), [
                ['source', false], ['wasm32-wasi', !available], ['wasm32-brickwright', !available]
            ]);
        } finally {
            if (view) act(() => view.unmount());
        }
    }
});

test('Electron starts offline and explains disabled compiler choices without changing other CPU panels', t => {
    setIsolation(t, false);
    const {requests, find, update, click} = mount(t);
    assert.throws(() => find('backend'));
    update({machine: 'electron', source: 'END', compilerAvailable: false});
    assert.equal(find('backend').props.value, 'source');
    const disabled = () => find('backend').findAllByType('option').map(item => item.props.disabled);
    assert.deepEqual(disabled(), [false, true, true]);
    assert.match(text(find('backend-note')), /build service.*cross-origin isolated/);
    update({locale: 'de-DE', compilerAvailable: true});
    assert.match(text(find('backend-note')), /isolierte Seite/);
    assert.deepEqual(disabled(), [false, true, true]);
    click('continue');
    assert.equal(requests.pop()[1].backend, 'source');
});

for (const backend of ['wasm32-wasi', 'wasm32-brickwright']) {
    test(backend + ' in the Electron panel shares CPU controls and requires explicit selection for restore', async t => {
        setIsolation(t, true);
        const source = readFileSync(new URL('../packages/crisp-basic/examples/assembler/electron/pixels.bas',
            import.meta.url), 'utf8');
        const {requests, ref, find, update, change, click} = mount(t);
        const checkpoint = {backend, addresses: [], watches: [0x3000], keys: [], visits: 0};
        const selected = [];
        update({machine: 'electron', compilerAvailable: true, source, checkpoint, onBackendChange: value => selected.push(value)});
        assert.equal(find('backend').props.value, 'source');
        assert.equal(find('restore').props.disabled, true);
        click('restore');
        assert.equal(requests.length, 0);
        change('backend', backend);
        assert.deepEqual(selected, [backend]);
        assert.equal(find('restore').props.disabled, false);
        assert.match(text(find('backend-note')), /sends the BASIC listing.*BASIC breakpoint.*F10.*F11/);
        click('restore');
        assert.deepEqual(requests.pop(), ['restore', {backend}]);
        assert.equal(find('basic').props.disabled, false);
        ref.current.resume('basic');
        assert.deepEqual(requests.pop(), ['basic', {addresses: [], watches: [], input: '', keys: [], backend}]);
        const lessons = [{id: 'basic-electron6502-starter-piano-en', source},
            {id: 'basic-electron6502-starter-intro-en-expanded', source: 'INTRO'}];
        update({lessons});
        change('addresses', '&2010');
        change('watches', '&3000');
        click('key-66');
        click('step');
        assert.deepEqual(requests.pop(), ['step', {addresses: [0x2010], watches: [0x3000],
            input: '', keys: [-66], backend}]);
        update({busy: true});
        assert.equal(find('backend').props.disabled, true);
        // Use the shared CPU frame shape in the offline tests. The compiler
        // matrix renders actual compiled frames from each target in React.
        const launch = async listing => {
            if (process.env.BW_ELECTRON_MATRIX !== '1')
                return createAssemblySession(listing, {machine: 'electron', live: true});
            const {createCompiledElectronSession} = await import('../packages/crisp-basic/src/assembler/compiled-session.mjs');
            const {buildCrispBasicWasm} = await import('../services/crispbasic-wasm/server.mjs');
            return createCompiledElectronSession(listing, {target: backend, debug: true,
                async build (source, target, {assembler, signal, debug}) {
                    return {bytes: await buildCrispBasicWasm({source, target, assembler, debug}, signal), target};
                }});
        };
        const session = await launch(source);
        t.after(() => session.stop());
        const frame = await session.resume('continue', {watches: [0x3000]});
        update({busy: false, snapshot: {...frame, variables: undefined, arrays: undefined, live: true, backend}});
        assert.equal(find('backend').props.disabled, true);
        assert.equal(text(find('back')), 'Step back');
        assert.match(text(find('status')), /Write.*&3000/);
        assert.match(text(find('pixel')), /&3000 = FF/);
        assert.throws(() => find('variables'));
        assert.equal(find('live').props.disabled, false);
        click('continue');
        assert.equal(requests.pop()[0], 'continue');
        update({snapshot: {...frame, backend, reason: 'breakpoint', event: {kind: 'basic', line: 8, basicLine: 90, depth: 1},
            variables: {'title$': 'Piano', 'n%%': '9007199254740993'},
            arrays: {'score%': {bounds: [12, 7], values: ['1', '2'], partial: true}}}});
        assert.match(text(find('status')), /BASIC breakpoint.*Line 8.*BASIC 90.*Depth 1/);
        const pane = find('variables');
        assert.match(text(pane), /title\$ = "Piano".*n%% = 9007199254740993.*score%.*1, 2, …/);
        const indices = pane.findByType('input');
        for (const value of ['1', '0,-1', '13,0', '2,8', '0,,3', '2,3.5']) {
            act(() => indices.props.onChange({target: {value}}));
            assert.equal(pane.findByType('button').props.disabled, true);
        }
        act(() => indices.props.onChange({target: {value: '12, 7'}}));
        assert.equal(pane.findByType('button').props.disabled, false);
        act(() => { pane.findByType('button').props.onClick(); });
        assert.deepEqual(requests.pop(), ['inspect', {backend, element: {name: 'score%', indices: [12, 7]}}]);
        update({snapshot: {...frame, live: true, backend}});
        click('back');
        const [rewind, controls] = requests.pop();
        assert.equal(controls.backend, backend);
        const earlier = await session.resume(rewind);
        assert.equal(earlier.instructions, frame.instructions - 1);
        update({snapshot: {...earlier, live: true, backend}});
        assert.match(text(find('pixel')), /&3000 = 00/);
        change('byte', '&AA');
        click('apply');
        const [command, edit] = requests.pop();
        assert.equal(command, 'patch');
        assert.equal(edit.backend, backend);
        assert.match(edit.patch, /#&AA/);
        const patched = await session.resume('patch', {source: edit.patch});
        assert.equal(patched.reason, 'patch');
        update({source: edit.patch, snapshot: {...patched, live: true, backend}});
        assert.equal(find('back').props.disabled, true);
        click('checkpoint');
        const [save, saved] = requests.pop();
        assert.equal(saved.backend, backend);
        const {checkpoint: history} = await session.resume(save);
        session.stop();
        const fresh = await launch(edit.patch);
        t.after(() => fresh.stop());
        const restored = await fresh.resume('restore', {checkpoint: history});
        update({snapshot: {...restored, live: true, backend}, checkpoint: {...checkpoint, visits: saved.starterVisits}});
        assert.match(text(find('status')), /Restored/);
        assert.deepEqual(restored.memory, patched.memory);
        click('continue');
        assert.equal(requests.pop()[0], 'continue');
        update({liveDisplay: true, snapshot: {...frame, live: true, backend}});
        await act(async () => { await ref.current.resume('continue'); });
        const [resume, options] = requests.pop();
        assert.equal(resume, 'live');
        assert.equal(options.backend, backend);
        assert.equal(typeof options.player.play, 'function');
        options.player.pause();
        update({snapshot: null, source: 'INTRO'});
        click('continue');
        assert.equal(requests.pop()[1].starterVisits, 4);
        update({source, checkpoint: {...checkpoint, backend: undefined}});
        assert.equal(find('restore').props.disabled, true);
        change('backend', 'source');
        assert.equal(find('restore').props.disabled, false);
    });
}

test('progress controls load visits, distinguish clearing from removing a project copy and hide during play', async t => {
    const {update, find, requests, click} = mount(t);
    const calls = [];
    const source = 'piano', bye = 'bye';
    const lessons = [source, bye].map(name => ({id: 'basic-electron6502-starter-' + name + '-en-expanded', source: name}));
    update({machine: 'electron', source, lessons, locale: 'de', savedStarter: {visits: 6},
        onStarter: (action, visits) => {
            calls.push([action, visits]);
            if (action === 'load') return 6;
        }});
    assert.equal(text(find('load-work')), 'Aus Projekt laden');
    await act(async () => { await find('load-work').props.onClick(); });
    update({starterState: {selection: 2}, source: bye});
    await act(async () => { await find('save-work').props.onClick(); });
    await act(async () => { await find('export-work').props.onClick(); });
    assert.deepEqual(calls, [['load', 0], ['save', 6], ['export', 6]]);
    const prev = globalThis.window;
    try {
        globalThis.window = {confirm: () => false};
        click('remove-work');
        click('reset-work');
        assert.equal(calls.length, 3);
    } finally {
        if (prev === undefined) delete globalThis.window;
        else globalThis.window = prev;
    }
    assert.deepEqual(requests, []);
    update({busy: true});
    assert.equal(find('save-work').props.disabled, true);
    update({machine: undefined});
    assert.throws(() => find('progress'));
});

test('Electron Starter waits for native confirmation and rejects a stale answer', async t => {
    const {update, find} = mount(t);
    const previousWindow = globalThis.window;
    let dialog = Promise.withResolvers();
    const calls = [];
    globalThis.window = {__TAURI__: {core: {invoke: (command, options) => {
        assert.equal(command, 'plugin:dialog|message');
        assert.equal(options.buttons, 'OkCancel');
        return dialog.promise;
    }}}};
    t.after(() => {
        if (previousWindow === undefined) delete globalThis.window;
        else globalThis.window = previousWindow;
    });
    update({machine: 'electron', source: '10 PRINT 1', starterState: {}, savedStarter: {},
        onStarter: action => {calls.push(action); return 0;}});
    let pending;
    const start = () => act(() => {pending = find('remove-work').props.onClick();});
    start();
    assert.equal(find('remove-work').props.disabled, true);
    assert.deepEqual(calls, []);
    await act(async () => {dialog.resolve('Cancel'); await pending;});
    assert.deepEqual(calls, []);
    dialog = Promise.withResolvers();
    start();
    update({source: '10 PRINT 2'});
    await act(async () => {dialog.resolve('Ok'); await pending;});
    assert.deepEqual(calls, []);
    dialog = Promise.withResolvers();
    start();
    await act(async () => {dialog.resolve('Ok'); await pending;});
    assert.deepEqual(calls, ['remove']);
});
