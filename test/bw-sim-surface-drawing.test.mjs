// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BoxGeometry, Group, Mesh, MeshBasicMaterial, Scene } from 'three';
import { createSurfaceDrawing } from '../overlay/scratch-gui/src/lib/bw-sim/view/surface-drawing.js';
import {createPenLayer} from '../overlay/scratch-gui/src/lib/bw-sim/view/pen-layer.js';
import {sampleDrawingSnapshot} from '../overlay/scratch-gui/src/lib/bw-sim/view/drawing-sampler.js';
import { parseModel, serializeModel } from '../overlay/scratch-gui/src/lib/bw-sim/model/ldraw-model.js';
import { validatePlacedModel } from '../overlay/scratch-gui/src/lib/bw-sim/contracts.js';
const I = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const drawing = {
  surface: 'paper',
  pen: 'holder',
  tip: [0, 0, 0],
  center: [0, 0, 0],
  radiusLdu: 150
};
const model = () => ({
  version: 1,
  parts: ['paper', 'holder'].map(id => ({
    id,
    part: '32523.dat',
    position: [0, 0, 0],
    rotation: I
  })),
  drawings: [drawing]
});
test('DRAW bindings round trip, validate local coordinates and refuse malformed or missing part references', () => {
  const source = serializeModel(model());
  const parsed = parseModel(source);
  assert.deepEqual(parsed.refusals, []);
  assert.deepEqual(parsed.model.drawings, [drawing]);
  assert.deepEqual(validatePlacedModel(parsed.model), []);
  const credited = {
    ...model(),
    attribution: {
      author: 'Example designer',
      license: 'Licensed under CC BY 4.0'
    }
  };
  assert.deepEqual(parseModel(serializeModel(credited)).model.attribution, credited.attribution, 'editing retains authorship and licence');
  for (const bad of [source.replace('DRAW paper holder', 'DRAW missing holder'), source.replace(' 150\r\n', ' -1\r\n'), source.replace('DRAW paper holder 0', 'DRAW paper holder NaN')]) {
    assert.ok(parseModel(bad).refusals.some(r => r.code === 'bad-drawing'));
  }
  assert.ok(validatePlacedModel({
    ...model(),
    drawings: [{
      ...drawing,
      radiusLdu: Infinity
    }]
  }).length);
});
test('ink uses real pen coordinates in the moving paper frame; lifting, leaving paper and reset do not draw', () => {
  const scene = new Scene();
  const paper = new Mesh(new BoxGeometry(.01, .001, .01), new MeshBasicMaterial());
  const holder = new Mesh(new BoxGeometry(.001, .001, .001), new MeshBasicMaterial());
  holder.position.set(.03, 0, 0);
  scene.add(paper, holder);
  paper.visible = false;
  holder.visible = false; // instanced source proxies
  const built = {
    scene,
    partMeshes: new Map([['paper', paper], ['holder', holder]])
  };
  const layer = createSurfaceDrawing({
    model: model(),
    built
  });
  built.bodyGroups = new Map();
  const sample = () => sampleDrawingSnapshot({built, pens: layer, snapshot: {bodyIds: [], bodies: new Float32Array()}});
  try {
    assert.equal(sample(), true, 'a physics sample adds ink without rendering');
    assert.equal(sample(), false, 'an unchanged nib does not force an idle WebGL redraw');
    assert.deepEqual(layer.strokes(), []);
    paper.rotation.y = Math.PI / 2;
    layer.update();
    const stroke = layer.strokes()[0];
    assert.equal(stroke.length, 2);
    assert.ok(Math.abs(stroke[0][0] - .03) < 1e-9 && Math.abs(stroke[1][0]) < 1e-9 && Math.abs(stroke[1][1] - .03) < 1e-9);
    // Translating the complete rig leaves the paper-relative drawing unchanged.
    paper.position.x += .5;
    holder.position.x += .5;
    layer.update();
    assert.equal(layer.strokes()[0].length, 2);
    holder.position.y = .01;
    holder.position.z = .02;
    layer.update();
    assert.equal(layer.strokes()[0].length, 2);
    holder.position.y = -.01;
    layer.update();
    assert.equal(layer.strokes()[0].length, 2, 'below the paper is not contact');
    holder.position.y = 0;
    holder.position.z = .2;
    layer.update();
    assert.equal(layer.strokes()[0].length, 2, 'outside disk is not contact');
    holder.position.z = .01;
    layer.update();
    holder.position.z = .02;
    layer.update();
    assert.equal(layer.strokes().length, 2, 'a lifted pen starts a separate stroke');
  } finally {
    layer.dispose();
  }
  assert.equal(paper.children.length, 0);
  assert.equal(holder.children.length, 0);
  const fresh = createSurfaceDrawing({
    model: model(),
    built
  });
  assert.deepEqual(fresh.strokes(), []);
  fresh.dispose();
  for (const mesh of [paper, holder]) {
    mesh.geometry.dispose();
    mesh.material.dispose();
  }
});

const surfaceSetup = () => {
  const scene = new Scene();
  const surfaceBody = new Group();
  const penBody = new Group();
  scene.add(surfaceBody, penBody);
  const surface = new Group();
  const pen = new Group();
  surfaceBody.add(surface);
  penBody.add(pen);
  const built = {scene, partMeshes: new Map([['paper', surface], ['holder', pen]]),
    bodyGroups: new Map([['surfaceBody', surfaceBody], ['penBody', penBody]])};
  const layer = createSurfaceDrawing({model: model(), built});
  const paper = scene.getObjectByName('paper:paper');
  return {scene, surfaceBody, penBody, surface, pen, built, layer, paper};
};

test('paper height readings use current poses before the first sampled tick and do not write ink', () => {
  const {layer, penBody, surfaceBody} = surfaceSetup();
  try {
    penBody.position.y = 0.03;
    surfaceBody.position.y = 0.01;
    assert.ok(Math.abs(layer.heights()[0] - 0.02) < 1e-10);
    assert.equal(layer.pointCount, 0);
    assert.deepEqual(layer.strokes(), []);
  } finally { layer.dispose(); }
});

test('display-only paper poses move the visual anchors without adding ink or ending a live stroke', () => {
  const {layer, surface, pen, paper} = surfaceSetup();
  try {
    layer.update();
    pen.position.x = 0.01;
    layer.update();
    pen.position.set(0.03, 0.02, 0);
    surface.position.x = 0.05;
    layer.update({sampleInk: false});
    assert.equal(layer.pointCount, 2);
    assert.equal(paper.parent.matrix.elements[12], 0.05);
    surface.position.x = 0;
    pen.position.set(0.02, 0, 0);
    layer.update();
    assert.deepEqual(layer.strokes(), [[[0, 0], [0.01, 0], [0.02, 0]]]);
  } finally { layer.dispose(); }
});

test('paper sampling follows targeted transforms without updating the full 3D hierarchy each tick', () => {
  const {scene, layer, surfaceBody, penBody} = surfaceSetup();
  try {
    scene.updateMatrixWorld = () => assert.fail('sampling must not traverse unrelated parts');
    layer.update();
    surfaceBody.position.x = 0.2;
    penBody.position.x = 0.22;
    layer.update();
    assert.ok(Math.abs(layer.strokes()[0][1][0] - 0.02) < 1e-10);
  } finally { layer.dispose(); }
});

test('invalid paper poses break the stroke instead of contaminating its geometry', () => {
  const {layer, pen} = surfaceSetup();
  try {
    layer.update();
    pen.position.x = 0.01;
    layer.update();
    pen.position.y = NaN;
    layer.update();
    pen.position.set(0.02, 0, 0);
    layer.update();
    pen.position.x = 0.03;
    layer.update();
    assert.deepEqual(layer.strokes(), [[[0, 0], [0.01, 0]], [[0.02, 0], [0.03, 0]]]);
  } finally { layer.dispose(); }
});

test('missing or detached paper/pen meshes do not create orphaned drawing attachments', () => {
  const scene = new Scene();
  const paper = new Group();
  const pen = new Group();
  scene.add(paper);
  const built = {scene, partMeshes: new Map([['paper', paper], ['holder', pen]])};
  assert.equal(createSurfaceDrawing({model: model(), built}), null);
  assert.deepEqual(scene.children, [paper]);
});

test('floor-only consumers never receive paper-local coordinates from a mixed drawing', () => {
  const {layer: standalone, built, pen, penBody} = surfaceSetup();
  standalone.dispose();
  const mixed = model();
  mixed.parts.push({id: 'floorPen', pen: true});
  const mechanism = {bodies: [{id: 'penBody', parts: ['floorPen'], position: [0, 0, 0], colliders: [
    {shape: 'sphere', radius: 0.006, position: [0, 0.006, 0], part: 'floorPen'}
  ]}]};
  const layer = createPenLayer({model: mixed, mechanism, built});
  try {
    layer.update();
    penBody.position.x = 0.02;
    pen.position.x = 0.01;
    layer.update();
    assert.deepEqual(layer.strokes(), [[[0, 0], [0.02, 0]], [[0, 0], [0.03, 0]]]);
    assert.deepEqual(layer.floor.strokes(), [[[0, 0], [0.02, 0]]]);
  } finally { layer.dispose(); }
});

test('retiring a paper layer clears its points and disposes anchors and their resources only once', () => {
  const {layer, paper, pen, surfaceBody, penBody} = surfaceSetup();
  layer.update();
  pen.position.x = 0.02;
  layer.update();
  const disk = paper.children.find(child => child.isMesh);
  const line = paper.children.find(child => child.isLine);
  const disposed = [];
  disk.geometry.addEventListener('dispose', () => disposed.push('paper'));
  line.geometry.addEventListener('dispose', () => disposed.push('ink'));
  layer.dispose();
  layer.dispose();
  layer.update();
  assert.deepEqual(disposed, ['ink', 'paper']);
  assert.equal(layer.count, 0);
  assert.equal(layer.pointCount, 0);
  assert.deepEqual(layer.strokes(), []);
  assert.equal(surfaceBody.children.length, 1);
  assert.equal(penBody.children.length, 1);
});
