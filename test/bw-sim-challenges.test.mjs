// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors
//
// The mats' challenges (world/challenges.js) judged on made-up runs: a robot of four points
// (a 0.1 m square) moved along a path, sampled 10 times a simulated second as the pane does.
// Each challenge can be won, with the stars its measure earns, and each can be lost in the
// ways it names; a result, once in, stays.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {balancedAfter} from './helpers/js-scope.mjs';
import {CHALLENGES, challengesFor, createChallengeRun, betterResult} from '../overlay/scratch-gui/src/lib/bw-sim/world/challenges.js';
import {createMat, LINE_OVAL, MATS, WALL, ovalCentreAt} from '../overlay/scratch-gui/src/lib/bw-sim/world/mats.js';

const robotAt = ([x, z], half = 0.05) => [[x - half, z - half], [x + half, z - half], [x - half, z + half], [x + half, z + half]];

/** Runs a challenge on a path: at(tS) -> centre [x, z]; touching(tS) -> {id: bool}. */
const run = (id, at, {seconds = 400, touching = () => ({})} = {}) => {
    const r = createChallengeRun(id);
    let out = r.result;
    for (let k = 0; k <= seconds * 10 && out.status === 'running'; k++) {
        const tS = k / 10;
        out = r.step({tS, points: robotAt(at(tS)), touching: touching(tS)});
    }
    return out;
};

const ovalLength = 4 * LINE_OVAL.halfStraight + 2 * Math.PI * LINE_OVAL.radius;

test('every challenge is on a mat that exists, and every such mat but Warehouse has one', () => {
    const mats = new Set(MATS.map(m => m.id));
    for (const c of CHALLENGES) assert.ok(mats.has(c.mat), `${c.id} on ${c.mat}`);
    for (const m of MATS) assert.equal(challengesFor(m.id).length > 0, m.id !== 'warehouse', m.id);
});

test('draw a square: a closed square stroke is done, squarer is more stars; an open line or a scribble is not', () => {
    const square = (w, h, gap = 0, n = 40) => {
        const pts = [];
        const corners = [[0, 0], [w, 0], [w, h], [0, h], [0, gap]];
        for (let c = 0; c < 4; c++) {
            const [a, b] = [corners[c], corners[c + 1]];
            for (let i = 0; i < n; i++) pts.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]);
        }
        pts.push(corners[4]);
        return pts;
    };
    // The robot stands still for 1.5 s with the drawing done (the judge looks once it has stopped).
    const judge = drawing => {
        const r = createChallengeRun('draw-square');
        let out = null;
        for (let k = 0; k <= 15; k++) out = r.step({tS: 5 + k / 10, points: robotAt([0, 0]), touching: {}, drawing});
        return out;
    };
    const neat = judge([square(0.2, 0.2, 0.01)]);
    assert.deepEqual([neat.status, neat.stars], ['done', 3]);
    assert.equal(judge([square(0.2, 0.18, 0.02)]).stars, 2, 'sides 2 cm apart, ending 2 cm off: 21 %');
    assert.equal(judge([square(0.25, 0.15, 0.04)]).stars, 1);
    assert.equal(judge([[[0, 0], [0.6, 0]]]).status, 'running', 'a straight line is no square');
    assert.equal(judge([square(0.05, 0.05)]).status, 'running', 'too small to count');
    assert.equal(judge([]).progress, 0);
    // Still moving: not judged yet, even round a closed square.
    const moving = createChallengeRun('draw-square');
    let res = null;
    for (let k = 0; k <= 30; k++) res = moving.step({tS: k / 10, points: robotAt([0.01 * k, 0]), touching: {}, drawing: [square(0.2, 0.2)]});
    assert.equal(res.status, 'running');
});

test('oval lap: once around on the line is done; its time earns the stars; leaving the line fails', () => {
    // ovalCentreAt(s): the centre line by its arc length (2.77 m): at 0.15 m/s a lap is 18 s (3 stars),
    // at 0.1 m/s 28 s (2 stars, the shipped Line follower's ~23 s), at 0.025 m/s 111 s (1 star)
    const fast = run('oval-lap', t => ovalCentreAt((0.15 * t) % ovalLength));
    assert.equal(fast.status, 'done');
    assert.ok(Math.abs(fast.timeS - ovalLength / 0.15) < 1, `a lap at 0.15 m/s took ${fast.timeS} s`);
    assert.equal(fast.stars, 3);
    assert.equal(run('oval-lap', t => ovalCentreAt((0.1 * t) % ovalLength)).stars, 2);
    assert.equal(run('oval-lap', t => ovalCentreAt((0.025 * t) % ovalLength)).stars, 1);
    const off = run('oval-lap', t => (t < 5 ? ovalCentreAt(0.1 * t) : [0, 0]));
    assert.deepEqual([off.status, off.why], ['failed', 'offTrack']);
    // half a lap and back again is not a lap
    const back = run('oval-lap', t => ovalCentreAt(Math.abs(((0.1 * t) % ovalLength) - ovalLength / 2)), {seconds: 170});
    assert.notEqual(back.status, 'done');
});

test('wall stop: stopping close earns 3 stars, farther fewer; touching fails; never stopping times out', () => {
    // robot centre from x -0.3 at 0.2 m/s, stopping so its front (centre + 0.05) leaves `gap` to the wall face
    const stopAt = gap => t => [Math.min(-0.3 + 0.2 * t, WALL.faceX - gap - 0.05), 0];
    const close = run('wall-stop', stopAt(0.04));
    assert.equal(close.status, 'done');
    assert.ok(Math.abs(close.value - 0.04) < 1e-9, `gap ${close.value}`);
    assert.equal(close.stars, 3);
    assert.equal(run('wall-stop', stopAt(0.12)).stars, 2);
    assert.equal(run('wall-stop', stopAt(0.25)).stars, 1);
    const far = run('wall-stop', stopAt(0.5));
    assert.deepEqual([far.status, far.why], ['failed', 'timeUp'], 'standing still 0.5 m away is not a stop at the wall');
    const hit = run('wall-stop', stopAt(0), {touching: t => ({wall: t > 3.5})});
    assert.deepEqual([hit.status, hit.why], ['failed', 'touched']);
    assert.equal(run('wall-stop', () => [-0.3, 0]).status, 'failed', 'never driving off is no stop either');
});

test('sumo: 30 s inside the ring is done; the stars are for parts past the edge; leaving fails', () => {
    const inside = run('sumo-stay', t => [0.2 * Math.cos(t), 0.2 * Math.sin(t)]);
    assert.deepEqual([inside.status, inside.stars], ['done', 3]);
    assert.ok(inside.timeS >= 30 && inside.timeS < 30.2);
    const edge = run('sumo-stay', t => [0.36 * Math.cos(t / 3), 0.36 * Math.sin(t / 3)]);
    assert.deepEqual([edge.status, edge.stars], ['done', 2], 'the corners 2-4 cm past the edge');
    const out = run('sumo-stay', t => [0.03 * t, 0]);
    assert.deepEqual([out.status, out.why], ['failed', 'leftRing']);
});

test('maze: reaching the green cell is done, sooner is more stars; its progress grows on the way', () => {
    const r = createChallengeRun('maze-goal');
    const mid = r.step({tS: 0, points: robotAt([-0.45, -0.45]), touching: {}});
    assert.equal(mid.progress, 0);
    const nearer = r.step({tS: 10, points: robotAt([0.2, -0.45]), touching: {}});
    assert.ok(nearer.progress > 0.5 && nearer.status === 'running');
    const done = r.step({tS: 40, points: robotAt([0.45, -0.45]), touching: {}});
    assert.deepEqual([done.status, done.stars], ['done', 3]);
    assert.deepEqual(r.step({tS: 41, points: robotAt([0, 0]), touching: {}}), done, 'a result stays');
    assert.equal(run('maze-goal', () => [-0.45, -0.45]).why, 'timeUp');
});

test('colour zones: all four corners in any order; three is not enough', () => {
    const corners = [[0.35, 0.35], [-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35]];
    const tour = n => t => corners[Math.min(n - 1, Math.floor(t / 10))];
    const all = run('zones-tour', tour(4));
    assert.deepEqual([all.status, all.stars], ['done', 3]);
    assert.ok(all.timeS >= 30 && all.timeS < 31);
    const three = run('zones-tour', tour(3));
    assert.deepEqual([three.status, three.why, three.progress], ['failed', 'timeUp', 0.75]);
});

test('a better result has more stars, then the lower measure', () => {
    assert.ok(betterResult({stars: 3, value: 50}, {stars: 2, value: 10}));
    assert.ok(betterResult({stars: 2, value: 10}, {stars: 2, value: 20}));
    assert.ok(!betterResult({stars: 2, value: 30}, {stars: 2, value: 20}));
    assert.ok(betterResult({stars: 1, value: 1}, null));
});

test('a challenge still advances its timeout while no robot outline is available', () => {
    const run = createChallengeRun('sumo-stay');
    const before = run.step({tS: 1, points: robotAt([0, 0]), touching: {}});
    const missing = run.step({tS: 2, points: []});
    assert.equal(missing.timeS, 2);
    assert.equal(missing.progress, before.progress);
    const expired = run.step({tS: run.challenge.timeLimitS});
    assert.deepEqual(expired, {status: 'failed', progress: before.progress, timeS: run.challenge.timeLimitS, why: 'timeUp'});
    assert.equal(run.step({tS: run.challenge.timeLimitS + 1, points: robotAt([0, 0])}), expired);
});

const paneSource = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/sim-lab-pane.jsx', import.meta.url), 'utf8');
const readBestSource = paneSource.slice(paneSource.indexOf('const CHALLENGE_BEST_KEY'), paneSource.indexOf('/** The real-time factor'));
const methodsSource = ['judgeChallenge ()', 'keepBest (challenge, r)'].map(signature =>
    `${signature} ${balancedAfter(paneSource, `    ${signature} {`, '{', '}')}`).join(',\n');
const paneMethods = new Function('localStorage', 'CHALLENGE_STEP_MS', `${readBestSource}
return {readBest, ${methodsSource}};`);

test('a malformed saved challenge record cannot suppress valid records or crash the panel', () => {
    const valid = {stars: 3, value: 10.5};
    const stored = {valid, badStars: {stars: 5, value: 1}, zeroStars: {stars: 0, value: 3}, negative: {stars: 1, value: -1},
        string: {stars: 2, value: 'nan'}, absent: null, incomplete: {stars: 2}};
    const storage = {getItem: () => JSON.stringify(stored)};
    assert.deepEqual(paneMethods(storage).readBest(), {valid});
    for (const value of ['[]', 'null', 'true', 'corrupted']) {
        assert.deepEqual(paneMethods({getItem: () => value}).readBest(), {});
    }
});

test('best scores survive blocked storage and merge with other scores when storage returns', () => {
    let saved = null;
    let blocked = true;
    const storage = {
        getItem: () => saved,
        setItem(_key, value) { if (blocked) throw new Error('Storage disabled'); saved = value; }
    };
    const {keepBest} = paneMethods(storage);
    const p = {lib: {betterResult}, state: {challengeBest: {}}, setState(update, done) {
        this.state = {...this.state, ...update(this.state)};
        done();
    }};
    const record = (id, stars, value) => keepBest.call(p, {id}, {stars, value});
    record('oval-lap', 3, 10);
    record('oval-lap', 2, 20);
    record('wall-stop', 2, 0.05);
    assert.deepEqual(p.state.challengeBest, {'oval-lap': {stars: 3, value: 10}, 'wall-stop': {stars: 2, value: 0.05}});
    blocked = false;
    saved = JSON.stringify({'oval-lap': {stars: 3, value: 8}, 'sumo-stay': {stars: 1, value: 30}});
    record('wall-stop', 3, 0.01);
    assert.deepEqual(JSON.parse(saved), {
        'oval-lap': {stars: 3, value: 8}, 'sumo-stay': {stars: 1, value: 30}, 'wall-stop': {stars: 3, value: 0.01}
    });
});

test('a backwards simulation clock starts a fresh judge immediately without inheriting elapsed progress', () => {
    const samples = [];
    const make = id => {
        let result = {status: 'running', progress: 0, timeS: 0};
        return {challenge: {id}, get result() { return result; }, step(tS) {
            samples.push([id, tS]);
            result = {...result, timeS: tS};
            return result;
        }};
    };
    const previous = make('oval-lap');
    const p = {challengeRun: previous, challengeFrom: 0, challengeLast: 5_000, session: {time: 1_000},
        lib: {createChallengeRun: make}, challengeObservation: t => t, state: {challengeResult: {progress: 0.8}},
        setState(update) { Object.assign(this.state, typeof update === 'function' ? update(this.state) : update); }};
    const {judgeChallenge} = paneMethods(null, 100);
    judgeChallenge.call(p);
    assert.notEqual(p.challengeRun, previous);
    assert.deepEqual(p.state.challengeResult, {status: 'running', progress: 0, timeS: 0});
    p.session.time = 1_050;
    judgeChallenge.call(p);
    p.session.time = 1_100;
    judgeChallenge.call(p);
    assert.deepEqual(samples, [['oval-lap', 0], ['oval-lap', 0.1]]);
});

test('a progress change is published even when elapsed time rounds to the same tenth', () => {
    const previous = {status: 'running', progress: 0.1, timeS: 0};
    const next = {...previous, progress: 0.6};
    const p = {challengeRun: {result: previous, step: () => next}, session: {time: 2},
        challengeObservation: () => ({}), setState(update) { this.rendered = (typeof update === 'function' ? update(this.state) : update).challengeResult; }};
    paneMethods(null, 100).judgeChallenge.call(p);
    assert.equal(p.rendered, next);
});

test('reaching the goal after the timeout cannot earn stars', () => {
    const judge = createChallengeRun('maze-goal');
    const before = judge.step({tS: 0, points: robotAt([-0.45, -0.45])});
    const result = judge.step({tS: 301, points: robotAt([0.45, -0.45])});
    assert.deepEqual(result, {status: 'failed', progress: before.progress, timeS: 300, why: 'timeUp'});
    const onTime = createChallengeRun('maze-goal').step({tS: 300, points: robotAt([0.45, -0.45])});
    assert.equal(onTime.status, 'done');
});

test('invalid, repeated or backwards timestamps cannot move the judge or its score', () => {
    const judge = createChallengeRun('zones-tour');
    const first = judge.step({tS: 10, points: robotAt([0.35, 0.35])});
    for (const tS of [NaN, Infinity, -1, 10, 9]) {
        assert.equal(judge.step({tS, points: robotAt([-0.35, -0.35])}), first);
    }
    assert.equal(judge.step({tS: 11, points: robotAt([-0.35, -0.35])}).visited, 2);
});

test('unusable robot outline points keep a challenge alive without feeding the geometry', () => {
    const judge = createChallengeRun('zones-tour');
    assert.deepEqual(judge.step({tS: 0, points: [null, [NaN, 0], [1]]}), {status: 'running', progress: 0, timeS: 0});
    assert.equal(judge.step({tS: 1, points: [...robotAt([0.35, 0.35]), {}]}).visited, 1);
});

test('short departures from the line add no oval lap progress', () => {
    const judge = createChallengeRun('oval-lap');
    judge.step({tS: 0, points: robotAt(ovalCentreAt(0))});
    for (const [i, position] of [[0.01, 0], [0, 0.01], [-0.01, 0], [0, -0.01]].entries()) {
        assert.equal(judge.step({tS: (i + 1) / 10, points: robotAt(position)}).progress, 0);
    }
    assert.equal(judge.step({tS: 0.5, points: robotAt(ovalCentreAt(0.7))}).progress, 0);
    assert.ok(judge.step({tS: 0.6, points: robotAt(ovalCentreAt(0.72))}).progress > 0);
});

test('the wall stop rejects lateral-only movement, stops past the wall, and stops beside it', () => {
    for (const [from, to] of [
        [[0.28, 0.2], [0.28, 0]],
        [[-0.3, 0], [0.8, 0]],
        [[-0.3, 0.8], [0.28, 0.8]]
    ]) {
        const judge = createChallengeRun('wall-stop');
        judge.step({tS: 0, points: robotAt(from)});
        for (let k = 1; k <= 3; k++) {
            const result = judge.step({tS: k, points: robotAt(to)});
            assert.equal(result.status, 'running');
            assert.ok(Number.isFinite(result.progress));
        }
    }
});

test('wall stillness cannot be inferred across a missing outline', () => {
    const judge = createChallengeRun('wall-stop');
    judge.step({tS: 0, points: robotAt([-0.3, 0])});
    judge.step({tS: 1, points: robotAt([0.28, 0])});
    judge.step({tS: 1.5, points: []});
    assert.equal(judge.step({tS: 2, points: robotAt([0.28, 0])}).status, 'running');
    assert.equal(judge.step({tS: 3, points: robotAt([0.28, 0])}).status, 'done');
});

test('sumo counts time only while the robot has an observed outline', () => {
    const judge = createChallengeRun('sumo-stay');
    judge.step({tS: 0, points: robotAt([0, 0])});
    judge.step({tS: 29, points: []});
    assert.equal(judge.step({tS: 30, points: robotAt([0, 0])}).progress, 0);
    assert.equal(judge.step({tS: 31, points: robotAt([0, 0])}).why, 'timeUp');
});

const assessDrawing = drawing => {
    const judge = createChallengeRun('draw-square');
    judge.step({tS: 0, points: robotAt([0, 0]), drawing});
    return judge.step({tS: 1, points: robotAt([0, 0]), drawing});
};

test('empty and malformed drawing strokes leave the judge running without crashing', () => {
    const result = assessDrawing([[], [null, [0.2, 0.2]], {}, [[0, 0], [Infinity, 0.2]]]);
    assert.deepEqual(result, {status: 'running', progress: 0, timeS: 1});
});

test('tracing a diagonal out and back does not count as a square', () => {
    assert.equal(assessDrawing([[[0, 0], [0.25, 0.25], [0, 0]]]).status, 'running');
});

test('a genuine square still qualifies when a longer open stroke was drawn earlier', () => {
    const result = assessDrawing([[[0, 0], [1, 0]], [[0, 0], [0.2, 0], [0.2, 0.2], [0, 0.2], [0, 0]]]);
    assert.equal(result.status, 'done');
    assert.equal(result.stars, 3);
});

test('mat identifiers are validated before accessing the mat definition', () => {
    assert.throws(() => createMat('constructor'), /unknown mat 'constructor'/);
    assert.throws(() => createMat('__proto__'), /unknown mat '__proto__'/);
    assert.equal(createMat('plain').id, 'plain');
});

test('the pane skips scoring during replay and after an invalid simulation clock', () => {
    const calls = [];
    const p = {challengeRun: {result: {status: 'running', progress: 0}, step(t) {
        calls.push(t); return {status: 'running', timeS: t, progress: 0};
    }}, session: {time: NaN}, state: {replayAt: null}, challengeObservation: time => time, setState() {}};
    const {judgeChallenge} = paneMethods(null, 100);
    judgeChallenge.call(p);
    p.session.time = 100;
    p.state.replayAt = 0;
    judgeChallenge.call(p);
    assert.deepEqual(calls, []);
    p.state.replayAt = null;
    judgeChallenge.call(p);
    assert.deepEqual(calls, [0]);
});

test('a different challenge session restarts progress even when its clock advanced', () => {
    const prior = {time: 500};
    const challenges = [];
    const p = {challengeRun: {challenge: {id: 'wall-stop'}}, challengeSession: prior, challengeLast: 500, challengeFrom: 0,
        session: {time: 3000}, state: {replayAt: null}, lib: {createChallengeRun(id) {
            challenges.push(id);
            return {result: {status: 'running', progress: 0}, step(timeS) { return {status: 'running', timeS, progress: 0}; }};
        }}, challengeObservation: time => time, setState(update) { Object.assign(this.state, typeof update === 'function' ? update(this.state) : update); }};
    paneMethods(null, 100).judgeChallenge.call(p);
    assert.deepEqual(challenges, ['wall-stop']);
    assert.equal(p.state.challengeResult.timeS, 0);
    assert.equal(p.challengeSession, p.session);
});

const challengePane = (overrides = {}) => {
    const effects = [];
    const base = {status: 'running', timeS: 0, progress: 0};
    const complete = {status: 'done', timeS: 0, progress: 1, stars: 3, value: 0.02};
    const challenge = {id: 'wall-stop', mat: 'wall'};
    let result = base;
    const run = {challenge, get result() { return result; }, step() {
        effects.push('judge');
        return result = complete;
    }};
    const p = {
        state: {status: 'running', challenge: challenge.id, mat: challenge.mat},
        props: {vm: {runtime: {}}}, session: {time: 500}, challengeRun: run,
        challengeObservation(tS) { return {tS, points: [[0, 0]]}; },
        setState(update) { Object.assign(this.state, typeof update === 'function' ? update(this.state) : update); },
        pause() { effects.push('pause'); },
        keepBest() { effects.push('score'); },
        ...overrides
    };
    return {p, effects, run, complete, judge: () => paneMethods(null, 100).judgeChallenge.call(p)};
};

for (const [replacement, action] of [
    ['scene', 'replaces the scene'],
    ['runtime', 'switches runtimes'],
    ['API', 'replaces the Robot Lab API'],
    ['challenge', 'switches challenges'],
    ['pause', 'pauses the robot'],
    ['physics', 'discovers a physics failure']
]) {
    test(`an observation that ${action} cannot be judged against the obsolete world`, () => {
        const {p, judge, effects} = challengePane();
        p.challengeObservation = () => {
            if (replacement === 'scene') p.session = {time: 500};
            if (replacement === 'runtime') p.props.vm.runtime = {};
            if (replacement === 'API') p.api = {};
            if (replacement === 'challenge') { p.state.challenge = 'sumo-stay'; p.challengeRun = {}; }
            if (replacement === 'pause') p.state.status = 'paused';
            if (replacement === 'physics') p.session.failed = new Error('Physics failed');
            return {tS: 0, points: [[0, 0]]};
        };
        judge();
        assert.deepEqual(effects, []);
        assert.equal(p.state.challengeResult, undefined);
        assert.equal(p.challengeLast, undefined);
    });
}

test('a failed physics session cannot produce a challenge score while the pause commit is pending', () => {
    const {p, judge, effects} = challengePane();
    p.session.failed = new Error('Physics failed');
    judge();
    assert.deepEqual(effects, []);
    assert.equal(p.state.challengeResult, undefined);
});

test('no judge samples or pauses the old challenge on a different mat', () => {
    const {p, judge, effects} = challengePane();
    p.state.mat = 'sumo';
    judge();
    assert.deepEqual(effects, []);
    assert.equal(p.state.challengeResult, undefined);
});

test('scoring an outcome can never stop a new run installed during score publication', () => {
    const {p, judge, effects} = challengePane();
    const newer = {};
    p.keepBest = () => {
        effects.push('score');
        p.challengeRun = newer;
        p.state.challengeResult = {status: 'ready'};
    };
    judge();
    assert.deepEqual(effects, ['judge', 'score']);
    assert.equal(p.challengeRun, newer);
    assert.deepEqual(p.state.challengeResult, {status: 'ready'});
});

test('a queued result is ignored when the same challenge is rearmed before React commits it', () => {
    const {p, judge} = challengePane();
    const queue = [];
    const apply = p.setState.bind(p);
    p.setState = update => queue.push(update);
    judge();
    p.challengeRun = {challenge: {id: 'wall-stop', mat: 'wall'}};
    p.state.challengeResult = {status: 'ready'};
    queue.forEach(apply);
    assert.deepEqual(p.state.challengeResult, {status: 'ready'});
});

test('a completed challenge writes one score and pauses once across additional frames', () => {
    const {p, judge, effects, complete} = challengePane();
    judge();
    p.session.time += 1000;
    judge();
    assert.deepEqual(effects, ['judge', 'score', 'pause']);
    assert.deepEqual(p.state.challengeResult, complete);
});

test('a sampling gap without a challenge observation does not consume its first timestamp', () => {
    const {p, judge, effects} = challengePane();
    const observe = p.challengeObservation;
    p.challengeObservation = () => null;
    judge();
    assert.deepEqual(effects, []);
    assert.equal(p.challengeFrom, undefined);
    p.session.time += 250;
    p.challengeObservation = tS => { assert.equal(tS, 0); return observe(tS); };
    judge();
    assert.deepEqual(effects, ['judge', 'score', 'pause']);
});

test('a score committed by another pane between the updater and storage write survives', () => {
    const first = {'wall-stop': {stars: 2, value: 0.15}};
    let stored = JSON.stringify(first);
    const storage = {getItem: () => stored, setItem: (_key, value) => { stored = value; }};
    const {keepBest} = paneMethods(storage);
    const p = {lib: {betterResult}, state: {challengeBest: {}}, setState(update, persisted) {
        Object.assign(this.state, update(this.state));
        stored = JSON.stringify({'wall-stop': {stars: 3, value: 0.02}, 'sumo-stay': {stars: 3, value: 0}});
        persisted();
    }};
    keepBest.call(p, {id: 'wall-stop'}, {stars: 2, value: 0.1});
    assert.deepEqual(JSON.parse(stored), {
        'wall-stop': {stars: 3, value: 0.02},
        'sumo-stay': {stars: 3, value: 0}
    });
});
