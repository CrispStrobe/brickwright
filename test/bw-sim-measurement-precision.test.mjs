// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {collectFixedObservations, createPrecisionAnalysis, observationSelection, OBSERVATION_SAMPLE_LIMIT} from '../overlay/scratch-gui/src/lib/bw-sim/measurements/precision.js';
const mechanism = {joints: [{id: 'a', type: 'hinge'}, {id: 'b', type: 'hinge'}]};
const selection = {revision: 1, joints: ['a', 'b'], contacts: false, screws: false};
const packet = (from, to, revision = 1) => ({revision, overflow: false, samples: Array.from({length: to - from}, (_, offset) => {
    const i = from + offset, t = i * 0.005;
    return {t, stepSeconds: 0.005, joints: [{id: 'a', type: 'hinge', coordinate: Math.sin(2 * Math.PI * (t - 0.002)), powerW: 2},
        {id: 'b', type: 'hinge', coordinate: Math.sin(2 * Math.PI * (t - 0.252)), powerW: -3}]};
})});
test('accepted completed-step samples establish period, explicit phase lag and signed braking work', () => {
    const analysis = createPrecisionAnalysis(selection);
    analysis.accept(packet(1, 301)); analysis.accept(packet(301, 501));
    const rows = analysis.snapshot().rows;
    assert.ok(Math.abs(rows[0].periodSeconds - 1) < 1e-10);
    assert.ok(Math.abs(rows[1].phaseDegrees - 90) < 1e-8);
    assert.ok(Math.abs(rows[0].workJ - 5) < 1e-10);
    assert.ok(Math.abs(rows[1].workJ + 7.5) < 1e-10);
});
test('stale revisions are ignored, overflow and discontinuities invalidate totals, not unavailable-as-zero', () => {
    const analysis = createPrecisionAnalysis(selection);
    assert.equal(analysis.accept(packet(1, 30, 2)), false);
    analysis.accept(packet(1, 20));
    analysis.accept({...packet(20, 40), overflow: true});
    assert.ok(analysis.snapshot().gap);
    assert.ok(analysis.snapshot().rows.every(r => r.workJ === null && r.periodSeconds === null));
    analysis.accept(packet(50, 60));
    assert.ok(analysis.snapshot().rows.every(r => r.workJ === null));
    const other = createPrecisionAnalysis(selection); other.accept(packet(1, 20)); other.accept(packet(30, 50));
    assert.ok(other.snapshot().gap);
    assert.ok(other.snapshot().rows.every(r => r.workJ === null));
});
test('collector is opt-in, copied, bounded, detachable and old callback snapshots cannot deliver after detach', () => {
    let listener, detached = 0, current = 0;
    const core = {observeFixedSteps: fn => {listener = fn; return () => detached++;},
        jointState: () => ({angle: current}), jointDynamics: () => ({t: current * .005, stepSeconds: .005, motorPowerW: 3})};
    const off = collectFixedObservations(core, mechanism, null); assert.equal(listener, undefined); assert.equal(off.take(), null);
    const collector = collectFixedObservations(core, mechanism, selection);
    for (current = 1; current <= OBSERVATION_SAMPLE_LIMIT + 2; current++) listener({t: current * .005, stepSeconds: .005});
    const result = collector.take(); assert.equal(result.samples.length, 600); assert.equal(result.overflow, true);
    assert.equal(result.samples[0].joints[0].coordinate, 1);
    collector.detach(); listener({t: 4, stepSeconds: .005});
    assert.equal(collector.take().samples.length, 0); assert.equal(detached, 1);
    assert.throws(() => observationSelection({...selection, joints: ['a', 'a']}, mechanism));
    assert.throws(() => observationSelection({...selection, joints: ['missing']}, mechanism));
});

test('full-turn periods work for positive and negative unwrapped rotation; oscillation threshold is explicit', () => {
    for (const sign of [1,-1]) {
        const config = {...selection, joints:['a'], mode:'rotation', thresholdDegrees:30}, analysis=createPrecisionAnalysis(config);
        const samples=Array.from({length:500},(_,i)=>({t:(i+1)*.005,stepSeconds:.005,joints:[{id:'a',type:'hinge',coordinate:sign*(i+1)*.005*2*Math.PI,powerW:1}]}));
        analysis.accept({revision:1,samples,overflow:false});
        assert.ok(Math.abs(analysis.snapshot().rows[0].periodSeconds-1)<1e-10);
        assert.equal(analysis.snapshot().rows[0].phaseDegrees,0);
    }
    const thresholded=createPrecisionAnalysis({...selection,joints:['a'],thresholdDegrees:30});
    const samples=packet(1,501).samples.map(s=>({...s,joints:[s.joints[0]]}));
    thresholded.accept({revision:1,samples,overflow:false});
    assert.ok(Math.abs(thresholded.snapshot().rows[0].periodSeconds-1)<1e-10);
});


test('finite-input work arithmetic overflow is an unavailable gap', () => {
    const analysis=createPrecisionAnalysis({...selection,joints:['a']});
    const samples=packet(1,501).samples.map(s=>({...s,joints:[{...s.joints[0],powerW:1e308}]}));
    analysis.accept({revision:1,samples,overflow:false});
    assert.equal(analysis.snapshot().gap,true);assert.equal(analysis.snapshot().rows[0].workJ,null);
});

const single = {revision: 1, joints: ['a'], contacts: false, screws: false};
const hinge = (coordinate, id = 'a') => ({id, type: 'hinge', coordinate, powerW: 1});
const observation = (t, joints, stepSeconds = 1) => ({t, joints, stepSeconds});

test('missing joint entries are handled as observation gaps without throwing', () => {
    const sparse = new Array(2);
    sparse[1] = hinge(1, 'b');
    for (const joints of [[null, hinge(1, 'b')], sparse]) {
        const analysis = createPrecisionAnalysis(selection);
        analysis.accept(packet(1, 5));
        assert.equal(analysis.accept({revision: 1, samples: [observation(.025, joints, .005)]}), true);
        assert.equal(analysis.snapshot().gap, true);
        assert.ok(analysis.snapshot().rows.every(row => row.workJ === null));
    }
});

test('negative and repeated observation times are rejected even for a very small fixed step', () => {
    const negative = createPrecisionAnalysis(single);
    negative.accept({revision: 1, samples: [observation(-1, [hinge(2)])]});
    assert.equal(negative.snapshot().gap, true);

    const repeated = createPrecisionAnalysis(single);
    repeated.accept({revision: 1, samples: [
        observation(1, [hinge(-1)], 1e-9), observation(1, [hinge(1)], 1e-9)
    ]});
    assert.equal(repeated.snapshot().gap, true);
    assert.equal(repeated.snapshot().rows[0].workJ, null);
});

test('an observation cannot switch a selected joint from hinge to slider mid-analysis', () => {
    const analysis = createPrecisionAnalysis(single);
    analysis.accept({revision: 1, samples: [observation(1, [hinge(-1)]), observation(2, [{...hinge(2), type: 'slider'}])]});
    assert.equal(analysis.snapshot().gap, true);
    assert.deepEqual(analysis.snapshot().rows[0], {joint: 'a', type: 'hinge', periodSeconds: null, phaseDegrees: null, workJ: null});
});

test('a missing angle on the first selected hinge does not promote a different phase reference', () => {
    const analysis = createPrecisionAnalysis(selection);
    analysis.accept({revision: 1, samples: [
        observation(1, [hinge(null), hinge(-1, 'b')]), observation(2, [hinge(null), hinge(1, 'b')]),
        observation(3, [hinge(null), hinge(-1, 'b')]), observation(4, [hinge(null), hinge(1, 'b')])
    ]});
    const result = analysis.snapshot();
    assert.equal(result.referenceJoint, 'a');
    assert.equal(result.rows[1].periodSeconds, 2);
    assert.equal(result.rows[1].phaseDegrees, null);
});

test('analysis keeps the revision and options it was created with', () => {
    const options = {...single, mode: 'oscillation', thresholdDegrees: 30};
    const analysis = createPrecisionAnalysis(options);
    options.revision = 2;
    options.mode = 'rotation';
    options.thresholdDegrees = 90;
    assert.equal(analysis.accept({revision: 1, samples: [observation(1, [hinge(1)])]}), true);
    assert.equal(analysis.accept({revision: 2, samples: []}), false);
    assert.equal(analysis.snapshot().mode, 'oscillation');
    assert.equal(analysis.snapshot().thresholdDegrees, 30);
});

test('rising crossings interpolate correctly when the difference between finite angles would overflow', () => {
    const analysis = createPrecisionAnalysis(single);
    const limit = Number.MAX_VALUE;
    analysis.accept({revision: 1, samples: [-limit, limit, -limit, limit / 2].map((angle, i) => observation(i, [hinge(angle)]))});
    assert.ok(Math.abs(analysis.snapshot().rows[0].periodSeconds - (2 + 1 / 6)) < 1e-12);
});

test('phase normalization stays finite when elapsed lag dwarfs the reference period', () => {
    const analysis = createPrecisionAnalysis(selection);
    const step = 1e-310;
    analysis.accept({revision: 1, samples: [-1, 1, -1, 1].map((angle, i) =>
        observation((i + 1) * step, [hinge(angle), hinge(-1, 'b')], step))
        .concat(observation(1, [hinge(1), hinge(1, 'b')]))});
    const result = analysis.snapshot();
    assert.ok(result.rows[0].periodSeconds > 0);
    assert.ok(Number.isFinite(result.rows[1].phaseDegrees));
    assert.ok(result.rows[1].phaseDegrees >= -180 && result.rows[1].phaseDegrees < 180);
});

test('disposing a collector twice detaches once and discards buffered overflow', () => {
    let capture, detachments = 0;
    const collector = collectFixedObservations({
        observeFixedSteps (listener) { capture = listener; return () => detachments++; },
        jointState: () => ({angle: 1})
    }, mechanism, single);
    for (let i = 0; i <= OBSERVATION_SAMPLE_LIMIT; i++) capture({t: i, stepSeconds: 1});
    collector.detach();
    collector.detach();
    assert.equal(detachments, 1);
    assert.deepEqual(collector.take(), {revision: 1, samples: [], overflow: false, unavailable: false});
});
