// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {createEditor} from '../overlay/scratch-gui/src/lib/bw-sim/editor/editor-state.js';
import {clipboardText, partsFromClipboard} from '../overlay/scratch-gui/src/lib/bw-sim/editor/editor-parity.js';
import {freeOffset} from '../overlay/scratch-gui/src/lib/bw-sim/editor/overlap.js';
import {IDENTITY} from '../overlay/scratch-gui/src/lib/bw-sim/editor/transform-math.js';

const catalog = new Map([
    ['beam.dat', {category: 'beam', colliders: [{shape: 'box', halfExtents: [10, 10, 10]}]}],
    ['hub.dat', {category: 'hub', hub: {ports: ['A', 'B']}}],
    ['motor.dat', {motor: {output: ['out']}}]
]);
const placed = (id, part = 'beam.dat', port) => ({id, part, position: [0, 0, 0], rotation: IDENTITY, ...(port === undefined ? {} : {port})});
const transfer = (model, selected) => partsFromClipboard(clipboardText(model, selected, catalog), catalog);
const links = {
    groups: [{id: 'g1', name: 'Linkage', parts: ['a', 'b']}],
    belts: [{id: 'b1', band: 'band.dat', around: ['a', 'b']}],
    ropes: [{id: 'r1', lengthLdu: 100, around: ['a', 'b']}],
    hoses: [{id: 'h1', a: {part: 'a', port: 'P'}, b: {part: 'b', port: 'Q'}}],
    drawings: [{surface: 'a', pen: 'b', tip: [1, 2, 3], center: [4, 5, 6], radiusLdu: 20}],
    internalEdgeRemovalPairs: [['a', 'b']]
};
const endpoints = {
    groups: link => link.parts, belts: link => link.around, ropes: link => link.around, hoses: link => [link.a.part, link.b.part],
    drawings: link => [link.surface, link.pen], internalEdgeRemovalPairs: link => link
};

for (const [kind, entries] of Object.entries(links)) {
    test(`clipboard round-trip and paste retain internal ${kind} with fresh part IDs`, () => {
        const model = {version: 1, parts: [placed('a'), placed('b')], [kind]: entries};
        const incoming = transfer(model, ['a', 'b']);
        assert.deepEqual(incoming[kind], entries);
        const editor = createEditor({model, catalog});
        const original = editor.model;
        editor.apply({type: 'pasteAssembly', assembly: incoming, offset: [40, 0, 0]});
        const ids = editor.model.parts.slice(2).map(p => p.id);
        const [kept, pasted] = editor.model[kind];
        assert.deepEqual(kept, entries[0]);
        assert.deepEqual(endpoints[kind](pasted), ids);
        if (kept.id) assert.notEqual(pasted.id, kept.id);
        assert.equal(editor.undo(), original);
    });
}

const addressed = {hub: 'hub', port: 'A'};
const wired = {version: 2, parts: [placed('hub', 'hub.dat'), placed('motor', 'motor.dat', addressed)]};

test('pasting a complete v2 wired assembly into a legacy model keeps the copied hub address', () => {
    const incoming = transfer(wired, ['motor', 'hub']);
    assert.equal(incoming.version, 2);
    assert.deepEqual(incoming.parts[1].port, addressed);
    const editor = createEditor({model: {version: 1, parts: [placed('hub', 'hub.dat')]}, catalog});
    editor.apply({type: 'pasteAssembly', assembly: incoming, offset: [40, 0, 0]});
    const [, hub, motor] = editor.model.parts;
    assert.equal(editor.model.version, 2);
    assert.deepEqual(motor.port, {hub: hub.id, port: 'A'});
    assert.equal(editor.undo().version, 1);
});

test('clipboard selection does not reassign the default wire to a different selected hub', () => {
    const model = {version: 2, parts: [placed('first', 'hub.dat'), placed('second', 'hub.dat'), placed('motor', 'motor.dat', 'A')]};
    const complete = transfer(model, ['first', 'second', 'motor']);
    assert.deepEqual(complete.parts[2].port, {hub: 'first', port: 'A'});
    const partial = transfer(model, ['second', 'motor']);
    assert.equal(partial.parts[1].port, undefined);
});

test('a clipboard motor does not inherit an occupied legacy port just because its ID matches', () => {
    const model = {version: 1, parts: [placed('motor', 'motor.dat', 'A')]};
    const editor = createEditor({model, catalog});
    editor.apply({type: 'pasteAssembly', assembly: transfer(model, ['motor']), offset: [40, 0, 0]});
    assert.equal(editor.model.parts[1].port, 'B');
});

test('a copy whose source ID matches an existing part still collides with that part', () => {
    const part = placed('same');
    assert.deepEqual(freeOffset({model: {parts: [part]}, catalog, parts: [part], offsets: [[0, 0, 0], [100, 0, 0]]}), [100, 0, 0]);
});
