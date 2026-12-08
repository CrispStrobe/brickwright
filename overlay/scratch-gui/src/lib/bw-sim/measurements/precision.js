// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors
// Read-only, bounded completed-step transport and accepted-batch analysis.
export const OBSERVATION_SAMPLE_LIMIT = 600;
export const OBSERVATION_BODY_LIMIT = 4;
export const observationSelection = (value, mechanism) => {
    if (value == null) return null;
    if (!Number.isSafeInteger(value.revision) || value.revision < 1 || !Array.isArray(value.joints) ||
        value.joints.length > 4 || new Set(value.joints).size !== value.joints.length ||
        value.joints.some(id => typeof id !== 'string' || !mechanism.joints.some(j => j.id === id && ['hinge', 'slider'].includes(j.type))) ||
        typeof value.contacts !== 'boolean' || typeof value.screws !== 'boolean' ||
        value.mode !== undefined && !['oscillation', 'rotation'].includes(value.mode) ||
        value.thresholdDegrees !== undefined && (!Number.isFinite(value.thresholdDegrees) || Math.abs(value.thresholdDegrees) > 1e9) ||
        // Optional per-step poses of up to OBSERVATION_BODY_LIMIT requested dynamic bodies (read only).
        value.bodies !== undefined && (!Array.isArray(value.bodies) || value.bodies.length > OBSERVATION_BODY_LIMIT ||
            new Set(value.bodies).size !== value.bodies.length ||
            value.bodies.some(id => typeof id !== 'string' || !mechanism.bodies.some(b => b.id === id && b.motion === 'dynamic')))) throw new Error('invalid measurement observation selection');
    return {revision: value.revision, joints: value.joints.slice(), contacts: value.contacts, screws: value.screws, mode: value.mode || 'oscillation', thresholdDegrees: value.thresholdDegrees || 0,
        ...(value.bodies?.length ? {bodies: value.bodies.slice()} : {})};
};
const finite = value => typeof value === 'number' && Number.isFinite(value);
/** One collector per invocation; discarded worker attempts never reach analytical state. */
export const collectFixedObservations = (core, mechanism, selection) => {
    selection = observationSelection(selection, mechanism);
    let samples = [], overflow = false, attached = true;
    const types = new Map(mechanism.joints.map(j => [j.id, j.type]));
    const bodies = selection?.bodies || [];
    const detach = (selection?.joints.length || bodies.length) && typeof core.observeFixedSteps === 'function' ? core.observeFixedSteps(step => {
        if (!attached) return;
        if (samples.length >= OBSERVATION_SAMPLE_LIMIT) { overflow = true; return; }
        const joints = selection.joints.map(id => {
            try {
                const coordinate = core.jointState(id), dynamics = core.jointDynamics?.(id);
                return {id, type: types.get(id), coordinate: types.get(id) === 'hinge' ? coordinate.angle : coordinate.position,
                    powerW: dynamics && dynamics.t === step.t && dynamics.stepSeconds === step.stepSeconds ? dynamics.motorPowerW : null};
            } catch (_) { return {id, type: types.get(id), coordinate: null, powerW: null}; }
        });
        const sample = {t: step.t, stepSeconds: step.stepSeconds, joints};
        if (bodies.length) sample.bodies = bodies.map(id => {
            try { const {position, rotation} = core.bodyPose(id); return {id, position: [...position], rotation: [...rotation]}; }
            catch (_) { return {id, position: null, rotation: null}; }
        });
        samples.push(sample);
    }) : null;
    return {
        take () {
            const out = selection ? {revision: selection.revision, samples, overflow,
                unavailable: Boolean((selection.joints.length || bodies.length) && !detach)} : null;
            samples = []; overflow = false;
            return out;
        },
        detach () {
            if (!attached) return;
            attached = false;
            detach?.();
            samples = [];
            overflow = false;
        }
    };
};

/** Signed work uses the native completed-step power sum; zero-crossings use linear
 * localization within adjacent fixed-step observations, not a physical substep claim.
 * The first selected hinge is the phase reference. No retained unbounded trace.
 */
export const createPrecisionAnalysis = configuration => {
    const selection = configuration ? {...configuration, joints: [...(configuration.joints || [])]} : null;
    const states = new Map((selection?.joints || []).map(id => [id, {id, type: null, previous: null, crossing: null,
        periodSeconds: null, workJ: 0, workComplete: true}]));
    let lastTime = null, gap = false;
    const invalidateJoint = state => Object.assign(state, {previous: null, crossing: null, periodSeconds: null,
        direction: null, workComplete: false});
    const invalidate = () => {
        gap = true; lastTime = null;
        for (const state of states.values()) invalidateJoint(state);
    };
    return {
        accept (packet) {
            if (!selection || packet?.revision !== selection.revision) return false;
            if (!Array.isArray(packet.samples) || packet.samples.length > OBSERVATION_SAMPLE_LIMIT || packet.overflow || packet.unavailable) {
                invalidate(); return true;
            }
            for (const sample of packet.samples) {
                const jointIds = Array.isArray(sample?.joints) ? new Set(Array.from(sample.joints, joint => joint?.id)) : null;
                if (!finite(sample?.t) || sample.t < 0 || !finite(sample.stepSeconds) || sample.stepSeconds <= 0 ||
                    !jointIds || sample.joints.length !== states.size || jointIds.size !== states.size ||
                    [...jointIds].some(id => !states.has(id)) ||
                    lastTime !== null && (sample.t <= lastTime || Math.abs(sample.t - lastTime - sample.stepSeconds) > 1e-8)) {
                    invalidate(); continue;
                }
                lastTime = sample.t;
                for (const observed of sample.joints) {
                    const state = states.get(observed.id);
                    if (!['hinge', 'slider'].includes(observed.type) || state.type && state.type !== observed.type) {
                        invalidateJoint(state); gap = true; continue;
                    }
                    state.type = observed.type;
                    if (!finite(observed.coordinate)) {
                        invalidateJoint(state); gap = true; continue;
                    }
                    if (finite(observed.powerW) && finite(state.workJ + observed.powerW * sample.stepSeconds)) state.workJ += observed.powerW * sample.stepSeconds;
                    else { state.workComplete = false; gap = true; }
                    const previous = state.previous;
                    const threshold = (selection.thresholdDegrees || 0) * Math.PI / 180;
                    let crossingAngle = threshold, crossed = false;
                    if (observed.type === 'hinge' && previous) {
                        const delta = observed.coordinate - previous.value;
                        if (selection.mode === 'rotation' && delta !== 0) {
                            const direction = Math.sign(delta);
                            if (state.direction && state.direction !== direction) { state.crossing = null; state.periodSeconds = null; }
                            state.direction = direction;
                            crossingAngle = threshold + 2 * Math.PI * (direction > 0 ? Math.floor((previous.value - threshold) / (2 * Math.PI)) + 1 : Math.ceil((previous.value - threshold) / (2 * Math.PI)) - 1);
                            crossed = Math.abs(delta) <= 2 * Math.PI && (direction > 0 ? observed.coordinate >= crossingAngle : observed.coordinate <= crossingAngle);
                            if (Math.abs(delta) > 2 * Math.PI) { state.crossing = null; state.periodSeconds = null; state.workComplete = false; gap = true; }
                        } else if (selection.mode !== 'rotation') crossed = previous.value < threshold && observed.coordinate >= threshold;
                    }
                    if (observed.type === 'hinge' && previous && crossed) {
                        const delta = observed.coordinate - previous.value;
                        const scale = finite(delta) ? 1 : Math.max(Math.abs(previous.value), Math.abs(observed.coordinate));
                        const from = previous.value / scale, to = observed.coordinate / scale;
                        const fraction = (crossingAngle / scale - from) / (to - from);
                        const crossing = previous.t + (sample.t - previous.t) * fraction;
                        if (state.crossing !== null) {
                            const period = crossing - state.crossing;
                            state.periodSeconds = finite(period) && period > 0 ? period : null;
                        }
                        state.crossing = crossing;
                    }
                    state.previous = {t: sample.t, value: observed.coordinate};
                }
            }
            return true;
        },
        snapshot () {
            const reference = [...states.values()].find(s => s.type === 'hinge');
            return {revision: selection?.revision || null, gap, referenceJoint: reference?.id || null,
                method: selection?.mode === 'rotation' ? 'completed-fixed-step; successive full-turn crossings; signed sum(power × step)' : 'completed-fixed-step; rising threshold crossings; signed sum(power × step)',
                mode: selection?.mode || 'oscillation', thresholdDegrees: selection?.thresholdDegrees || 0,
                rows: [...states.values()].map(state => {
                    const period = reference?.periodSeconds;
                    const comparable = state.crossing !== null && reference?.crossing != null && period > 0 &&
                        (selection?.mode !== 'rotation' || state.direction === reference.direction);
                    const offset = comparable ? (state.crossing - reference.crossing) % period / period * 360 : null;
                    const phase = offset === null ? null : ((offset + 180) % 360 + 360) % 360 - 180;
                    return {joint: state.id, type: state.type, periodSeconds: state.periodSeconds,
                        phaseDegrees: phase, workJ: state.workComplete && state.type ? state.workJ : null};
                })};
        }
    };
};
