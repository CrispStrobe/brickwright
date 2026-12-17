// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors
//
// The Robot Lab's camera navigation (lib/bw-sim/view/camera-nav.js), shared by the
// Simulate and Build views: which keys move the camera and how, the mouse-button
// set-up of three's OrbitControls, and where a named view puts the camera. The
// camera is a real three.js camera; what is checked is geometry (distance kept,
// target kept or carried along, never under the floor), not numbers copied here.

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Box3, BoxGeometry, Group, Mesh, MOUSE, PerspectiveCamera, Scene, Vector3} from 'three';
import {frameModel} from '../overlay/scratch-gui/src/lib/bw-sim/view/sim-view3d.js';
import {createTouchTracker} from '../overlay/scratch-gui/src/lib/bw-sim/editor/touch-gestures.js';
import {cameraProbeButtons} from '../scripts/lib/sim-lab-toolbar-gate.mjs';
import {getCameraPreferences} from '../overlay/scratch-gui/src/lib/bw-camera-preferences.js';
import {cameraPointerIntent} from '../overlay/scratch-gui/src/lib/editor-interaction/camera-pointer.js';
import {
    BUILD_POLAR, ORBIT_STEP, PAN_STEP_SHARE, VIEW_DIRECTIONS, ZOOM_STEP, applyCameraAction, cameraKeyAction, configureOrbitControls, easeOut, framePosition,
    orbitAboutPivot, orbitButtonOf, viewCubeDirection, wheelIntent, wheelZoomFactor, zoomAbout
} from '../overlay/scratch-gui/src/lib/bw-sim/view/camera-nav.js';

/** A stand-in for OrbitControls: the fields the module reads, and update() counted. */
const rig = () => {
    const camera = new PerspectiveCamera(40, 1.5, 0.01, 50);
    camera.position.set(0.3, 0.25, 0.4);
    const controls = {target: new Vector3(0, 0.05, 0), maxPolarAngle: Math.PI / 2 - 0.02, minDistance: 0.05, maxDistance: 5, updates: 0,
        update () { this.updates++; }};
    camera.lookAt(controls.target);
    camera.updateMatrixWorld();
    return {camera, controls};
};
const distance = ({camera, controls}) => camera.position.distanceTo(controls.target);

test('arrows orbit, Shift+arrows pan, + and - zoom; modified keys and other keys are not camera keys', () => {
    assert.deepEqual(cameraKeyAction({key: 'ArrowLeft'}), {orbit: [ORBIT_STEP, 0]});
    assert.deepEqual(cameraKeyAction({key: 'ArrowUp'}), {orbit: [-0, ORBIT_STEP]});
    assert.deepEqual(cameraKeyAction({key: 'ArrowRight', shiftKey: true}), {pan: [PAN_STEP_SHARE, 0]});
    assert.deepEqual(cameraKeyAction({key: '+'}), {zoom: ZOOM_STEP});
    assert.deepEqual(cameraKeyAction({key: '-'}), {zoom: 1 / ZOOM_STEP});
    assert.equal(cameraKeyAction({key: 'ArrowLeft', ctrlKey: true}), null);
    assert.equal(cameraKeyAction({key: 'ArrowLeft', metaKey: true}), null);
    assert.equal(cameraKeyAction({key: 'r'}), null);
    assert.equal(cameraKeyAction({key: 'Delete'}), null);
});

test('orbiting keeps the target and the distance, turns by the step about the vertical, never under the floor', () => {
    const r = rig();
    const before = r.camera.position.clone().sub(r.controls.target);
    const d0 = distance(r);
    assert.ok(applyCameraAction(r.camera, r.controls, cameraKeyAction({key: 'ArrowLeft'}), 600));
    const after = r.camera.position.clone().sub(r.controls.target);
    assert.ok(Math.abs(distance(r) - d0) < 1e-9, 'distance kept');
    assert.deepEqual(r.controls.target.toArray(), [0, 0.05, 0], 'target kept');
    const turned = Math.atan2(after.x, after.z) - Math.atan2(before.x, before.z);
    assert.ok(Math.abs(turned - ORBIT_STEP) < 1e-9, `turned ${turned}`);
    assert.ok(r.controls.updates > 0);
    // Many steps down: the polar angle stops at maxPolarAngle (above the floor plane through the target).
    for (let i = 0; i < 40; i++) applyCameraAction(r.camera, r.controls, cameraKeyAction({key: 'ArrowDown'}), 600);
    const polar = Math.acos((r.camera.position.y - r.controls.target.y) / distance(r));
    assert.ok(polar <= r.controls.maxPolarAngle + 1e-9, `polar ${polar}`);
});

test('panning carries camera and target together, sideways to the view; zoom changes only the distance', () => {
    const r = rig();
    const offset0 = r.camera.position.clone().sub(r.controls.target);
    const target0 = r.controls.target.clone();
    applyCameraAction(r.camera, r.controls, cameraKeyAction({key: 'ArrowRight', shiftKey: true}), 600);
    const moved = r.controls.target.clone().sub(target0);
    assert.ok(moved.length() > 0, 'the target moved');
    assert.ok(r.camera.position.clone().sub(r.controls.target).distanceTo(offset0) < 1e-9, 'the camera moved with it');
    assert.ok(Math.abs(moved.dot(offset0.clone().normalize())) < 1e-9, 'sideways: no component along the view');
    const d0 = distance(r);
    applyCameraAction(r.camera, r.controls, cameraKeyAction({key: '+'}), 600);
    assert.ok(Math.abs(distance(r) - d0 * ZOOM_STEP) < 1e-9, 'zoomed in by the step');
    for (let i = 0; i < 60; i++) applyCameraAction(r.camera, r.controls, cameraKeyAction({key: '+'}), 600);
    assert.ok(distance(r) >= r.controls.minDistance - 1e-12, 'never closer than minDistance');
});

test('OrbitControls: left and middle orbit, right pans, the wheel zooms toward the pointer', () => {
    const controls = configureOrbitControls({}, MOUSE);
    assert.deepEqual(controls.mouseButtons, {LEFT: MOUSE.ROTATE, MIDDLE: MOUSE.ROTATE, RIGHT: MOUSE.PAN});
    assert.equal(controls.zoomToCursor, true);
    // The Studio / LDD mouse: right drag orbits, middle drag pans; Build's own orbit gesture moves to the right button.
    assert.deepEqual(configureOrbitControls({}, MOUSE, 'studio').mouseButtons, {LEFT: MOUSE.ROTATE, MIDDLE: MOUSE.PAN, RIGHT: MOUSE.ROTATE});
    assert.deepEqual([orbitButtonOf('brickwright'), orbitButtonOf('studio')], [1, 2]);
    assert.deepEqual(configureOrbitControls({}, MOUSE, 'nonsense').mouseButtons, controls.mouseButtons, 'an unknown preset is the Brickwright one');
});

test('the browser camera proof sends the default orbit and pan buttons for each mode', () => {
    const buttonNumbers = {left: 0, middle: 1, right: 2};
    const {secondaryDrag} = getCameraPreferences();
    const build = cameraProbeButtons();
    assert.equal(cameraPointerIntent({button: buttonNumbers[build.orbit]}, 'studio', false, secondaryDrag), 'orbit');
    assert.equal(cameraPointerIntent({button: buttonNumbers[build.pan]}, 'studio', false, secondaryDrag), 'pan');

    const simulate = cameraProbeButtons();
    const {mouseButtons} = configureOrbitControls({}, MOUSE, 'studio', secondaryDrag);
    assert.equal(mouseButtons[simulate.orbit.toUpperCase()], MOUSE.ROTATE);
    assert.equal(mouseButtons[simulate.pan.toUpperCase()], MOUSE.PAN);
    assert.equal(configureOrbitControls({}, MOUSE, 'studio', 'pan').mouseButtons.RIGHT, MOUSE.PAN);
    assert.equal(configureOrbitControls({}, MOUSE, 'studio', 'orbit').mouseButtons.RIGHT, MOUSE.ROTATE);
});

test('a named view frames a sphere whole from its side', () => {
    for (const [name, direction] of Object.entries(VIEW_DIRECTIONS)) {
        const {position, distance: d} = framePosition({centre: [1, 2, 3], radius: 0.5, direction, fovDeg: 40, aspect: 1.5});
        const offset = position.map((v, i) => v - [1, 2, 3][i]);
        assert.ok(Math.abs(Math.hypot(...offset) - d) < 1e-9, name);
        // The sphere fits: its angular radius is within half the (vertical) field of view.
        assert.ok(Math.asin(0.5 / d) <= 20 * Math.PI / 180 + 1e-9, `${name} fits`);
        const n = Math.hypot(...direction);
        assert.ok(offset.every((v, i) => Math.abs(v / d - direction[i] / n) < 1e-9), `${name} looks from its side`);
    }
});

/** Where a world point lands on a 1000×800 screen for a camera at `position` looking at `target`. */
const screenOf = ({position, target}, point) => {
    const cam = new PerspectiveCamera(40, 1.25, 0.001, 100);
    cam.position.fromArray(position);
    cam.lookAt(new Vector3().fromArray(target));
    cam.updateMatrixWorld();
    const v = new Vector3().fromArray(point).project(cam);
    return [(v.x + 1) * 500, (1 - v.y) * 400];
};
const polar = ({position, target}) => {
    const o = position.map((v, i) => v - target[i]);
    return Math.acos(o[1] / Math.hypot(...o));
};

test('Build orbits about the point under the pointer: that point stays put on screen, the distance stays, the polar range holds', () => {
    const start = {position: [0.3, 0.25, 0.4], target: [0, 0.05, 0]};
    const pivot = [0.08, 0.02, -0.05];
    const before = screenOf(start, pivot);
    const after = orbitAboutPivot({...start, pivot, theta: 0.7, phi: 0.3});
    const moved = screenOf(after, pivot);
    assert.ok(Math.hypot(moved[0] - before[0], moved[1] - before[1]) < 1e-6, `the pivot stayed on screen: ${before} → ${moved}`);
    const d = s => Math.hypot(...s.position.map((v, i) => v - s.target[i]));
    assert.ok(Math.abs(d(after) - d(start)) < 1e-12);
    assert.ok(Math.abs(polar(after) - (polar(start) + 0.3)) < 1e-9, 'phi tips the view down by phi');
    // Far below the floor: stopped at Build's 175°, past Simulate's 90°.
    let s = start;
    for (let i = 0; i < 40; i++) s = orbitAboutPivot({...s, pivot, theta: 0, phi: 0.2});
    assert.ok(Math.abs(polar(s) - BUILD_POLAR.max) < 1e-9 && polar(s) > Math.PI / 2 + 0.1);
});

test('Build drag over empty space orbits about the current target', () => {
    const position = [0.3, 0.25, 0.4];
    const target = [0, 0.05, 0];
    const after = orbitAboutPivot({position, target, pivot: target, theta: 0.7, phi: 0.3});
    assert.deepEqual(after.target, target);
    assert.notDeepEqual(after.position, position);
    const distance = location => Math.hypot(...location.map((coordinate, axis) => coordinate - target[axis]));
    assert.ok(Math.abs(distance(after.position) - distance(position)) < 1e-12);
});

test('zoom about a point keeps it under the pointer; the wheel and the trackpad are told apart; the view cube names faces, edges and corners', () => {
    const start = {position: [0.3, 0.25, 0.4], target: [0, 0.05, 0]};
    const point = [0.05, 0.01, 0.07];
    const z = zoomAbout({...start, point, factor: 0.6});
    const a = screenOf(start, point);
    const b = screenOf(z, point);
    assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6);
    assert.equal(wheelIntent({deltaMode: 0, deltaY: -100}), 'zoom', 'a mouse wheel notch zooms');
    assert.equal(wheelIntent({deltaMode: 1, deltaY: 3}), 'zoom', 'a wheel scrolling by lines zooms');
    assert.equal(wheelIntent({deltaMode: 0, deltaY: 4.5, deltaX: 1}), 'orbit', 'a trackpad scroll orbits');
    assert.equal(wheelIntent({deltaMode: 0, deltaY: 4, shiftKey: true}), 'pan');
    assert.equal(wheelIntent({deltaMode: 0, deltaY: 3, ctrlKey: true}), 'zoom', 'a pinch zooms');
    assert.equal(wheelIntent({deltaMode: 0, deltaY: -100}, 'trackpad'), 'orbit', 'the setting overrides the guess');
    assert.equal(wheelIntent({deltaMode: 0, deltaY: 2}, 'mouse'), 'zoom');
    assert.ok(wheelZoomFactor({deltaY: -400}) < 0.95 && wheelZoomFactor({deltaY: 100}) > 1);
    assert.deepEqual(viewCubeDirection([0.5, 0.1, -0.05]), [1, 0, 0]);
    assert.deepEqual(viewCubeDirection([0.45, 0.5, 0.0]), [1, 1, 0]);
    assert.deepEqual(viewCubeDirection([-0.45, 0.5, 0.42]), [-1, 1, 1]);
    assert.deepEqual(viewCubeDirection([0.0, 0.5, 0.0]), [0, 1, 0.0001], 'straight down is never exactly vertical');
    assert.equal(easeOut(0), 0);
    assert.equal(easeOut(1), 1);
    assert.ok(easeOut(0.5) > 0.5);
});

test('keyboard pan works independently of layout dimensions and unavailable CSS height', () => {
    const enabled = rig(), missing = rig();
    const action = cameraKeyAction({key: 'ArrowRight', shiftKey: true});
    assert.ok(applyCameraAction(enabled.camera, enabled.controls, action, 700));
    assert.ok(applyCameraAction(missing.camera, missing.controls, action));
    assert.deepEqual(missing.controls.target.toArray(), enabled.controls.target.toArray());
    assert.notDeepEqual(missing.controls.target.toArray(), [0, 0.05, 0]);
    assert.equal(cameraKeyAction({key: 'constructor'}), null);
});

test('Fit recovers a usable camera direction after a pose coincides with its target', () => {
    const framed = framePosition({centre: [0, 0, 0], radius: 1, direction: [0, 0, 0], fovDeg: 40, aspect: 1});
    assert.ok(framed.position.every(Number.isFinite));
    assert.ok(Math.abs(Math.hypot(...framed.position) - framed.distance) < 1e-10);
    const invalidLayout = framePosition({centre: [0, 0, 0], radius: 1, direction: [0, 0, 1], aspect: NaN});
    assert.ok(invalidLayout.position.every(Number.isFinite));
});

test('the initial Simulate camera contains the whole assembly on a tall, narrow viewport', () => {
    const box = new Box3(new Vector3(-1, -0.5, -0.5), new Vector3(1, 0.5, 0.5));
    const camera = new PerspectiveCamera(40, 0.2, 0.005, 100);
    const {position, target} = frameModel(box, camera.aspect, camera.fov);
    camera.position.copy(position);
    camera.lookAt(target);
    camera.updateMatrixWorld();
    for (const x of [-1, 1]) for (const y of [-0.5, 0.5]) for (const z of [-0.5, 0.5]) {
        const projected = new Vector3(x, y, z).project(camera);
        assert.ok(Math.abs(projected.x) < 1 && Math.abs(projected.y) < 1, projected.toArray().join(', '));
    }
});

test('a Build orbit can tilt out of an exact top-down camera pose', () => {
    const first = {position: [0, 2, 0], target: [0, 0, 0]};
    const result = orbitAboutPivot({...first, pivot: first.target, theta: 0.4, phi: Math.PI / 6});
    assert.ok(Math.hypot(result.position[0], result.position[2]) > 0.9);
    assert.ok(Math.abs(Math.hypot(...result.position) - 2) < 1e-9);
    assert.equal(polar(result).toFixed(6), (Math.PI / 6).toFixed(6));
});

const simSource = readFileSync(new URL('../overlay/scratch-gui/src/lib/bw-sim/view/sim-view3d.js', import.meta.url), 'utf8');
const buildSource = readFileSync(new URL('../overlay/scratch-gui/src/lib/bw-sim/editor/editor-view3d.js', import.meta.url), 'utf8');
const between = (text, start, end) => {
    const from = text.indexOf(start);
    const to = text.indexOf(end, from);
    assert.ok(from >= 0 && to > from);
    return text.slice(from, to);
};

test('a frame beyond the normal zoom range remains fully visible and can still be controlled', () => {
    const scope = between(simSource, '    const applyFrame =', '    const resetCamera =');
    const {camera, controls} = rig();
    const nearer = controls.maxDistance;
    const target = new Vector3(0, 0, 0);
    const pose = new Vector3(0, 0, 70);
    const frame = new Function('camera', 'controls', `let followed = null;${scope} return applyFrame;`)(camera, controls);
    frame(pose, target, 4);
    assert.ok(controls.maxDistance > nearer);
    assert.equal(controls.maxDistance, 70);
    assert.ok(camera.far > pose.length() + 4);
    assert.deepEqual(camera.position.toArray(), [0, 0, 70]);
});

test('part projection refuses a hidden viewport, empty geometry and positions behind the camera', () => {
    const scope = between(simSource, '        partScreenPoint:', '        sensorRays:');
    const scene = new Scene();
    const mesh = new Mesh(new BoxGeometry(1, 1, 1));
    scene.add(mesh);
    const camera = new PerspectiveCamera(40, 1, 0.01, 50);
    camera.position.z = 5;
    camera.lookAt(0, 0, 0);
    const bounds = {left: 100, top: 0, width: 100, height: 100};
    const screen = new Function('built', 'camera', 'canvas', 'Box3', 'Vector3', `return ({${scope}}).partScreenPoint;`)(
        {scene, partMeshes: new Map([['part', mesh], ['empty', new Group()]])}, camera,
        {getBoundingClientRect: () => bounds}, Box3, Vector3);
    const visible = screen('part');
    assert.equal(visible.x, 150);
    assert.equal(visible.y, 50);
    assert.equal(screen('empty'), null);
    mesh.position.z = 6;
    assert.equal(screen('part'), null);
    mesh.position.z = 0;
    bounds.width = 0;
    assert.equal(screen('part'), null);
});

const setupBuildCancellation = ({kind, touch = false, gizmo = null} = {}) => {
    const tracker = createTouchTracker();
    if (touch) tracker.down({id: 4, x: 10, y: 10, t: 0});
    const events = [];
    const scope = {
        tracker, controls: {enabled: false}, transform: {
            enabled: false,
            reset: () => events.push('reset gizmo'),
            pointerUp: () => events.push('release gizmo')
        },
        pickMode: null, dropTouchGesture: () => events.push('rollback touch'),
        placeMeshes: () => events.push('restore meshes'), clearGhost: () => events.push('clear ghost'),
        updateGizmo: () => events.push('update gizmo'), showConnectors: () => events.push('clear connectors'),
        setCursor: () => events.push('cursor'), emitHold: () => events.push('release hold'),
        onUp: event => events.push(event), setTool: () => assert.fail('escape changed the placing tool')
    };
    const shortcuts = between(buildSource, '    const escape =', '    const onKey =');
    const cleanup = between(buildSource, '    const cancelTouch =', "    canvas.addEventListener('lostpointercapture'");
    const result = new Function(...Object.keys(scope), 'initialGesture', 'initialGizmo',
        `let gesture=initialGesture, touchGizmo=initialGizmo, spaceHeld=true, preview={}, wheelOrbit={};
        ${shortcuts}${cleanup}
        return {escape, lostCapture, cancelPointer, state:()=>({gesture,touchGizmo,spaceHeld,preview,wheelOrbit})};`)(
        ...Object.values(scope), kind ? {kind, touch, pointerId: 4} : null, gizmo);
    return {...result, events, scope};
};

test('capture loss cancels the Build orbit belonging to that pointer only', () => {
    const f = setupBuildCancellation({kind: 'orbit'});
    f.lostCapture({pointerId: 5});
    assert.deepEqual(f.events, []);
    f.lostCapture({pointerId: 4});
    assert.deepEqual(f.events, [{pointerId: 4, type: 'pointercancel'}]);
    assert.equal(f.state().spaceHeld, false);
});

test('Escape interrupts a Build pinch instead of clearing the selection or leaving touch active', () => {
    const f = setupBuildCancellation({kind: 'pinch', touch: true});
    f.scope.tracker.down({id: 5, x: 20, y: 10, t: 5});
    f.escape();
    assert.equal(f.scope.tracker.count, 0);
    assert.equal(f.state().gesture, null);
    assert.equal(f.scope.controls.enabled, true);
    assert.equal(f.scope.transform.enabled, true);
    assert.ok(f.events.includes('rollback touch'));
});

test('window or canvas blur rolls back a held touch gizmo before re-enabling camera input', () => {
    const f = setupBuildCancellation({gizmo: 4});
    f.cancelPointer();
    assert.equal(f.state().touchGizmo, null);
    assert.equal(f.state().preview, null);
    assert.deepEqual(f.events.slice(0, 4), ['rollback touch', 'reset gizmo', 'release gizmo', 'restore meshes']);
    assert.equal(f.scope.controls.enabled, true);
});

test('keyboard camera input takes control from a pending Build camera animation and trackpad pivot', () => {
    const scope = between(buildSource, '    const nudgeCamera =', '    const cancelTouch =');
    const events = [];
    const make = new Function('stopCameraAnimation', 'applyCameraAction', 'camera', 'controls',
        `let cameraTouched=false, wheelOrbit={};${scope} return {nudgeCamera, state:()=>({cameraTouched,wheelOrbit})};`);
    const camera = make(() => events.push('stop animation'), (_camera, _controls, act) => { events.push(act); return true; }, {}, {});
    const action = cameraKeyAction({key: 'ArrowUp'});
    assert.equal(camera.nudgeCamera(action), true);
    assert.deepEqual(camera.state(), {cameraTouched: true, wheelOrbit: null});
    assert.deepEqual(events, ['stop animation', action]);
});

const pointerFixture = ({ongoing = null, fingers = 0} = {}) => {
    const source = between(buildSource, '    function onDown (', '    // Ctrl+drag on a pin');
    const events = [];
    const scope = {
        tracker: {count: fingers},
        stopCameraAnimation: () => events.push('stop animation'),
        onTouchDown: () => events.push('touch'),
        readModifiers () {},
        canvas: {focus: options => events.push(['focus', options])},
        cubeHit: () => true,
        clickViewCube: () => events.push('view cube')
    };
    const handler = new Function(...Object.keys(scope), 'ongoing', `let gesture=ongoing, touchGizmo=null, gizmoPointerId, lastTouch, wheelOrbit={};
        ${source}
        return {onDown, state:()=>({gesture,wheelOrbit})};`)(...Object.values(scope), ongoing);
    const press = ({pointerType = 'mouse', pointerId = 1, button = 0} = {}) => handler.onDown({
        pointerType, pointerId, button,
        stopImmediatePropagation: () => events.push('consume pointer'),
        preventDefault: () => events.push('prevent default')
    });
    return {press, events, state: handler.state};
};

test('a different pointer type cannot replace a live Build touch or mouse gesture', () => {
    const touching = pointerFixture({fingers: 2});
    touching.press({pointerType: 'mouse', pointerId: 7});
    assert.deepEqual(touching.events, ['consume pointer']);
    const mouse = {pointerId: 1, kind: 'orbit'};
    const dragging = pointerFixture({ongoing: mouse});
    dragging.press({pointerType: 'touch', pointerId: 2});
    assert.deepEqual(dragging.events, ['consume pointer']);
    assert.equal(dragging.state().gesture, mouse);
});

test('primary viewport presses focus without scrolling and secondary presses preserve editor focus', () => {
    const primary = pointerFixture();
    primary.press();
    assert.ok(primary.events.some(event => Array.isArray(event) && event[0] === 'focus' && event[1].preventScroll));
    const secondary = pointerFixture();
    secondary.press({button: 2});
    assert.equal(secondary.events.some(event => Array.isArray(event) && event[0] === 'focus'), false);
    assert.equal(secondary.state().wheelOrbit, null);
    const source = between(simSource, '    const focusCanvas =', "    canvas.addEventListener('pointerdown', focusCanvas)");
    const events = [];
    const focus = new Function('canvas', `${source} return focusCanvas;`)({focus: options => events.push(options)});
    focus({button: 2});
    focus({button: 0});
    assert.deepEqual(events, [{preventScroll: true}]);
});
