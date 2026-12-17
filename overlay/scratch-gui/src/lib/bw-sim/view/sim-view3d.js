// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors
//
// The Sim Lab's 3D view: a WebGL renderer, an orbit camera and the scene graph
// from sim-scene3d.js, moved by the physics snapshot. Built like the arena's
// view (lib/spike-arena/arena-view3d.js) and reached the same way, only through
// the pane's dynamic import of bw-sim/sim-lab.js (chunk "bw-sim-lab").

import {Box3, BufferGeometry, Color, DynamicDrawUsage, Float32BufferAttribute, GridHelper, LineBasicMaterial, LineSegments, MOUSE, Mesh, MeshBasicMaterial,
    PerspectiveCamera, Plane, Raycaster, Sphere, SphereGeometry, Vector2, Vector3, WebGLRenderer} from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {createMeasurementPicker} from '../measurements/picking.js';
import {parseLDConfig} from './ldraw-colors.js';
import {LDU_M, dirToWorld, lduToWorld} from '../contracts.js';
import {buildSimScene, applySnapshot, movingMassCentre} from './sim-scene3d.js';
import {createChainMotion} from './chain-motion.js';
import {createSimBelts} from './belt-layer.js';
import {createPenLayer} from './pen-layer.js';
import {sampleDrawingSnapshot} from './drawing-sampler.js';
import {createSimRopes} from './rope-layer.js';
import {createSimHoses} from './hose-layer.js';
import {addPartLights} from './part-style.js';
import {createInsightLayer, createPulse, tintMaterial} from './insight-layer.js';
import {createCableAnchors} from './cable-anchors.js';
import {VIEW_DIRECTIONS, applyCameraAction, cameraKeyAction, configureOrbitControls, framePosition, wheelZoomFactor, zoomAbout} from './camera-nav.js';
import {modelMeshBounds, cameraFollowBody} from './model-bounds.js';
import {createDrawingPreview} from './drawing-preview.js';
import {createMeasurementOverlay} from '../measurements/overlay.js';
import {createGpuFrameQueue} from './gpu-frame-queue.js';
import {CAMERA_PREFERENCES_EVENT, getCameraPreferences} from '../../bw-camera-preferences.js';
import {cameraTrackpadWheel} from '../../editor-interaction/camera-pointer.js';

export class WebGLUnavailableError extends Error {
    constructor (reason) {
        super(`WebGL is not available: ${reason}`);
        this.name = 'WebGLUnavailableError';
        this.code = 'no-webgl';
    }
}

let webgl2Seen = false;
/**
 * WebGL 2 or nothing (three.js dropped WebGL 1 in r163). window.__bwSimLabForceNoWebGL forces the fallback.
 * The probe's context is released at once, and a yes is remembered for the page: every probe used to leave
 * a live context behind until garbage collection, and on a software GPU each new context is slow to make.
 */
export const webglAvailable = () => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return false;
    if (window.__bwSimLabForceNoWebGL) return false;
    if (webgl2Seen) return true;
    try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return false;
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        webgl2Seen = true;
        return true;
    } catch {
        return false;
    }
};

/** Camera framing: look at the model's centre from the front-right, above, at a distance that fits it. */
export const frameModel = (box, aspect, fovDeg = 40) => {
    const centre = box.getCenter(new Vector3());
    const radius = Math.max(0.05, box.getSize(new Vector3()).length() / 2);
    const {position} = framePosition({centre: centre.toArray(), radius, direction: VIEW_DIRECTIONS.home, fovDeg, aspect});
    return {position: new Vector3(...position), target: centre};
};

/** Creates the renderer owned by a Simulate pane. */
export const createSimRenderer = () => {
    if (!webglAvailable()) throw new WebGLUnavailableError('this browser gives a canvas no WebGL 2 context');
    try {
        return new WebGLRenderer({antialias: true});
    } catch (error) {
        throw new WebGLUnavailableError(error.message);
    }
};

/**
 * @param {object} options
 * @param {HTMLElement} options.container
 * @param {WebGLRenderer} options.renderer the pane's renderer reused across scenes
 * @param {object} options.model the PlacedModel
 * @param {object} options.mechanism its CompiledMechanism
 * @param {(path: string) => string|undefined} options.read LDraw files (fetchLDrawClosure with withConfig)
 * @param {Map<string, object>} [options.catalog] the part catalog; with it a motor's drive hub turns with its output
 * @param {function} [options.onContextLost]
 * @returns {{canvas, render(snapshot), resize(), resetCamera(), dispose()}}
 */
export const createSimView3D = ({container, renderer, model, mechanism, read, catalog = null, onContextLost = null, drawingLabel = 'Drawing'}) => {
    const config = read('ldconfig.ldr');
    if (!config) throw new Error('LDConfig.ldr (the LDraw colour table) is missing');
    const canvas = renderer.domElement;
    canvas.dataset.testid = 'bw-sim-lab-3d-canvas';
    canvas.setAttribute('role', 'img');
    // touch-action none: one finger orbits, two pinch and pan (OrbitControls), the page does not scroll or zoom instead.
    Object.assign(canvas.style, {width: '100%', height: '100%', display: 'block', borderRadius: '6px', touchAction: 'none',
        userSelect: 'none', WebkitUserSelect: 'none', WebkitTouchCallout: 'none'});
    container.appendChild(canvas);
    const measurementOverlay = createMeasurementOverlay({container});
    let measurementRows = null;

    const ldColors = parseLDConfig(config);
    const built = buildSimScene({model, mechanism, read, colors: ldColors, catalog});
    // Chain links run round with their sprocket (drawing only: the core welds them to the frame).
    const chainMotion = createChainMotion({model, mechanism, catalog, built});
    // Rubber bands laid round their parts where the bodies are (drawing; kinds/belt.js simulates them).
    const simBelts = createSimBelts({model, mechanism, catalog, built});
    // Pens draw on the floor (model parts marked `pen`; view/pen-layer.js).
    const pens = createPenLayer({model, mechanism, built, colors: ldColors});
    const drawingPreview = pens?.floor ?
        createDrawingPreview({container, pens: pens.floor, label: drawingLabel}) : null;
    // Ropes from their bodies' points (view/rope-layer.js).
    const simRopes = createSimRopes({mechanism, built});
    // Pneumatic hoses between their parts' nozzles, following the bodies (view/hose-layer.js).
    const simHoses = createSimHoses({model, mechanism, catalog, built});
    // The scene builder owns the model; the view adds light only when the builder brought none.
    if (!built.scene.children.some(c => c.isLight)) addPartLights(built.scene);
    // A light sky and a 1 cm grid on the floor (10 cm major lines): without them a
    // driving robot on a plain floor shows no motion at all.
    built.scene.background = new Color(0xe8eef5);
    let grid = null;
    if (built.ground) {
        const floorY = new Box3().setFromObject(built.ground).max.y;
        grid = new GridHelper(4, 40, 0x64748b, 0xcbd5e1);
        // and 10 cm lines over the rest of the floor (mech/compile.js FLOOR_HALF_M), so driving far still shows motion
        const far = new GridHelper(20, 200, 0x94a3b8, 0xdde3ea);
        far.renderOrder = 1;
        grid.renderOrder = 2; // near lines cover coincident far lines consistently
        grid.add(far);
        grid.position.y = floorY; // the floor faces have depth bias; lines stay below thin parts
        built.scene.add(grid);
    }
    const camera = new PerspectiveCamera(40, 1, 0.005, 50);
    const controls = new OrbitControls(camera, canvas);
    let gestures;
    const updateGestures = () => {
        gestures = getCameraPreferences();
        configureOrbitControls(controls, MOUSE, 'studio', gestures.secondaryDrag);
    };
    updateGestures();
    window.addEventListener(CAMERA_PREFERENCES_EVENT, updateGestures);
    controls.maxPolarAngle = Math.PI / 2 - 0.02; // never under the floor
    controls.minDistance = 0.05;
    controls.maxDistance = 5;
    // The view takes the keyboard when clicked: arrows orbit, Shift+arrows pan, + and - zoom.
    canvas.tabIndex = 0;
    const onKey = event => {
        if (applyCameraAction(camera, controls, cameraKeyAction(event))) {
            event.preventDefault();
            event.stopPropagation();
        }
    };
    canvas.addEventListener('keydown', onKey);
    const focusCanvas = event => { if (event.button === 0) canvas.focus({preventScroll: true}); };
    canvas.addEventListener('pointerdown', focusCanvas);

    const zoomRay = new Raycaster();
    const zoomPlane = new Plane();
    const zoomInput = (event, factor) => {
        const rect = canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const distance = camera.position.distanceTo(controls.target);
        if (!distance) return;
        const wanted = Math.min(controls.maxDistance, Math.max(controls.minDistance, distance * factor));
        camera.updateMatrixWorld();
        zoomRay.setFromCamera(new Vector2(2 * (event.clientX - rect.left) / rect.width - 1,
            1 - 2 * (event.clientY - rect.top) / rect.height), camera);
        zoomPlane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(new Vector3()), controls.target);
        const point = zoomRay.ray.intersectPlane(zoomPlane, new Vector3()) || controls.target;
        const next = zoomAbout({position: camera.position.toArray(), target: controls.target.toArray(),
            point: point.toArray(), factor: wanted / distance});
        camera.position.fromArray(next.position);
        controls.target.fromArray(next.target);
        controls.update();
    };
    const navigateWheel = event => {
        const height = Math.max(1, canvas.clientHeight);
        const action = cameraTrackpadWheel(event, gestures.trackpadSlide, height);
        if (!action) return;
        const {kind, dx, dy} = action;
        if (kind === 'zoom') zoomInput(event, wheelZoomFactor({deltaY: dy, ctrlKey: event.ctrlKey}));
        else if (kind === 'pan') applyCameraAction(camera, controls, {pan: [dx / height, -dy / height]});
        else applyCameraAction(camera, controls, {orbit: [dx * 2 * Math.PI / height, -dy * 2 * Math.PI / height]});
    };
    const onWheel = event => {
        event.preventDefault();
        event.stopImmediatePropagation();
        navigateWheel(event);
    };
    const onNativeCameraInput = event => {
        const data = event.detail;
        if (!data || !Number.isFinite(data.x) || !Number.isFinite(data.y) ||
            document.elementFromPoint(data.x, data.y) !== canvas) return;
        const input = {...data, clientX: data.x, clientY: data.y};
        if (data.kind === 'wheel') {
            data.handled = true;
            navigateWheel(input);
        } else if (data.kind === 'zoom' && Number.isFinite(data.factor) && data.factor > 0) {
            data.handled = true;
            zoomInput(input, 1 / data.factor);
        }
    };
    const safariPinch = navigator.maxTouchPoints ? [] : ['gesturestart', 'gesturechange', 'gestureend'];
    let pinchScale = 1;
    const onPinch = event => {
        event.preventDefault();
        if (event.type !== 'gesturechange') pinchScale = 1;
        else if (Number.isFinite(event.scale) && event.scale > 0) {
            zoomInput(event, pinchScale / event.scale);
            pinchScale = event.scale;
        }
    };
    canvas.addEventListener('wheel', onWheel, {capture: true, passive: false});
    for (const type of safariPinch) canvas.addEventListener(type, onPinch, {passive: false});
    window.addEventListener('brickwright-camera-input', onNativeCameraInput);

    const modelBox = () => modelMeshBounds(built);
    const applyFrame = (position, target, radius) => {
        // Narrow panes and large assemblies can require a pose beyond the normal zoom range.
        const distance = position.distanceTo(target);
        controls.maxDistance = Math.max(controls.maxDistance, distance);
        const far = Math.max(camera.far, distance + 2 * radius);
        if (far !== camera.far) {
            camera.far = far;
            camera.updateProjectionMatrix();
        }
        camera.position.copy(position);
        controls.target.copy(target);
        controls.update();
        followed = null;
    };
    const resetCamera = () => {
        const box = modelBox();
        const {position, target} = frameModel(box, camera.aspect, camera.fov);
        applyFrame(position, target, Math.max(0.05, box.getBoundingSphere(new Sphere()).radius));
    };

    /** Home, Top, Front or Side: the whole model, seen from that side. */
    const viewFrom = name => {
        const box = modelBox();
        const sphere = box.isEmpty() ? new Sphere(new Vector3(), 0.1) : box.getBoundingSphere(new Sphere());
        const direction = Object.hasOwn(VIEW_DIRECTIONS, name) ? VIEW_DIRECTIONS[name] : VIEW_DIRECTIONS.home;
        const {position} = framePosition({centre: sphere.center.toArray(), radius: sphere.radius,
            direction, fovDeg: camera.fov, aspect: camera.aspect});
        applyFrame(new Vector3(...position), sphere.center, sphere.radius);
    };
    /** Fit: the whole model in view, from where the camera looks now. */
    const fit = () => {
        const box = modelBox();
        if (box.isEmpty()) return;
        const sphere = box.getBoundingSphere(new Sphere());
        const direction = camera.position.clone().sub(controls.target).toArray();
        const {position} = framePosition({centre: sphere.center.toArray(), radius: sphere.radius,
            direction, fovDeg: camera.fov, aspect: camera.aspect});
        applyFrame(new Vector3(...position), sphere.center, sphere.radius);
    };

    const onLost = event => {
        event.preventDefault();
        if (onContextLost) onContextLost();
    };
    canvas.addEventListener('webglcontextlost', onLost);

    let needsInitialFit = !(container.clientWidth > 0 && container.clientHeight > 0);
    const resize = ({defer = true} = {}) => {
        const width = Math.max(1, container.clientWidth || 0);
        const height = Math.max(1, container.clientHeight || Math.round(width * 0.6));
        const ratio = Math.min(2, window.devicePixelRatio || 1);
        const size = renderer.getSize(new Vector2());
        const bufferChange = renderer.getPixelRatio() !== ratio || size.x !== width || size.y !== height;
        const initialFit = needsInitialFit && container.clientWidth > 0 && container.clientHeight > 0;
        const aspect = needsInitialFit && !initialFit ? 1 : width / height;
        if (!bufferChange && camera.aspect === aspect && !initialFit) return false;
        dirty = true;
        // A backing-buffer change clears the visible frame. Wait for the next drawable frame.
        if (bufferChange && defer && gpuFrames.busy()) return null;
        if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio);
        if (size.x !== width || size.y !== height) renderer.setSize(width, height, false);
        if (camera.aspect !== aspect) {
            camera.aspect = aspect;
            camera.updateProjectionMatrix();
        }
        if (initialFit) {
            needsInitialFit = false;
            resetCamera();
        }
        return true;
    };

    // Follow the chassis translation: moving arms must not move the camera.
    // Explicit API part following still tracks the requested part.
    const followFrame = built.bodyGroups.get(cameraFollowBody(mechanism));
    let followed = null;
    /** A part the camera follows instead of the model's centre (the Robot Lab API's camera({follow})), or null. */
    let followPartId = null;
    // ---- seeing the model (mech/insight.js data, view/insight-layer.js) -------------
    const insight = createInsightLayer({container, scene: built.scene});
    const pulse = createPulse();
    const bodyStart = new Map(mechanism.bodies.map(b => [b.id, new Vector3(...b.position)]));
    // The followed centre: the moving bodies' centre of mass (sim-scene3d.js movingMassCentre), not the meshes' box.
    const massCentre = () => movingMassCentre(built, mechanism);
    /** An anchor on a body: a world point at t = 0, carried along by the body's pose now. */
    const onBody = (bodyId, world) => {
        const group = built.bodyGroups.get(bodyId);
        if (!group || !world) return () => null;
        // Bodies start at their origin with no rotation, so the local point is an offset.
        const local = new Vector3(...world).sub(bodyStart.get(bodyId));
        return () => group.localToWorld(local.clone());
    };
    const partCentre = id => {
        const mesh = built.partMeshes.get(id);
        if (!mesh) return () => null;
        if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
        if (mesh.geometry.boundingBox.isEmpty()) return () => null;
        const local = mesh.geometry.boundingBox.getCenter(new Vector3());
        return () => mesh.localToWorld(local.clone());
    };
    const allMeshes = () => [...built.partMeshes.values(), ...built.hubMeshes.values()];
    let tints = null;
    const paintTints = () => {
        const on = tints && insight.shown.motion;
        for (const mesh of allMeshes()) {
            const tint = on ? tints.get(mesh.parent && mesh.parent.name) : null;
            for (const m of [].concat(mesh.material)) tintMaterial(m, tint || null);
        }
    };
    // Sensor rays (Show sensor rays): each sensor's probe (PartMeta probe: origin and direction in the
    // part's LDraw frame, LDU) as a line from the sensor, with a dot at its end. A part's mesh holds its
    // geometry in metres in the world's axes (part-geometry.js: x, -y, -z), so the probe is taken there
    // first. A distance sensor's line is as long as what it measures; the others are short.
    let sensorItems = [];
    let lastRays = [];
    let sensorsShown = false;
    const rayMaterial = new LineBasicMaterial({color: 0xdc2626, depthTest: false, transparent: true, opacity: 0.9});
    const rays = new LineSegments(new BufferGeometry(), rayMaterial);
    rays.renderOrder = 10;
    rays.frustumCulled = false;
    rays.visible = false;
    built.scene.add(rays);
    const tipGeometry = new SphereGeometry(1, 12, 8);
    const tipMaterial = new MeshBasicMaterial({color: 0xdc2626, depthTest: false, transparent: true, opacity: 0.9});
    let rayPositions = null;
    const rayFrom = new Vector3();
    const rayTo = new Vector3();
    const updateSensors = () => {
        if (!rays.visible) return;
        sensorItems.forEach(({mesh, origin, direction, lengthOf, tip}, i) => {
            const len = Math.max(1, lengthOf()) * LDU_M;
            mesh.updateWorldMatrix(true, false);
            rayFrom.copy(origin).applyMatrix4(mesh.matrixWorld);
            rayTo.copy(origin).addScaledVector(direction, len).applyMatrix4(mesh.matrixWorld);
            rayPositions.setXYZ(i * 2, rayFrom.x, rayFrom.y, rayFrom.z);
            rayPositions.setXYZ(i * 2 + 1, rayTo.x, rayTo.y, rayTo.z);
            lastRays[i] = {from: rayFrom.toArray(), to: rayTo.toArray()};
            tip.position.copy(rayTo);
        });
        rayPositions.needsUpdate = true;
    };
    /**
     * The sensors whose rays can be shown: items {id (the part in the model), origin, direction (part frame),
     * lengthOf: () => LDU}; `shown` turns the overlay on or off.
     */
    const setSensors = (items, shown) => {
        for (const {tip} of sensorItems) built.scene.remove(tip);
        lastRays = [];
        sensorItems = [];
        for (const item of items) {
            const mesh = built.partMeshes.get(item.id);
            if (!mesh) continue;
            const tip = new Mesh(tipGeometry, tipMaterial);
            tip.renderOrder = 10;
            tip.scale.setScalar(3 * LDU_M); // a dot 6 LDU across
            tip.visible = Boolean(shown);
            built.scene.add(tip);
            sensorItems.push({mesh, tip, lengthOf: item.lengthOf, origin: new Vector3(...lduToWorld(item.origin)),
                direction: new Vector3(...dirToWorld(item.direction)).normalize()});
        }
        if (rayPositions?.count !== sensorItems.length * 2) {
            // Dispose while Three still knows which GPU buffer this geometry owns.
            rays.geometry.dispose();
            rayPositions = new Float32BufferAttribute(new Float32Array(sensorItems.length * 6), 3).setUsage(DynamicDrawUsage);
            rays.geometry.setAttribute('position', rayPositions);
        }
        sensorsShown = Boolean(shown);
        dirty = true;
    };

    /** Port badges: items {id, port, label} (motors and sensors). */
    const cableAnchors = createCableAnchors({read, partOf: id => model.parts.find(p => p.id === id), meshOf: id => built.partMeshes.get(id)});
    const setPorts = items => {
        insight.setPorts(items.map(item => ({...item, anchor: partCentre(item.id), ...cableAnchors(item)})));
        dirty = true;
    };
    /** Hinge axes, gear pairs and body tints from insightOf(runModel, mechanism, …). */
    const setMotion = ({joints = [], gears = [], tints: bodyTintMap = null} = {}) => {
        insight.setMotion({
            axes: joints.filter(j => j.type === 'hinge').map(j => ({motor: j.motor, from: onBody(j.body1, j.from), to: onBody(j.body1, j.to)})),
            balls: joints.filter(j => j.type === 'ball').map(j => ({at: onBody(j.body1, j.point)})),
            gears: gears.map(g => ({text: g.text, from: onBody(g.bodies[0], g.from), to: onBody(g.bodies[1], g.to)}))
        });
        tints = bodyTintMap;
        paintTints();
        dirty = true;
    };
    const setOverlay = shown => {
        insight.setVisible(shown);
        paintTints();
        dirty = true;
    };
    /** Pulse these parts for `ms` (a motor's drive hub too). */
    const highlight = (ids, ms = 3000) => {
        const want = new Set(ids);
        const meshes = allMeshes().filter(m => want.has(m.name.replace(/#hub$/, '')));
        pulse.start(meshes, ms, performance.now());
        dirty = true;
        return meshes.length;
    };

    const measurementRay = new Raycaster();
    const measurementPicker = createMeasurementPicker({canvas, highlight, pick: (x, y) => {
        const rect = canvas.getBoundingClientRect();
        if (!(rect.width > 0 && rect.height > 0)) return null;
        camera.updateMatrixWorld();
        built.scene.updateMatrixWorld(true);
        measurementRay.setFromCamera(new Vector2((x - rect.left) / rect.width * 2 - 1, 1 - (y - rect.top) / rect.height * 2), camera);
        // Per-part proxies preserve authored identity in both ordinary and instanced scenes.
        const hit = measurementRay.intersectObjects(allMeshes(), false)[0];
        return hit ? hit.object.name.replace(/#hub$/, '') : null;
    }});

    // The pane requests a frame on every animation tick. Only submit WebGL work
    // when the scene changes, including while waiting for a worker snapshot.
    let dirty = true;
    const sampleDrawing = snapshot => {
        if (sampleDrawingSnapshot({built, pens, snapshot})) dirty = true;
    };
    let drawnBodies = null;
    let drawnTime;
    // Three.js keeps the camera matrix in double precision.
    const drawnCamera = new Float64Array(16);
    const renderSize = new Vector2();
    const changed = snapshot => {
        const bodies = snapshot?.bodies;
        if (bodies && (!drawnBodies || drawnBodies.length !== bodies.length || bodies.some((v, i) => v !== drawnBodies[i]))) {
            return true;
        }
        // Distance readings can change on a step without changing the visible poses.
        if (rays.visible && snapshot?.t !== drawnTime) return true;
        camera.updateMatrixWorld();
        return pulse.count > 0 || camera.matrixWorld.elements.some((v, i) => v !== drawnCamera[i]);
    };
    controls.addEventListener('change', () => { dirty = true; });

    /**
     * Draw the scene at this snapshot.
     * @param {object} [snapshot] the physics snapshot
     * @param {{force?: boolean, sampleInk?: boolean, replaying?: boolean}} [options] display-only poses can omit live overlays and ink
     */
    const gpuFrames = createGpuFrameQueue(renderer.getContext());
    const render = (snapshot, {force = false, sampleInk = true, replaying = false} = {}) => {
        if (resize({defer: !force}) === null) {
            drawingPreview?.update();
            return;
        }
        const size = renderer.getSize(renderSize);
        const showLiveSensors = !replaying && sensorsShown && sensorItems.length > 0;
        if (rays.visible !== showLiveSensors) dirty = true;
        if (!force && !dirty && !changed(snapshot)) {
            measurementOverlay.update(measurementRows ? measurementRows() : [], camera, size.x, size.y);
            return;
        }
        if (!force && gpuFrames.busy()) {
            drawingPreview?.update();
            return;
        }
        if (snapshot) applySnapshot(built, snapshot);
        if (snapshot && chainMotion) chainMotion.update();
        if (snapshot && simBelts) simBelts.update();
        if (snapshot && pens) pens.update({sampleInk});
        if (drawingPreview) drawingPreview.update();
        if (snapshot && simRopes) simRopes.update();
        if (snapshot && simHoses) simHoses.update();
        const trackedPart = followPartId && partCentre(followPartId)();
        const centre = trackedPart || followFrame?.position.clone() || massCentre() || modelBox().getCenter(new Vector3());
        if (followed && centre && (followed.x !== centre.x || followed.z !== centre.z ||
            (trackedPart && followed.y !== centre.y))) {
            const delta = new Vector3(centre.x - followed.x, trackedPart ? centre.y - followed.y : 0, centre.z - followed.z);
            camera.position.add(delta);
            controls.target.add(delta);
            controls.update();
        }
        followed = centre;
        rays.visible = showLiveSensors;
        updateSensors();
        pulse.tick(performance.now());
        // Overlay anchors update their own parent chain. Three updates the full
        // scene once during render, including guides whose transforms just changed.
        camera.updateMatrixWorld();
        insight.update(camera, size.x, size.y);
        measurementOverlay.update(measurementRows ? measurementRows() : [], camera, size.x, size.y);
        renderer.render(built.scene, camera);
        gpuFrames.submitted();
        if (snapshot?.bodies) {
            if (drawnBodies?.length !== snapshot.bodies.length) drawnBodies = new Float64Array(snapshot.bodies.length);
            drawnBodies.set(snapshot.bodies);
        }
        drawnTime = snapshot?.t;
        drawnCamera.set(camera.matrixWorld.elements);
        dirty = false;
    };

    const dispose = () => {
        gpuFrames.dispose();
        insight.dispose();
        measurementOverlay.dispose();
        if (simBelts) simBelts.dispose();
        if (drawingPreview) drawingPreview.dispose();
        if (pens) pens.dispose();
        if (simRopes) simRopes.dispose();
        if (simHoses) simHoses.dispose();
        rays.geometry.dispose();
        rayMaterial.dispose();
        tipGeometry.dispose();
        tipMaterial.dispose();
        if (grid) {
            for (const g of [grid, ...grid.children]) {
                g.geometry.dispose();
                g.material.dispose();
            }
        }
        canvas.removeEventListener('webglcontextlost', onLost);
        canvas.removeEventListener('keydown', onKey);
        canvas.removeEventListener('pointerdown', focusCanvas);
        canvas.removeEventListener('wheel', onWheel, true);
        for (const type of safariPinch) canvas.removeEventListener(type, onPinch);
        window.removeEventListener('brickwright-camera-input', onNativeCameraInput);
        window.removeEventListener(CAMERA_PREFERENCES_EVENT, updateGestures);
        measurementPicker.dispose();
        controls.dispose();
        built.dispose();
        renderer.renderLists.dispose();
        canvas.remove();
    };

    resize();
    resetCamera();
    const recentre = () => {
        followed = null;
        dirty = true;
        resetCamera();
    };
    /** Strokes in the drawing surface's coordinate frame, in metres. */
    const penStrokes = () => (pens ? pens.strokes() : []);
    const floorPenStrokes = () => pens?.floor?.strokes() ?? [];
    /** The pens' tips' heights above their drawing surface (m), [] without a pen. */
    const penHeights = () => (pens ? pens.heights() : []);
    return {canvas, render, sampleDrawing, resize, resetCamera: recentre, dispose, setPorts, setMotion, setOverlay, setSensors, highlight, penStrokes, floorPenStrokes, penHeights,
        /** How many pneumatic hoses are drawn (view/hose-layer.js), for the browser gate. */
        hoseCount: () => (simHoses ? simHoses.count : 0),
        /** The sensor rays as last drawn, {from, to} in world space (metres), for the browser gate. */
        setMeasurements: read => { measurementRows = read; dirty = true; },
        setMeasurementPick: handler => measurementPicker.set(handler),
        /** Read-only projection for scene-selection and accessibility controls. */
        partScreenPoint: id => {
            const mesh = built.partMeshes.get(id);
            if (!mesh) return null;
            const rect = canvas.getBoundingClientRect();
            if (!(rect.width > 0 && rect.height > 0)) return null;
            built.scene.updateMatrixWorld(true);
            camera.updateMatrixWorld();
            const bounds = new Box3().setFromObject(mesh);
            if (bounds.isEmpty()) return null;
            const point = bounds.getCenter(new Vector3()).project(camera);
            if (![point.x, point.y, point.z].every(Number.isFinite) || point.z < -1 || point.z > 1) return null;
            return {x: rect.left + (point.x + 1) * rect.width / 2, y: rect.top + (1 - point.y) * rect.height / 2, z: point.z};
        },
        sensorRays: () => (rays.visible ? lastRays.filter(Boolean).map(r => ({...r})) : []),
        /** The pane's view buttons: 'home', 'top', 'front' or 'side'; and Fit. */
        view: name => { viewFrom(name); dirty = true; },
        fit: () => { fit(); dirty = true; },
        /** Follow a part (its id in the model) instead of the whole model's centre; null: the model again. */
        followPart: id => {
            followPartId = id && built.partMeshes.has(id) ? id : null;
            followed = null;
            dirty = true;
            return followPartId;
        },
        /** A camera key (camera-nav.js), as if pressed on the focused view; true when the camera moved. */
        nudge: event => { const moved = applyCameraAction(camera, controls, cameraKeyAction(event)); dirty = dirty || moved; return moved; },
        /** The camera now (for the browser gate to read what a gesture did): position, target, distance (metres). */
        get camera () {
            return {position: camera.position.toArray(), target: controls.target.toArray(), distance: camera.position.distanceTo(controls.target)};
        },
        /** World bounds and their projected corners, for camera-framing diagnostics. */
        framingStats: () => {
            const box = modelBox();
            camera.updateMatrixWorld();
            const corners = [box.min.x, box.max.x].flatMap(x => [box.min.y, box.max.y].flatMap(y =>
                [box.min.z, box.max.z].map(z => new Vector3(x, y, z).project(camera).toArray())));
            return {min: box.min.toArray(), max: box.max.toArray(), corners};
        },
        /** What the last frame cost: three's draw calls and triangles, GPU objects, and the instancing (scale gate). */
        // `frames`: frames drawn so far (three counts each render), so a gate can see whether an idle view is redrawn.
        renderStats: () => ({calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, lines: renderer.info.render.lines,
            frames: renderer.info.render.frame,
            geometries: renderer.info.memory.geometries, programs: renderer.info.programs?.length ?? null,
            parts: model.parts.length, instanced: built.instanced ? built.instanced.stats() : null}),
        /** What the overlay shows now, plus the parts pulsing (for the browser gate). */
        overlayStats: () => ({...insight.stats(), pulsing: pulse.count,
            tinted: allMeshes().filter(m => [].concat(m.material).some(x => x.userData.baseColor && !x.color.equals(x.userData.baseColor))).length})};
};
