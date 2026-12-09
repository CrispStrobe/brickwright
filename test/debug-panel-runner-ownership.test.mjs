// A replaced debug runner that is still inside its attach await must not
// publish its late attaching/ready phase over the replacement's running phase
// (the debug-history browser gate's intermittent disabled-Pause timeout).
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {scopeAfter} from './helpers/js-scope.mjs';
import {createRunnerOwnership} from '../overlay/scratch-gui/src/lib/bw-debug/runner-ownership.js';

const panelSource = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/debug-panel.jsx', import.meta.url), 'utf8');
const runnerSource = readFileSync(new URL('../overlay/scratch-gui/src/lib/bw-debug/debug-runner.js', import.meta.url), 'utf8');

test('a replaced runner finishing its attach late cannot overwrite the replacement phase', () => {
    const ownership = createRunnerOwnership();
    const ui = [];
    // Default Z80 bench: runner A starts and awaits its BBC BASIC fetch.
    const a = ownership.claim();
    const publishA = ownership.guard(a, phase => ui.push(['A', phase]));
    publishA('attaching');
    // The assembled ROM arrives: A is torn down and B replaces it.
    ownership.release();
    const b = ownership.claim();
    const publishB = ownership.guard(b, phase => ui.push(['B', phase]));
    publishB('attaching');
    publishB('running');
    // A's fetch resolves only now.
    publishA('ready');
    assert.deepEqual(ui.at(-1), ['B', 'running']);
    assert.deepEqual(ui.filter(([who]) => who === 'A'), [['A', 'attaching']]);
    assert.equal(ownership.isCurrent(a), false);
    assert.equal(ownership.isCurrent(b), true);
});

test('release without a replacement silences the torn-down runner too', () => {
    const ownership = createRunnerOwnership(), seen = [];
    const claim = ownership.claim();
    const publish = ownership.guard(claim, v => seen.push(v));
    publish(1);ownership.release();publish(2);
    assert.deepEqual(seen, [1]);
    assert.equal(ownership.isCurrent(claim), false);
    assert.equal(ownership.isCurrent(null), false);
});

test('the panel wires every runner notification and adoption through its claim', () => {
    assert.match(panelSource, /this\._runnerPromise = this\._createRunner\(this\._runnerOwnership\.claim\(\)\)/);
    const teardownStart = panelSource.indexOf('    _teardownRunner (mediaBoot = null, replacementBoard = null) {');
    const teardownEnd = panelSource.indexOf('    async runner ()', teardownStart);
    const teardown = panelSource.slice(teardownStart, teardownEnd);
    assert.ok(teardownStart >= 0 && teardownEnd > teardownStart);
    assert.match(teardown, /this\._runnerPromise = null;[\s\S]*this\._runnerOwnership\.release\(\);/);
    assert.match(panelSource, /onChange: this\._runnerOwnership\.guard\(claim, \(ui\) =>/);
    assert.match(panelSource, /ownsRunner: \(\) => this\._runnerOwnership\.isCurrent\(claim\)/);
    assert.match(panelSource, /if \(!this\._runnerOwnership\.isCurrent\(claim\)\) return runner;\s+idePublication = codeIdeSessionFor\(vm\)\.register\(/);
    assert.match(panelSource, /this\._ideDebug = idePublication;\s+if \(this\.props\.onRunnerChange\)/);
    assert.equal((panelSource.match(/this\._runnerPromise = this\._createRunner\(/g) || []).length, 1);
});

test('a destroyed runner publishes nothing', () => {
    assert.match(runnerSource, /function emit\(\) \{[^}]*?if \(destroyed\) return undefined;/);
    assert.match(runnerSource, /function emitLive\(\) \{\s+if \(destroyed\) return undefined;/);
});

function flagDuringRomLoadFixture (loadPolicy = async () => ({
    runnerCompilesProjectBlocks: () => false,
    selectDebugTargetKind: () => 'z80'
})) {
    const greenFlag = scopeAfter(panelSource, 'async onGreenFlag () {')
        .replace(/await import\([\s\S]*?debug-runner\.js'\)/, 'await loadPolicy()');
    const Panel = new Function('loadPolicy', `return class {
        async onGreenFlag () ${greenFlag}
        async _onMediaLoad (e) ${scopeAfter(panelSource, 'async _onMediaLoad (e) {')}
        syncProjectTokens (prevProps, initial) ${scopeAfter(panelSource, 'syncProjectTokens (prevProps, initial) {')}
    }`)(loadPolicy);
    const host = new Panel();
    const flags = [];
    const completions = [];
    host.props = {runToken: 1};
    host.state = {kind: 'z80'};
    host.onStart = () => flags.push(host.props.runToken);
    host.onStop = () => {
        host._mediaBoot?.cancel();
        host._mediaBoot = null;
        host._stopGeneration = (host._stopGeneration || 0) + 1;
    };
    const flag = (token, runMachineOnFlag = true) => {
        host.props = {runToken: token, runMachineOnFlag};
        return host.onGreenFlag();
    };
    const attach = name => {
        const ready = Promise.withResolvers();
        host._bootFromMedia = e => {
            let current = true;
            const boot = {event: e, isCurrent: () => current && host._mediaBoot === boot,
                completion: {resolve: () => completions.push(name)},
                cancel: () => { current = false; }};
            host._mediaBoot?.cancel();
            host._mediaBoot = boot;
            return ready.promise;
        };
        const closed = host._onMediaLoad({detail: {name}});
        return async (accepted = true) => {
            ready.resolve(accepted);
            await closed;
        };
    };
    return {host, flags, completions, flag, attach};
}

test('flags clicked during a mounted ROM load wait and only the latest starts afterward', async () => {
    const f = flagDuringRomLoadFixture();
    const finish = f.attach('ROM');
    await f.flag(2);
    await f.flag(3);
    assert.deepEqual(f.flags, []);
    await finish();
    assert.deepEqual(f.flags, [3]);
    assert.deepEqual(f.completions, ['ROM']);
});

for (const outcome of ['Stop', 'replacement', 'refusal', 'disabled machine run']) {
    test(`a queued flag is discarded after a ROM load ends in ${outcome}`, async () => {
        const f = flagDuringRomLoadFixture();
        const finish = f.attach('ROM');
        await f.flag(2);
        if (outcome === 'Stop') f.host.onStop();
        const replacement = outcome === 'replacement' ? f.attach('replacement ROM') : null;
        if (outcome === 'disabled machine run') f.host.props.runMachineOnFlag = false;
        await finish(outcome !== 'refusal');
        if (replacement) await replacement();
        assert.deepEqual(f.flags, []);
    });
}

test('a flag waiting on the runner module queues behind a ROM load that starts meanwhile', async () => {
    const gate = Promise.withResolvers();
    const f = flagDuringRomLoadFixture(() => gate.promise);
    const flag = f.flag(2);
    const finish = f.attach('ROM');
    gate.resolve({runnerCompilesProjectBlocks: () => false, selectDebugTargetKind: () => 'z80'});
    await flag;
    assert.deepEqual(f.flags, []);
    await finish();
    assert.deepEqual(f.flags, [2]);
});
