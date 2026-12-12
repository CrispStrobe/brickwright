// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CAMERA_PREFERENCES_EVENT} from '../overlay/scratch-gui/src/lib/bw-camera-preferences.js';

import {createEditor} from '../overlay/scratch-gui/src/lib/bw-sim/editor/editor-state.js';
import {clipboardAssembly, clipboardText, partsFromClipboard} from '../overlay/scratch-gui/src/lib/bw-sim/editor/editor-parity.js';
import {IDENTITY} from '../overlay/scratch-gui/src/lib/bw-sim/editor/transform-math.js';

const source = readFileSync(new URL('../overlay/scratch-gui/src/lib/bw-sim/editor/editor-view3d.js', import.meta.url), 'utf8');
// Run the shipped async paste closure and disposal's entry, without a renderer.
// The rest of disposal releases WebGL/DOM resources and is outside this boundary.
const lifetime = source.match(/^    let disposed = false;$/m)?.[0] || '';
const startCancel = source.indexOf('    const cancelPointer =');
const endCancel = source.indexOf('    const lostCapture =', startCancel);
assert.ok(startCancel >= 0 && endCancel > startCancel, 'the real pointer cancellation closure must be present');
const cancelPointer = source.slice(startCancel, endCancel);
const paste = source.slice(source.indexOf('    const paste = async () => {'), source.indexOf('    const undo = () => {'));
const dispose = source.slice(source.indexOf('    const dispose = () => {'), source.indexOf('        unsubscribe();', source.indexOf('    const dispose = () => {')));
const fixture = ({local = false, denied = false} = {}) => {
    const events = [];
    let resolve, reject;
    const read = new Promise((yes, no) => { resolve = yes; reject = no; });
    const navigator = {clipboard: {readText: () => {
        events.push('read');
        if (denied) throw Error('clipboard denied');
        return read;
    }}};
    const cancelled = [];
    const removedWindowListeners = new Map();
    const updateCameraGestures = () => {};
    const onNativeCameraInput = () => {};
    const api = new Function('navigator', 'clipboard', 'pasteText', 'onUp', 'window', 'canvas',
        'releaseSpace', 'lostCapture', 'CAMERA_PREFERENCES_EVENT', 'updateCameraGestures', 'onNativeCameraInput', 'cancelTouch',
        `let spaceHeld = true, wheelOrbit = null, gesture = {touch: false, pointerId: 7}; ${lifetime} ${paste} ${cancelPointer} ${dispose}};
        return {paste, dispose, replaceClipboard: entry => { clipboard = entry; }, spaceHeld: () => spaceHeld};`)(
        navigator, local ? {written: false} : null, text => { events.push(['paste', text]); return true; },
        event => cancelled.push(event), {removeEventListener: (name, listener) => removedWindowListeners.set(name, listener)},
        {removeEventListener() {}}, () => {}, () => {}, CAMERA_PREFERENCES_EVENT, updateCameraGestures, onNativeCameraInput, () => false);
    return {...api, events, resolve, reject, cancelled, removedWindowListeners, updateCameraGestures, onNativeCameraInput};
};

for (const outcome of ['resolve', 'reject']) {
    test(`pending clipboard ${outcome} after closing the view does not paste`, async () => {
        const f = fixture();
        const pending = f.paste();
        assert.deepEqual(f.events, ['read']);
        f.dispose();
        outcome === 'resolve' ? f.resolve('external model') : f.reject(Error('permission denied'));
        assert.equal(await pending, false);
        assert.deepEqual(f.events, ['read']);
    });
}

test('a closed view refuses both clipboard reads and immediate local paste', async () => {
    for (const local of [false, true]) {
        const f = fixture({local});
        f.dispose();
        f.resolve('external model');
        assert.equal(await f.paste(), false);
        assert.deepEqual(f.events, []);
    }
});

test('an open view still pastes the completed clipboard read', async () => {
    const f = fixture();
    const pending = f.paste();
    f.resolve('external model');
    assert.equal(await pending, true);
    assert.deepEqual(f.events, ['read', ['paste', 'external model']]);
});

test('an open view keeps local and denied-clipboard fallbacks', async () => {
    for (const options of [{local: true}, {denied: true}, {}]) {
        const f = fixture(options);
        const pending = f.paste();
        if (!options.local && !options.denied) f.reject(Error('permission denied'));
        assert.equal(await pending, true);
        assert.deepEqual(f.events, options.local ? [['paste', null]] : ['read', ['paste', null]]);
    }
});

test('a clipboard read that finishes after a new copy uses the new in-app assembly', async () => {
    const scene = fixture();
    const pending = scene.paste();
    scene.replaceClipboard({written: false});
    scene.resolve('older external LDraw');
    assert.equal(await pending, true);
    assert.deepEqual(scene.events, ['read', ['paste', null]]);
});

test('disposal cancels an active pointer and releases space before clipboard completion', () => {
    const f = fixture(); f.dispose();
    assert.equal(f.spaceHeld(), false);
    assert.deepEqual(f.cancelled, [{pointerId: 7, type: 'pointercancel'}]);
    assert.equal(f.removedWindowListeners.get(CAMERA_PREFERENCES_EVENT), f.updateCameraGestures);
    assert.equal(f.removedWindowListeners.get('brickwright-camera-input'), f.onNativeCameraInput);
});

const commands = source.slice(source.indexOf('    const PASTE_OFFSETS ='), source.indexOf('    const paste = async () => {'));
const scene = ({offset = [20, 0, 0], refuse = false, written = true} = {}) => {
    const catalog = new Map([['beam.dat', {part: 'beam.dat', category: 'beam'}]]);
    const parts = [
        {id: 'a', part: 'beam.dat', position: [0, 0, 0], rotation: IDENTITY, load: true, slides: ['h1'], pen: true},
        {id: 'b', part: 'beam.dat', position: [0, 40, 0], rotation: IDENTITY, rotorAngle: 18}
    ];
    const editor = createEditor({model: {version: 1, parts, groups: [{id: 'g1', name: 'Linkage', parts: ['a', 'b']}]}, catalog});
    const messages = [];
    let selected = [];
    const scope = Function('editor', 'catalog', 'clipboard', 'freeOffset', 'run', 'status',
        'setSelection', 'needSelection', 'selectedParts', 'partsFromClipboard', 'clipboardAssembly', 'clipboardText',
        `const catalogMap = catalog, selection = ['a', 'b'];${commands} return {pasteText, duplicate, copy};`)(
        editor, catalog, {assembly: editor.model, text: 'local text', written}, () => offset,
        command => !refuse && Boolean(editor.apply(command)), message => messages.push(message),
        ids => { selected = ids; }, () => true, () => editor.model.parts.slice(0, 2), partsFromClipboard, clipboardAssembly, clipboardText);
    return {...scope, editor, messages, selected: () => selected};
};

test('the Build Duplicate command preserves groups and selects the duplicates in one undo step', () => {
    const f = scene();
    f.duplicate();
    const clones = f.editor.model.parts.slice(2);
    assert.equal(f.editor.model.groups[1].name, 'Linkage');
    assert.deepEqual(f.editor.model.groups[1].parts, clones.map(part => part.id));
    assert.deepEqual(f.selected(), clones.map(part => part.id));
    assert.equal(f.editor.undoDepth, 1);
    assert.equal(f.editor.undo().parts.length, 2);
});

test('the Build paste command retains the copied part’s behavior in real placements', () => {
    const f = scene();
    assert.equal(f.pasteText(null), true);
    const [pen, motor] = f.editor.model.parts.slice(2);
    assert.equal(pen.pen, true);
    assert.equal(pen.load, true);
    assert.deepEqual(pen.slides, ['h1']);
    assert.equal(motor.rotorAngle, 18);
    assert.deepEqual(f.editor.model.groups[1].parts, [pen.id, motor.id]);
    assert.equal(f.editor.undoDepth, 1);
});

test('native clipboard text replaces an in-app copy even when clipboard writes were denied', () => {
    const f = scene({written: false});
    assert.equal(f.pasteText('1 4 100 0 0 1 0 0 0 1 0 0 0 1 beam.dat', {native: true}), true);
    assert.deepEqual(f.editor.model.parts.slice(2).map(p => [p.color, p.position]), [[4, [120, 0, 0]]]);
});

test('native unrelated or empty clipboard text cannot paste an older in-app assembly', () => {
    for (const text of ['some unrelated text', '']) {
        const f = scene();
        assert.equal(f.pasteText(text, {native: true}), false);
        assert.equal(f.editor.model.parts.length, 2);
    }
});

test('a refused paste or a paste with no room reports failure to its caller', () => {
    for (const options of [{offset: null}, {refuse: true}]) {
        const f = scene(options);
        assert.equal(f.pasteText(null), false);
        assert.deepEqual(f.selected(), []);
        assert.equal(f.editor.undoDepth, 0);
    }
});

test('an external LDraw clipboard model with no supported parts does not paste older local parts', () => {
    const f = scene();
    assert.equal(f.pasteText('1 16 0 0 0 1 0 0 0 1 0 0 0 1 unknown.dat'), false);
    assert.deepEqual(f.messages, [{kind: 'refused', reason: 'clipboardUnknown'}]);
    assert.equal(f.editor.model.parts.length, 2);
});
