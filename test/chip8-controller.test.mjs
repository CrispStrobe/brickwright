// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {randomUUID} from 'node:crypto';
import {readFile, writeFile, unlink} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {ControllerPanel} from 'bw-board/controller.js';
import {startChip8Clock} from '../overlay/scratch-gui/src/lib/bw-machines/chip8.js';
import {addChip8Face, isChip8Face} from '../overlay/scratch-gui/src/lib/controller-machine-faces.js';

function fakeClock ({honorCancel = true} = {}) {
    let next = 0;
    const queue = new Map();
    return {
        requestAnimationFrame (callback) { queue.set(++next, callback); return next; },
        cancelAnimationFrame (id) { if (honorCancel) queue.delete(id); },
        advance (time) {
            assert.equal(queue.size, 1, 'one scheduled frame');
            const [id, callback] = queue.entries().next().value;
            queue.delete(id);
            callback(time);
        },
        get pending () { return queue.size; }
    };
}

test('Controller adds one CHIP-8 widget without replacing the project layout', () => {
    const panel = new ControllerPanel();
    panel.addWidget('existing', 'text', {}, {x: 40, y: 30, h: 110});
    const widget = addChip8Face(panel);
    assert.ok(isChip8Face(widget));
    assert.equal(widget.layout.y, 156);
    assert.equal(panel.getWidgets().filter(isChip8Face).length, 1);
    addChip8Face(panel);
    const restored = ControllerPanel.fromJSON(panel.toJSON());
    assert.deepEqual(restored.getWidgets().map(({name}) => name), ['existing', 'chip8']);
    assert.ok(isChip8Face(restored.getWidget('chip8')));
});

test('the CHIP-8 clock keeps 60 Hz on a fast display and drops missed background ticks', () => {
    const clock = fakeClock();
    let steps = 0;
    let draws = 0;
    let releases = 0;
    const session = {
        step () { steps++; },
        pixels () { return steps; },
        releaseKeys () { releases++; }
    };
    const stop = startChip8Clock(session, pixels => {
        assert.equal(pixels, steps);
        draws++;
    }, assert.fail, clock);
    for (const time of [0, 9, 17, 26, 34]) clock.advance(time);
    assert.equal(steps, 3);
    assert.equal(draws, 3);
    clock.advance(10000);
    assert.ok(steps > 3 && steps <= 7);
    assert.equal(draws, 4);
    stop();
    assert.equal(releases, 1);
    assert.equal(clock.pending, 0);
});

test('a guest instruction failure stops the frame loop and reaches the widget', () => {
    const clock = fakeClock();
    let failure;
    let releases = 0;
    const trap = new Error('test instruction error');
    const session = {step () { throw trap; }, releaseKeys () { releases++; }};
    const stop = startChip8Clock(session, assert.fail, error => {
        assert.equal(releases, 1, 'release guest keys before reporting the trap');
        failure = error;
    }, clock);
    clock.advance(0);
    assert.equal(failure, trap);
    assert.equal(clock.pending, 0);
    stop();
    assert.equal(releases, 1);
});

test('a CHIP-8 frame delivered after cleanup cannot step, paint or restart the guest', () => {
    const clock = fakeClock({honorCancel: false});
    let releases = 0;
    const session = {step: assert.fail, pixels: assert.fail, releaseKeys () { releases++; }};
    const stop = startChip8Clock(session, assert.fail, assert.fail, clock);
    stop();
    clock.advance(0);
    stop();
    assert.equal(releases, 1);
    assert.equal(clock.pending, 0);
});

test('stopping a CHIP-8 session while painting prevents another frame', () => {
    const clock = fakeClock();
    let releases = 0;
    const session = {step () {}, pixels () {}, releaseKeys () { releases++; }};
    const stop = startChip8Clock(session, () => stop(), assert.fail, clock);
    clock.advance(0);
    assert.equal(clock.pending, 0);
    assert.equal(releases, 1);
});

test('the rendered CHIP-8 face paints pixels, handles controls and releases input on unmount', async t => {
    const require = createRequire(new URL('../packages/scratch-gui/package.json', import.meta.url));
    const {create, act} = require('react-test-renderer');
    const React = require('react');
    const babel = require('@babel/core');
    const source = new URL('../overlay/scratch-gui/src/components/tw-pseudocode/chip8-face.jsx', import.meta.url);
    const temp = new URL(`./chip8-face-test-${randomUUID()}.mjs`, source);
    const react = pathToFileURL(require.resolve('react')).href;
    const {code} = babel.transformSync((await readFile(source, 'utf8')).replace("from 'react'", `from '${react}'`), {
        filename: 'chip8-face.jsx', babelrc: false, configFile: false,
        presets: [[require.resolve('@babel/preset-react'), {runtime: 'classic'}]]
    });
    await writeFile(temp, code);
    let Chip8Face;
    try { ({default: Chip8Face} = await import(temp.href)); }
    finally { await unlink(temp); }
    const clock = fakeClock();
    for (const name of ['requestAnimationFrame', 'cancelAnimationFrame']) {
        const original = Object.getOwnPropertyDescriptor(globalThis, name);
        Object.defineProperty(globalThis, name, {configurable: true, value: clock[name]});
        t.after(() => original ? Object.defineProperty(globalThis, name, original) : delete globalThis[name]);
    }
    const inputs = [];
    let painted;
    const context = {
        createImageData: (width, height) => ({data: new Uint8ClampedArray(width * height * 4)}),
        putImageData: image => { painted = Array.from(image.data.slice(0, 8)); }
    };
    const session = {
        step () {}, pixels: () => Uint8Array.of(0, 1),
        press: (source, key) => inputs.push(['press', source, key]),
        release: source => inputs.push(['release', source]),
        releaseKeys: () => inputs.push(['release all']),
        reset: () => inputs.push(['reset'])
    };
    let renderer;
    act(() => {
        renderer = create(React.createElement(Chip8Face, {session, locale: 'en'}),
            {createNodeMock: element => element.type === 'canvas' ? {getContext: () => context} : null});
    });
    try {
        act(() => clock.advance(0));
        assert.deepEqual(painted, [12, 31, 25, 255, 219, 247, 224, 255]);
        const root = renderer.root.findByProps({'data-testid': 'bw-chip8-face'});
        const keyboardEvent = {key: 'ArrowRight', preventDefault () {}};
        root.props.onKeyDown(keyboardEvent);
        root.props.onKeyUp(keyboardEvent);
        const button = renderer.root.findAllByType('button').find(node => node.props.children === '9');
        button.props.onPointerDown({button: 0, currentTarget: {setPointerCapture () {}}, pointerId: 1});
        button.props.onLostPointerCapture({pointerId: 1});
        renderer.root.findAllByType('button').find(node => node.props.children === 'Reset').props.onClick();
    } finally {
        act(() => renderer.unmount());
    }
    assert.deepEqual(inputs, [['press', 'key-arrowright', 9], ['release', 'key-arrowright'],
        ['press', 'pad-9-pointer-1', 9], ['release', 'pad-9-pointer-1'], ['reset'], ['release all']]);
    assert.equal(clock.pending, 0);
});
