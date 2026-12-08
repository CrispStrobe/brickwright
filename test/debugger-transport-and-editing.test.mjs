// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {scopeAfter} from './helpers/js-scope.mjs';
import {hex8, hex16} from '../overlay/scratch-gui/src/lib/bw-debug/trace.js';
import {memorySessionCurrent, memoryPage, memoryJump, parseDebugHex}
    from '../overlay/scratch-gui/src/lib/bw-debug/memory-view.js';

const root = new URL('../overlay/scratch-gui/src/', import.meta.url);
const panelSource = readFileSync(new URL('components/tw-pseudocode/debug-panel.jsx', root), 'utf8');
const drawerSource = readFileSync(new URL('components/tw-pseudocode/debug-drawer.jsx', root), 'utf8');

function evaluate (source, signature, bindings = {}) {
    return new Function(...Object.keys(bindings),
        `return ({ ${signature} ${scopeAfter(source, signature)} });`)(...Object.values(bindings));
}

function panelFixture (declaredSteps, start = async () => true) {
    const calls = [];
    const panel = {
        props: {vm: {}}, state: {ui: {phase: 'idle'}, speed: 1},
        setState(update) { Object.assign(this.state, update); },
        _invalidateHddDownload() {},
        async onStart ({paused, isCurrent}) {
            calls.push(['start', paused]);
            const started = await start();
            if (isCurrent() && started) this.setState({ui: {phase: 'paused'}});
            return started;
        },
        runner () {
            return this._runnerPromise ||= Promise.resolve({
                state: () => ({phase: this.state.ui.phase, capabilities: {steps: declaredSteps}}),
                step: kind => calls.push(['step', kind])
            });
        },
        ...evaluate(panelSource, 'async onStep ()'),
        ...evaluate(panelSource, 'stepKind (capabilities)'),
        ...evaluate(panelSource, 'onSpeed (e)')
    };
    return {panel, calls};
}

for (const [capabilities, expected] of [[['block', 'insn'], 'block'], [['insn'], 'insn'], [['cycle'], null]]) {
    test(`idle Debugger Step attaches paused and chooses the supported ${expected || 'forward capability'}`, async () => {
        const {panel, calls} = panelFixture(capabilities);
        await panel.onStep();
        assert.deepEqual(calls, expected ? [['start', true], ['step', expected]] : [['start', true]]);
        assert.equal(panel._stepRequest, null);
    });
}

test('Step leaves running and superseded debugger sessions alone', async () => {
    const startup = Promise.withResolvers();
    const {panel, calls} = panelFixture(['insn'], () => startup.promise);
    panel.state.ui.phase = 'running';
    await panel.onStep();
    assert.deepEqual(calls, []);
    panel.state.ui.phase = 'idle';
    const pending = panel.onStep();
    await panel.onStep();
    assert.deepEqual(calls, [['start', true]], 'duplicate Step during attach');
    panel._stopGeneration = 1;
    startup.resolve(true);
    await pending;
    assert.deepEqual(calls, [['start', true]]);
});

test('speed chosen before boot is retained and invalid options leave it unchanged', () => {
    const {panel, calls} = panelFixture(['insn']);
    panel.onSpeed({target: {value: '4'}});
    assert.equal(panel.state.speed, 4);
    panel.state.runner = {setSpeed: value => calls.push(value)};
    panel.onSpeed({target: {value: '0.5'}});
    panel.onSpeed({target: {value: 'unexpected'}});
    assert.equal(panel.state.speed, 0.5);
    assert.deepEqual(calls, [0.5]);
});

function editFixture (promptAsync) {
    const writes = [];
    const runner = {debugEditIdentity: () => runner, writeMem: (...args) => { writes.push(args); }};
    const drawer = {props: {runner, ui: {phase: 'paused'}}, state: {open: true}, memoryViewMounted: true,
        setState(patch) { Object.assign(this.state, patch); }, tx: key => key,
        ...evaluate(drawerSource, 'promptCurrent (runner, identity)'),
        ...evaluate(drawerSource, 'async askAddress (runner, label, fallback, apply, maximum = 0xFFFF)', {promptAsync, parseDebugHex}),
        ...evaluate(drawerSource, 'async editRegister (name, value, where, runner = this.props.runner)',
            {promptAsync, parseDebugHex, hex8, hex16})};
    return {drawer, runner, writes};
}

test('hex prompts reject malformed prefixes and values outside the declared width', async () => {
    for (const invalid of ['7fjunk', '0x-1', '100', '  ', '1e+1']) {
        const {drawer, writes} = editFixture(async () => invalid);
        await drawer.editRegister('A', 0x01, {space: 'sfr', addr: 0xe0});
        assert.deepEqual(writes, []);
        assert.equal(drawer.state.regWriteError, 'invalidHex', invalid);
    }
});

test('a 32-bit address prompt pads and retains the complete address', async () => {
    const {drawer, runner} = editFixture(async (message, value) => {
        assert.equal(value, '00001234');
        return ' 0xfedcba98 ';
    });
    let applied = null;
    await drawer.askAddress(runner, 'PC', 0x1234, address => { applied = address; }, 0xffffffff);
    assert.equal(applied, 0xfedcba98);
});

test('editing 8051 DPTR writes DPH and DPL and leaves the neighboring SFR intact', async () => {
    const {drawer, writes} = editFixture(async () => '0x5a7c');
    await drawer.editRegister('DPTR', 0, {space: 'sfr', addr: 0x83, wide: true});
    assert.deepEqual(writes, [['sfr', 0x83, 0x5a], ['sfr', 0x82, 0x7c]]);
});

for (const retire of [drawer => { drawer.state.open = false; }, drawer => { drawer.props.ui.phase = 'running'; }]) {
    test('a register edit confirmed after its paused drawer is gone does not write', async () => {
        const answer = Promise.withResolvers();
        const {drawer, writes} = editFixture(() => answer.promise);
        const pending = drawer.editRegister('A', 0, {space: 'sfr', addr: 0xe0});
        retire(drawer);
        answer.resolve('42');
        await pending;
        assert.deepEqual(writes, []);
    });
}

test('invalid memory limits time out neither paging nor address jumps', () => {
    for (const spec of [
        {addressMin: 0, addressMax: 0xff, maxReadBytes: 0},
        {addressMin: 0, addressMax: 0xff, maxReadBytes: undefined},
        {addressMin: 0x80, addressMax: 0x20, maxReadBytes: 16}
    ]) {
        assert.equal(memoryPage(spec), null);
        assert.equal(memoryJump(spec, '10'), null);
    }
});

test('changing the memory space, page or visibility invalidates a pending prompt', () => {
    const selection = {runner: {}, capabilities: {}, spacesDeclared: true, space: 'sfr', page: 0, visible: true};
    assert.equal(memorySessionCurrent(selection, selection), true);
    for (const delta of [{space: 'iram'}, {page: 1}, {visible: false}]) {
        assert.equal(memorySessionCurrent(selection, {...selection, ...delta}), false);
    }
});

test('raw firmware uses instruction stepping even on engines with a Blocks step', async () => {
    const {panel, calls} = panelFixture(['block', 'insn']);
    panel._userFirmware = {name: 'program.hex'};
    await panel.onStep();
    assert.deepEqual(calls, [['start', true], ['step', 'insn']]);
});

test('the actual Z80 debugger session applies the chosen speed before boot and after restart', async () => {
    const {createDebugRunner} = await import('../overlay/scratch-gui/src/lib/bw-debug/debug-runner.js');
    const runner = createDebugRunner({targetKind: 'z80',
        bootMedia: {slot: 'rom', bytes: Uint8Array.of(0x00, 0xc3, 0, 0), name: 'loop'}});
    try {
        runner.setSpeed(4);
        await runner.start({paused: true});
        assert.equal(runner.state().phase, 'paused', runner.state().message);
        assert.equal(runner.state().session.speed, 4);
        runner.setSpeed(0.5);
        assert.equal(runner.state().session.speed, 0.5);
        runner.stop();
        await runner.start({paused: true});
        assert.equal(runner.state().session.speed, 0.5);
    } finally {
        runner.destroy();
    }
});
