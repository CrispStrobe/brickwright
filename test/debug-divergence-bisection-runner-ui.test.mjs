import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createDivergenceBisection} from '../overlay/scratch-gui/src/lib/bw-debug/divergence-bisection.js';
import {createHistoricalOutputGate} from '../overlay/scratch-gui/src/lib/bw-debug/timed-replay-io.js';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const runner = read('overlay/scratch-gui/src/lib/bw-debug/debug-runner.js');
const panel = read('overlay/scratch-gui/src/components/tw-pseudocode/debug-panel.jsx');
const view = read('overlay/scratch-gui/src/components/tw-pseudocode/debug-divergence-bisection.jsx');

test('bisection endpoints are immutable branch-qualified canonical event cursors', () => {
    assert.match(runner, /createBranchCursor\(forkRecordingStore\.active\(\)\.branch\.branchId, selected\.seq \+ 1\)/);
    assert.match(runner, /bisectionEndpoints = \{\.\.\.bisectionEndpoints, \[which\]: cursor\}/);
    assert.match(runner, /Good and bad events must belong to one retained branch/);
});

test('runner probes passively and restores source before its one output resync', () => {
    const start = runner.indexOf('async startDebugBisection ()');
    const end = runner.indexOf('activeDebugBranch:', start);
    const body = runner.slice(start, end);
    assert.match(body, /createDivergenceBisection\(\{maxProbes: 64/);
    assert.match(body, /captureSource: capture, restoreSource: restore/);
    assert.match(body, /const capture = \(\) => wrapSourceState\(target\.captureCheckpoint\(\), captureHostState\)/,
        'the bisection source capture routes through wrapSourceState, so a RETURNED refusal is not buried in ' +
        'the {target, host} wrapper the source guard cannot see -- the second closure B1 fixed, held here so ' +
        'B2 (which removes the throw that currently compensates) cannot silently revert it');
    assert.match(body, /replay\.reverseToCycle\(cursor\.eventCursor\)/);
    assert.match(body, /passive: true,[\s\S]{0,100}deterministic: true, externalEffects: 0/);
    assert.match(body, /replayOutputGate\.resynchronize\(snapshot\(\)\)/);
    assert.doesNotMatch(body, /reverseCursor\s*=|forkRecordingStore\.activate/,
        'a diagnostic probe must not change the logical cursor or active history branch');
});

test('cancellation and bounded progress are observable from stable browser hooks', () => {
    assert.match(runner, /beforeProbe: \(\) => new Promise\(resolve => setTimeout\(resolve, 0\)\)/,
        'each probe must yield so browser cancellation can run');
    assert.match(runner, /generation !== bisectionGeneration/);
    for (const hook of ['data-debug-divergence-bisection', 'data-debug-bisection-good',
        'data-debug-bisection-bad', 'data-debug-bisection-mark-good',
        'data-debug-bisection-mark-bad', 'data-debug-bisection-start',
        'data-debug-bisection-cancel', 'data-debug-bisection-progress',
        'data-debug-bisection-result']) assert.ok(view.includes(hook), `missing ${hook}`);
    assert.match(panel, /status=\{this\.state\.runner\.debugBisectionStatus\(\)\}/);
});

function pendingRunnerBisection () {
    const start = runner.indexOf('        async startDebugBisection () {');
    const end = runner.indexOf('        correlatedDebugView () {', start);
    const guardStart = runner.indexOf('    function historyMutationGuard() {');
    const guardEnd = runner.indexOf('    function beginForwardBranch(', guardStart);
    assert.ok(start >= 0 && end > start && guardStart >= 0 && guardEnd > guardStart);
    const timer = Promise.withResolvers();
    const events = [];
    const fixture = new Function('createDivergenceBisection', 'replayOutputGate', 'events', 'setTimeout', `
        let sessionOperationOwner = {}, runBoardPublication = {}, refusal = null;
        let bisectionGeneration = 0, bisectionRun = {phase: 'idle'}, replayingDebugHistory = false;
        const bisectionEndpoints = {good: {branchId: 'main', eventCursor: 0},
            bad: {branchId: 'main', eventCursor: 4}};
        const historyMutationRefusal = () => refusal;
        const cycleReplay = {canReverse: () => ({accepted: true}),
            reverseToCycle() { events.push('probe'); return {accepted: true}; }};
        const forkRecordingStore = {recordingFor: () => ({accepted: true, recording: {cycleReplay}})};
        const recordingSession = {stop() {}}, session = {pause() {}};
        const unschedule = () => {}, emit = () => {}, snapshot = () => ({});
        const target = {captureCheckpoint: () => ({}), restoreCheckpoint() { events.push('restore'); }};
        const captureHostState = () => ({}), prepareHostRestore = value => value;
        const wrapSourceState = (target, capture) => ({target, host: capture()});
        const commitHostRestore = () => true;
        const eventBreakpointDispatcher = null, replayBreakpointDispatcher = null;
        ${runner.slice(guardStart, guardEnd)}
        const panel = {${runner.slice(start, end)}};
        return {panel, state: () => bisectionRun, interrupt(kind) {
            if (kind === 'board handoff') refusal = {accepted: false, code: 'circuit-owned'};
            if (kind === 'Stop') sessionOperationOwner = {};
            if (kind === 'Run') runBoardPublication = {};
        }};
    `)(createDivergenceBisection, createHistoricalOutputGate({
        publishState: () => events.push('publish')
    }), events, callback => timer.resolve(callback));
    return {events, timer, ...fixture};
}

for (const [action, code] of [
    ['board handoff', 'circuit-owned'], ['Stop', 'history-session-changed'], ['Run', 'history-session-changed']
]) {
    test(`a queued bisection cannot probe, restore, or publish after ${action}`, async () => {
        const fixture = pendingRunnerBisection();
        const result = fixture.panel.startDebugBisection();
        const wake = await Promise.race([fixture.timer.promise,
            result.then(() => assert.fail('the bisection never queued its first probe'))]);
        fixture.interrupt(action);
        wake();
        assert.equal((await result).code, code);
        assert.equal(fixture.state().phase, 'cancelled');
        assert.deepEqual(fixture.events, []);
    });
}
