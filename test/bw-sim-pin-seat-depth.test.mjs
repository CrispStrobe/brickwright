// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors
//
// How far the Build view pushes a pin in (editor/snap.js snapAtPointer, shaftStop): a pin goes
// in up to whatever stops it, as a real one does. A 2L pin goes in half its length (its collar is
// in its middle); a 3/4 pin's long side goes in up to its collar; a 1/2 pin, an axle pin's half,
// a towball pin and a 3L pin with a centre hole go in their whole segment, up to the part's body.
// A beam slid onto a 3/4 pin's short side goes on until it meets the collar. Depths are worked out
// here from the parts' own metadata (where the collar and the segments are), not read from snap.js.

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {snapAtPointer, shaftStop} from '../overlay/scratch-gui/src/lib/bw-sim/editor/snap.js';
import {buildGraph} from '../overlay/scratch-gui/src/lib/bw-sim/mech/graph.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CATALOG = new Map(JSON.parse(readFileSync(path.join(ROOT, 'overlay/scratch-gui/src/lib/bw-sim/part-meta/parts.json'), 'utf8')).parts.map(p => [p.part, p]));
const I = Object.freeze([1, 0, 0, 0, 1, 0, 0, 0, 1]);

const norm = v => { const l = Math.hypot(...v); return v.map(x => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const scale = (a, k) => a.map(v => v * k);
const mulVec = (m, v) => [0, 1, 2].map(r => m[r * 3] * v[0] + m[r * 3 + 1] * v[1] + m[r * 3 + 2] * v[2]);

/** A pinhole camera above and in front of the origin (LDraw: -y up), 1280×800 px. */
const camera = (eye, at, f = 900) => {
    const fwd = norm(sub(at, eye));
    const right = norm(cross(fwd, [0, -1, 0]));
    const up = cross(right, fwd);
    const project = p => {
        const d = sub(p, eye);
        const z = dot(d, fwd);
        return z <= 0 ? null : [640 + dot(d, right) / z * f, 400 - dot(d, up) / z * f];
    };
    const ray = ([x, y]) => ({origin: eye, direction: norm(add(fwd, add(scale(right, (x - 640) / f), scale(up, -(y - 400) / f))))});
    return {eye, project, ray};
};
const CAM = camera([0, -300, 200], [0, 0, 0]);
const conn = (part, id) => CATALOG.get(part).connectors.find(c => c.id === id);
const worldConn = (pl, id) => {
    const c = conn(pl.part, id);
    return {position: add(mulVec(pl.rotation, c.position), pl.position), axis: norm(mulVec(pl.rotation, c.axis)), length: c.length};
};
/** The entry face of a hole that looks at the camera: its point and outward normal. */
const facingFace = hole => [1, -1].map(s => ({n: scale(hole.axis, s), p: add(hole.position, scale(hole.axis, s * hole.length / 2))}))
    .sort((a, b) => dot(b.n, sub(CAM.eye, b.p)) - dot(a.n, sub(CAM.eye, a.p)))[0];

const BEAM = {id: 'beam', part: '32524.dat', position: [0, 0, 0], rotation: I}; // beam 7: 20 LDU holes along y
const THIN = {id: 'thin', part: '6632.dat', position: [0, 0, 0], rotation: I}; // thin liftarm 1 x 3: 10 LDU holes along y

/** The pin `part` held over hole `holeId` of `fixed` and dropped in: where its shaft (`shaftId`, else the one it led with) ends up. */
const seat = (fixed, holeId, part, shaftId = null) => {
    const hole = worldConn(fixed, holeId);
    const face = facingFace(hole);
    const held = {parts: [{id: '__held__', part, position: [0, -100, 0], rotation: I}]};
    const r = snapAtPointer({version: 1, parts: [fixed]}, CATALOG, held, CAM.ray(CAM.project(face.p)), CAM.project, {pointer: CAM.project(face.p), eye: CAM.eye});
    assert.ok(r.chosen, `${part} finds ${fixed.part} ${holeId}`);
    assert.equal(r.chosen.blocked, null);
    const mv = r.chosen.moves[0];
    const s = conn(part, shaftId || r.chosen.lead.connectorId);
    const centre = add(mulVec(mv.rotation, s.position), mv.position);
    const axis = norm(mulVec(mv.rotation, s.axis));
    // How deep the shaft's innermost point is past the entry face (along the inward direction -n).
    const ends = [1, -1].map(k => add(centre, scale(axis, k * s.length / 2)));
    const depth = Math.max(...ends.map(e => dot(sub(face.p, e), face.n)));
    const graph = buildGraph({version: 1, parts: [fixed, {id: 'pin', part, position: mv.position, rotation: mv.rotation}]}, CATALOG);
    return {depth, mv, face, centre, axis, s, pairs: graph.edges.length};
};

test('a 2L pin still goes in half its length, and an axle still sits with its centre on the face', () => {
    const pin = seat(BEAM, 'h3', '2780.dat', 'p');
    assert.ok(Math.abs(pin.depth - 20) < 1e-6, `2L pin depth ${pin.depth}`);
    assert.equal(shaftStop(CATALOG.get('2780.dat'), conn('2780.dat', 'p')), null, 'nothing stops a 2L pin before its middle');
    assert.equal(shaftStop(CATALOG.get('3705.dat'), conn('3705.dat', 'a')), null, 'nor an axle 4');
});

test('a 3/4 pin (32002) goes into a beam up to its collar: its long side fills the hole', () => {
    const r = seat(BEAM, 'h3', '32002.dat', 'p');
    // LDraw 32002: connect.dat (the long side) x -20..0, the collar at x = 0, connect3.dat (the short side) x 0..10.
    assert.ok(Math.abs(r.depth - 20) < 1e-6, `3/4 pin depth ${r.depth}, the hole is 20 deep`);
    const collar = add(r.mv.position, mulVec(r.mv.rotation, [0, 0, 0]));
    assert.ok(Math.abs(dot(sub(collar, r.face.p), r.face.n)) < 1e-6, 'its collar is on the beam\'s face');
    assert.equal(r.pairs, 1);
});

test('a 3/4 pin into a thin liftarm\'s 10 LDU hole: its short side goes in, the collar on the face', () => {
    const r = seat(THIN, 'h1', '32002.dat', 'p');
    const collar = r.mv.position;
    assert.ok(Math.abs(dot(sub(collar, r.face.p), r.face.n)) < 1e-6, 'its collar is on the liftarm\'s face');
    assert.ok(Math.abs(r.depth - 10) < 1e-6, `depth ${r.depth}`);
    assert.equal(r.pairs, 1);
});

test('pins whose segment runs into their own body go in whole: 1/2 pin, axle pin, towball pin, 3L pin with a centre hole', () => {
    for (const part of ['4274.dat', '43093.dat', '3749.dat', '6628.dat', '87082.dat', '15100.dat', '44874.dat']) {
        const r = seat(BEAM, 'h3', part);
        assert.ok(shaftStop(CATALOG.get(part), r.s) !== null, `${part}.${r.s.id} has a stop`);
        assert.ok(Math.abs(r.depth - Math.min(r.s.length, 20)) < 1e-6, `${part}.${r.s.id} (${r.s.length} LDU) goes in ${r.depth}`);
        assert.ok(r.pairs >= 1, `${part} joins the beam`);
    }
});

test('the end of a segment that runs into the part is no way in, and a stop is found only on one end', () => {
    const half = CATALOG.get('4274.dat');
    const c = half.connectors.find(x => x.type === 'pin');
    // 4274: the pin x -20..0, the stud beyond x = 0: the stop is the segment's +x end.
    assert.equal(shaftStop(half, c), c.length / 2);
    const axlePin = CATALOG.get('43093.dat');
    for (const x of axlePin.connectors) {
        // each half runs into the other at x = 0
        const toward = -Math.sign(x.position[0]);
        assert.equal(shaftStop(axlePin, x), toward * x.length / 2);
    }
});

test('a beam slid onto a standing 3/4 pin\'s short side stops at the collar', () => {
    // The 3/4 pin standing with its long side in BEAM's h3, short side up (towards -y, the camera).
    const into = seat(BEAM, 'h3', '32002.dat', 'p');
    const pin = {id: 'pin', part: '32002.dat', position: into.mv.position, rotation: into.mv.rotation};
    const model = {version: 1, parts: [BEAM, pin]};
    // The tip of the short side: 10 LDU from the collar, away from the beam.
    const tip = add(pin.position, scale(into.face.n, 10));
    const held = {parts: [{id: '__held__', part: '32524.dat', position: [0, -200, 0], rotation: I}]};
    const r = snapAtPointer(model, CATALOG, held, CAM.ray(CAM.project(tip)), CAM.project, {pointer: CAM.project(tip), eye: CAM.eye});
    assert.ok(r.chosen, 'the beam finds the pin');
    assert.equal(r.chosen.target.partId, 'pin');
    // Its hole goes 10 LDU on (to the collar), not flush with the tip into the collar.
    const mv = r.chosen.moves[0];
    const hole = worldConn({part: '32524.dat', position: mv.position, rotation: mv.rotation}, r.chosen.lead.connectorId);
    const inner = Math.min(...[1, -1].map(k => dot(sub(add(hole.position, scale(hole.axis, k * hole.length / 2)), pin.position), into.face.n)));
    assert.ok(Math.abs(inner) < 1e-6, `the beam's underside is on the collar (${inner} LDU above it)`);
});
