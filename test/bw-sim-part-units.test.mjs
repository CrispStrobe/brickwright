// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors
//
// Palette units (editor/units.js): a linear actuator, a pneumatic pump or cylinder, a shock
// absorber, a turntable is offered as ONE tile, though the model holds its LDraw parts. Here:
// every unit's parts are real catalogue parts that the compiler joins into one mechanism at the
// unit's poses (turned any way), the palette offers the unit and not its parts (nor a hub's own
// battery), search finds the unit by its name and its parts' numbers, and a unit rests on the floor
// as one.

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {PART_UNITS, PALETTE_HIDDEN, HUB_BATTERIES, unitOf, unitPoses, leadPart} from '../overlay/scratch-gui/src/lib/bw-sim/editor/units.js';
import {paletteFrom, searchPalette, partNumber} from '../overlay/scratch-gui/src/lib/bw-sim/editor/palette.js';
import {restingPositionOfSet, collidersOf} from '../overlay/scratch-gui/src/lib/bw-sim/editor/overlap.js';
import {partBounds} from '../overlay/scratch-gui/src/lib/bw-sim/mech/spatial-index.js';
import {buildGraph} from '../overlay/scratch-gui/src/lib/bw-sim/mech/graph.js';
import {createEditor} from '../overlay/scratch-gui/src/lib/bw-sim/editor/editor-state.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CATALOG = new Map(JSON.parse(readFileSync(path.join(ROOT, 'overlay/scratch-gui/src/lib/bw-sim/part-meta/parts.json'), 'utf8')).parts.map(p => [p.part, p]));
const I = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const TURNS = [I, [0, 0, 1, 0, 1, 0, -1, 0, 0], [1, 0, 0, 0, 0, -1, 0, 1, 0], [0, -1, 0, 1, 0, 0, 0, 0, 1]];

/** The parts of `placed` the compiler joins into one mechanism (its edges, as one component). */
const joinedAll = placed => {
    const ids = placed.map(p => p.id);
    const graph = buildGraph({version: 1, parts: placed}, CATALOG);
    const seen = new Set([ids[0]]);
    for (let grown = true; grown;) {
        grown = false;
        for (const e of graph.edges) {
            const a = seen.has(e.a.part);
            const b = seen.has(e.b.part);
            if (a !== b) { seen.add(a ? e.b.part : e.a.part); grown = true; }
        }
    }
    return ids.every(id => seen.has(id));
};

test('every unit: real parts, its lead first at the origin, unturned, and a name in both languages', () => {
    assert.ok(PART_UNITS.length >= 6);
    for (const u of PART_UNITS) {
        assert.ok(u.id.startsWith('unit:'), u.id);
        assert.ok(u.parts.length >= 2, `${u.id} has parts`);
        assert.deepEqual(u.parts[0].position, [0, 0, 0]);
        assert.deepEqual(u.parts[0].rotation, I);
        for (const p of u.parts) assert.ok(CATALOG.has(p.part), `${u.id}: ${p.part} is a catalogue part`);
        assert.ok(u.name && u.nameDe);
        assert.equal(unitOf(u.id), u);
        assert.equal(leadPart(u.id), u.parts[0].part);
    }
    assert.equal(unitOf('3001.dat'), null);
    assert.equal(leadPart('3001.dat'), '3001.dat');
});

test('the compiler joins each unit\'s parts into one mechanism, however the unit is turned and wherever it stands', () => {
    for (const u of PART_UNITS) {
        for (const R of TURNS) {
            const placed = unitPoses(u.id, [120, -40, 60], R).map((p, i) => ({id: `m${i}`, ...p}));
            assert.ok(joinedAll(placed), `${u.id} turned ${R}: its parts join`);
        }
    }
});

test('the palette offers each unit once and none of its parts, nor a hub\'s own battery', () => {
    for (const locale of ['en', 'de']) {
        const offered = paletteFrom(CATALOG, {locale}).flatMap(g => g.parts.map(p => p.part));
        for (const u of PART_UNITS) assert.equal(offered.filter(p => p === u.id).length, 1, `${u.id} offered once`);
        for (const hidden of PALETTE_HIDDEN) assert.ok(!offered.includes(hidden), `${hidden} is not offered on its own`);
        // everything else in the catalogue still is
        for (const part of CATALOG.keys()) if (!PALETTE_HIDDEN.has(part)) assert.ok(offered.includes(part), `${part} still offered`);
    }
    for (const b of HUB_BATTERIES) assert.ok(CATALOG.has(b), `${b} stays in the catalogue (models may name it)`);
    const de = paletteFrom(CATALOG, {locale: 'de'});
    const actuator = de.flatMap(g => g.parts).find(p => p.part === 'unit:linear-actuator');
    assert.equal(actuator.name, 'Technic-Linearantrieb 4 x 1 x 1');
});

test('search finds the unit, by name and by any of its parts\' numbers, never the part on its own', () => {
    const byName = searchPalette(CATALOG, 'Linearantrieb', {locale: 'de'}).map(p => p.part);
    assert.deepEqual(byName, ['unit:linear-actuator']);
    assert.ok(searchPalette(CATALOG, '92695').some(p => p.part === 'unit:linear-actuator'));
    assert.ok(!searchPalette(CATALOG, '92695').some(p => p.part === '92695.dat'));
    const pneumatic = searchPalette(CATALOG, 'pneumatik', {locale: 'de'}).map(p => p.part);
    assert.ok(pneumatic.includes('unit:pneumatic-pump') && pneumatic.includes('unit:pneumatic-cylinder'));
    assert.ok(!pneumatic.includes('2944c02.dat') && !pneumatic.includes('21828c01.dat'));
    assert.ok(!searchPalette(CATALOG, 'akku', {locale: 'de'}).some(p => p.part === '45610.dat'), 'the SPIKE hub\'s battery comes with the hub');
    assert.equal(partNumber('unit:pneumatic-pump'), '2943bc01 + 2944c02');
    assert.equal(partNumber('3001.dat'), '3001');
});

test('a unit rests as one: its lowest collider on the surface point, centred on it', () => {
    for (const u of PART_UNITS) {
        const poses = unitPoses(u.id, [0, 0, 0], I);
        const parts = poses.map(p => ({...p, meta: CATALOG.get(p.part)}));
        const at = restingPositionOfSet({parts, point: [0, 200, 0], grid: 1});
        const placed = unitPoses(u.id, at, I).map((p, i) => ({id: `m${i}`, ...p}));
        const lowest = Math.max(...placed.map(p => partBounds(p, CATALOG.get(p.part)).max[1]));
        // restingPosition rounds the height up to whole LDU, so it never sinks in
        assert.ok(lowest <= 200 + 1e-6 && lowest > 199, `${u.id}: lowest point ${lowest} on the surface at 200`);
        assert.ok(collidersOf(placed[0], CATALOG.get(placed[0].part)).length > 0);
    }
});

test('placed through the editor as the Build view does: one undo step, its parts grouped under the unit\'s name', () => {
    const editor = createEditor({model: {version: 1, parts: []}, catalog: CATALOG});
    const u = unitOf('unit:pneumatic-cylinder');
    const places = unitPoses(u.id, [0, -10, 0], I).map(p => ({type: 'place', ...p}));
    const ids = editor.peek({type: 'batch', commands: places}).parts.map(p => p.id);
    editor.apply({type: 'batch', label: `Add ${u.name}`, commands: [...places, {type: 'group', ids, name: u.name}]});
    assert.equal(editor.undoDepth, 1);
    assert.equal(editor.historyLabels.past[0], `Add ${u.name}`);
    assert.deepEqual(editor.model.parts.map(p => p.part), u.parts.map(p => p.part));
    assert.equal(editor.model.groups.length, 1);
    assert.deepEqual(editor.model.groups[0].parts.slice().sort(), ids.slice().sort());
    assert.equal(editor.model.groups[0].name, u.name);
    assert.ok(joinedAll(editor.model.parts));
});
