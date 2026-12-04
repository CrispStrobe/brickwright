// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors
//
// The Build view's floor is solid (editor/floor-rest.js): an edit that pushes a part below it lifts
// that part's connected island onto the floor, in the same undo step as the edit, and leaves every
// other part where it is. Before, the floor sank to the new lowest point and the rest of the model
// hovered above it (a pin pushed up into a plate on the floor lifted nothing but lowered the floor).

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {floorLifts, touchedParts} from '../overlay/scratch-gui/src/lib/bw-sim/editor/floor-rest.js';
import {createEditor} from '../overlay/scratch-gui/src/lib/bw-sim/editor/editor-state.js';
import {buildGraph} from '../overlay/scratch-gui/src/lib/bw-sim/mech/graph.js';
import {partBounds} from '../overlay/scratch-gui/src/lib/bw-sim/mech/spatial-index.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CATALOG = new Map(JSON.parse(readFileSync(path.join(ROOT, 'overlay/scratch-gui/src/lib/bw-sim/part-meta/parts.json'), 'utf8')).parts.map(p => [p.part, p]));
const I = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const X_TO_Y = [0, -1, 0, 1, 0, 0, 0, 0, 1];
/** How low a placed part reaches (LDraw y, down): its colliders' box, standing in for the view's mesh box. */
const lowestOf = pl => Math.round(partBounds(pl, CATALOG.get(pl.part)).max[1] * 1e6) / 1e6;

// Beam 7 (32524) lying flat: its holes run along y, -10..10, so its underside is y = 10: the floor.
const FLOOR = 10;
const BEAM = {id: 'beam', part: '32524.dat', position: [0, 0, 0], rotation: I};
const BRICK = {id: 'brick', part: '3001.dat', position: [400, FLOOR - 24, 0], rotation: I}; // a brick 2 x 4 on the floor, elsewhere
// A 2L pin pushed up into the beam's hole h3 from below: it fills the hole and pokes 20 LDU out underneath.
const h3 = CATALOG.get('32524.dat').connectors.find(c => c.id === 'h3');
const PIN = {id: 'pin', part: '2780.dat', position: [h3.position[0], FLOOR, h3.position[2]], rotation: X_TO_Y};

test('the fixture: beam and brick stand on the floor, the pin is held by the beam and reaches 20 LDU below the floor', () => {
    assert.equal(lowestOf(BEAM), FLOOR);
    assert.ok(Math.abs(lowestOf(BRICK) - FLOOR) < 1e-9);
    assert.equal(lowestOf(PIN), FLOOR + 20);
    const edges = buildGraph({version: 1, parts: [BEAM, BRICK, PIN]}, CATALOG).edges;
    assert.ok(edges.some(e => [e.a.part, e.b.part].sort().join() === 'beam,pin'), 'the pin is in the beam');
});

test('a pin pushed in below the floor lifts its island (beam and pin) by 20 LDU, and nothing else', () => {
    const before = {version: 1, parts: [BEAM, BRICK]};
    const after = {version: 1, parts: [BEAM, BRICK, PIN]};
    const touched = touchedParts(before, after);
    assert.deepEqual(touched, ['pin']);
    const moves = floorLifts({model: after, catalog: CATALOG, touched, floor: FLOOR, lowestOf});
    assert.deepEqual(moves.map(m => m.id).sort(), ['beam', 'pin']);
    for (const m of moves) {
        const was = after.parts.find(p => p.id === m.id);
        assert.deepEqual(m.position, [was.position[0], was.position[1] - 20, was.position[2]]);
        assert.deepEqual(m.rotation, was.rotation);
    }
});

test('nothing below the floor, or only a loose part elsewhere moved: no lift', () => {
    const model = {version: 1, parts: [BEAM, BRICK]};
    assert.deepEqual(floorLifts({model, catalog: CATALOG, touched: ['brick'], floor: FLOOR, lowestOf}), []);
    // a part lifted above the floor is left where it was put (it is not dropped back down)
    const up = {version: 1, parts: [BEAM, {...BRICK, position: [400, -100, 0]}]};
    assert.deepEqual(floorLifts({model: up, catalog: CATALOG, touched: touchedParts(model, up), floor: FLOOR, lowestOf}), []);
});

test('the editor: peek shows an edit without making it, and a named batch is one undo step with that name', () => {
    const editor = createEditor({model: {version: 1, parts: [BEAM, BRICK]}, catalog: CATALOG});
    const place = {type: 'place', part: PIN.part, position: PIN.position, rotation: PIN.rotation};
    const before = editor.model;
    const next = editor.peek(place);
    assert.equal(next.parts.length, 3);
    assert.equal(editor.model, before, 'the model is unchanged');
    assert.equal(editor.undoDepth, 0, 'and nothing went into the history');
    const moves = floorLifts({model: next, catalog: CATALOG, touched: touchedParts(before, next), floor: FLOOR, lowestOf});
    editor.apply({type: 'batch', label: editor.stepLabel(place), commands: [place, {type: 'moveMany', moves}]});
    assert.equal(editor.undoDepth, 1);
    assert.equal(editor.historyLabels.past.at(-1), editor.stepLabel(place));
    assert.match(editor.historyLabels.past.at(-1), /^Add /);
    const lowest = Math.max(...editor.model.parts.map(lowestOf));
    assert.ok(Math.abs(lowest - FLOOR) < 1e-9, `the model's lowest point is on the floor again (${lowest})`);
    assert.deepEqual(editor.model.parts.find(p => p.id === 'brick').position, BRICK.position, 'the brick stays');
    editor.undo();
    assert.equal(editor.model, before, 'one undo takes the pin and the lift back');
    assert.throws(() => editor.peek({type: 'move', id: 'nope', position: [0, 0, 0], rotation: I}));
    assert.equal(editor.model, before);
});
