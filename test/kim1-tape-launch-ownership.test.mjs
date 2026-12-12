// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {balancedFrom} from './helpers/js-scope.mjs';

const source = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/circuit-tab.jsx',
    import.meta.url), 'utf8');
const declaration = /^    loadKim1TapeCircuit (\([^\n]*\)) \{/m.exec(source);
assert.ok(declaration);
const [signature, parameters] = declaration;
const body = balancedFrom(source, declaration.index + signature.length - 1, '{', '}');
const loader = new Function('window', 'setTimeout', 'clearTimeout', 'startKim1ExpansionTape',
    `return function ${parameters} ${body};`);

function fixture () {
    const request = new AbortController();
    const window = new EventTarget();
    const timers = new Map();
    const scheduled = [];
    const calls = [];
    const partId = 'kim1';
    const tape = {program: '0200: A9 01'};
    const runtime = {circuitModel: {getPart: () => undefined}};
    const load = loader(window, (callback, delay) => {
        const timer = {};
        timers.set(timer, callback);
        scheduled.push(delay);
        return timer;
    }, timer => timers.delete(timer), (...args) => calls.push(['start', ...args]));
    window.addEventListener('bw-kim1-control', event => calls.push(['control', event.detail]));
    const host = {props: {vm: {runtime}}, state: {}, setState: next => Object.assign(host.state, next)};
    const circuitData = {parts: [{id: partId}]};
    const board = {getDeviceState: () => ({})};
    let current = true;
    const result = load.call(host, circuitData, partId, tape, {circuitData}, {
        signal: request.signal, isCurrent: () => current
    });
    return {
        result, calls, scheduled, board, tape, partId, timers,
        abort: () => request.abort(), supersede: () => { current = false; },
        ready () {
            const part = {params: {program: tape.program}};
            runtime.circuitModel.getPart = () => part;
            runtime.circuitBoard = board;
            window.dispatchEvent(new Event('bw-board-ready'));
        },
        advance () {
            for (const [timer, callback] of [...timers]) {
                if (timers.delete(timer)) callback();
            }
        }
    };
}

test('current KIM-1 tape waits for the board and then starts exactly once', async () => {
    const f = fixture();
    assert.deepEqual(f.calls, []);
    f.ready();
    f.ready();
    assert.deepEqual(f.scheduled, [15000, 0]);
    assert.deepEqual(f.calls, []);
    f.advance();
    assert.equal(await f.result, true);
    assert.deepEqual(f.calls, [['start', f.board, f.partId, f.tape],
        ['control', {board: f.board, partId: f.partId, run: true}]]);
    assert.equal(f.timers.size, 0);
});

for (const state of ['before board ready', 'after board ready', 'superseded']) {
    const reason = state === 'superseded' ? 'a newer selection takes over' : `cancelled ${state}`;
    test(`the KIM-1 tape stays idle when ${reason}`, async () => {
        const f = fixture();
        if (state !== 'before board ready') f.ready();
        if (state === 'superseded') f.supersede();
        else f.abort();
        f.ready();
        f.advance();
        assert.deepEqual(f.calls, []);
        assert.equal(await f.result, false);
        assert.equal(f.timers.size, 0);
    });
}


test('a current KIM-1 tape reports a board that never becomes ready', async () => {
    const f = fixture();
    const pending = assert.rejects(f.result, /KIM-1 circuit did not become ready/);
    f.advance();
    await pending;
    assert.deepEqual(f.calls, []);
    assert.equal(f.timers.size, 0);
});

test('the gallery keeps cancellable KIM-1 and Microtronic launches on their own paths', async () => {
    const start = source.indexOf('            if (kim1Tape) {\n                if (!(await this.loadKim1TapeCircuit(');
    const end = source.indexOf('            if (directMedia && !wiredFirmware && isCurrent()) {', start);
    assert.ok(start >= 0 && end > start);
    const launch = new Function('kim1Tape', 'kim1Part', 'microtronicPart', 'circuitData', 'nextState',
        'opts', 'isCurrent', 'directMedia', 'cancelled',
        `return (async () => {${source.slice(start, end)} return true; })();`);
    const request = new AbortController();
    const isCurrent = () => !request.signal.aborted;
    const tape = {program: '0200: A9 01'};
    const circuitData = {};
    const nextState = {circuitData};
    const cancelled = Symbol('cancelled');
    const calls = [];
    const host = {
        async loadKim1TapeCircuit (...args) { calls.push(['kim1', ...args]); return false; },
        async loadMicrotronicExampleCircuit (...args) { calls.push(['microtronic', ...args]); return true; }
    };
    assert.equal(await launch.call(host, tape, {id: 'kim1'}, null, circuitData, nextState,
        {signal: request.signal}, isCurrent, null, cancelled), cancelled);
    assert.equal(await launch.call(host, null, null, {id: 'microtronic'}, circuitData, nextState,
        {signal: request.signal}, isCurrent, null, cancelled), true);
    assert.deepEqual(calls, [
        ['kim1', circuitData, 'kim1', tape, nextState, {signal: request.signal, isCurrent}],
        ['microtronic', 'microtronic', nextState, isCurrent, request.signal]
    ]);
});
