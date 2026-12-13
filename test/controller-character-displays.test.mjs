// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import test from 'node:test';
import {createRgbaFramePainter} from '../overlay/scratch-gui/src/lib/rgba-frame.js';

const gui = createRequire(new URL('../packages/scratch-gui/package.json', import.meta.url));
const React = gui('react');
const {act, create} = gui('react-test-renderer');
const source = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/controller-panel-view.jsx',
    import.meta.url), 'utf8');
const start = source.indexOf('function textDisplaySize(') >= 0 ?
    source.indexOf('function textDisplaySize(') : source.indexOf('function makeTextRows(');
const end = source.indexOf('const isWidgetControl', start);
const {code} = gui('@babel/core').transformSync(source.slice(start, end) + '\nreturn {LcdWidget, OledWidget, TerminalWidget};', {
    babelrc: false, configFile: false, parserOpts: {allowReturnOutsideFunction: true},
    presets: [gui.resolve('@babel/preset-react')]
});
const {LcdWidget, OledWidget, TerminalWidget} = new Function('React', 'createRgbaFramePainter', code)(React, createRgbaFramePainter);

function display (t, Component, state, config = {}, context = {}) {
    const painted = [];
    let clears = 0;
    const drawing = {
        createImageData: (width, height) => ({data: new Uint8ClampedArray(width * height * 4)}),
        putImageData: image => painted.push([...image.data]),
        clearRect: () => { clears++; },
        ...context
    };
    const canvas = {width: 128, height: 64, getContext: () => drawing};
    const screen = (value, dimensions = config, binding) => React.createElement(Component,
        {widget: {name: 'readout', state: value, config: dimensions, binding}});
    let view;
    act(() => { view = create(screen(state), {createNodeMock: element => element.type === 'canvas' ? canvas : null}); });
    t.after(() => act(() => view.unmount()));
    return {
        canvas, drawing, painted, clears: () => clears,
        update: (next, dimensions, binding) => act(() => view.update(screen(next, dimensions, binding))),
        props: () => view.root.findAll(node => typeof node.type === 'string' && node.props['data-testid'])[0].props,
        rows: () => view.root.findByType('div').props['data-shown'].split('|')
    };
}

test('LCD text uses the same cells for CRLF and bare CR', t => {
    const lcd = display(t, LcdWidget, {text: 'Hi\r\nok\rend'}, {rows: 3, cols: 4});
    assert.deepEqual(lcd.rows(), ['Hi  ', 'ok  ', 'end ']);
});

test('a zero in a text-bound OLED remains visible', t => {
    const oled = display(t, OledWidget, {text: 0}, {rows: 1, cols: 2});
    assert.deepEqual(oled.rows(), ['0 ']);
});

test('a terminal normalizes carriage returns while keeping wrapped tail rows', t => {
    const terminal = display(t, TerminalWidget, {text: 'old\r\nabcdefghij\rOK'}, {rows: 3, cols: 4});
    assert.deepEqual(terminal.rows(), ['efgh', 'ij  ', 'OK  ']);
});

test('a terminal keeps an intentional trailing blank row in its viewport', t => {
    const terminal = display(t, TerminalWidget, {text: '12345678\r\n'}, {rows: 2, cols: 4});
    assert.deepEqual(terminal.rows(), ['5678', '    ']);
});

test('negative terminal rows use the normal viewport height', t => {
    const terminal = display(t, TerminalWidget, {text: 'ready'}, {rows: -1, cols: 6});
    assert.deepEqual(terminal.rows(), [...Array(7).fill('      '), 'ready ']);
});

test('negative terminal columns use the normal line width', t => {
    const terminal = display(t, TerminalWidget, {text: ''}, {rows: 3, cols: -1});
    assert.deepEqual(terminal.rows(), Array(3).fill(' '.repeat(40)));
    terminal.update({text: 'ready'});
    assert.equal(terminal.rows().at(-1), 'ready'.padEnd(40));
});

test('a saved terminal layout cannot allocate an oversized grid', t => {
    const terminal = display(t, TerminalWidget, {text: 'ready'}, {rows: 300, cols: 300});
    assert.equal(terminal.rows().length, 8);
    assert.equal(terminal.rows().at(-1), 'ready'.padEnd(40));
});

const off = [0x08, 0x0a, 0x14, 255];
const on = [0xe0, 0xf2, 0xfe, 255];

test('the OLED blanks a partial page and resumes painting the next valid packet', t => {
    const oled = display(t, OledWidget, {fbW: 2, fbH: 1, fb: Uint8Array.of(1, 0)});
    assert.deepEqual(oled.painted, [[...on, ...off]]);
    oled.update({fbW: 2, fbH: 1, fb: Uint8Array.of(1)});
    assert.equal(oled.props()['data-pixels'], undefined);
    assert.equal(oled.clears(), 1);
    oled.update({fbW: 2, fbH: 1, fb: Uint8Array.of(0, 1)});
    assert.deepEqual(oled.painted, [[...on, ...off], [...off, ...on]]);
});

test('the OLED rejects zero dimensions and extra framebuffer bytes', t => {
    const oled = display(t, OledWidget, {fbW: 0, fbH: 1, fb: Uint8Array.of(1)});
    assert.equal(oled.props()['data-pixels'], undefined);
    oled.update({fbW: 1, fbH: 1, fb: Uint8Array.of(1, 0)});
    assert.equal(oled.props()['data-pixels'], undefined);
    assert.equal(oled.painted.length, 0);
});

test('OLED ArrayBuffer pages preserve their bits', t => {
    const oled = display(t, OledWidget, {fbW: 1, fbH: 2, fb: Uint8Array.of(2).buffer});
    assert.deepEqual(oled.painted, [[...off, ...on]]);
});

test('the SSD1306 LSB stays at the top and the last partial page is clipped by height', t => {
    const oled = display(t, OledWidget, {fbW: 1, fbH: 9, fb: Uint8Array.of(2, 255)});
    assert.deepEqual(oled.painted[0], [...off, ...on, ...Array(6).fill(off).flat(), ...on]);
});

test('the OLED recovers when its canvas context becomes available again', t => {
    const oled = display(t, OledWidget, {fbW: 1, fbH: 1, fb: Uint8Array.of(1)});
    oled.canvas.getContext = () => null;
    oled.update({fbW: 1, fbH: 1, fb: Uint8Array.of(0)});
    oled.canvas.getContext = () => oled.drawing;
    oled.update({fbW: 1, fbH: 1, fb: Uint8Array.of(0)});
    assert.deepEqual(oled.painted, [on, off]);
});

test('the OLED recovers after the canvas rejects drawing', t => {
    let calls = 0;
    const colors = [];
    const oled = display(t, OledWidget, {fbW: 1, fbH: 1, fb: Uint8Array.of(1)}, {}, {
        putImageData (image) {
            if (++calls === 2) throw new RangeError('canvas backing surface unavailable');
            colors.push([...image.data]);
        }
    });
    oled.update({fbW: 1, fbH: 1, fb: Uint8Array.of(0)});
    assert.equal(oled.clears(), 1);
    oled.update({fbW: 1, fbH: 1, fb: Uint8Array.of(0)});
    assert.deepEqual(colors, [on, off]);
});

test('an externally resized canvas replaces its cached image on the next OLED frame', () => {
    const sizes = [];
    const context = {
        createImageData: (width, height) => ({width, height, data: new Uint8ClampedArray(width * height * 4)}),
        clearRect () {},
        putImageData (image) { sizes.push([image.width, image.height]); }
    };
    const canvas = {width: 2, height: 1, getContext: () => context};
    const drawing = createRgbaFramePainter(canvas);
    assert.equal(drawing.paint(2, 1, new Uint8Array(8)), true);
    canvas.width = 1;
    canvas.height = 2;
    assert.equal(drawing.paint(1, 2, new Uint8Array(8)), true);
    assert.deepEqual(sizes, [[2, 1], [1, 2]]);
});

test('rebinding OLED to a variable replaces its old picture with the bound text', t => {
    const framebuffer = {fbW: 1, fbH: 1, fb: Uint8Array.of(1)};
    const oled = display(t, OledWidget, framebuffer, {rows: 1, cols: 5});
    assert.deepEqual(oled.painted, [on]);
    oled.update({...framebuffer, text: 'Ready'}, {rows: 1, cols: 5}, {target: 'variable'});
    assert.deepEqual(oled.rows(), ['Ready']);
    assert.equal(oled.props()['data-pixels'], undefined);
});
