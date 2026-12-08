// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors
//
// The editor's model is immutable with structural sharing (editor/editor-state.js):
// reading it costs no copy, no caller can change the editor's state through any
// model it is handed (the getter, apply/undo/redo's return, a subscriber's
// argument, the model it was created from), an edit shares every part it did not
// touch, and undo/redo walk back and forth through exactly the states the edits made.

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createEditor, partsByIdOf} from '../overlay/scratch-gui/src/lib/bw-sim/editor/editor-state.js';
import {parseModel, serializeModel} from '../overlay/scratch-gui/src/lib/bw-sim/model/ldraw-model.js';
import {validatePlacedModel} from '../overlay/scratch-gui/src/lib/bw-sim/contracts.js';
import {IDENTITY, worldAxisRotation} from '../overlay/scratch-gui/src/lib/bw-sim/editor/transform-math.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CATALOG = new Map(JSON.parse(readFileSync(path.join(ROOT, 'overlay/scratch-gui/src/lib/bw-sim/part-meta/parts.json'), 'utf8'))
    .parts.map(p => [p.part, p]));
const I = [...IDENTITY];
const BEAM7 = '32524.dat';

/** Beams 7 in a row, 40 LDU apart (none touches another), and a group of the first two. */
const row = n => ({
    version: 1,
    parts: Array.from({length: n}, (_, i) => ({id: `p${i + 1}`, part: BEAM7, position: [0, 0, i * 40], rotation: I.slice(), color: 71})),
    groups: [{id: 'g1', name: 'Pair', parts: ['p1', 'p2']}]
});
const snapshot = m => JSON.parse(JSON.stringify(m));

/** Every way a caller might try to change a model it was handed. */
const tamper = model => {
    const attempts = [
        () => { model.parts.push({id: 'x', part: BEAM7, position: [0, 0, 0], rotation: I}); },
        () => { model.parts.pop(); },
        () => { model.parts.sort((a, b) => b.id.localeCompare(a.id)); },
        () => { model.parts[0] = {...model.parts[0], id: 'zz'}; },
        () => { model.parts[0].position[0] = 999; },
        () => { model.parts[0].rotation[4] = -1; },
        () => { model.parts[0].color = 4; },
        () => { delete model.parts[0].color; },
        () => { model.parts[1].id = 'renamed'; },
        () => { model.version = 7; },
        () => { model.groups[0].parts.push('p3'); },
        () => { model.groups[0].name = 'Other'; },
        () => { model.groups.length = 0; }
    ];
    let refused = 0;
    for (const attempt of attempts) {
        try { attempt(); } catch (error) { assert.ok(error instanceof TypeError, String(error)); refused++; }
    }
    return {refused, of: attempts.length};
};

test('no model the editor hands out can change its state: every write is refused', () => {
    const ed = createEditor({model: row(4), catalog: CATALOG});
    const before = snapshot(ed.model);
    const handed = [ed.model];
    ed.subscribe(m => handed.push(m));
    handed.push(ed.apply({type: 'move', id: 'p3', position: [0, -24, 80], rotation: I}));
    handed.push(ed.undo());
    handed.push(ed.redo());
    const after = snapshot(ed.model);
    for (const m of handed) {
        const {refused, of} = tamper(m);
        assert.equal(refused, of, 'every attempt throws (the model and all inside it are frozen)');
    }
    assert.deepEqual(snapshot(ed.model), after, 'the state is what the edit made, untouched by the attempts');
    ed.undo();
    assert.deepEqual(snapshot(ed.model), before, 'and so is the history');
});

test('the model an editor is created from is copied, never kept: changing it later changes nothing', () => {
    const input = row(3);
    const ed = createEditor({model: input, catalog: CATALOG});
    const before = snapshot(ed.model);
    input.parts[0].position[0] = 500;
    input.parts.push({id: 'p9', part: BEAM7, position: [0, 0, 400], rotation: I.slice()});
    input.groups[0].parts.push('p3');
    assert.deepEqual(snapshot(ed.model), before);
    assert.ok(!Object.isFrozen(input.parts), 'and the caller\'s own model is not frozen for them');
    // The arrays a command is given are copied too.
    const position = [0, -24, 0];
    ed.apply({type: 'move', id: 'p2', position, rotation: I});
    position[0] = 77;
    assert.deepEqual(ed.model.parts[1].position, [0, -24, 0]);
});

test('reading the model is free: the same object until an edit, no copy per read', () => {
    const ed = createEditor({model: row(50), catalog: CATALOG});
    const a = ed.model;
    assert.equal(ed.model, a, 'two reads, one object');
    assert.equal(partsByIdOf(a), partsByIdOf(ed.model), 'and its id map is built once');
    assert.equal(partsByIdOf(a).get('p7'), a.parts[6]);
    ed.apply({type: 'recolor', id: 'p7', color: 4});
    assert.notEqual(ed.model, a, 'an edit makes a new model');
    assert.equal(partsByIdOf(ed.model).get('p7').color, 4);
});

test('structural sharing: an edit keeps every part it did not touch as the same object', () => {
    const ed = createEditor({model: row(30), catalog: CATALOG});
    const m0 = ed.model;
    const same = (m, n, except) => m.parts.forEach((p, i) => {
        if (!except.includes(p.id)) assert.equal(p, n.parts.find(q => q.id === p.id), `${p.id} kept`);
    });
    ed.apply({type: 'move', id: 'p5', position: [0, -24, 160], rotation: I});
    const m1 = ed.model;
    same(m0, m1, ['p5']);
    assert.notEqual(m1.parts[4], m0.parts[4]);
    assert.equal(m1.groups, m0.groups, 'groups untouched: shared');
    ed.apply({type: 'moveMany', moves: [{id: 'p10', position: [0, -24, 360], rotation: I}, {id: 'p11', position: [0, -24, 400], rotation: worldAxisRotation('y', Math.PI / 2)}]});
    same(m1, ed.model, ['p10', 'p11']);
    const m2 = ed.model;
    ed.apply({type: 'paint', ids: ['p20', 'p21'], color: 1});
    same(m2, ed.model, ['p20', 'p21']);
    const m3 = ed.model;
    ed.apply({type: 'place', part: BEAM7, position: [200, 0, 0], rotation: I, color: 14});
    same(m3, ed.model, []);
    assert.equal(ed.model.parts.length, 31);
    const m4 = ed.model;
    ed.apply({type: 'delete', id: 'p1'});
    same(m4, ed.model, ['p1']);
    assert.equal(ed.model.groups, undefined, 'the group of two lost a member and dissolved');
    // Undo brings back the very objects (the history holds the frozen models themselves).
    ed.undo();
    assert.equal(ed.model, m4);
    ed.undo(); ed.undo(); ed.undo(); ed.undo();
    assert.equal(ed.model, m0);
    assert.equal(ed.model.parts[4], m0.parts[4]);
});

test('undo/redo: a long random edit session walks back and forth through exactly the states it made', () => {
    let seed = 11;
    const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    const ed = createEditor({model: row(12), catalog: CATALOG});
    const states = [snapshot(ed.model)];
    let notified = 0;
    ed.subscribe(() => notified++);
    const ids = () => ed.model.parts.map(p => p.id);
    const anyId = () => ids()[Math.floor(rand() * ids().length)];
    let applied = 0;
    for (let i = 0; i < 120; i++) {
        const k = Math.floor(rand() * 9);
        const far = [Math.round(rand() * 20) * 40 + 600, -24 * Math.floor(rand() * 4), Math.round(rand() * 20) * 40];
        const cmd = [
            () => ({type: 'move', id: anyId(), position: far, rotation: I}),
            () => ({type: 'place', part: BEAM7, position: far, rotation: worldAxisRotation('y', Math.PI / 2), color: 4}),
            () => ({type: 'delete', id: anyId()}),
            () => ({type: 'recolor', id: anyId(), color: Math.floor(rand() * 10)}),
            () => ({type: 'group', ids: [anyId(), anyId()], name: `G${i}`}),
            () => ({type: 'moveMany', ids: [anyId()], delta: [0, -24, 0]}),
            () => ({type: 'batch', commands: [{type: 'place', part: BEAM7, position: far, rotation: I}, {type: 'move', id: anyId(), position: far.map((v, j) => (j === 0 ? v + 400 : v)), rotation: I}]}),
            () => ({type: 'cloneMany', ids: [anyId()], offset: [0, -48, 0]}),
            () => ({type: 'paint', ids: [anyId()], color: 25})
        ][k]();
        try {
            ed.apply(cmd);
        } catch {
            // Refused (an invalid group, a clash, nothing to paint): no state, no step.
            assert.deepEqual(snapshot(ed.model), states.at(-1), `a refused ${cmd.type} changes nothing`);
            continue;
        }
        applied++;
        states.push(snapshot(ed.model));
    }
    assert.ok(applied > 60, `${applied} edits applied`);
    assert.equal(notified, applied);
    for (let i = states.length - 1; i > 0; i--) {
        assert.ok(ed.canUndo);
        ed.undo();
        assert.deepEqual(snapshot(ed.model), states[i - 1], `undo to state ${i - 1}`);
    }
    assert.equal(ed.canUndo, false);
    for (let i = 1; i < states.length; i++) {
        ed.redo();
        assert.deepEqual(snapshot(ed.model), states[i], `redo to state ${i}`);
    }
    assert.equal(ed.canRedo, false);
});

test('Build edits retain imported authorship and license through LDraw export', () => {
    const model = row(3);
    model.attribution = {author: 'Original Builder', license: 'CC BY 4.0'};
    const editor = createEditor({model, catalog: CATALOG});
    model.attribution.author = 'Changed outside editor';
    const result = editor.apply({type: 'recolor', id: 'p3', color: 4});
    assert.ok(Object.isFrozen(result.attribution));
    const exported = parseModel(serializeModel(result));
    assert.deepEqual(exported.model.attribution, {author: 'Original Builder', license: 'CC BY 4.0'});
    assert.equal(editor.undo().attribution, result.attribution);
});

test('drawing bindings survive Build edits with immutable local geometry', () => {
    const model = row(3);
    model.drawings = [{surface: 'p1', pen: 'p3', tip: [1, 2, 3], center: [4, 5, 6], radiusLdu: 30}];
    const editor = createEditor({model, catalog: CATALOG});
    const {drawings} = editor.model;
    model.drawings[0].tip[0] = 900;
    const updated = editor.apply({type: 'move', id: 'p3', position: [10, 0, 80], rotation: I});
    assert.equal(updated.drawings, drawings);
    assert.deepEqual(updated.drawings[0].tip, [1, 2, 3]);
    assert.ok(Object.isFrozen(updated.drawings[0].tip));
    assert.deepEqual(parseModel(serializeModel(updated)).model.drawings, drawings);
});

test('deleting a drawing surface or pen removes its binding and Undo restores it', () => {
    for (const id of ['p1', 'p3']) {
        const model = row(3);
        model.drawings = [{surface: 'p1', pen: 'p3', tip: [1, 2, 3], center: [4, 5, 6], radiusLdu: 30}];
        const editor = createEditor({model, catalog: CATALOG});
        editor.apply({type: 'deleteMany', ids: [id]});
        assert.equal(editor.model.drawings, undefined);
        assert.deepEqual(editor.undo().drawings, model.drawings);
    }
});

test('reusing a deleted part id does not bring it back into an old instruction step', () => {
    const model = row(3);
    model.steps = [['p1', 'p3'], ['p2']];
    const editor = createEditor({model, catalog: CATALOG});
    assert.deepEqual(editor.apply({type: 'delete', id: 'p3'}).steps, [['p1'], ['p2']]);
    editor.apply({type: 'place', part: BEAM7, position: [100, 0, 0], rotation: I});
    assert.equal(editor.model.parts.at(-1).id, 'p3');
    assert.deepEqual(parseModel(serializeModel(editor.model)).model.steps, [['p1'], ['p2'], ['p3']]);
    editor.undo();
    assert.deepEqual(editor.undo().steps, model.steps);
});

test('a shear with determinant one cannot enter Build through place or either move path', () => {
    const editor = createEditor({model: row(3), catalog: CATALOG});
    const rotation = [1, 0.25, 0, 0, 1, 0, 0, 0, 1];
    const base = {id: 'p1', position: [0, 0, 0], rotation};
    const commands = [
        {type: 'place', part: BEAM7, ...base},
        {type: 'move', ...base},
        {type: 'moveMany', moves: [base]},
        {type: 'moveMany', ids: ['p1'], poses: [base]}
    ];
    const before = editor.model;
    for (const command of commands) assert.throws(() => editor.apply(command), /proper rotation/);
    assert.equal(editor.model, before);
    assert.equal(editor.undoDepth, 0);
});

test('invalid rotation and pen fields are reported independently by model validation', () => {
    const model = row(3);
    delete model.parts[0].rotation;
    model.parts[1].rotation = [-1, 0, 0, 0, 1, 0, 0, 0, 1];
    model.parts[1].pen = false;
    const errors = validatePlacedModel(model, CATALOG);
    assert.ok(errors.some(issue => /p1.*rotation.*9 numbers/.test(issue)));
    assert.ok(errors.some(issue => /p2.*proper rotation/.test(issue)));
    assert.ok(errors.some(issue => /p2.*pen/.test(issue)));
});

test('group commands reject repeated-only selections and names that cannot round-trip in LDraw', () => {
    const editor = createEditor({model: row(3), catalog: CATALOG});
    const before = editor.model;
    assert.throws(() => editor.apply({type: 'group', ids: ['p1', 'p1']}), /at least 2 parts/);
    assert.throws(() => editor.apply({type: 'group', ids: ['p2', 'p3'], name: 'two\nlines'}), /bad name/);
    assert.throws(() => editor.apply({type: 'renameGroup', id: 'g1', name: '   '}), /bad name/);
    assert.equal(editor.model, before);
    assert.equal(editor.undoDepth, 0);
    const valid = editor.apply({type: 'renameGroup', id: 'g1', name: '  An assembly  '});
    assert.equal(parseModel(serializeModel(valid)).model.groups[0].name, 'An assembly');
});

test('absolute batch moves reject repeated poses with no partial edit', () => {
    const editor = createEditor({model: row(3), catalog: CATALOG});
    const before = editor.model;
    const pose = {id: 'p1', position: [10, 0, 0], rotation: I};
    assert.throws(() => editor.apply({type: 'moveMany', ids: ['p1'], poses: [pose, {...pose, position: [20, 0, 0]}]}), /twice/);
    assert.equal(editor.model, before);
    assert.equal(editor.canUndo, false);
});

test('painting selected parts leaves an already matching part unchanged', () => {
    const editor = createEditor({model: row(3), catalog: CATALOG});
    editor.apply({type: 'recolor', id: 'p1', color: 14});
    const before = editor.model;
    const after = editor.apply({type: 'paint', ids: ['p1', 'p2'], color: 14});
    assert.equal(after.parts[0], before.parts[0]);
    assert.equal(after.parts[1].color, 14);
    assert.equal(after.parts[2], before.parts[2]);
});
