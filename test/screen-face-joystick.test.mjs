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
    const compiled = new Map();
    for (const name of ['machine-momentary-button.jsx', 'screen-face.jsx']) {
        const source = await readFile(new URL(name, dir), 'utf8');
        let code = babel.transformSync(source.replace(/from 'react'/g, `from '${react}'`), {
            filename: name, babelrc: false, configFile: false,
            presets: [[require.resolve('@babel/preset-react'), {runtime: 'classic'}]]
        }).code;
        for (const [local, target] of compiled) code = code.replaceAll(`'./${local}'`, `'${target.href}'`);
        const target = new URL(`./${name.replace('.jsx', '')}-joy-test-${randomUUID()}.mjs`, dir);
        await writeFile(target, code);
        t.after(() => unlink(target));
        compiled.set(name, target);
    }
    return import(compiled.get('screen-face.jsx').href);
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
    const button = id => renderer.root.findAllByProps({'data-testid': id}).find(node => typeof node.type === 'string');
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
    assert.ok(renderer.root.findAllByType('button').some(node => node.props['data-testid'] === 'bw-joystick-fire'));
    act(() => renderer.unmount());
});

async function keyboardFixture (t, host = new EventTarget()) {
    const {default: ScreenFace} = await loadScreenFace(t);
    const {create, act} = require('react-test-renderer');
    const React = require('react');
    const keys = [], sticks = [];
    const document = Object.assign(new EventTarget(), {defaultView: host, hidden: false});
    let focusCalls = 0;
    const faceNode = {focus () { focusCalls++; }, contains: () => false, ownerDocument: document};
    let props = {
        title: 'C64', mode: 'play', inputOwner: {}, keys: SCREEN_FACE_KEYS.c64,
        onKey: (key, down) => keys.push([key, down]),
        joystick: {ports: [2, 1], set: (port, mask) => sticks.push([port, mask])}
    };
    let renderer;
    act(() => {
        renderer = create(React.createElement(ScreenFace, props), {
            createNodeMock: element => element.props['data-testid'] === 'bw-screen-face' ? faceNode : {ownerDocument: document}
        });
    });
    t.after(() => { act(() => renderer.unmount()); });
    const button = id => renderer.root.findAllByProps({'data-testid': id}).find(node => typeof node.type === 'string');
    return {
        keys, sticks, document, host,
        get focusCalls () { return focusCalls; },
        get face () { return button('bw-screen-face').props; },
        event (key, code, extra = {}) {
            return {key, nativeEvent: {code}, target: faceNode, preventDefault () {}, ...extra};
        },
        byRole (role) { return renderer.root.findAllByProps({role}).filter(node => typeof node.type === 'string'); },
        clickHelp () { act(() => renderer.root.findByProps({'aria-label': 'Help'}).props.onClick()); },
        fullScreen () { act(() => button('bw-machine-fullscreen').props.onClick()); },
        screenPointer (target) { button('bw-screen-face-screen').props.onPointerDown({target}); },
        update (patch) {
            props = {...props, ...patch};
            act(() => renderer.update(React.createElement(ScreenFace, props)));
        },
        toggle () { act(() => button('bw-joystick-toggle').props.onClick()); },
        pad (direction) { return button(`bw-joystick-${direction}`).props; },
        tap (label) { renderer.root.findAllByType('button').find(node => node.props.children === label).props.onClick(); },
        key (key, code, down, extra = {}) {
            const handler = down ? 'onKeyDown' : 'onKeyUp';
            button('bw-screen-face').props[handler](this.event(key, code, extra));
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

test('the joystick releases outside the pad when the webview refuses pointer capture', async t => {
    const face = await keyboardFixture(t);
    face.toggle();
    face.pad('fire').onPointerDown({button: 0, pointerId: 7, preventDefault () {},
        currentTarget: {setPointerCapture () { throw new Error('capture rejected'); }}});
    assert.deepEqual(face.sticks.at(-1), [2, 16]);
    face.host.dispatchEvent(Object.assign(new Event('pointerup'), {pointerId: 7}));
    assert.deepEqual(face.sticks.at(-1), [2, 0]);
});

test('hidden documents and pagehide release screen keys and reset joystick holds', async t => {
    const face = await keyboardFixture(t);
    face.toggle();
    const pointer = id => ({button: 0, pointerId: id, currentTarget: {}, preventDefault () {}});
    face.key('q', 'KeyQ', true);
    face.pad('fire').onPointerDown(pointer(7));
    face.document.hidden = true;
    face.document.dispatchEvent(new Event('visibilitychange'));
    assert.deepEqual(face.keys, [['q', true], ['q', false]]);
    assert.deepEqual(face.sticks.at(-1), [2, 0]);
    face.key('w', 'KeyW', true, {preventDefault () { assert.fail('hidden screen consumed a key'); }});
    face.document.hidden = false;
    face.key('w', 'KeyW', true);
    face.pad('fire').onPointerDown(pointer(8));
    assert.deepEqual(face.sticks.at(-1), [2, 16], 'a lost pointer cannot poison the next hold');
    face.host.dispatchEvent(new Event('pagehide'));
    assert.deepEqual(face.keys.slice(-2), [['w', true], ['w', false]]);
    assert.deepEqual(face.sticks.at(-1), [2, 0]);
});

test('consumed and IME keys do not reach the guest, while held keys still release', async t => {
    const face = await keyboardFixture(t);
    const cases = [{defaultPrevented: true}, {isComposing: true}, {nativeEvent: {isComposing: true}}, {keyCode: 229}];
    for (const extra of cases) face.key('a', 'KeyA', true,
        {...extra, preventDefault () { assert.fail('the screen consumed a filtered key'); }});
    face.key('a', 'KeyA', true);
    face.key('a', 'KeyA', false, {isComposing: true});
    assert.deepEqual(face.keys, [['a', true], ['a', false]]);
});

test('the screen leaves empty and browser placeholder key names alone', async t => {
    const face = await keyboardFixture(t);
    for (const name of ['', 'Dead', 'Unidentified', 'Process']) {
        face.key(name, 'Unknown', true, {preventDefault () { assert.fail('the screen consumed a placeholder'); }});
    }
    assert.deepEqual(face.keys, []);
});

test('two physical keys mapped to C64 RESTORE share the guest hold', async t => {
    const face = await keyboardFixture(t);
    face.key('PageUp', 'PageUp', true);
    face.key('Restore', 'F9', true);
    face.key('PageUp', 'PageUp', false);
    assert.deepEqual(face.keys, [['PageUp', true]]);
    face.key('Restore', 'F9', false);
    assert.deepEqual(face.keys, [['PageUp', true], ['PageUp', false]]);
    face.key('Restore', 'F9', true);
    face.key('PageUp', 'PageUp', true);
    face.host.dispatchEvent(new Event('blur'));
    assert.deepEqual(face.keys.slice(2), [['Restore', true], ['Restore', false]], 'cleanup sends one break');
});

test('keyboard arrows and Space work on a joystick-only screen', async t => {
    const face = await keyboardFixture(t);
    face.update({onKey: undefined});
    assert.equal(face.face.tabIndex, 0);
    face.toggle();
    face.key('ArrowRight', 'ArrowRight', true);
    face.key(' ', 'Space', true);
    face.key('ArrowRight', 'ArrowRight', false);
    face.key(' ', 'Space', false);
    assert.deepEqual(face.sticks.slice(-4), [[2, 8], [2, 24], [2, 16], [2, 0]]);
    face.key('p', 'KeyP', true, {preventDefault () { assert.fail('the joystick consumed an unmapped key'); }});
});

test('changing an unowned callback releases to the old guest and disables its old event handlers', async t => {
    const face = await keyboardFixture(t);
    face.update({inputOwner: undefined});
    const old = face.face.onKeyDown;
    face.key('q', 'KeyQ', true);
    const next = [];
    face.update({onKey: (name, down) => next.push([name, down])});
    assert.deepEqual(face.keys, [['q', true], ['q', false]]);
    old(face.event('z', 'KeyZ', {preventDefault () { assert.fail('old handler consumed input'); }}));
    face.key('z', 'KeyZ', true);
    assert.deepEqual(next, [['z', true]]);
});

test('full screen clears the guest keyboard and joystick before calling the panel action', async t => {
    const face = await keyboardFixture(t);
    let atToggle;
    face.update({onToggleFullScreen: () => { atToggle = [face.keys.at(-1), face.sticks.at(-1)]; }});
    face.toggle();
    face.key('q', 'KeyQ', true);
    face.key('ArrowRight', 'ArrowRight', true);
    face.fullScreen();
    assert.deepEqual(atToggle, [['q', false], [2, 0]]);
});

test('screen help closes on replacement and keyboard controls leave the tab order in edit', async t => {
    const face = await keyboardFixture(t);
    face.update({help: 'C64 help'});
    face.clickHelp();
    assert.equal(face.byRole('note').length, 1);
    face.update({title: 'CPC', help: 'CPC help'});
    assert.equal(face.byRole('note').length, 0);
    face.clickHelp();
    assert.equal(face.byRole('note')[0].props.children, 'CPC help');
    face.update({mode: 'edit'});
    assert.equal(face.face.tabIndex, undefined);
    assert.equal(face.byRole('note').length, 0);
    face.update({mode: 'play'});
    assert.equal(face.byRole('note').length, 0);
});

test('the screen does not steal focus from nested controls or make the editor interactive', async t => {
    const face = await keyboardFixture(t);
    const initial = face.focusCalls;
    face.screenPointer({closest: selector => selector.includes('input') ? {} : null});
    assert.equal(face.focusCalls, initial);
    face.screenPointer({closest: () => null});
    assert.equal(face.focusCalls, initial + 1);
    face.update({mode: 'edit'});
    face.screenPointer({closest: () => null});
    assert.equal(face.focusCalls, initial + 1);
});

test('an input failure is visible and a broken guest release still drains other held keys', async t => {
    const face = await keyboardFixture(t);
    const history = [];
    face.update({onKey: (name, down) => {
        history.push([name, down]);
        if (name === 'q') throw new Error('guest failure');
    }});
    face.key('q', 'KeyQ', true);
    assert.match(face.byRole('status')[0].props.children, /did not accept/);
    face.key('x', 'KeyX', true);
    assert.equal(face.byRole('status').length, 0);
    face.host.dispatchEvent(new Event('pagehide'));
    assert.deepEqual(history, [['q', true], ['x', true], ['q', false], ['x', false]]);
});

test('connecting a different joystick leaves typing enabled on the new machine', async t => {
    const face = await keyboardFixture(t);
    const next = [];
    face.toggle();
    face.key('ArrowRight', 'ArrowRight', true);
    face.update({joystick: {ports: [1], set: (port, mask) => next.push([port, mask])}});
    assert.deepEqual(face.sticks.at(-1), [2, 0]);
    face.key('ArrowUp', 'ArrowUp', true);
    face.key('ArrowUp', 'ArrowUp', false);
    assert.deepEqual(face.keys, [['ArrowUp', true], ['ArrowUp', false]]);
    assert.deepEqual(next, [[1, 0]]);
});
