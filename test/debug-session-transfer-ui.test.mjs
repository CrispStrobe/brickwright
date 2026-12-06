import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DEBUG_SESSION_SNAPSHOT_CODEC, structuredSessionSnapshotCodec} from
    '../overlay/scratch-gui/src/lib/bw-debug/session-snapshot-codec.js';
import {createDebugRunner} from '../overlay/scratch-gui/src/lib/bw-debug/debug-runner.js';
import {createDebuggerSessionBundle} from '../overlay/scratch-gui/src/lib/bw-debug/session-bundle.js';
import {createDebugRecorder} from '../overlay/scratch-gui/src/lib/bw-debug/recorder.js';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const panel = read('overlay/scratch-gui/src/components/tw-pseudocode/debug-panel.jsx');
const transfer = read('overlay/scratch-gui/src/components/tw-pseudocode/debug-session-transfer.jsx');
const runner = read('overlay/scratch-gui/src/lib/bw-debug/debug-runner.js');

test('portable snapshot codec round-trips binary state and rejects executable objects', async () => {
    assert.equal(DEBUG_SESSION_SNAPSHOT_CODEC, 'brickworks-structured-v1');
    const snapshot = {ticks: 5n, ram: Uint8Array.of(1, 2), words: Uint16Array.of(0x1234),
        nested: {missing: undefined}};
    const restored = await structuredSessionSnapshotCodec.decode(
        await structuredSessionSnapshotCodec.encode(snapshot));
    assert.deepEqual(restored, snapshot);
    assert.throws(() => structuredSessionSnapshotCodec.encode({date: new Date()}), /plain objects/);
});

test('recorder hydration preserves an evicted absolute input cursor', () => {
    const recorder = createDebugRecorder({initialInputCursor: 7});
    const input = recorder.appendInput({schema: 1, cursor: 7, producer: 'keys',
        time: {ticks: 10, domain: 'cpu'}, payload: {key: 1}});
    assert.equal(input.cursor, 7);
    recorder.createCheckpoint({schema: 1, eventCursor: 12, inputCursor: 8,
        time: {ticks: 10, domain: 'cpu'}, snapshot: {}});
    assert.equal(recorder.retention().inputBaseCursor, 7);
    assert.equal(recorder.retention().nextInputCursor, 8);
});

test('browser session transport has stable upload, download and visible-status hooks', () => {
    for (const hook of ['data-debug-session-transfer', 'data-debug-session-export',
        'data-debug-session-import', 'data-debug-session-transfer-status']) {
        assert.ok(transfer.includes(hook), `missing browser hook ${hook}`);
    }
    assert.match(transfer, /accept="\.bwdebug,application\/json"/);
    assert.match(transfer, /event\.target\.value = ''/,
        'choosing the same rejected file again must still fire change');
    assert.match(panel, /await runner\.exportDebugSession\(\)/);
    assert.match(panel, /await runner\.importDebugSession\(text, current\)/);
    assert.match(transfer, /role=\{status\.accepted === false \? 'alert' : 'status'\}/);
});

test('runner stages and validates an import completely before its one history commit', () => {
    const start = runner.indexOf('async importDebugSession (text,');
    const end = runner.indexOf('activeDebugBranch:', start);
    const body = runner.slice(start, end);
    assert.match(body, /importDebuggerSessionBundle\(\{bundle, codecs: sessionCodecs/);
    const prepare = body.indexOf('const importedRecorder = createDebugRecorder({');
    const commit = body.indexOf('activeBranchPayload = activated.recording');
    assert.ok(prepare >= 0 && commit > prepare);
    assert.match(body.slice(prepare, commit), /importedRecorder\.createCheckpoint/);
    assert.match(body.slice(prepare, commit), /importedRecorder\.appendInput\(input\)/);
    assert.match(body.slice(prepare, commit), /importedStore\.fork\(\{branchId: id, parentBranchId: parentId/);
    assert.doesNotMatch(body, /session-import-(?:branch-topology|input-log)-unsupported/);
    assert.match(body, /session-import-recording-active/);
    assert.match(body, /text\.length > 48 \* 1024 \* 1024/);
    assert.doesNotMatch(body.slice(0, commit), /target\.restoreCheckpoint/,
        'validation and staging must not mutate the live target');
    const committed = body.slice(commit);
    assert.match(committed, /debugFoundation\.timeline\.clear\(\)/,
        'a committed import must not retain a selection from the prior timeline');
    assert.match(committed, /debugTimingWaveform\.clear\(\)/,
        'a committed import must not retain waveform selection or samples from the prior session');
});

const defer = () => {
    let resolve;
    const promise = new Promise(finish => {resolve = finish;});
    return {promise, resolve};
};

function importPanel () {
    const start = panel.indexOf('    _cancelSessionImport () {');
    const end = panel.indexOf('    onBisectionMarkGood ()', start);
    const Panel = new Function(`return class { ${panel.slice(start, end)} };`)();
    const identity = {};
    const initialRunner = {debugEditIdentity: () => identity, importDebugSession: () => assert.fail('stale import reached the runner')};
    return Object.assign(new Panel(), {_hddDownloadMounted: true,
        state: {runner: initialRunner}, setState(patch) { Object.assign(this.state, patch); },
        _invalidateHddDownload() { this.invalidatedDisk = true; }});
}

test('replacing the debugger while a session file is being read leaves the new session and disk untouched', async () => {
    const host = importPanel();
    const read = defer();
    const pending = host.onDebugSessionImport({text: () => read.promise});
    host._cancelSessionImport();
    host.state.runner = {debugEditIdentity: () => ({}), importDebugSession: () => assert.fail('wrong runner')};
    read.resolve('old session');
    await pending;
    assert.equal(host.invalidatedDisk, undefined);
    assert.equal(host.state.sessionTransferStatus, null);
});

test('a second import owns the result and validation callback while the old request unwinds', async () => {
    const host = importPanel();
    const first = defer();
    const second = defer();
    const calls = new Map();
    host.state.runner.importDebugSession = (text, current) => {
        calls.set(text, current);
        return (text === 'first' ? first : second).promise;
    };
    const pending = host.onDebugSessionImport({text: async () => 'first'});
    await Promise.resolve();
    assert.equal(calls.get('first')(), true);
    const latest = host.onDebugSessionImport({text: async () => 'second'});
    await Promise.resolve();
    assert.equal(calls.get('first')(), false);
    assert.equal(calls.get('second')(), true);
    second.resolve({accepted: true});
    await latest;
    first.resolve({accepted: false, reason: 'stale'});
    await pending;
    assert.equal(host.state.sessionTransferStatus.message, 'Session imported');
});

for (const label of ['active', 'retirement', 'Stop', 'new import request']) {
    const title = label === 'active' ? 'a verified bundle still commits on the current runner' :
        `real bundle validation cannot commit after ${label}`;
    test(title, async t => {
        const codecs = {[DEBUG_SESSION_SNAPSHOT_CODEC]: structuredSessionSnapshotCodec};
        const bundle = await createDebuggerSessionBundle({
            firmware: new Uint8Array(), source: '', codecs, trace: [], inputs: [],
            branches: [{branchId: 'external', parentBranchId: null, eventCursor: 0, active: true}],
            checkpoints: [{id: 1, eventCursor: 0, inputCursor: 0, time: {ticks: 0, domain: 'cpu'},
                codec: DEBUG_SESSION_SNAPSHOT_CODEC, snapshot: {target: {}}}]
        });
        let owned = true;
        let current = true;
        const runner = createDebugRunner({targetKind: 'z80', ownsRunner: () => owned});
        t.after(() => runner.destroy());
        const initial = runner.debugBranchSummaries();
        const digest = crypto.subtle.digest.bind(crypto.subtle);
        const gate = defer();
        const entered = defer();
        t.mock.method(crypto.subtle, 'digest', async (...args) => {
            entered.resolve();
            await gate.promise;
            return digest(...args);
        });
        const pending = runner.importDebugSession(JSON.stringify(bundle), () => current);
        await entered.promise;
        if (label === 'Stop') runner.stop();
        else if (label === 'retirement') owned = false;
        else if (label === 'new import request') current = false;
        gate.resolve();
        const result = await pending;
        if (label === 'active') {
            assert.equal(result.accepted, true, result.reason);
            assert.equal(runner.activeDebugBranch().branchId, 'external');
        } else {
            assert.equal(result.code, 'session-import-stale');
            assert.deepEqual(runner.debugBranchSummaries(), initial);
        }
    });
}
