// SPDX-License-Identifier: BSD-3-Clause
// The Controller screen face: one widget design for in-app CrispBASIC, the
// CrispBASIC (Controller) profiles and the CPC 6128 / C64 machine screens.
import assert from 'node:assert/strict';
import test from 'node:test';
import {randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {readFile, unlink, writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {ControllerPanel} from 'bw-board/controller.js';
import {serializeControllerPanel} from '../overlay/scratch-gui/src/lib/controller-inputs.js';
import {addChip8Face, isMicrobitSimFace, addScreenFace, CODE_SCREEN_FACE, isAceKimFaceVisible, isCardiacFace, isChip8Face,
    isChip8FaceVisible, isCp1Face, isKim1FaceVisible, isMicrotronicFace, isMicrotronicFaceBound, isScreenFace,
    isScreenFaceVisible, isSerialFace, SCREEN_FACES, SCREEN_WIDGET_HEIGHT, screenFaceLabel, screenFaceSession}
    from '../overlay/scratch-gui/src/lib/controller-machine-faces.js';
import {bbcKeyInput, coalesceFrames, createDisplayStore, createFrameChannel, SCREEN_FACE_KEYS}
    from '../overlay/scratch-gui/src/lib/screen-session.js';

const gui = '../overlay/scratch-gui/src/';
const require = createRequire(new URL('../packages/scratch-gui/package.json', import.meta.url));

test('screen faces are added once per machine below the existing layout and survive serialization', () => {
    const panel = new ControllerPanel();
    panel.addWidget('existing', 'text', {}, {x: 40, y: 30, h: 110});
    const cpc = addScreenFace(panel, 'cpc');
    assert.ok(isScreenFace(cpc));
    assert.deepEqual({face: cpc.config.face, y: cpc.layout.y, h: cpc.layout.h, label: cpc.layout.label},
        {face: 'cpc', y: 156, h: SCREEN_WIDGET_HEIGHT, label: 'Amstrad CPC 6128'});
    assert.equal(addScreenFace(panel, 'cpc'), undefined, 'a second CPC face is not added');
    panel.setWidgetLayout(cpc.name, {w: 520});
    const c64 = addScreenFace(panel, 'c64');
    const code = addScreenFace(panel, CODE_SCREEN_FACE, screenFaceLabel(CODE_SCREEN_FACE, 'de'));
    assert.equal(code.layout.label, 'Programmbildschirm');
    assert.deepEqual([c64.layout.x, c64.layout.y, c64.layout.w, c64.layout.h], [8, 156, 520, SCREEN_WIDGET_HEIGHT],
        'the next machine screen takes the laid-out screen slot (only one is bound at a time)');
    assert.deepEqual([code.layout.y, code.layout.w], [156, 520]);
    assert.throws(() => addScreenFace(panel, 'spectrum'), /Unknown screen face/);

    // Move and resize like any widget, then round-trip through the saved form.
    panel.setWidgetLayout(cpc.name, {x: 24, y: 8, w: 480, h: 300});
    const restored = ControllerPanel.fromJSON(JSON.parse(JSON.stringify(serializeControllerPanel(panel))));
    assert.deepEqual(restored.getWidgets().map(({name}) => name), ['existing', 'cpc', 'c64', 'code-screen']);
    const moved = restored.getWidget('cpc');
    assert.ok(isScreenFace(moved));
    assert.deepEqual([moved.layout.x, moved.layout.y, moved.layout.w, moved.layout.h], [24, 8, 480, 300]);

    restored.removeWidget('c64');
    assert.deepEqual(restored.getWidgets().filter(isScreenFace).map(widget => widget.config.face), ['cpc', 'code-screen']);
    assert.ok(addScreenFace(restored, 'c64'), 'a removed face can be added again');
});

test('a screen face binds only to its own session and hides without one outside edit mode', () => {
    const panel = new ControllerPanel();
    const cpc = addScreenFace(panel, 'cpc');
    const c64 = addScreenFace(panel, 'c64');
    const code = addScreenFace(panel, CODE_SCREEN_FACE);
    const button = panel.addWidget('button', 'button');
    const cpcSession = {face: 'cpc'};
    const display = {store: createDisplayStore()};
    const sessions = {cpc: cpcSession, [CODE_SCREEN_FACE]: display};
    assert.equal(screenFaceSession(cpc, sessions), cpcSession);
    assert.equal(screenFaceSession(c64, sessions), null);
    assert.equal(screenFaceSession(code, sessions), display);
    assert.equal(screenFaceSession(button, sessions), null);
    for (const widget of [cpc, c64, code, button]) assert.equal(isScreenFaceVisible(widget, 'edit', {}), true);
    assert.deepEqual([cpc, c64, code, button].map(widget => isScreenFaceVisible(widget, 'play', sessions)),
        [true, false, true, true]);
    assert.deepEqual([cpc, c64, code].map(widget => isScreenFaceVisible(widget, 'play', {})), [false, false, false]);
    const electron = addScreenFace(panel, 'electron');
    assert.equal(screenFaceLabel('electron', 'de'), 'Acorn Electron');
    assert.equal(isScreenFaceVisible(electron, 'play', sessions), false);
    const electronSession = {face: 'electron', frames: createFrameChannel()};
    assert.equal(screenFaceSession(electron, {electron: electronSession}), electronSession);
    assert.deepEqual(Object.keys(SCREEN_FACES), [CODE_SCREEN_FACE, 'cpc', 'c64', 'electron']);
});

test('the Controller render binds the Code display and the running machine to their faces', () => {
    const view = readFileSync(new URL(`${gui}components/tw-pseudocode/controller-panel-view.jsx`, import.meta.url), 'utf8');
    const renderSetup = view.match(/^    render\(\) \{\n(        const panel = this\._getPanel\(\);[\s\S]*?^        const cardiacWidget = widgets\.find\(isCardiacFace\);)/m)?.[1];
    assert.ok(renderSetup, 'read the production Controller render setup');
    const helpers = {isCardiacFace, isSerialFace, isChip8Face, isMicrotronicFace, isMicrotronicFaceBound,
        isKim1FaceVisible, isAceKimFaceVisible, isCp1Face, isChip8FaceVisible, isMicrobitSimFace, CODE_SCREEN_FACE, isScreenFaceVisible};
    const visible = new Function(...Object.keys(helpers),
        `return function () { ${renderSetup}\n return widgets.map(widget => widget.name); }`)(...Object.values(helpers));
    const panel = new ControllerPanel();
    for (const face of ['cpc', 'c64', CODE_SCREEN_FACE]) addScreenFace(panel, face);
    addChip8Face(panel);
    const context = {_getPanel: () => panel, props: {}};
    panel.setMode('play');
    assert.deepEqual(visible.call(context), []);
    context.props.screenSession = {face: 'c64'};
    assert.deepEqual(visible.call(context), ['c64']);
    context.props.codeDisplay = {store: createDisplayStore()};
    assert.deepEqual(visible.call(context), ['c64', 'code-screen']);
    context.props.simulatorWidget = {};
    assert.deepEqual(visible.call(context), ['c64'], 'a simulator owns the panel, not the Code display');
    panel.setMode('edit');
    // A stopped CHIP-8 face stays hidden in edit mode (42ca7a807); unbound screen faces show for layout.
    assert.deepEqual(visible.call(context), ['cpc', 'c64', 'code-screen']);
});

test('the Controller no longer replaces its widgets with the Code display', () => {
    const view = readFileSync(new URL(`${gui}components/tw-pseudocode/controller-panel-view.jsx`, import.meta.url), 'utf8');
    assert.doesNotMatch(view, /showCodeDisplay/);
    assert.match(view, /<CodeScreenFace display=\{bound\}/);
    const app = readFileSync(new URL(`${gui}components/gui/gui.jsx`, import.meta.url), 'utf8');
    const mount = app.slice(app.indexOf('window.bwMountCodeDisplay = display => {'), app.indexOf('window.bwMountScreenSession'));
    assert.match(mount, /showScreenFace\(CODE_SCREEN_FACE\)/);
    assert.match(mount, /update: patch => store\.set\(patch\)/, 'output updates do not set GUI state');
    assert.doesNotMatch(mount, /setCodeDisplay\(active => active\?\.owner === owner \? \{\.\.\.active/);
});

test('frame channels, display stores and frame coalescing keep the latest value', () => {
    const channel = createFrameChannel();
    const seen = [];
    channel.publish('a');
    const off = channel.subscribe(frame => seen.push(frame));
    channel.publish('b');
    off();
    channel.publish('c');
    assert.deepEqual(seen, ['a', 'b']);
    assert.equal(channel.latest, 'c');
    assert.equal(channel.listeners, 0);

    const store = createDisplayStore({vdu: true, output: ''});
    const values = [];
    store.subscribe(value => values.push(value.output));
    store.set({output: 'x'});
    assert.deepEqual(store.get(), {vdu: true, output: 'x'});
    assert.deepEqual(values, ['x']);

    const queued = [];
    const painted = [];
    const coalesced = coalesceFrames(value => painted.push(value), callback => queued.push(callback) && queued.length, () => {});
    for (const value of [1, 2, 3]) coalesced.push(value);
    assert.equal(queued.length, 1);
    queued.shift()();
    assert.deepEqual(painted, [3], 'only the newest frame is painted');
});

test('browser keys map to the bytes BBC BASIC reads with INKEY$ and GET', () => {
    assert.equal(bbcKeyInput('a'), 'a');
    assert.equal(bbcKeyInput(' '), ' ');
    assert.equal(bbcKeyInput('Enter'), '\r');
    assert.deepEqual(['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp'].map(key => bbcKeyInput(key).charCodeAt(0)),
        [136, 137, 138, 139]);
    assert.equal(bbcKeyInput('Shift'), null);
    assert.equal(bbcKeyInput('€'), null);
    assert.deepEqual(SCREEN_FACE_KEYS.c64.map(({label}) => label), ['RUN/STOP', 'RESTORE', 'RUN/STOP+RESTORE', 'CLR/HOME']);
    assert.deepEqual(SCREEN_FACE_KEYS.c64[2].chord, ['Escape', 'Restore']);
});

async function loadComponent (file, t, symbol = 'default') {
    const babel = require('@babel/core');
    const react = pathToFileURL(require.resolve('react')).href;
    const dir = new URL(`${gui}components/tw-pseudocode/`, import.meta.url);
    const transpiled = [];
    // Transpile the face and its local JSX imports beside the sources.
    const compile = async name => {
        const source = await readFile(new URL(name, dir), 'utf8');
        const target = new URL(`./${name.replace('.jsx', '')}-test-${randomUUID()}.mjs`, dir);
        let code = babel.transformSync(source.replace(/from 'react'/g, `from '${react}'`), {
            filename: name, babelrc: false, configFile: false,
            presets: [[require.resolve('@babel/preset-react'), {runtime: 'classic'}]]
        }).code;
        for (const [local, compiled] of transpiled) code = code.replaceAll(`'./${local}'`, `'${compiled}'`);
        await writeFile(target, code);
        transpiled.push([name, target.href]);
        t.after(() => unlink(target));
        return target.href;
    };
    let href;
    for (const name of file) href = await compile(name);
    return (await import(href))[symbol];
}

function fakeFrames (t) {
    let next = 0;
    const queue = new Map();
    for (const [name, value] of [['requestAnimationFrame', callback => { queue.set(++next, callback); return next; }],
        ['cancelAnimationFrame', id => queue.delete(id)]]) {
        const original = Object.getOwnPropertyDescriptor(globalThis, name);
        Object.defineProperty(globalThis, name, {configurable: true, value});
        t.after(() => original ? Object.defineProperty(globalThis, name, original) : delete globalThis[name]);
    }
    return {flush () { const callbacks = [...queue.values()]; queue.clear(); for (const callback of callbacks) callback(0); },
        get pending () { return queue.size; }};
}

test('the machine screen face paints frames outside React, types into the machine and releases keys', async t => {
    const ScreenFace = await loadComponent(['machine-momentary-button.jsx', 'screen-face.jsx'], t);
    const {create, act} = require('react-test-renderer');
    const React = require('react');
    const clock = fakeFrames(t);
    const puts = [];
    const clears = [];
    const canvas = {width: 0, height: 0, focus () {}, getContext: () => ({
        createImageData: (width, height) => ({data: new Uint8ClampedArray(width * height * 4)}),
        putImageData: image => puts.push(Array.from(image.data.slice(0, 4))),
        clearRect: (...args) => clears.push(args)
    })};
    const keys = [];
    const frames = createFrameChannel();
    const faceNode = {focus () {}, contains: () => false};
    let renderer;
    let renders = 0;
    const Counted = props => { renders++; return React.createElement(ScreenFace, props); };
    act(() => {
        renderer = create(React.createElement(Counted, {title: 'Commodore 64', mode: 'play', frames,
            keys: SCREEN_FACE_KEYS.c64, onKey: (key, down) => keys.push([key, down])}),
        {createNodeMock: element => element.type === 'canvas' ? canvas :
            element.props['data-testid'] === 'bw-screen-face' ? faceNode : {focus () {}}});
    });
    const rendersBefore = renders;
    act(() => {
        for (let value = 1; value <= 3; value++) {
            frames.publish({width: 2, height: 1, aspect: 2, pixels: Uint8ClampedArray.of(value, 0, 0, 255, 0, 0, 0, 255)});
        }
        clock.flush();
    });
    assert.deepEqual(puts, [[3, 0, 0, 255]], 'three frames, one paint of the newest');
    assert.deepEqual([canvas.width, canvas.height], [2, 1]);
    assert.equal(renders, rendersBefore, 'frames do not re-render the parent');
    const face = () => renderer.root.findByProps({'data-testid': 'bw-screen-face'});
    face().props.onKeyDown({key: 'a', target: {}, preventDefault () {}});
    assert.deepEqual(keys, [], 'a key from a nested control is not typed');
    face().props.onKeyDown({key: 'a', target: faceNode, preventDefault () {}});
    face().props.onKeyDown({key: 'Shift', target: faceNode, preventDefault () {}});
    face().props.onKeyUp({key: 'a', target: faceNode, preventDefault () {}});
    face().props.onKeyDown({key: 'r', metaKey: true, target: faceNode, preventDefault () { assert.fail('browser shortcut'); }});
    renderer.root.findAllByType('button').find(node => node.props.children === 'RUN/STOP').props.onClick();
    assert.deepEqual(keys, [['a', true], ['Shift', true], ['a', false], ['Escape', true], ['Escape', false]]);
    keys.length = 0;
    // Leaving the face releases what is still held (Shift).
    face().props.onBlur({currentTarget: faceNode, relatedTarget: null});
    assert.deepEqual(keys, [['Shift', false]]);
    // Edit mode: the face is laid out, not played.
    keys.length = 0;
    act(() => renderer.update(React.createElement(Counted, {title: 'Commodore 64', mode: 'edit', frames,
        keys: SCREEN_FACE_KEYS.c64, onKey: (key, down) => keys.push([key, down])})));
    face().props.onKeyDown({key: 'a', target: faceNode, preventDefault () {}});
    assert.deepEqual(keys, []);
    assert.equal(face().props.style.pointerEvents, 'none');
    assert.equal(renderer.root.findAllByType('button').some(node => node.props.children === 'RUN/STOP'), false);
    const next = createFrameChannel();
    frames.publish({width: 2, height: 1, pixels: new Uint8ClampedArray(8).fill(255)});
    assert.equal(clock.pending, 1);
    act(() => renderer.update(React.createElement(Counted, {title: 'Commodore 64', mode: 'play', frames: next})));
    assert.deepEqual(clears.at(-1), [0, 0, 2, 1], 'a new session blanks the last frame');
    assert.equal(clock.pending, 0, 'a pending frame from the old session is cancelled');
    assert.equal(frames.listeners, 0);
    act(() => {
        next.publish({width: 1, height: 1, pixels: Uint8ClampedArray.of(80, 0, 0, 255)});
        clock.flush();
    });
    assert.deepEqual(puts.at(-1), [80, 0, 0, 255]);
    act(() => renderer.unmount());
    assert.equal(clock.pending, 0);
});

test('the program screen face shows the VDU, sends keys and offers a line only while INPUT waits', async t => {
    const CodeScreenFace = await loadComponent(['machine-momentary-button.jsx', 'screen-face.jsx', 'code-screen-face.jsx'], t);
    const {create, act} = require('react-test-renderer');
    const React = require('react');
    const clock = fakeFrames(t);
    const sent = [], released = [];
    const store = createDisplayStore({vdu: true, output: '', inputMethod: null, title: 'CrispBASIC (in app)',
        keyboard: {sendKey: bytes => sent.push(['key', bytes]), sendLine: line => sent.push(['line', line]),
            endInput: () => sent.push(['end-input']), keyUp: key => released.push(key)}});
    let screenFocus = 0;
    const faceNode = {focus () { screenFocus++; }, contains: () => false};
    let renderer;
    act(() => {
        renderer = create(React.createElement(CodeScreenFace, {display: {store, owner: {}}, mode: 'play', locale: 'en'}),
            {createNodeMock: element => element.props['data-testid'] === 'bw-screen-face' ? faceNode : {focus () {}}});
    });
    assert.ok(renderer.root.findByProps({'data-testid': 'bw-controller-code-display'}));
    const face = () => renderer.root.findByProps({'data-testid': 'bw-screen-face'});
    for (const key of ['q', 'ArrowLeft', 'Enter', 'Shift']) face().props.onKeyDown({key, target: faceNode, preventDefault () {}});
    face().props.onKeyUp({key: 'q', target: faceNode, preventDefault () {}});
    assert.deepEqual(sent, [['key', 'q'], ['key', '\x88'], ['key', '\r']], 'INKEY$/GET bytes; releases send nothing');
    sent.length = 0;
    act(() => {
        store.set({inputMethod: 'line'});
        clock.flush();
    });
    assert.deepEqual(released, ['q', 'ArrowLeft', 'Enter', 'Shift'], 'line input releases held keys');
    const line = renderer.root.findByProps({'data-testid': 'bw-screen-face-line'});
    const input = line.findByType('input');
    act(() => input.props.onChange({target: {value: 'Ada'}}));
    act(() => line.props.onSubmit({preventDefault () {}}));
    assert.deepEqual(sent, [['line', 'Ada']]);
    act(() => line.findByProps({'data-testid': 'bw-screen-face-end-input'}).props.onClick());
    assert.deepEqual(sent, [['line', 'Ada'], ['end-input']]);
    const focusDuringInput = screenFocus;
    act(() => {
        store.set({inputMethod: null, output: 'Hello Ada'});
        clock.flush();
    });
    assert.equal(renderer.root.findAllByProps({'data-testid': 'bw-screen-face-line'}).length, 0);
    assert.ok(screenFocus > focusDuringInput, 'keyboard focus returns to the screen after line input');
    act(() => {
        store.set({keyboard: null});
        clock.flush();
    });
    face().props.onKeyDown({key: 'q', target: faceNode, preventDefault () { assert.fail('completed screen trapped a key'); }});
    assert.deepEqual(sent, [['line', 'Ada'], ['end-input']]);
    act(() => renderer.unmount());
});


test('a replaced micro:bit matrix clears the old LEDs before the new firmware draws', async t => {
    const MicrobitMatrix = await loadComponent(['machine-momentary-button.jsx', 'microbit-matrix.jsx'], t);
    const {create, act} = require('react-test-renderer');
    const React = require('react');
    const clock = fakeFrames(t);
    const original = Object.getOwnPropertyDescriptor(globalThis, 'ImageData');
    Object.defineProperty(globalThis, 'ImageData', {configurable: true, value: class {
        constructor (data) { this.data = data; }
    }});
    t.after(() => original ? Object.defineProperty(globalThis, 'ImageData', original) : delete globalThis.ImageData);
    let shown = 0, clears = 0;
    const context = {
        putImageData: image => { shown = image.data[0]; },
        clearRect: () => { shown = 0; clears++; }
    };
    const first = {width: 5, height: 5, rgba: new Uint8ClampedArray(100).fill(255)};
    let view;
    act(() => {
        view = create(React.createElement(MicrobitMatrix, {readFrame: () => first}),
            {createNodeMock: () => ({getContext: () => context})});
    });
    assert.equal(shown, 255);
    let next;
    act(() => view.update(React.createElement(MicrobitMatrix, {readFrame: () => next})));
    assert.equal(shown, 0);
    clock.flush();
    assert.equal(clears, 1, 'an unchanged empty frame does not repaint');
    next = {...first, rgba: new Uint8ClampedArray(100).fill(80)};
    clock.flush();
    assert.equal(shown, 80);
    act(() => view.unmount());
    assert.equal(clock.pending, 0);
});

test('micro:bit buttons support simultaneous touches and release only their own inputs', async t => {
    const MicrobitMatrix = await loadComponent(['machine-momentary-button.jsx', 'microbit-matrix.jsx'], t);
    const {create, act} = require('react-test-renderer');
    const React = require('react');
    let view;
    t.after(() => { if (view) act(() => view.unmount()); });
    fakeFrames(t);
    const host = new EventTarget();
    const calls = [];
    act(() => {
        view = create(React.createElement(MicrobitMatrix, {
            readFrame: () => null, setButton: (name, down) => calls.push([name, down])
        }), {createNodeMock: element => element.type === 'button' ? {ownerDocument: {defaultView: host}} :
            {getContext: () => ({clearRect () {}})}});
    });
    const [a, b] = view.root.findAllByType('button').map(node => node.props);
    const touch = (pointerId, isPrimary) => ({button: 0, pointerId, isPrimary, currentTarget: {setPointerCapture () {}}});
    a.onPointerDown(touch(1, true));
    b.onPointerDown(touch(2, false));
    assert.deepEqual(calls, [['button_a', true], ['button_b', true]], 'both A and B register during a two-finger press');
    const space = {key: ' ', preventDefault () {}};
    a.onKeyDown(space);
    a.onKeyDown({...space, repeat: true});
    a.onBlur();
    assert.equal(calls.length, 2, 'moving keyboard focus does not release a touch');
    b.onPointerCancel(touch(2, false));
    assert.deepEqual(calls.at(-1), ['button_b', false]);
    host.dispatchEvent(new Event('blur'));
    assert.deepEqual(calls.at(-1), ['button_a', false]);
    a.onPointerUp(touch(1, true));
    a.onLostPointerCapture(touch(1, true));
    assert.equal(calls.length, 4);
    b.onKeyDown(space);
    b.onKeyUp(space);
    assert.deepEqual(calls.slice(-2), [['button_b', true], ['button_b', false]]);
});

test('CHIP-8 releases physical and keypad sources and accepts input on a replacement after a trap', async t => {
    const Chip8Face = await loadComponent(['chip8-face.jsx'], t);
    const {create, act} = require('react-test-renderer');
    const React = require('react');
    const clock = fakeFrames(t);
    const host = new EventTarget();
    const canvas = {getContext: () => ({createImageData: () => ({data: new Uint8ClampedArray(8192)}), putImageData () {}})};
    const events = [];
    let trapped = false;
    const sessionFor = name => ({
        press: (source, key) => events.push([name, 'press', source, key]),
        release: source => events.push([name, 'release', source]),
        releaseKeys: () => events.push([name, 'clear']),
        pixels: () => new Uint8Array(2048),
        step () { if (name === 'first' && trapped) throw new Error('Unsupported instruction'); }
    });
    let view;
    act(() => {
        view = create(React.createElement(Chip8Face, {session: sessionFor('first')}), {
            createNodeMock: element => element.type === 'canvas' ? canvas : {ownerDocument: {defaultView: host}}
        });
    });
    const face = () => view.root.findByProps({'data-testid': 'bw-chip8-face'}).props;
    const key = (name, code) => ({key: name, code, preventDefault () {}});
    face().onKeyDown(key('d', 'KeyD'));
    face().onKeyUp(key('F13', 'KeyD'));
    assert.deepEqual(events, [['first', 'press', 'key-KeyD', 9], ['first', 'release', 'key-KeyD']]);
    face().onKeyDown(key('d', 'KeyD'));
    host.dispatchEvent(new Event('blur'));
    assert.deepEqual(events.at(-1), ['first', 'clear']);
    const pad = view.root.findAllByType('button')[0].props;
    const touch = {button: 0, pointerId: 7, currentTarget: {setPointerCapture () {}}};
    pad.onPointerDown(touch);
    pad.onPointerCancel(touch);
    assert.deepEqual(events.slice(-2), [['first', 'press', 'pad-1-pointer-7', 1], ['first', 'release', 'pad-1-pointer-7']]);
    trapped = true;
    act(() => clock.flush());
    assert.match(view.root.findByProps({role: 'alert'}).props.children, /Unsupported instruction/);
    const afterTrap = events.length;
    face().onKeyDown(key('d', 'KeyD'));
    assert.equal(events.length, afterTrap);
    act(() => view.update(React.createElement(Chip8Face, {session: sessionFor('second')})));
    assert.equal(view.root.findAllByProps({role: 'alert'}).length, 0);
    face().onKeyDown(key('d', 'KeyD'));
    assert.deepEqual(events.at(-1), ['second', 'press', 'key-KeyD', 9]);
    act(() => view.unmount());
    assert.equal(clock.pending, 0);
});

test('micro:bit matrix paints byte-backed frames, blanks malformed frames, and resumes', async t => {
    const MicrobitMatrix = await loadComponent(['machine-momentary-button.jsx', 'microbit-matrix.jsx'], t);
    const {create, act} = require('react-test-renderer');
    const React = require('react');
    const clock = fakeFrames(t);
    const original = Object.getOwnPropertyDescriptor(globalThis, 'ImageData');
    Object.defineProperty(globalThis, 'ImageData', {configurable: true, value: class {
        constructor (data, width, height) {
            assert.ok(data instanceof Uint8ClampedArray);
            assert.deepEqual([data.length, width, height], [100, 5, 5]);
            this.data = data;
        }
    }});
    t.after(() => original ? Object.defineProperty(globalThis, 'ImageData', original) : delete globalThis.ImageData);
    const output = [];
    const context = {
        putImageData: image => output.push(image.data[0]),
        clearRect: () => output.push('clear')
    };
    let frame = {width: 5, height: 5, rgba: new Uint8Array(100).fill(127)};
    let view;
    act(() => { view = create(React.createElement(MicrobitMatrix, {readFrame: () => frame}), {
        createNodeMock: () => ({getContext: () => context})
    }); });
    try {
        frame = {...frame, rgba: new Uint8Array(96)};
        clock.flush();
        frame = {...frame, rgba: new Uint16Array(100)};
        clock.flush();
        frame = {...frame, width: 4, rgba: new Uint8ClampedArray(100)};
        clock.flush();
        frame = {...frame, width: 5, rgba: Array(100).fill(42)};
        clock.flush();
        assert.deepEqual(output, [127, 'clear', 'clear', 'clear', 42]);
    } finally { act(() => view.unmount()); }
});

test('a queued callback cannot paint or restart the micro:bit matrix after unmount', async t => {
    const MicrobitMatrix = await loadComponent(['machine-momentary-button.jsx', 'microbit-matrix.jsx'], t);
    const {create, act} = require('react-test-renderer');
    const React = require('react');
    const scheduled = [];
    const cancelled = [];
    for (const [name, value] of [
        ['requestAnimationFrame', callback => scheduled.push(callback)],
        ['cancelAnimationFrame', request => cancelled.push(request)]
    ]) {
        const previous = Object.getOwnPropertyDescriptor(globalThis, name);
        Object.defineProperty(globalThis, name, {configurable: true, value});
        t.after(() => previous ? Object.defineProperty(globalThis, name, previous) : delete globalThis[name]);
    }
    let reads = 0;
    let view;
    act(() => { view = create(React.createElement(MicrobitMatrix, {readFrame: () => { reads++; return null; }}),
        {createNodeMock: () => ({getContext: () => ({clearRect () {}})})}); });
    act(() => view.unmount());
    scheduled[0]();
    assert.equal(reads, 1);
    assert.equal(scheduled.length, 1);
    assert.deepEqual(cancelled, [1]);
});

async function openFrameScreen (t, contextPatch = {}, frames = createFrameChannel()) {
    const FrameCanvas = await loadComponent(['machine-momentary-button.jsx', 'screen-face.jsx'], t, 'FrameCanvas');
    const {create, act} = require('react-test-renderer');
    const React = require('react');
    const clock = fakeFrames(t);
    const paints = [];
    const clears = [];
    const context = {
        createImageData: (width, height) => ({data: new Uint8ClampedArray(width * height * 4)}),
        putImageData: image => paints.push([...image.data]),
        clearRect: (...bounds) => clears.push(bounds),
        ...contextPatch
    };
    const node = {width: 4, height: 3, getContext: () => context};
    const screen = source => React.createElement(FrameCanvas, {label: 'CPC', frames: source});
    let view;
    act(() => { view = create(screen(frames), {createNodeMock: element => element.type === 'canvas' ? node : null}); });
    t.after(() => act(() => view.unmount()));
    return {
        paints, clears, node, clock,
        aspect: () => view.root.findByType('canvas').props.style.aspectRatio,
        select: source => act(() => view.update(screen(source))),
        push (frame) { act(() => { frames.publish(frame); clock.flush(); }); }
    };
}

const rgba = (fill, aspect = 2) => ({width: 2, height: 1, aspect, pixels: new Uint8Array(8).fill(fill)});

test('a short Controller frame clears the previous pixels and the next complete frame paints', async t => {
    const display = await openFrameScreen(t);
    display.push(rgba(12));
    display.push({...rgba(23), pixels: Uint8Array.of(23)});
    assert.deepEqual(display.paints, [Array(8).fill(12)]);
    assert.deepEqual(display.clears.at(-1), [0, 0, 2, 1]);
    display.push(rgba(34));
    assert.deepEqual(display.paints.at(-1), Array(8).fill(34));
});

test('explicit null frames clear the Controller screen and reset its aspect', async t => {
    const display = await openFrameScreen(t);
    display.push(rgba(255, 3));
    assert.equal(display.aspect(), '3');
    display.push(null);
    assert.deepEqual(display.clears.at(-1), [0, 0, 2, 1]);
    assert.equal(display.aspect(), String(4 / 3));
});

test('removing the frame channel clears the last picture without a replacement producer', async t => {
    const display = await openFrameScreen(t);
    display.push(rgba(255));
    display.select(undefined);
    assert.deepEqual(display.clears.at(-1), [0, 0, 2, 1]);
    assert.equal(display.aspect(), String(4 / 3));
});

test('a producer callback already queued at detach cannot repaint the Controller', async t => {
    let deliver;
    const old = {subscribe (callback) { deliver = callback; return () => {}; }};
    const display = await openFrameScreen(t, {}, old);
    display.select(createFrameChannel());
    deliver(rgba(88));
    assert.equal(display.clock.pending, 0);
    assert.deepEqual(display.paints, []);
});

test('screen aspect falls back to the raster shape for invalid ratios', async t => {
    const display = await openFrameScreen(t);
    for (const aspect of [-1, Infinity, 'bad']) {
        display.push(rgba(33, aspect));
        assert.equal(display.aspect(), '2');
    }
});

test('a refused canvas allocation clears the screen and later frames can recover', async t => {
    let allocations = 0;
    const display = await openFrameScreen(t, {
        createImageData (width, height) {
            if (++allocations === 1) throw new RangeError('canvas cannot allocate this frame');
            return {data: new Uint8ClampedArray(width * height * 4)};
        }
    });
    display.push(rgba(12));
    assert.deepEqual(display.paints, []);
    assert.deepEqual(display.clears.at(-1), [0, 0, 2, 1]);
    display.push(rgba(34));
    assert.deepEqual(display.paints.at(-1), Array(8).fill(34));
});

test('a signal without valid integer dimensions cannot resize the Controller canvas', async t => {
    const display = await openFrameScreen(t);
    display.push({...rgba(1), width: 0});
    display.push({...rgba(1), height: 0.5});
    assert.deepEqual(display.paints, []);
    assert.deepEqual([display.node.width, display.node.height], [4, 3]);
});

test('frame channels can paint a raw ArrayBuffer without silently drawing black', async t => {
    const display = await openFrameScreen(t);
    display.push({...rgba(1), pixels: new Uint8Array(8).fill(145).buffer});
    assert.deepEqual(display.paints, [Array(8).fill(145)]);
});

test('the circuit VGA widget rejects short and non-byte pixel buffers and resumes when signal is valid', async t => {
    const React = require('react');
    const {create, act} = require('react-test-renderer');
    const {isRgbaFrame, createRgbaFramePainter} = await import('../overlay/scratch-gui/src/lib/rgba-frame.js');
    const source = readFileSync(new URL(`${gui}components/tw-pseudocode/controller-panel-view.jsx`, import.meta.url), 'utf8');
    const start = source.indexOf('function SimpleVgaWidget(');
    const end = source.indexOf('function momentaryControlEvents(', start);
    const {code} = require('@babel/core').transformSync('return ' + source.slice(start, end), {
        babelrc: false, configFile: false, parserOpts: {allowReturnOutsideFunction: true},
        presets: [require.resolve('@babel/preset-react')]
    });
    const SimpleVgaWidget = new Function('React', 'useRef', 'useEffect', 'isRgbaFrame', 'createRgbaFramePainter', 'ImageData',
        code)(React, React.useRef, React.useEffect, isRgbaFrame, createRgbaFramePainter, class {
        constructor (data, width, height) {
            assert.equal(data.length, width * height * 4);
            this.data = data;
        }
    });
    const paints = [];
    let clears = 0;
    const context = {
        createImageData: (width, height) => ({data: new Uint8ClampedArray(width * height * 4)}),
        putImageData: image => paints.push([...image.data]),
        clearRect: () => { clears++; }
    };
    const screen = (pixels, signal = true) => React.createElement(SimpleVgaWidget,
        {widget: {name: 'CRT', state: {rgba: pixels, signal}, config: {width: 2, height: 1}}});
    let view;
    act(() => { view = create(screen(new Uint8Array(8).fill(17)), {
        createNodeMock: () => ({width: 2, height: 1, getContext: () => context})
    }); });
    t.after(() => act(() => view.unmount()));
    const host = () => view.root.findByProps({'data-testid': 'bw-ctl-simplevga-CRT'});
    assert.equal(host().props['data-video-size'], '2×1');
    for (const pixels of [new Uint8Array(1), new Uint16Array(8)]) {
        act(() => view.update(screen(pixels)));
        assert.equal(host().props['data-video-size'], undefined);
        assert.equal(view.root.findAllByType('span').some(el => el.props.children === 'NO SIGNAL'), true);
    }
    assert.equal(clears, 2);
    act(() => view.update(screen(new Uint8Array(8).fill(21))));
    assert.deepEqual(paints, [Array(8).fill(17), Array(8).fill(21)]);
});

async function programFaceFixture (t, initial) {
    const CodeScreenFace = await loadComponent(['machine-momentary-button.jsx', 'screen-face.jsx', 'code-screen-face.jsx'], t);
    const {create, act} = require('react-test-renderer');
    const React = require('react');
    const clock = fakeFrames(t);
    const store = createDisplayStore(initial);
    const display = {store, owner: {}};
    let props = {mode: 'play', display};
    let renderer;
    const faceNode = {focus () {}, contains: () => false};
    const render = () => React.createElement(CodeScreenFace, props);
    act(() => {
        renderer = create(render(), {createNodeMock: element =>
            element.props['data-testid'] === 'bw-screen-face' ? faceNode : {focus () {}}});
    });
    t.after(() => { act(() => renderer.unmount()); });
    const element = id => renderer.root.findByProps({'data-testid': id});
    const line = () => element('bw-screen-face-line');
    const input = () => line().findByType('input');
    return {
        store, display, element, line, input, act, clock,
        update (patch) {
            props = {...props, ...patch};
            act(() => renderer.update(render()));
        },
        type (value) { act(() => input().props.onChange({target: {value}})); },
        submit () { act(() => line().props.onSubmit({preventDefault () {}})); },
        keyDown (key) { act(() => element('bw-screen-face').props.onKeyDown({key, target: faceNode, preventDefault () {}})); },
        status () { return renderer.root.findAllByProps({role: 'status'}).map(node => node.props.children); }
    };
}

test('rejected or throwing INPUT submissions keep the draft available for retry', async t => {
    const sent = [];
    let attempt = 0;
    const fixture = await programFaceFixture(t, {inputMethod: 'line', keyboard: {sendLine (line) {
        attempt++;
        if (attempt === 1) return false;
        if (attempt === 2) throw new Error('disconnected');
        sent.push(line);
    }}});
    fixture.type('Ada');
    fixture.submit();
    assert.equal(fixture.input().props.value, 'Ada');
    assert.match(fixture.status()[0], /did not accept/);
    fixture.submit();
    assert.equal(fixture.input().props.value, 'Ada');
    fixture.submit();
    assert.deepEqual(sent, ['Ada']);
    assert.equal(fixture.input().props.value, '');
    assert.deepEqual(fixture.status(), []);
});

test('refused End input reports the failure and leaves the line editable', async t => {
    const receivers = [];
    const keyboard = {sendLine () {}, endInput () { receivers.push(this); return false; }};
    const fixture = await programFaceFixture(t, {inputMethod: 'line', keyboard});
    fixture.type('keep this');
    fixture.act(() => fixture.element('bw-screen-face-end-input').props.onClick());
    assert.equal(receivers[0], keyboard);
    assert.match(fixture.status()[0], /did not accept/);
    assert.equal(fixture.input().props.value, 'keep this');
});

test('composing a line with an IME leaves the draft in the field until submission', async t => {
    const sent = [];
    const fixture = await programFaceFixture(t, {inputMethod: 'line', keyboard: {sendLine: line => sent.push(line)}});
    fixture.act(() => fixture.input().props.onCompositionStart());
    fixture.type('東京');
    fixture.submit();
    assert.deepEqual(sent, []);
    assert.equal(fixture.input().props.value, '東京');
    fixture.act(() => fixture.input().props.onCompositionEnd());
    fixture.submit();
    assert.deepEqual(sent, ['東京']);
    assert.equal(fixture.line().findByProps({type: 'submit'}).props['aria-label'], 'Send line');
});

test('an incoming program gets its own line draft and edit mode hides live input', async t => {
    const sent = [], keyboard = {sendLine: line => sent.push(line)};
    const fixture = await programFaceFixture(t, {inputMethod: 'line', keyboard});
    fixture.type('old draft');
    const next = createDisplayStore({inputMethod: 'line', keyboard});
    fixture.update({display: {store: next, owner: 'new program'}});
    assert.equal(fixture.input().props.value, '');
    fixture.type('new draft');
    fixture.update({mode: 'edit'});
    assert.throws(fixture.line, /No instances/);
    fixture.update({mode: 'play'});
    assert.equal(fixture.input().props.value, '');
    assert.deepEqual(sent, []);
});

test('a late callback from the previous display cannot overwrite the current display', async t => {
    const fixture = await programFaceFixture(t, {console: true, output: 'first'});
    const callbacks = [];
    let output = 'old';
    const old = {get: () => ({console: true, output}), subscribe: fn => { callbacks.push(fn); return () => {}; }};
    fixture.update({display: {store: old}});
    fixture.update({display: fixture.display});
    output = 'stale';
    fixture.act(() => { callbacks[0](); fixture.clock.flush(); });
    assert.equal(fixture.element('bw-controller-wasm-console').props.children, 'first');
});

test('a program that rejects a raw key reports the failed delivery', async t => {
    const fixture = await programFaceFixture(t, {keyboard: {sendKey: () => false}});
    fixture.keyDown('x');
    assert.match(fixture.status()[0], /did not accept/);
});

test('a replaced serial monitor ignores a queued callback from its former widget and runtime', () => {
    const source = readFileSync(new URL(`${gui}components/tw-pseudocode/controller-panel-view.jsx`, import.meta.url), 'utf8');
    const start = source.indexOf('function useMonitorConsole(');
    const end = source.indexOf('function SimpleVgaWidget(', start);
    const React = require('react');
    const {create, act} = require('react-test-renderer');
    const useMonitorConsole = new Function('React', 'CONSOLE_6502_CHANGED',
        source.slice(start, end) + '\nreturn useMonitorConsole;')(React, 'console');
    const runtime = (name, text) => ({
        bw6502Console: {destination: name, text},
        on (_, update) { this.update = update; },
        removeListener (_, update) { assert.equal(this.update, update); }
    });
    const first = runtime('one', 'old');
    const second = runtime('two', 'new');
    const scope = props => React.createElement('span', null, useMonitorConsole(props.runtime, props.name)?.text ?? null);
    const viewFor = (runtime, name) => React.createElement(scope, {runtime, name});
    let view;
    act(() => { view = create(viewFor(first, 'one')); });
    try {
        assert.equal(view.toJSON().children[0], 'old');
        act(() => view.update(viewFor(second, 'two')));
        first.bw6502Console.text = 'late';
        act(() => first.update());
        assert.equal(view.toJSON().children[0], 'new');
        act(() => view.update(viewFor(second, null)));
        assert.equal(view.toJSON().children, null);
    } finally { act(() => view.unmount()); }
});
