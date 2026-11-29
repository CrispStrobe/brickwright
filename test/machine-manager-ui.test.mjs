// The Machine Manager UI wiring (design §4.6): the code-tab device dropdown's
// "Manage machines…" entry opens a library modal that runs a saved machine
// through the shared runMachineConfig bridge (so its screen/keyboard land in the
// Widgets pane). The modal + store logic are covered behaviourally in
// bw-machines.test.mjs. The JSX wiring is checked as source; its actual run
// handler is executed with controlled machine and browser edges below.

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname, join} from 'node:path';
import {scopeAfter} from './helpers/js-scope.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const O = p => readFileSync(join(HERE, '../overlay/scratch-gui/src', p), 'utf8');

test('the device dropdown offers "Manage machines…" and routes it to the modal', () => {
    const src = O('components/tw-pseudocode/pseudocode-importer.jsx');
    assert.match(src, /value="__manage__"/, 'a Manage-machines option is offered');
    // Selecting it opens the modal and does NOT change the device.
    assert.match(src, /deviceId === '__manage__'/, 'setDevice special-cases the manage entry');
    assert.match(src, /bw-open-machine-manager/, 'it dispatches the open event');
});

test('gui.jsx renders the manager, wired to the store and the run bridge', async () => {
    const src = O('components/gui/gui.jsx');
    assert.match(src, /addEventListener\('bw-open-machine-manager'/, 'gui listens for the open event');
    assert.match(src, /<MachineManager\b/, 'gui renders the MachineManager');
    assert.match(src, /getMachineStore\(\)/, 'it passes the shared store');
    const handler = scopeAfter(src, 'onRun={async (cfg, opts) =>').slice(1, -1);
    const calls = [];
    const events = [];
    const tabs = [];
    const started = {detail: {kind: 'i8086'}};
    const vm = {runtime: {}};
    const run = new Function('runMachineConfig', 'vm', 'window', 'CustomEvent', 'props', 'CODE_TAB_INDEX',
        `return (${handler});`)(
        async (cfg, opts) => { calls.push({cfg, opts}); return started; },
        vm, {dispatchEvent: event => events.push(event)},
        class { constructor (type, {detail}) { Object.assign(this, {type, detail}); } },
        {onActivateTab: index => tabs.push(index)}, 7);
    const cfg = {machine: 'i8086', title: 'Imported machine'};
    const fetcher = async () => ({bytes: Uint8Array.of(1)});
    assert.equal(await run(cfg, {fetcher}), started);
    assert.equal(calls[0].cfg, cfg, 'the initial run uses the imported configuration');
    assert.equal(calls[0].opts.fetcher, fetcher, 'the initial run retains its imported media');
    assert.equal(events[0].type, 'bw-code-machine-selected');
    assert.equal(events[0].detail.config, cfg);

    const prepared = {config: {machine: 'i8086', title: 'Rebuilt machine'}, fetcher: async () => ({bytes: Uint8Array.of(2)})};
    const signal = new AbortController().signal;
    const rebuilds = [];
    const code = {text: 'initial C source', dosSourceName: 'SOURCE.C', compilerTarget: 'i8086-smallc',
        rebuild: async (source, actualSignal) => { rebuilds.push({source, signal: actualSignal}); return prepared; }};
    assert.equal(await run(cfg, {fetcher, code}), started);
    assert.equal(calls[1].cfg, cfg);
    assert.equal(calls[1].opts.fetcher, fetcher);
    assert.deepEqual(calls[1].opts.dosSource, {name: 'SOURCE.C', text: code.text});
    assert.equal(events[1].type, 'bw-library-code');
    assert.deepEqual(tabs, [7]);
    assert.equal(await vm.runtime.bwLibraryCode.run('edited C source', {signal}), started);
    assert.deepEqual(rebuilds, [{source: 'edited C source', signal}]);
    assert.equal(calls[2].cfg, prepared.config, 'rerunning Code uses its rebuilt configuration');
    assert.equal(calls[2].opts.fetcher, prepared.fetcher, 'rebuilt media replaces the initial fetcher');
    assert.equal(calls[2].opts.signal, signal);
    assert.deepEqual(calls[2].opts.dosSource, {name: 'SOURCE.C', text: 'edited C source'});
    assert.equal(calls[2].opts.smallCSource, 'edited C source');
});

test('the modal uses the store + importers and runs a machine', () => {
    const src = O('components/tw-pseudocode/machine-manager.jsx');
    assert.match(src, /fromMediaManifest|fromDosboxConf/, 'import routes are available');
    assert.match(src, /store\.list\(\)/, 'it lists the library from the store');
    assert.match(src, /store\.put\(/, 'import saves to the store');
    assert.match(src, /onRun\(/, 'Run hands the config to the boot bridge');
});
