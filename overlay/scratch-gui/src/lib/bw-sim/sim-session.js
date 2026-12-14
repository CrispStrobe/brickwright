// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors
//
// One Sim Lab run: LDraw text → PlacedModel (model/ldraw-model.js) →
// CompiledMechanism (mech/compile.js) → physics core (physics/jolt-core.js) →
// the model's hub, as a VirtualHub of its family (hubs/, through the port
// boundary in hub-bridge.js). The Sim Lab pane owns one session
// at a time; everything here is DOM-free so the same sequence runs headless
// in tests.
//
// What the user sees as a list is collected, never thrown away (the repo's
// "refusals are listed" rule): model refusals (an unknown part, loose
// geometry, a mirrored part) and compiler diagnostics (a motor without a
// port, an unsupported gear) both end up in `issues`.
//
// Where the physics runs (ROADMAP §4.9, docs/SIM-LAB-PLAN.md "§4.9 The physics
// worker"): given a PhysicsClient for physics/physics-worker.js, in that Web
// Worker — the hubs and their controllers stay here, and each tick's
// steps come back as frames the hubs replay (sim-worker-protocol.js);
// otherwise (node, no Worker, the worker could not load Jolt) on the main
// thread, as before. Both give the same numbers; `worker` says which one runs.
//
// A scene with a NON-REWINDABLE hub (exportState().nonRewindable: an emulated
// firmware, hubs/spike/spike-firmware-hub.js) never goes to the worker — a
// batch there may be redone from a Jolt checkpoint, and an emulator cannot be
// rewound (docs/ROBOT-LAB-SPIKE-EMULATION.md §2.3, owner answer Q1/D3). It
// runs on this thread through the lockstep runner (routes/renode-lockstep/
// runner.js), one physics step per exchange; `lockstep` says so, and
// `realTimeFactor` how fast the emulator lets simulated time go.

import {observationSelection, collectFixedObservations, createPrecisionAnalysis} from './measurements/precision.js';
import {startupDiagnosticSelection} from './measurements/startup-diagnostic.js';
import {admitStartupDiagnostic} from './measurements/startup-diagnostic-consumer.js';
import {autoPorts} from './hubs/auto-ports.js';
import {parseModel} from './model/ldraw-model.js';
import {compile} from './mech/compile.js';
import {mechanismIssues} from './mech/insight.js';
import {loadJolt, createPhysicsCore} from './physics/jolt-core.js';
import {SimHubBridge, HubReplay, STEP_MS, disposeHubs} from './hub-bridge.js';
import {MirrorCore} from './sim-worker-protocol.js';
import {hubRegistry, LAB_DIRECT_ID} from './hubs/index.js';
import {upgradePartMeta, partHubProfile, partDrivenJoints} from './contracts.js';
import {createMat} from './world/mats.js';
import {placeOnStart, driveAnchor} from './world/place.js';
import {LockstepRunner, isNonRewindable, L3_HUB_NEEDS_LOCKSTEP} from './routes/renode-lockstep/runner.js';

/**
 * The part catalog from part-meta/parts.json's parsed content. The caller
 * imports the JSON (webpack bundles it into the Sim Lab chunk; tests read the
 * file), so this module stays loadable by node --test without JSON modules.
 * Every entry comes out as PartMeta v2: a v1 file (a user's catalog, an old
 * fixture) is upgraded entry by entry (contracts.js upgradePartMeta).
 */
export const catalogFrom = partsJson => new Map(partsJson.parts.map(p => [p.part, upgradePartMeta(p)]));

export {MODELS} from './model/library-models.js';
export const MODELS_BASE = 'static/sim-lab/models/';
export const PROGRAMS_BASE = 'static/sim-lab/programs/';

/**
 * Parse and compile LDraw text. Never throws for bad user input: problems
 * come back in `issues`, and `mechanism` is null when nothing can run.
 * @returns {{model: object, mechanism: object|null, issues: {severity: string, code: string, message: string, line?: number}[]}}
 */
/**
 * @param {string} text LDraw
 * @param {Map} catalog
 * @param {{mat?: string, autoPorts?: boolean}} [options] autoPorts (default: a file from elsewhere, one without our
 *        `0 Author: Brickwright`): unplugged motors and sensors go into free ports (hubs/auto-ports.js), in the model
 *        itself, so Build shows them and a port the builder takes out later stays out; mat: a mat id (bw-sim/world/mats.js): the floor shows it, the colour
 *        sensor reads it, a mat with a start pose gets the model placed on that pose, and a mat's
 *        obstacles (a wall) become static bodies the robot and the distance sensor meet
 * @returns {{model, runModel, mechanism, issues}} `model` is the model as authored (what Build edits
 *          and the project saves); `runModel` is where it stands on the mat (what is simulated and drawn)
 */
/** A file we wrote ourselves (serializeModel's header): its ports are as the builder left them, unplugged ones too. */
const OWN_FILE = /^0 Author: (?:Brickwright|CrispStrobe)\s*$/m;

export const prepareModel = (text, catalog, {mat = null, autoPorts: plugIn = !OWN_FILE.test(text), breakLoops = true, freeHingeFrictionNm} = {}) => {
    const {model: parsedModel, refusals} = parseModel(text, {catalog});
    // One issue per unknown file, however often it is placed: a real model's cables and hoses are thousands of
    // segment lines (6,424 on one set), and the Lab lists every issue.
    const unknownOf = new Map();
    const issues = [];
    for (const r of refusals) {
        const file = r.code === 'unknown-part' ? /'(.+)'/.exec(r.message)?.[1] : null;
        if (file && unknownOf.has(file)) {
            const first = unknownOf.get(file);
            first.count += 1;
            if (first.lines.length < 20) first.lines.push(r.line);
            continue;
        }
        const issue = {severity: 'warning', ...r};
        if (file) {
            Object.assign(issue, {count: 1, lines: [r.line]});
            unknownOf.set(file, issue);
        }
        issues.push(issue);
    }
    for (const issue of unknownOf.values()) {
        if (issue.count > 1) issue.message = `${issue.message} (and ${issue.count - 1} more)`;
    }
    if (refusals.some(r => r.code === 'bad-motor-direction' || r.code === 'bad-rotor-model' || r.code === 'bad-internal-edge-pair' || r.code === 'bad-solver-preset')) {
        // Keep the geometry available for inspection, but do not hand the editor
        // dangling collision-policy references. The named error still prevents
        // simulation; parseModel retains the original invalid declarations for
        // callers that validate, compile or save the raw parsed model.
        const displayModel = {...parsedModel};
        if (refusals.some(r => r.code === 'bad-internal-edge-pair')) delete displayModel.internalEdgeRemovalPairs;
        if (refusals.some(r => r.code === 'bad-solver-preset')) delete displayModel.solver;
        return {model: displayModel, runModel: displayModel, mechanism: null, issues};
    }
    if (parsedModel.parts.length === 0) {
        issues.push({severity: 'error', code: 'empty-model', message: 'The model has no parts the Sim Lab knows.', parts: []});
        return {model: parsedModel, runModel: parsedModel, mechanism: null, issues};
    }
    const matDef = mat ? createMat(mat) : null;
    const start = matDef ? matDef.startPose : null;
    // Motors and sensors the file left unplugged go into the hub's free ports (hubs/auto-ports.js).
    const {model: wired, plugged} = plugIn ? autoPorts(parsedModel, catalog, hubRegistry) : {model: parsedModel, plugged: []};
    const model = wired;
    if (plugged.length) {
        issues.push({severity: 'info', code: 'ports-plugged', parts: plugged.map(p => p.part),
            message: `Plugged in: ${plugged.map(p => `${p.part} → ${p.hub ? `${p.hub}.` : ''}${p.port}`).join(', ')}`});
    }
    for (const p of model.parts) if (p.rotorAngle !== undefined && partDrivenJoints(catalog instanceof Map ? catalog.get(p.part) : catalog[p.part]).length !== 1) {
        issues.push({severity: 'warning', code: 'bad-rotor', parts: [p.id], message: 'ROTOR needs a part with one driven internal joint.'});
    }
    const runModel = start ? placeOnStart(wired, start, driveAnchor(wired, catalog)) : wired;
    // A mat's obstacles (a wall) are static bodies of the scene, compiled with the model.
    // ...and its loads (a pallet: world/objects.js) dynamic bodies the model moves by contact.
    let mechanism;
    try {
        mechanism = compile(runModel, catalog, {version: 2, rescueLoose: plugIn, breakLoops, ...(freeHingeFrictionNm !== undefined ? {freeHingeFrictionNm} : {}), ...(matDef ? {mat, ...(matDef.obstacles.length ? {obstacles: matDef.obstacles} : {}),
        ...(matDef.loads.length ? {loads: matDef.loads} : {})} : {})});
    } catch (error) {
        if (!(error instanceof RangeError) || !error.message.startsWith('internalEdgeRemovalPairs')) throw error;
        issues.push({severity: 'error', code: 'bad-internal-edge-pair', message: error.message, parts: []});
        return {model, runModel, mechanism: null, issues};
    }

    // An explicitly declared payload is free to roll or be carried by contact.
    // Admit only wholly free payload islands: marking one structural member as
    // LOAD must never hide an accidentally detached assembly.
    const declaredLoads = new Set(model.parts.filter(p => p.load).map(p => p.id));
    const freeLoads = new Set();
    for (const b of mechanism.bodies) {
        if (!b.parts?.length || !b.parts.every(id => declaredLoads.has(id))) continue;
        if (mechanism.joints.some(j => j.body1 === b.id || j.body2 === b.id)) continue;
        if (mechanism.hubs.some(h => h.body === b.id)) continue;
        b.role = 'load';
        b.parts.forEach(id => freeLoads.add(id));
    }
    for (const id of declaredLoads) if (!freeLoads.has(id)) issues.push({severity: 'warning', code: 'bad-load', parts: [id],
        message: `Payload ${id} must be a free island containing only declared loads.`});
    issues.push(...mechanismIssues(mechanism).filter(i => !(i.code === 'loose-part' && i.parts?.length && i.parts.every(id => freeLoads.has(id)))));
    return {model, runModel, mechanism, issues};
};

/**
 * The model's hubs as the bridge and the worker take them: [{id, profile, body}] — the
 * hub part's id, its family's profile id (PartMeta v2 `hubProfile`; a v1 hub part: its
 * `hub.profile`, else SPIKE Prime) and the body that carries it (its pose is the IMU).
 * The scene still runs ONE: the hub on the first body that has one (CompiledMechanism
 * v2's hubs[0]). The data carries every hub and each binding's {hub, port}, and the
 * bridge binds several hubs by those (hub-bridge.js hubBindings); running a model's
 * second hub is the multi-hub slice's (R16: a hub picker, a route per hub).
 */
export const hubsOf = (model, mechanism, catalog, {all = false} = {}) => {
    // Every hub (CompiledMechanism v2 hubs[], in body order) when the caller runs several.
    if (all && Array.isArray(mechanism.hubs) && mechanism.hubs.length) {
        return mechanism.hubs.map(h => ({id: h.id, profile: h.profile, body: h.body}));
    }
    // The first hub of CompiledMechanism v2 (the body that carries its housing: a hub with built-in
    // motors, the BOOST Move Hub, is a part of its output bodies too).
    if (Array.isArray(mechanism.hubs) && mechanism.hubs.length) {
        const h = mechanism.hubs[0];
        return [{id: h.id, profile: h.profile, body: h.body}];
    }
    const hubParts = new Map(model.parts.filter(p => partHubProfile(catalog.get(p.part))).map(p => [p.id, partHubProfile(catalog.get(p.part))]));
    const body = mechanism.bodies.find(b => b.parts.some(id => hubParts.has(id)));
    if (!body) return [];
    const id = body.parts.find(partId => hubParts.has(partId));
    return [{id, profile: hubParts.get(id), body: body.id}];
};

/**
 * The hubs a scene runs: the model's (hubsOf), or — for a model with motors or sensors and
 * no hub part — the Robot Lab's own `lab-direct` hub (hubs/lab-direct), which owns them all so
 * blocks, `lab` words and Python/JS can turn them directly through the same port boundary.
 * Its pose is not an IMU (nothing reads it): it rides on the first moving body.
 */
export const sceneHubDefs = (model, mechanism, catalog, {all = false, registry = hubRegistry} = {}) => {
    const defs = hubsOf(model, mechanism, catalog, {all});
    if (defs.length || !registry.has('lab-direct')) return defs;
    const wired = mechanism.joints.some(j => j.motor) || (mechanism.sensors || []).length > 0;
    if (!wired) return [];
    const body = (mechanism.bodies.find(b => b.motion === 'dynamic') || mechanism.bodies[0]).id;
    return [{id: LAB_DIRECT_ID, profile: 'lab-direct', body}];
};

/** The body that carries the (first) hub, or null. */
export const hubBodyOf = (model, mechanism, catalog) => hubsOf(model, mechanism, catalog)[0]?.body ?? null;

/**
 * The scene's hubs as VirtualHubs: `createHub(def)` may supply one (an emulated
 * firmware's, say; it returns null to take the family's default), and the default
 * adapters wrap `hubState` — which only one hub of a scene can do.
 */
const makeHubs = ({defs, registry, hubState, createHub}) => {
    const hubs = [];
    let shared = false;
    try {
        for (const [index, h] of defs.entries()) {
            // The Robot Lab's own hub wraps no hub state and is no firmware's to emulate.
            let hub = h.profile === 'lab-direct' ? registry.create(h.profile, {id: h.id}) : createHub?.({...h, index});
            if (!hub) {
                if (shared) throw new Error(`hub '${h.id}': two hubs of a scene cannot share one hub state`);
                shared = true;
                hub = registry.create(h.profile, {id: h.id, hubState});
            }
            hubs.push({...h, hub});
        }
    } catch (error) {
        const cleanup = disposeHubs(hubs);
        if (cleanup.length) throw new AggregateError([error, ...cleanup], error?.message ?? 'Scene hub setup failed.');
        throw error;
    }
    return hubs;
};

/**
 * At most this much simulated time per worker batch. When the worker cannot keep up
 * with real time, the rest is dropped (stats.droppedMs) — as the pane's frame clamp
 * (MAX_FRAME_MS) drops it on the main thread — instead of piling up as lag.
 */
export const MAX_BATCH_STEPS = 20;

/** The index of the first body whose pose (7 numbers each, as posesOf and snapshot() give) is not finite, or -1. */
const nonFiniteBody = bodies => {
    for (let i = 0; i < bodies.length; i++) if (!Number.isFinite(bodies[i])) return Math.floor(i / 7);
    return -1;
};

const validWorkerSnapshot = (reply, bodies, joints) => Number.isFinite(reply?.t) &&
    reply.bodies?.length === bodies * 7 && reply.joints?.length === joints * 2 &&
    Array.prototype.every.call(reply.joints, Number.isFinite);

/**
 * Why a run stops when the solver diverges: a NaN or infinite pose never heals, and stepping
 * it on only makes the worker slow and every reader of the poses (the view, the API) fail.
 */
const divergence = (bodyId, ms) => new Error(`the solver diverged: body ${bodyId} has no finite pose at ${(ms / 1000).toFixed(2)} s`);

export class SimSession {
    /**
     * @param {object} options
     * @param {object} options.hubState the hub's state (SPIKE: a VirtualSpikeHubState, shared with the arena
     *        and the program routes), wrapped by its family's VirtualHub adapter
     * @param {object} [options.registry] the hub registry (default: the built-in families)
     * @param {object} options.model a PlacedModel
     * @param {object} options.mechanism its CompiledMechanism
     * @param {Map} options.catalog part catalog (catalogFrom(parts.json))
     * @param {object} [options.J] the Jolt namespace (loadJolt()): the physics runs on this thread
     * @param {object} [options.worker] a PhysicsClient whose worker has loaded this mechanism
     *        (simLoad), with `loaded` its reply: the physics runs in the worker
     * @param {Function} [options.createHub] ({id, profile, body, index}) => a VirtualHub for that hub,
     *        or null for its family's default adapter on `hubState`. Given, the session runs EVERY
     *        hub of the model (CompiledMechanism v2 hubs[]); absent, the first only (as before R13)
     * @param {object[]} [options.hubs] the hubs, already made (fromText makes them to decide on the worker)
     */
    constructor ({hubState, model, runModel = model, mechanism, catalog, mat = null, J = null, worker = null, loaded = null,
        registry = hubRegistry, createHub = null, hubs: made = null}) {
        this.model = model;
        /** The model where it stands on the mat — what the physics runs and the view draws. */
        this.runModel = runModel;
        this.mat = mat;
        this.mechanism = mechanism;
        /** The part catalogue the model was compiled with (the Robot Lab API reads part kinds from it). */
        this.catalog = catalog;
        this.hubState = hubState;
        /** [{id, profile, body, hub}]: the model's hubs, each a VirtualHub (hubs/hub-profile.js). */
        this.hubs = made || makeHubs({defs: sceneHubDefs(model, mechanism, catalog, {all: Boolean(createHub), registry}), registry, hubState, createHub});
        /** A hub of the scene cannot be rewound: in-thread, one step per lockstep exchange. */
        this.lockstep = this.hubs.some(({hub}) => isNonRewindable(hub));
        if (worker && this.lockstep) {
            throw new Error(`${L3_HUB_NEEDS_LOCKSTEP}: a scene with an emulated hub runs its physics on the main thread, not in the worker`);
        }
        const hubs = this.hubs.map(({hub, body}) => ({hub, body}));
        this.time = 0;
        this._viewSnapshot = null;
        this.listeners = new Set();
        this._observationRevision = 0;
        this._measurementObservation = null;
        this._precisionAnalysis = createPrecisionAnalysis(null);
        /** Why a worker was offered but the physics runs here (fromText), or null. */
        this.workerError = null;
        this.worker = Boolean(worker);
        if (worker) {
            this.client = worker;
            this.scene = loaded.scene;
            this.core = new MirrorCore(mechanism, loaded);
            this.bridge = hubs.length ? new HubReplay({hubs, mechanism, readings: loaded.readings || {}}) : null;
            this._steps = 0;
            this._ticks = [];
            this._pendingMs = 0;
            this._inFlight = null;
            this._idle = [];
            /** Round trips, work in the worker, redone batches, replay divergences (always 0), dropped time. */
            this.stats = {batches: 0, steps: 0, redos: 0, diverged: 0, droppedMs: 0,
                roundTripMs: 0, maxRoundTripMs: 0, workerMs: 0, mainMs: 0};
            this.failed = null;
        } else {
            this.core = createPhysicsCore(J, mechanism, {stepHz: 1000 / STEP_MS});
            try {
                // Without a hub there is nothing to drive, but the model still falls and settles.
                this.bridge = hubs.length ? new SimHubBridge({hubs, core: this.core, mechanism}) : null;
                this.failed = null;
                if (this.lockstep) {
                    this.runner = new LockstepRunner({bridge: this.bridge, hubs: this.hubs.map(({hub}) => hub),
                        onAdvance: runner => { this.time = runner.stats.simulatedMs; this._advanced(); },
                        onFail: error => {
                            this.failed = error;
                            this._viewSnapshot = null;
                        }});
                    this.stats = this.runner.stats;
                }
            } catch (error) {
                try { this.core.destroy(); }
                catch (cleanupError) {
                    throw new AggregateError([error, cleanupError], error?.message ?? 'In-thread physics setup failed.');
                }
                throw error;
            }
        }
    }

    /**
     * Builds a session from LDraw text; resolves to {session, issues} or {session: null, issues}.
     * With `worker` (a PhysicsClient) the physics runs there; if the worker cannot load the
     * scene, it runs on this thread and `session.workerError` says why. `prepared` can reuse
     * the same model, catalog and mat from a pure prepareModel preflight.
     * `isCurrent` can retire a queued load without admitting its hubs or falling back.
     */
    static async fromText (text, {hubState, catalog, mat = null, autoPorts: importAutoPorts, worker = null,
        registry = hubRegistry, createHub = null, prepared, isCurrent = () => true}) {
        if (!isCurrent()) return {session: null, issues: [], model: null, runModel: null};
        const {model, runModel, mechanism, issues} = prepared || prepareModel(text, catalog, {mat, autoPorts: importAutoPorts});
        const unavailable = {session: null, issues, model, runModel};
        if (!mechanism || !isCurrent()) return unavailable;
        const defs = sceneHubDefs(model, mechanism, catalog, {all: Boolean(createHub), registry});
        const hubs = makeHubs({defs, registry, hubState, createHub});
        let workerError = null;
        let loaded = null;
        let transferred = false;
        const retireWorkerScene = async () => {
            if (!loaded) return;
            const {scene} = loaded;
            loaded = null;
            try { await worker.simDispose(scene); }
            catch (error) {
                if (!worker.failed) throw error;
            }
        };
        const admit = options => {
            const session = new SimSession({hubState, model, runModel, mechanism, catalog, mat, registry, hubs, ...options});
            transferred = true;
            if (!isCurrent()) {
                session.dispose();
                return unavailable;
            }
            session.workerError = workerError;
            return {session, issues, model, runModel};
        };
        try {
            if (!isCurrent()) return unavailable;
            if (worker && hubs.some(({hub}) => isNonRewindable(hub))) {
                // Refused, not failed: the worker stays usable for the next scene.
                workerError = `${L3_HUB_NEEDS_LOCKSTEP}: an emulated hub cannot be rewound, so this scene runs on the main thread`;
                worker = null;
            }
            if (worker) {
                try {
                    loaded = await worker.simLoad({mechanism, hubs: defs, stepMs: STEP_MS});
                    if (!isCurrent()) return unavailable;
                    if (!validWorkerSnapshot(loaded, mechanism.bodies.length, mechanism.joints.length) ||
                        nonFiniteBody(loaded.bodies) !== -1) {
                        throw new Error('The physics worker returned an invalid initial scene snapshot.');
                    }
                } catch (error) {
                    workerError = error?.message || String(error);
                    await retireWorkerScene();
                }
                // Failed hub installation may have touched the shared hub.
                // Roll it back instead of reusing a partially plugged adapter.
                if (loaded) return admit({worker, loaded});
            }
            if (!isCurrent()) return unavailable;
            const J = await loadJolt();
            if (!isCurrent()) return unavailable;
            return admit({J});
        } finally {
            if (!transferred) {
                try { await retireWorkerScene(); }
                finally { disposeHubs(hubs); }
            }
        }
    }

    /**
     * Advance by ms of simulated time (fixed 5 ms steps inside). On this thread the steps
     * run now; with the worker they are sent as one batch and reach the hub, `time` and
     * the poses when it comes back (idle() waits for that).
     */
    tick (ms) {
        if (this._disposed || this.failed) return;
        if (!Number.isFinite(ms) || ms < 0) throw new RangeError('Physics step must be a finite, non-negative duration.');
        if (this.worker) {
            this._pendingMs += ms;
            if (this.bridge) this._steps += this.bridge.due(ms);
            else this._ticks.push(ms);
            this._send();
            return;
        }
        if (this.runner) {
            this.runner.tick(ms);
            return;
        }
        if (this.bridge) this.bridge.tick(ms);
        else this.core.step(ms / 1000);
        const snap = this.core.snapshot();
        const bad = nonFiniteBody(snap.bodies);
        if (bad >= 0) {
            // The poses stay those of the last finite step (snapshot()); time stops there.
            this._fail(divergence(snap.bodyIds[bad], this.time + ms));
            return;
        }
        this._good = snap;
        this.time += ms;
        this._advanced();
    }

    /** Worker work still awaiting admission, including publication to the hub and observers. */
    get physicsPending () {
        return this.worker && !this._disposed && !this.failed &&
            Boolean(this._inFlight || this._due() || this._pendingMs > 0);
    }

    /** Resolves when pending ticks have reached the hub or the scene is disposed. */
    idle () {
        if (this.failed) return Promise.reject(this.failed);
        if (this.runner) return this.runner.idle();
        if (!this.physicsPending) return Promise.resolve();
        return new Promise((resolve, reject) => this._idle.push({resolve, reject}));
    }

    /** Calls fn() each time simulated time advances (after the hub has the new step). Returns an unsubscribe. */
    onAdvance (fn) {
        this.listeners.add(fn);
        return () => this.listeners.delete(fn);
    }

    /** Reset analytical state on an explicit selection change; no physical state is changed. */
    setMeasurementObservation ({joints = [], contacts = false, screws = false, mode = 'oscillation', thresholdDegrees = 0, bodies = []} = {}) {
        // bodies: optional per-step poses of requested dynamic bodies (observational; empty by default).
        const key = JSON.stringify({joints, contacts, screws, mode, thresholdDegrees, ...(bodies.length ? {bodies} : {})});
        if (key === this._measurementObservationKey) return;
        const selection = observationSelection({revision: ++this._observationRevision, joints, contacts, screws, mode, thresholdDegrees, ...(bodies.length ? {bodies} : {})}, this.mechanism);
        this._measurementCollector?.detach();
        this._measurementObservationKey = key;
        this._measurementObservation = selection;
        this._precisionAnalysis = createPrecisionAnalysis(selection);
        this._lastMeasurementObservations = null;
        this._measurementCollector = this.worker ? null : collectFixedObservations(this.core, this.mechanism, selection);
    }

    resetMeasurementPrecision () {
        if (!this._measurementObservation) return;
        this._measurementCollector?.detach();
        this._measurementObservation = {...this._measurementObservation, revision: ++this._observationRevision};
        this._lastMeasurementObservations = null;
        this._precisionAnalysis = createPrecisionAnalysis(this._measurementObservation);
        this._measurementCollector = this.worker ? null : collectFixedObservations(this.core, this.mechanism, this._measurementObservation);
    }

    /** Copied last accepted bounded packet, for observational consumers only. */
    get measurementObservations () { return this._lastMeasurementObservations ? JSON.parse(JSON.stringify(this._lastMeasurementObservations)) : null; }

    _acceptMeasurementObservations (packet) {
        if (!this._disposed && this._precisionAnalysis.accept(packet)) this._lastMeasurementObservations = packet;
    }

    get measurementPrecision () { return this._precisionAnalysis.snapshot(); }

    /** Optional worker startup diagnostic. Enable before the first tick; null disables observations only. */
    setStartupDiagnostic (value) {
        if (value == null) {
            this._startupDiagnosticSelection = null;
            this._lastStartupDiagnosticObservations = null;
            return null;
        }
        if (this._disposed || !this.worker || this.time !== 0 || this.core.time !== 0 || this._inFlight || this._due() || this._pendingMs > 0) {
            throw new Error('startup diagnostic requires an idle worker before its first tick');
        }
        const selection = startupDiagnosticSelection({...value, revision: (this._startupDiagnosticRevision || 0) + 1}, this.mechanism);
        this._startupDiagnosticRevision = selection.revision;
        this._startupDiagnosticSelection = selection;
        this._lastStartupDiagnosticObservations = null;
        return structuredClone(selection);
    }

    get startupDiagnosticRevision () { return this._startupDiagnosticSelection?.revision ?? null; }
    get startupDiagnosticObservations () { return this._lastStartupDiagnosticObservations ? structuredClone(this._lastStartupDiagnosticObservations) : null; }

    _acceptStartupDiagnostic (packet, batch, endSeconds) {
        if (this._disposed || !this._startupDiagnosticSelection || batch.startupDiagnostic !== this._startupDiagnosticSelection) return;
        const accepted = admitStartupDiagnostic(packet, batch.startupDiagnostic, batch.startupDiagnosticStartSeconds, endSeconds);
        this._lastStartupDiagnosticObservations = {schema: 'robot-lab.startup-accepted-batch.v1',
            revision: this._startupDiagnosticSelection.revision, acceptedBatch: (this._startupDiagnosticAcceptedCount || 0) + 1,
            coreStartSeconds: batch.startupDiagnosticStartSeconds, coreEndSeconds: endSeconds, ...accepted};
        this._startupDiagnosticAcceptedCount = this._lastStartupDiagnosticObservations.acceptedBatch;
    }

    _advanced () {
        if (this._disposed) return;
        this._viewSnapshot = null;
        const observations = this._measurementCollector?.take();
        if (observations) this._acceptMeasurementObservations(observations);
        for (const fn of [...this.listeners]) {
            if (this._disposed) break;
            if (this.listeners.has(fn)) fn(this);
        }
    }

    _due () {
        return this.bridge ? this._steps > 0 : this._ticks.length > 0;
    }

    _send () {
        if (this._inFlight || this._disposed || this.failed) return;
        try { this._sendPending(); }
        catch (error) { this._fail(error); }
    }

    _sendPending () {
        if (!this._due()) {
            // Ticks too short for a step still count as simulated time, as on this thread.
            if (this._pendingMs > 0 && !this._inFlight) { this.time += this._pendingMs; this._pendingMs = 0; this._advanced(); }
            this._settle();
            return;
        }
        let ms = this._pendingMs;
        const batch = {};
        if (this.bridge) {
            let steps = this._steps;
            if (steps > MAX_BATCH_STEPS) {
                this.stats.droppedMs += (steps - MAX_BATCH_STEPS) * STEP_MS;
                steps = MAX_BATCH_STEPS;
                ms = steps * STEP_MS;
            }
            this._steps = 0;
            const hubs = this._exportHubs();
            Object.assign(batch, {steps, hubs, key: this._hubsKey(hubs)});
        } else {
            batch.ticks = this._ticks;
            this._ticks = [];
        }
        this._pendingMs = 0;
        batch.ms = ms;
        batch.observation = this._measurementObservation;
        if (this._startupDiagnosticSelection) {
            batch.startupDiagnostic = this._startupDiagnosticSelection;
            batch.startupDiagnosticStartSeconds = this.core.time;
        }
        this._post(batch, false);
    }

    _post (batch, redo) {
        const sent = this._inFlight = {batch, at: now()};
        const fail = error => { if (this._inFlight === sent) this._fail(error); };
        try {
            const response = this.client.simBatch({scene: this.scene, steps: batch.steps, ticks: batch.ticks,
                hubs: batch.hubs, redo, observation: batch.observation,
                ...(batch.startupDiagnostic ? {startupDiagnostic: batch.startupDiagnostic} : {})});
            Promise.resolve(response).then(reply => {
                if (this._inFlight === sent) this._receive(sent, reply);
            }).catch(fail);
        } catch (error) {
            fail(error);
        }
    }

    _receive (sent, reply) {
        if (this._disposed) return;
        const start = now();
        const {batch} = sent;
        const stats = this.stats;
        const roundTrip = start - sent.at;
        stats.roundTripMs += roundTrip;
        stats.maxRoundTripMs = Math.max(stats.maxRoundTripMs, roundTrip);
        stats.workerMs += reply.workMs || 0;
        if (this.bridge) {
            // Something set a motor while the batch was in flight: in-thread, that command
            // would have reached the hub before these steps. Redo them from the worker's
            // checkpoint with the hubs as they are now.
            const hubs = this._exportHubs();
            const key = this._hubsKey(hubs);
            if (key !== batch.key) {
                stats.redos++;
                Object.assign(batch, {hubs, key});
                stats.mainMs += now() - start;
                this._post(batch, true);
                return;
            }
        }
        // A malformed or diverged batch reaches neither the hubs nor the mirror.
        if (!validWorkerSnapshot(reply, this.core.bodyIds.length, this.core.jointIds.length)) {
            throw new Error('The physics worker returned an invalid scene snapshot.');
        }
        const bad = nonFiniteBody(reply.bodies);
        if (bad >= 0) {
            stats.mainMs += now() - start;
            this._fail(divergence(this.core.bodyIds[bad], this.time + batch.ms));
            return;
        }
        if (this.bridge) stats.diverged += this.bridge.replay(reply.frames);
        // Replay may synchronously publish a hub callback which disposes this session.
        if (this._disposed || this._inFlight !== sent) return;
        this.core.update(reply);
        // Only the accepted replay may contribute; stale selection replies are refused.
        this._acceptMeasurementObservations(reply.observations);
        if (batch.startupDiagnostic) this._acceptStartupDiagnostic(reply.startupDiagnostic, batch, reply.t);
        stats.batches++;
        stats.steps += batch.steps || 0;
        this.time += batch.ms;
        stats.mainMs += now() - start;
        this._advanced();
        if (this._inFlight !== sent) return;
        this._inFlight = null;
        this._send();
    }

    /** Every hub's exportState(), by hub id (what a batch carries to the worker's mirrors). */
    _exportHubs () {
        const out = {};
        for (const {id, hub} of this.hubs) out[id] = hub.exportState();
        return out;
    }

    /** One comparable key for all hubs' states: equal keys, identical drives. */
    _hubsKey (states) {
        return this.hubs.map(({id, hub}) => hub.stateKey(states[id])).join('\n');
    }

    _settle () {
        if (this.physicsPending) return;
        const waiting = this._idle;
        this._idle = [];
        for (const w of waiting) w.resolve();
    }

    _fail (error) {
        if (this._disposed || this.failed) return;
        this.failed = error;
        this._viewSnapshot = null;
        this._inFlight = null;
        if (this.worker) {
            this._steps = 0;
            this._ticks = [];
            this._pendingMs = 0;
        }
        const waiting = this._idle || [];
        this._idle = [];
        for (const w of waiting) w.reject(error);
        if (typeof console !== 'undefined') console.error('Sim Lab physics worker:', error);
    }

    /** The poses now; after a divergence on this thread, those of the last finite step. */
    snapshot () { return this.failed && this._good ? this._good : this.core.snapshot(); }

    /** Read-only view data shared by drawing, display and replay. Each accepted advance replaces the cache. */
    viewSnapshot () {
        if (!this._viewSnapshot) this._viewSnapshot = this.snapshot();
        return this._viewSnapshot;
    }

    /** Lockstep scenes: simulated ms per wall ms lately (null before it is measured, or without lockstep). */
    get realTimeFactor () {
        return this.runner ? this.runner.realTimeFactor : null;
    }

    dispose () {
        if (this._disposed) return;
        this._disposed = true;
        this._viewSnapshot = null;
        const collector = this._measurementCollector;
        this._measurementCollector = null;
        this._measurementObservation = null;
        this._lastMeasurementObservations = null;
        this._startupDiagnosticSelection = null;
        this._lastStartupDiagnosticObservations = null;
        this.listeners.clear();

        const errors = [];
        const attempt = cleanup => {
            try { cleanup(); } catch (error) { errors.push(error); }
        };
        if (this.worker) {
            this._inFlight = null;
            this._steps = 0;
            this._ticks = [];
            this._pendingMs = 0;
            this._settle();
        }
        attempt(() => collector?.detach());
        attempt(() => this.runner?.dispose());
        attempt(() => this.bridge?.dispose());
        if (this.worker) attempt(() => Promise.resolve(this.client.simDispose(this.scene)).catch(() => {}));
        else attempt(() => this.core.destroy());
        if (errors.length) throw new AggregateError(errors, 'Robot Lab scene cleanup failed.');
    }
}

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
