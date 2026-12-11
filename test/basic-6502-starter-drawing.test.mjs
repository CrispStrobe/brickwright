// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {run, compiled, lesson} from './helpers/electron-starter.mjs';
import {prepareStarter, validStarterState} from '../overlay/scratch-gui/src/lib/basic-electron-starter-state.js';

const picture = 'TO BOX REPEAT 4 [F N; R 90]\nDO BOX 12\nGRID\nPAINT X\nF 3; R 90; F 5\nNEXT\nQ\n';
const sketch = 'R3E+DD5TKK \nUQ';
const save = ({state}) => ({state: JSON.parse(JSON.stringify(state))});

test('TURTLE restores both pages, named commands, last input, target and independent undo', () => {
    const first = run('turtle-en-expanded', picture);
    const grid = first.state.turtle;
    assert.equal(grid['turtleGrid%'], -1);
    assert.equal(grid['turtleLast$'], 'F 3; R 90; F 5');
    assert.equal(grid['otherLast$'], 'DO BOX 12');
    assert.equal(grid['turtleNames$'][0], 'BOX');
    assert.deepEqual(grid['turtleMarks%'].slice(0, 2), [88, 88]);
    const menu = run('intro-en-expanded', 'L\n16\n', {...save(first), visits: 1 << 15});
    assert.equal(menu.next, lesson('turtle-de-expanded'));
    const again = run('turtle-de-expanded', 'FREE\nQ\n', save(menu));
    assert.equal(again.stop.variables['turtleGoalX%'], 21);
    assert.equal(again.stop.variables['turtleGoalY%'], 15);
    assert.equal(again.stop.variables['turtleLines%'], 4);
    assert.equal(again.stop.arrays['turtleCells%'].values[21 + 1], 88);
    assert.equal(again.stop.arrays['turtleCells%'].values[5 * 21 + 4], 88);
    const edited = run('turtle-en-expanded', 'Z\nDO BOX 9\nGRID\nUNDO\nF 2\nQ\n', save(again));
    assert.equal(edited.state.turtle['otherLines%'], 4);
    assert.equal(edited.state.turtle.otherToX[0], 649);
    assert.equal(edited.state.turtle['turtleLines%'], 1);
    assert.equal(edited.state.turtle.turtleX, 1);
    assert.equal(edited.state.turtle.turtleY, 3);
    assert.deepEqual(edited.state.turtle['turtleMarks%'].slice(0, 2), [88, 0]);
    assert.equal(grid['turtleLines%'], 2);
});

test('TURTLE preserves fractional strokes, command deletion and explicit page clearing', () => {
    const first = run('turtle-en-expanded', 'L 22.5; F 12.5\nTO DOT F 2\nQ\n');
    const restored = run('turtle-de-expanded', 'DROP DOT\nQ\n', save(first));
    assert.ok(Math.abs(restored.stop.variables.turtleX - first.stop.variables.turtleX) < 1e-6);
    assert.ok(Math.abs(restored.stop.variables.turtleY - first.stop.variables.turtleY) < 1e-6);
    assert.equal(restored.stop.variables.turtleAngle, 22.5);
    const cleared = run('turtle-en-expanded', 'CLEAR\nQ\n', save(restored));
    assert.equal(cleared.stop.arrays['turtleNames$'].values[0], '');
    assert.equal(cleared.state.turtle['turtleLines%'], 0);
    assert.equal(cleared.state.turtle['turtleHistoryCount%'], 0);
    assert.ok(cleared.state.turtle.turtleToX.every(n => n === 0));
});

test('SKETCH redraws with the original inks, mirrors and brush and preserves redo and undo-clear', () => {
    const first = run('sketch-en-expanded', sketch);
    const picture = first.state.sketch;
    assert.equal(picture['sketchCount%'], 2);
    assert.equal(picture['sketchStored%'], 3);
    const restored = run('sketch-de-expanded', 'YQ', save(first));
    assert.equal(restored.stop.variables['sketchCount%'], 3);
    assert.deepEqual(restored.stop.arrays['sketchLines%'].values.slice(16, 24), [704, 480, 768, 544, 5, 9, 1, 1]);
    const clear = run('sketch-en-expanded', 'CQ', save(restored));
    assert.equal(clear.state.sketch['sketchCleared%'], 3);
    const undo = run('sketch-de-expanded', 'UQ', save(clear));
    // The status line now says 'restored'. Compare only the drawing area.
    const canvas = ({stop: {electron: {pixels, width}}}) => pixels.slice(53 * width, 218 * width);
    assert.deepEqual(canvas(undo), canvas(restored));
    assert.notDeepEqual(canvas(undo), canvas(clear));
    const replace = run('sketch-de-expanded', 'DQ', save(clear));
    assert.equal(replace.state.sketch['sketchCount%'], 1);
    assert.ok(replace.state.sketch['sketchLines%'].slice(8).every(n => n === 0));
});

test('invalid GRID strokes, undo rows, recipes and SKETCH tools cannot enter a fresh worker', () => {
    const drawing = run('turtle-en-expanded', picture);
    const both = run('sketch-en-expanded', sketch, drawing);
    for (const corrupt of [
        d => { d.turtle.turtleToX[0] = 3; },
        d => { d.turtle.turtleHistory[5] = 3; },
        d => { d.turtle['turtleNames$'][1] = 'BOX'; },
        d => { d.turtle['turtleBodies$'][0] = '\r'; },
        d => { d.sketch['sketchStored%'] = 1; },
        d => { d.sketch['sketchStep%'] = 7; },
        d => { d.sketch['sketchLines%'][5] = 10; }
    ]) {
        const seed = save(both);
        corrupt(seed.state);
        assert.equal(validStarterState(seed.state), false);
        assert.throws(() => prepareStarter([], '', seed), /progress/);
    }
});

test('drawings cross both compiled targets, languages and interpreter sessions', {
    skip: !process.env.WASI_SDK_PATH && !process.env.WASI_CC && !process.env.EMCC,
    timeout: 180000
}, async () => {
    const a = await compiled('turtle-en-expanded', picture, 'wasm32-wasi');
    const b = await compiled('sketch-en-expanded', sketch, 'wasm32-brickwright', save(a));
    const c = await compiled('turtle-de-expanded', 'FREE\nDO BOX 7\nQ\n', 'wasm32-brickwright', save(b));
    const d = await compiled('sketch-de-expanded', 'YQ', 'wasm32-wasi', save(c));
    const turtle = run('turtle-en-expanded', 'Q\n', save(d));
    assert.equal(turtle.stop.variables['turtleLines%'], 8);
    assert.equal(turtle.stop.variables['otherLines%'], 2);
    assert.equal(turtle.stop.arrays['turtleToX'].values[4], 647);
    const drawing = run('sketch-en-expanded', 'Q', save(turtle));
    assert.equal(drawing.stop.variables['sketchCount%'], 3);
    assert.equal(drawing.stop.arrays['sketchLines%'].values[21], 9);
});
