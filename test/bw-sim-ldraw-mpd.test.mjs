// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors

// MPD + submodels: first FILE is main, submodel refs expand with composed
// transforms, mirrored refused, ids unique/deterministic, cycles refused,
// unknown meta ignored, saving writes flat. Driving base as MPD compiles
// identically to flat.

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {MAX_COORDINATE, MAX_DEPTH, parseModel, referencedFiles, serializeModel} from '../overlay/scratch-gui/src/lib/bw-sim/model/ldraw-model.js';
import {compile} from '../overlay/scratch-gui/src/lib/bw-sim/mech/compile.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const json = p => JSON.parse(readFileSync(path.join(ROOT, p), 'utf8'));
const CATALOG = new Map(json('overlay/scratch-gui/src/lib/bw-sim/part-meta/parts.json').parts.map(p => [p.part, p]));

const readMpd = p => readFileSync(path.join(ROOT, p), 'utf8');

test('main + submodel used twice with different transforms: parts at composed positions', () => {
    const text = readMpd('test/fixtures/bw-sim/mpd/main_twice.mpd');
    const {model, refusals} = parseModel(text, {catalog: CATALOG});
    assert.equal(refusals.length, 0);
    assert.equal(model.parts.length, 3);
    // Compute expected positions independently from matrices (identity, so just addition)
    // Main has: beam at [0,0,0], sub at [20,0,0] with beam at [0,0,0] => [20,0,0], sub at [40,0,0] => [40,0,0]
    const expected = [
        [0, 0, 0],
        [20, 0, 0],
        [40, 0, 0]
    ];
    const positions = model.parts.map(p => p.position).sort((a,b)=>a[0]-b[0]);
    const sortedExpected = expected.sort((a,b)=>a[0]-b[0]);
    for (let i=0;i<positions.length;i++) {
        assert.deepEqual(positions[i], sortedExpected[i], `part ${i} position`);
    }
    // Check ids are unique and deterministic, and include filename hint
    const ids = model.parts.map(p=>p.id);
    assert.equal(new Set(ids).size, ids.length, 'ids unique');
    // Ensure submodel parts have deterministic ids (they should contain # or _)
    const subIds = ids.filter(id=>id.includes('sub.ldr') || id.includes('#') || id.includes('_'));
    assert.ok(subIds.length >= 2, 'submodel parts should have deterministic ids');
});

test('nested submodel: composed position', () => {
    const text = readMpd('test/fixtures/bw-sim/mpd/nested.mpd');
    const {model, refusals} = parseModel(text, {catalog: CATALOG});
    assert.equal(refusals.length, 0);
    assert.equal(model.parts.length, 1);
    // main at [10,0,0] -> mid.ldr, mid at [5,0,0] -> low.ldr, low beam at [0,0,0] => [15,0,0]
    const expected = [15, 0, 0];
    assert.deepEqual(model.parts[0].position, expected);
});

test('cycle is refused, not infinite', () => {
    const text = readMpd('test/fixtures/bw-sim/mpd/cycle.mpd');
    const {model, refusals} = parseModel(text, {catalog: CATALOG});
    assert.ok(refusals.some(r => r.code === 'cycle'), `should have cycle refusal, got ${JSON.stringify(refusals)}`);
    assert.equal(model.parts.length, 0, 'cycle should produce no parts');
});

test('Studio-style meta lines are ignored, not refusals', () => {
    const text = readMpd('test/fixtures/bw-sim/mpd/studio.mpd');
    const {model, refusals} = parseModel(text, {catalog: CATALOG});
    assert.equal(refusals.length, 0, `Studio meta should be ignored, got ${JSON.stringify(refusals)}`);
    assert.equal(model.parts.length, 1);
    assert.equal(model.parts[0].part, '32524.dat');
});

test('colour codes like 0x2xxxxxx are accepted', () => {
    const text = `0 FILE main.ldr
1 0x2FF0000 0 0 0 1 0 0 0 1 0 0 0 1 32524.dat
0 NOFILE
`;
    const {model, refusals} = parseModel(text, {catalog: CATALOG});
    assert.equal(refusals.length, 0, `0x colour should be accepted, got ${JSON.stringify(refusals)}`);
    assert.equal(model.parts.length, 1);
});

test('S1 driving base wrapped as MPD with wheels as submodel compiles to same mechanism as flat', () => {
    const flat = json('test/fixtures/bw-sim/driving-base.json');
    const flatMech = compile(flat, CATALOG);
    const mpdText = readMpd('test/fixtures/bw-sim/mpd/driving-base-mpd.mpd');
    const {model: mpdModel, refusals} = parseModel(mpdText, {catalog: CATALOG});
    assert.equal(refusals.length, 0, `MPD driving base refusals: ${JSON.stringify(refusals)}`);
    const mpdMech = compile(mpdModel, CATALOG);
    assert.equal(mpdMech.bodies.length, flatMech.bodies.length, 'bodies count same');
    assert.equal(mpdMech.joints.length, flatMech.joints.length, 'joints count same');
    // Compare body positions (hub body is key)
    const flatHub = flatMech.bodies.find(b => b.parts.includes('hub'));
    const mpdHub = mpdMech.bodies.find(b => b.parts.includes('hub'));
    assert.ok(flatHub && mpdHub, 'hub body exists in both');
    for (let i=0;i<3;i++) assert.ok(Math.abs(flatHub.position[i] - mpdHub.position[i]) < 1e-6, `hub position ${i}`);
    // Compare joint counts and that motor ports same
    const flatMotors = flatMech.joints.filter(j=>j.motor).map(j=>j.motor.port).sort();
    const mpdMotors = mpdMech.joints.filter(j=>j.motor).map(j=>j.motor.port).sort();
    assert.deepEqual(mpdMotors, flatMotors);
});

test('saving writes flat single-file model', () => {
    const mpdText = readMpd('test/fixtures/bw-sim/mpd/main_twice.mpd');
    const {model} = parseModel(mpdText, {catalog: CATALOG});
    const serialized = serializeModel(model, {name: 'test.ldr', title: 'test'});
    assert.ok(!serialized.includes('0 FILE'), 'serialized should be flat, no FILE');
    assert.ok(!serialized.includes('0 NOFILE'), 'serialized should be flat, no NOFILE');
    assert.ok(serialized.includes('0 !LDRAW_ORG'), 'should contain header');
});

const place = (file, {color = 16, x = 0, matrix = '1 0 0 0 1 0 0 0 1'} = {}) =>
    `1 ${color} ${x} 0 0 ${matrix} ${file}`;
const section = (file, ...lines) => [`0 FILE ${file}`, ...lines, '0 NOFILE'].join('\n');
const stretched = '2 0 0 0 1 0 0 0 1';

test('a stretched nested MPD supplies decorated pieces at their composed poses', () => {
    const text = [
        section('main.ldr', place('rig.ldr', {color: 14, x: 10}), place('32524.dat')),
        section('rig.ldr', place('cable.ldr', {x: 4, matrix: stretched})),
        section('cable.ldr', place('32524.dat', {x: 3}))
    ].join('\n');
    const {model, refusals} = parseModel(text, {catalog: CATALOG});
    assert.deepEqual(refusals, []);
    assert.deepEqual(model.parts.map(p => p.position), [[0, 0, 0]]);
    assert.deepEqual(model.decor, [{part: '32524.dat', color: 14, position: [20, 0, 0], matrix: [2, 0, 0, 0, 1, 0, 0, 0, 1]}]);
    assert.deepEqual(parseModel(serializeModel(model)).model.decor, model.decor);
});

test('cycles in decorative MPD instances have the same diagnostic as rigid instances', () => {
    const stretchedSelf = place('main.ldr', {matrix: stretched});
    const text = section('main.ldr', stretchedSelf, place('child.ldr')) + '\n' +
        section('child.ldr', place('child.ldr', {matrix: stretched}));
    const {model, refusals} = parseModel(text);
    assert.deepEqual(model.parts, []);
    assert.deepEqual(refusals.map(r => [r.line, r.code]), [[2, 'cycle'], [6, 'cycle']]);
});

test('excessive MPD depth is reported even across a stretched instance', () => {
    const sections = Array.from({length: MAX_DEPTH + 2}, (_, i) =>
        section(`level-${i}.ldr`, i <= MAX_DEPTH ?
            place(`level-${i + 1}.ldr`, {matrix: i === MAX_DEPTH ? stretched : undefined}) : place('32524.dat')));
    const {model, refusals} = parseModel(sections.join('\n'));
    assert.equal(model.parts.length, 0);
    assert.deepEqual(refusals.map(r => r.code), ['too-deep']);
});

test('out-of-range decorative placements are reported before flattening', () => {
    const text = [
        section('main.ldr', place('sub.ldr', {x: MAX_COORDINATE + 1, matrix: stretched}), place('sub.ldr', {x: MAX_COORDINATE})),
        section('sub.ldr', place('32524.dat', {x: 1, matrix: stretched}))
    ].join('\n');
    const {model, refusals} = parseModel(text);
    assert.equal(model.parts.length, 0);
    assert.equal(model.decor, undefined);
    assert.deepEqual(refusals.map(r => r.code), ['out-of-range', 'out-of-range']);
});

test('a malformed submodel placement consumes all pending part annotations', () => {
    const text = [
        section('main.ldr', place('child.ldr')),
        section('child.ldr', '0 !BW PORT A', '0 !BW ID cargo', '0 !BW ROTOR 20', '0 !BW SLIDE bore',
            '0 !BW LOAD', '0 !BW PEN', '1 invalid', place('32524.dat'))
    ].join('\n');
    const {model, refusals} = parseModel(text);
    assert.deepEqual(refusals.map(r => r.code), ['unparsable']);
    assert.deepEqual(Object.keys(model.parts[0]).sort(), ['color', 'id', 'part', 'position', 'rotation']);
});

test('empty part ID and port annotations clear pending values in main and submodels', () => {
    const annotations = ['0 !BW ID previous', '0 !BW PORT B', '0 !BW ID', '0 !BW PORT', place('32524.dat')];
    const {model, refusals} = parseModel([
        section('main.ldr', ...annotations, place('child.ldr')),
        section('child.ldr', ...annotations)
    ].join('\n'));
    assert.deepEqual(refusals.map(r => r.code), ['unparsable', 'bad-port', 'unparsable', 'bad-port']);
    assert.ok(model.parts.every(p => p.port === undefined && p.id !== 'previous'));
});

test('an instance cannot claim an explicit ID reserved by the main model', () => {
    const {model, refusals} = parseModel([
        section('main.ldr', place('child.ldr'), '0 !BW ID shared', place('32524.dat', {x: 5})),
        section('child.ldr', '0 !BW ID shared', place('32524.dat'))
    ].join('\n'));
    assert.equal(model.parts[1].id, 'shared');
    assert.equal(model.parts[1].position[0], 5);
    assert.equal(refusals.length, 1);
    assert.equal(refusals[0].code, 'duplicate-id');
    assert.deepEqual(refusals[0].parts, [model.parts[0].id]);
});

test('MPD file references preserve spaces within names and work with CR line endings', () => {
    const mpd = [section('main.ldr', place('My  Child.ldr')), section('My  Child.ldr', place('32524.dat'))].join('\n');
    assert.deepEqual([...referencedFiles(mpd)], ['my  child.ldr', '32524.dat']);
    assert.equal(parseModel(mpd).model.parts[0].part, '32524.dat');
    const classic = mpd.replaceAll('\n', '\r');
    assert.deepEqual(referencedFiles(classic), referencedFiles(mpd));
    assert.deepEqual(parseModel(classic), parseModel(mpd));
});

test('nonfinite rope lengths cannot enter the model or be saved as LDraw', () => {
    const {model, refusals} = parseModel([
        '0 !BW ROPE broken 1e500 a b', '0 !BW ROPE ok 35 a b',
        '0 !BW ID a', place('32524.dat'), '0 !BW ID b', place('32524.dat')
    ].join('\n'));
    assert.deepEqual(refusals.map(r => r.code), ['bad-rope']);
    assert.deepEqual(model.ropes, [{id: 'ok', lengthLdu: 35, around: ['a', 'b']}]);
    assert.deepEqual(parseModel(serializeModel(model)).model.ropes, model.ropes);
});
