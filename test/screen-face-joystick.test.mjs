// SPDX-License-Identifier: BSD-3-Clause
// The CPC/C64 screen face's joystick (on-screen pad, arrow keys + Space while
// switched on, C64 port switch) and chorded machine keys (RUN/STOP + RESTORE).
import assert from 'node:assert/strict';
import test from 'node:test';
import {randomUUID} from 'node:crypto';
import {readFile, unlink, writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {SCREEN_FACE_KEYS} from '../overlay/scratch-gui/src/lib/screen-session.js';

const require = createRequire(new URL('../packages/scratch-gui/package.json', import.meta.url));

async function loadScreenFace (t) {
    const babel = require('@babel/core');
    const react = pathToFileURL(require.resolve('react')).href;
    const dir = new URL('../overlay/scratch-gui/src/components/tw-pseudocode/', import.meta.url);
    const source = await readFile(new URL('screen-face.jsx', dir), 'utf8');
    const code = babel.transformSync(source.replace(/from 'react'/g, `from '${react}'`), {
        filename: 'screen-face.jsx', babelrc: false, configFile: false,
        presets: [[require.resolve('@babel/preset-react'), {runtime: 'classic'}]]
    }).code.replaceAll("'../../lib/screen-session.js'",
        `'${new URL('../overlay/scratch-gui/src/lib/screen-session.js', import.meta.url).href}'`);
    const target = new URL(`./screen-face-joy-test-${randomUUID()}.mjs`, dir);
    await writeFile(target, code);
    t.after(() => unlink(target));
    return import(target.href);
}

test('joystickState keeps one mask per port from several sources', async t => {
    const {joystickState} = await loadScreenFace(t);
    const calls = [];
    const joy = joystickState((port, mask) => calls.push([port, mask]));
    joy.setPort(2);
    joy.press('key-ArrowUp', 'up');
    joy.press('pad-fire', 'fire');
    joy.press('key-ArrowUp', 'up');        // auto-repeat: no change in the mask
    joy.release('key-ArrowUp');
    joy.setPort(1);                         // switching clears the old port, keeps what is held
    joy.releaseAll();
    assert.deepEqual(calls, [[2, 0], [2, 1], [2, 17], [2, 17], [2, 16], [2, 0], [1, 16], [1, 0]]);
});

test('the face drives the joystick from the pad and the arrow keys, and chords machine keys', async t => {
    const {default: ScreenFace} = await loadScreenFace(t);
    const {create, act} = require('react-test-renderer');
    const React = require('react');
    const keys = [];
    const sticks = [];
    const joystick = {ports: [2, 1], set: (port, mask) => sticks.push([port, mask])};
    const faceNode = {focus () {}, contains: () => false};
    let renderer;
    act(() => {
        renderer = create(React.createElement(ScreenFace, {title: 'Commodore 64', mode: 'play',
            keys: SCREEN_FACE_KEYS.c64, joystick, onKey: (key, down) => keys.push([key, down])}),
        {createNodeMock: element => (element.props['data-testid'] === 'bw-screen-face' ? faceNode : {focus () {}})});
    });
    const face = () => renderer.root.findByProps({'data-testid': 'bw-screen-face'});
    const button = id => renderer.root.findByProps({'data-testid': id});
    const ev = key => ({key, target: faceNode, preventDefault () {}});
    assert.deepEqual(sticks, [[2, 0]], 'port 2 first on the C64');
    // Off: arrows are typed.
    face().props.onKeyDown(ev('ArrowUp'));
    face().props.onKeyUp(ev('ArrowUp'));
    assert.deepEqual(keys, [['ArrowUp', true], ['ArrowUp', false]]);
    keys.length = 0;
    assert.equal(renderer.root.findAllByProps({'data-testid': 'bw-joystick-up'}).length, 0, 'pad hidden while off');
    act(() => button('bw-joystick-toggle').props.onClick());
    assert.equal(button('bw-joystick-toggle').props['aria-pressed'], true);
    // On: arrows and Space go to the stick, other keys are still typed.
    face().props.onKeyDown(ev('ArrowLeft'));
    face().props.onKeyDown(ev(' '));
    face().props.onKeyDown(ev('a'));
    face().props.onKeyUp(ev('ArrowLeft'));
    assert.deepEqual(sticks.slice(1), [[2, 4], [2, 20], [2, 16]]);
    assert.deepEqual(keys, [['a', true]]);
    // The pad holds while pressed.
    const pointer = {button: 0, preventDefault () {}, currentTarget: {}, pointerId: 1};
    button('bw-joystick-down').props.onPointerDown(pointer);
    button('bw-joystick-down').props.onPointerUp(pointer);
    assert.deepEqual(sticks.slice(-2), [[2, 18], [2, 16]]);
    // Port switch: 2 -> 1 (old port released).
    act(() => button('bw-joystick-port').props.onClick());
    assert.deepEqual(sticks.slice(-2), [[2, 0], [1, 16]]);
    assert.equal(button('bw-joystick-port').props.children, 'Port 1');
    // Leaving the face releases the stick and held keys.
    face().props.onBlur({currentTarget: faceNode, relatedTarget: null});
    assert.deepEqual(sticks.at(-1), [1, 0]);
    // RUN/STOP + RESTORE: pressed in order, released in reverse.
    keys.length = 0;
    renderer.root.findAllByType('button').find(node => node.props.children === 'RUN/STOP+RESTORE').props.onClick();
    assert.deepEqual(keys, [['Escape', true], ['Restore', true], ['Restore', false], ['Escape', false]]);
    act(() => renderer.unmount());
});

test('a face without a joystick has no joystick controls; the CPC has no port switch', async t => {
    const {default: ScreenFace} = await loadScreenFace(t);
    const {create, act} = require('react-test-renderer');
    const React = require('react');
    let renderer;
    act(() => {
        renderer = create(React.createElement(ScreenFace, {title: 'CPC', mode: 'play', keys: SCREEN_FACE_KEYS.cpc,
            onKey () {}}), {createNodeMock: () => ({focus () {}})});
    });
    assert.equal(renderer.root.findAllByProps({'data-testid': 'bw-joystick-toggle'}).length, 0);
    act(() => renderer.update(React.createElement(ScreenFace, {title: 'CPC', mode: 'play', keys: SCREEN_FACE_KEYS.cpc,
        joystick: {ports: [1], set () {}}, onKey () {}})));
    act(() => renderer.root.findByProps({'data-testid': 'bw-joystick-toggle'}).props.onClick());
    assert.equal(renderer.root.findAllByProps({'data-testid': 'bw-joystick-port'}).length, 0);
    assert.equal(renderer.root.findAllByProps({'data-testid': 'bw-joystick-fire'}).length, 1);
    act(() => renderer.unmount());
});

async function keyboardFixture (t, host = new EventTarget()) {
    const {default: ScreenFace} = await loadScreenFace(t);
    const {create, act} = require('react-test-renderer');
    const React = require('react');
    const keys = [], sticks = [];
    const faceNode = {focus () {}, contains: () => false, ownerDocument: {defaultView: host}};
    let props = {
        title: 'C64', mode: 'play', inputOwner: {}, keys: SCREEN_FACE_KEYS.c64,
        onKey: (key, down) => keys.push([key, down]),
        joystick: {ports: [2, 1], set: (port, mask) => sticks.push([port, mask])}
    };
    let renderer;
    act(() => {
        renderer = create(React.createElement(ScreenFace, props), {
            createNodeMock: element => element.props['data-testid'] === 'bw-screen-face' ? faceNode : {focus () {}}
        });
    });
    t.after(() => { act(() => renderer.unmount()); });
    const button = id => renderer.root.findByProps({'data-testid': id});
    return {
        keys, sticks,
        update (patch) {
            props = {...props, ...patch};
            act(() => renderer.update(React.createElement(ScreenFace, props)));
        },
        toggle () { act(() => button('bw-joystick-toggle').props.onClick()); },
        pad (direction) { return button(`bw-joystick-${direction}`).props; },
        tap (label) { renderer.root.findAllByType('button').find(node => node.props.children === label).props.onClick(); },
        key (key, code, down, extra = {}) {
            const handler = down ? 'onKeyDown' : 'onKeyUp';
            button('bw-screen-face').props[handler]({key, nativeEvent: {code}, target: faceNode, preventDefault () {}, ...extra});
        }
    };
}

test('releasing Shift first still releases the letter that was sent to the machine', async t => {
    const face = await keyboardFixture(t);
    face.key('A', 'KeyA', true);
    face.key('a', 'KeyA', true, {repeat: true});
    face.key('a', 'KeyA', false);
    assert.deepEqual(face.keys, [['A', true], ['A', true], ['A', false]]);
});

test('joystick toggles keep each release with the original input', async t => {
    const face = await keyboardFixture(t);
    face.key('ArrowLeft', 'ArrowLeft', true);
    face.toggle();
    face.key('ArrowLeft', 'ArrowLeft', false);
    assert.deepEqual(face.keys, [['ArrowLeft', true], ['ArrowLeft', false]]);
    face.key('ArrowUp', 'ArrowUp', true);
    face.toggle();
    face.key('ArrowUp', 'ArrowUp', true, {repeat: true});
    face.key('ArrowUp', 'ArrowUp', false);
    assert.deepEqual(face.sticks.slice(-2), [[2, 1], [2, 0]]);
    assert.equal(face.keys.length, 2, 'the held joystick key must not turn into typed input');
});

test('edit mode releases keyboard and joystick inputs, even if keyup arrives inside the editor', async t => {
    const face = await keyboardFixture(t);
    face.toggle();
    face.key('ArrowDown', 'ArrowDown', true);
    face.key('x', 'KeyX', true);
    face.update({mode: 'edit'});
    assert.deepEqual(face.keys, [['x', true], ['x', false]]);
    assert.deepEqual(face.sticks.at(-1), [2, 0]);
    face.update({mode: 'play'});
    face.key('x', 'KeyX', true, {repeat: true});
    face.key('x', 'KeyX', false);
    assert.equal(face.keys.length, 2);
});

test('replacing the input owner releases to the old machine despite a new callback', async t => {
    const face = await keyboardFixture(t);
    const replacement = [];
    face.key('q', 'KeyQ', true);
    face.update({inputOwner: {}, onKey: (key, down) => replacement.push([key, down])});
    assert.deepEqual(face.keys, [['q', true], ['q', false]]);
    face.key('q', 'KeyQ', false);
    assert.deepEqual(replacement, []);
    face.key('q', 'KeyQ', true);
    face.key('q', 'KeyQ', false, {target: {}});
    assert.deepEqual(replacement, [['q', true], ['q', false]]);
});

test('window blur releases held keys and the joystick while the screen keeps element focus', async t => {
    const host = new EventTarget();
    const face = await keyboardFixture(t, host);
    face.toggle();
    face.key('q', 'KeyQ', true);
    face.key('ArrowRight', 'ArrowRight', true);
    face.pad('fire').onPointerDown({button: 0, pointerId: 2, currentTarget: {}, preventDefault () {}});
    assert.deepEqual(face.sticks.at(-1), [2, 24]);
    host.dispatchEvent(new Event('blur'));
    assert.deepEqual(face.keys, [['q', true], ['q', false]]);
    assert.deepEqual(face.sticks.at(-1), [2, 0]);
    face.key('q', 'KeyQ', false);
    face.key('ArrowRight', 'ArrowRight', false);
    face.pad('fire').onPointerUp({pointerId: 2});
    assert.deepEqual(face.keys, [['q', true], ['q', false]], 'late releases do not send another key-up');
    face.key('q', 'KeyQ', true);
    assert.deepEqual(face.keys.at(-1), ['q', true], 'refocusing works without changing the element');
});

test('joystick pad buttons accept keyboard activation and keep pointer holds independent', async t => {
    const face = await keyboardFixture(t);
    face.toggle();
    const fire = face.pad('fire');
    const pointer = (pointerId, button = 0) => ({pointerId, button, currentTarget: {}, preventDefault () {}});
    const space = {key: ' ', preventDefault () {}};
    fire.onPointerDown(pointer(1, 2));
    assert.deepEqual(face.sticks, [[2, 0]], 'a right click does not trigger fire');
    fire.onKeyDown(space);
    const count = face.sticks.length;
    fire.onKeyDown({...space, repeat: true});
    assert.equal(face.sticks.length, count);
    fire.onPointerDown(pointer(2));
    fire.onPointerDown(pointer(3));
    fire.onBlur();
    fire.onPointerCancel(pointer(2));
    assert.deepEqual(face.sticks.at(-1), [2, 16], 'the remaining touch still holds fire');
    fire.onLostPointerCapture(pointer(3));
    assert.deepEqual(face.sticks.at(-1), [2, 0]);
    fire.onKeyDown({key: 'Enter', preventDefault () {}});
    fire.onKeyUp({key: 'Enter', preventDefault () {}});
    assert.deepEqual(face.sticks.slice(-2), [[2, 16], [2, 0]]);
});

test('the C64 virtual chord leaves physically held RUN/STOP and RESTORE keys alone', async t => {
    const face = await keyboardFixture(t);
    face.key('Escape', 'Escape', true);
    face.tap('RUN/STOP+RESTORE');
    assert.deepEqual(face.keys, [['Escape', true], ['Restore', true], ['Restore', false]]);
    face.key('PageUp', 'PageUp', true);
    face.tap('RUN/STOP+RESTORE');
    assert.deepEqual(face.keys.at(-1), ['PageUp', true]);
    assert.equal(face.keys.length, 4, 'both parts of the chord are already held');
    face.key('Escape', 'Escape', false);
    face.key('PageUp', 'PageUp', false);
    assert.deepEqual(face.keys.slice(-2), [['Escape', false], ['PageUp', false]]);
});
