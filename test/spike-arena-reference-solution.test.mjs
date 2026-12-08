// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {loadSolution, loadUnit} from '../overlay/scratch-gui/src/lib/spike-arena/arena-units.js';
import {scopeAfter} from './helpers/js-scope.mjs';

const source = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/spike-arena-pane.jsx', import.meta.url), 'utf8');
const methods = ['cancelReferenceSolution ()', 'async loadReferenceSolution ()', 'async selectExecution (execution)',
    'componentDidUpdate (prevProps, prevState)', 'async select (index)', 'onProjectLoaded = async () =>',
    'cancelUnitLoad ()', 'installChallenge (world, intent, selection)']
    .map(signature => `${signature} ${scopeAfter(source, `    ${signature}`)}`).join('\n');

function fixture () {
    const downloads = [], events = [], stops = [];
    const Pane = new Function('loadSolution', 'window', 'CustomEvent', 'ArenaHubBridge', `return class {${methods}};`)(
        (folder, world, {signal}) => loadSolution(folder, world, {signal, fetchImpl: (url, options) => {
            const pending = Promise.withResolvers();
            downloads.push({url, signal: options.signal, ...pending});
            return pending.promise;
        }}), {dispatchEvent: event => events.push(event)}, CustomEvent, class {});
    const world = {id: 'first', solution: 'first.bw'};
    const pane = Object.assign(new Pane(), {world, folder: 'arena/', bridge: {}, vm: {},
        state: {status: 'ready', topology: 'default', execution: 'native', message: '', challenges: [world, {id: 'other'}]},
        setState (update, done) {
            Object.assign(this.state, typeof update === 'function' ? update(this.state) : update);
            done?.();
        },
        t: (key, {error}) => `${key}: ${error}`,
        draw () {},
        props: {},
        stopProgram () {
            this.programIntent = {bridge: this.bridge};
            const pending = Promise.withResolvers();
            stops.push(pending);
            return pending.promise;
        }
    });
    return {pane, downloads, events, stops};
}
const textResponse = text => ({ok: true, text: async () => text});

test('only the latest reference solution is delivered, with its exact source and cancellation signal', async () => {
    const {pane, downloads, events} = fixture();
    const old = pane.loadReferenceSolution();
    const fresh = pane.loadReferenceSolution();
    assert.equal(downloads[0].signal.aborted, true);
    assert.equal(downloads[1].url, 'arena/first.bw');
    downloads[0].resolve(textResponse('old source'));
    downloads[1].resolve(textResponse('fresh source'));
    await Promise.all([old, fresh]);
    assert.equal(events.length, 1);
    const [{detail}] = events;
    assert.equal(detail.code, 'fresh source');
    assert.equal(detail.source, 'spike-arena:first');
    assert.equal(detail.signal, downloads[1].signal);
    assert.equal(detail.isCurrent(), true);
    detail.onComplete({ok: true});
    assert.equal(pane.referenceSolution, null);
});

test('changing challenges aborts the solution before arena teardown finishes', async () => {
    const {pane, downloads, events, stops} = fixture();
    const pending = pane.loadReferenceSolution();
    const selecting = pane.select(1);
    assert.equal(downloads[0].signal.aborted, true);
    downloads[0].resolve(textResponse('old challenge'));
    await pending;
    assert.deepEqual(events, []);
    stops[0].resolve();
    await selecting;
    assert.equal(pane.state.index, 1);
});

for (const [label, change] of [
    ['the project changes', pane => pane.onProjectLoaded()],
    ['the VM changes', pane => {
        pane.props.vm = {};
        pane.componentDidUpdate({vm: {}}, pane.state);
    }],
    ['the hub topology changes', pane => {
        const previous = {...pane.state};
        pane.state.topology = 'six-motors';
        pane.componentDidUpdate(pane.props, previous);
    }]
]) {
    test(`a queued reference solution is invalidated when ${label}`, async () => {
        const {pane, downloads, events} = fixture();
        const loading = pane.loadReferenceSolution();
        downloads[0].resolve(textResponse('queued code'));
        await loading;
        assert.equal(events[0].detail.isCurrent(), true);
        await change(pane);
        assert.equal(events[0].detail.signal.aborted, true);
        assert.equal(events[0].detail.isCurrent(), false);
        events[0].detail.onComplete({ok: false, message: 'obsolete error'});
        assert.equal(pane.state.message, '');
    });
}

test('only current reference-solution errors are shown, including rejected Code imports', async () => {
    const {pane, downloads, events} = fixture();
    const old = pane.loadReferenceSolution();
    const fresh = pane.loadReferenceSolution();
    downloads[0].reject(new Error('stale HTTP error'));
    await old;
    assert.equal(pane.state.message, '');
    downloads[1].resolve(textResponse('current code'));
    await fresh;
    events[0].detail.onComplete({ok: false, message: 'Blocks import failed'});
    assert.equal(pane.state.message, 'solutionFailed: Blocks import failed');
    const retry = pane.loadReferenceSolution();
    assert.equal(pane.state.message, '');
    downloads[2].resolve(textResponse('retried code'));
    await retry;
    events[1].detail.onComplete({ok: true});
    assert.equal(pane.state.message, '');
});

test('a loading or template-free arena cannot request a reference solution', async () => {
    const {pane, downloads} = fixture();
    pane.state.status = 'loading';
    await pane.loadReferenceSolution();
    pane.state.status = 'ready';
    pane.world = {id: 'sandbox'};
    await pane.loadReferenceSolution();
    assert.deepEqual(downloads, []);
});

test('the newest execution choice wins even if an older stop finishes later', async () => {
    const {pane, stops} = fixture();
    pane.state.topology = 'dual-ultrasonic';
    const first = pane.selectExecution('nuttx');
    const latest = pane.selectExecution('micropython');
    stops[1].resolve();
    await latest;
    stops[0].resolve();
    await first;
    assert.equal(pane.state.execution, 'micropython');
    assert.equal(pane.state.topology, 'default');
});

test('a failed execution teardown reports its error and keeps the selected backend', async () => {
    const {pane, stops} = fixture();
    const pending = pane.selectExecution('nuttx');
    stops[0].reject(new Error('Firmware shutdown failed'));
    await pending;
    assert.equal(pane.state.execution, 'native');
    assert.equal(pane.state.message, 'executionSwitchFailed: Firmware shutdown failed');
});


test('an aborted unit manifest does not fan out into challenge downloads', async () => {
    const controller = new AbortController();
    const urls = [];
    const result = loadUnit('test-unit', {signal: controller.signal, fetchImpl: async (url, options) => {
        urls.push(url);
        assert.equal(options.signal, controller.signal);
        return {ok: true, json: async () => {
            controller.abort();
            return {id: 'test-unit', challenges: ['one', 'two']};
        }};
    }});
    await assert.rejects(result, {name: 'AbortError'});
    assert.deepEqual(urls, ['static/spike-arena/test-unit/unit.json']);
});

test('a unit with no challenges is refused before it reaches the pane', async () => {
    await assert.rejects(loadUnit('empty', {fetchImpl: async () => ({
        ok: true, json: async () => ({id: 'empty', challenges: []})
    })}), /empty challenge list/);
});
