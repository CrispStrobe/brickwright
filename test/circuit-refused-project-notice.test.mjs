// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {scopeAfter} from './helpers/js-scope.mjs';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const path = 'overlay/scratch-gui/src/components/tw-pseudocode/circuit-tab.jsx';
const source = read(path);

test('refused project notifications do not republish or reload the current circuit', () => {
    assert.equal(read('packages/scratch-gui/src/components/tw-pseudocode/circuit-tab.jsx'), source);
    const start = source.indexOf('        this._onBundleLoaded = event => {');
    const end = source.indexOf("        window.addEventListener('bw-project-bundle-loaded'", start);
    assert.ok(start >= 0 && end > start, 'actual bundle listener exists');
    const construct = new Function('localStorage', 'getCircuitProjectGeneration', 'readCardiacWorkspaceActive',
        `return function () { ${source.slice(start, end)} return this._onBundleLoaded; };`);
    const accesses = [];
    const storage = {getItem(key) { accesses.push(['get', key]); return key === 'bw-circuit-autosave' ? '{"parts":[],"wires":[]}' : null; },
        setItem(key) { accesses.push(['set', key]); }};
    const changes = [];
    const owner = {props: {vm: {runtime: {}}}, _markReactUpdate() { changes.push('mark'); },
        setState(value) { changes.push(['state', value]); }, _applyToLiveCircuit(value) { changes.push(['apply', value]); },
        activateCp1Circuit() {}, _onCardiacCodeSelection() {}};
    owner._cancelPendingExamples = new Function('galleryRequest = null', scopeAfter(source, '_cancelPendingExamples = (galleryRequest = null) => {').slice(1, -1));
    const listener = construct(storage, () => 1, () => false).call(owner);
    const request = {};
    let cancelled = 0;
    owner._galleryExampleRequest = request;
    owner._wiredExample = {media: {bootCompletion: {cancel: () => { cancelled++; }}}};
    for (const outcome of ['future', 'invalid', 'storage-failed']) {
        listener({detail: {outcome}});
        assert.deepEqual(accesses, [], `${outcome} must not touch circuit storage`);
        assert.deepEqual(changes, [], `${outcome} must not republish the existing circuit`);
        assert.equal(owner._galleryExampleRequest, request);
        assert.equal(cancelled, 0);
    }
    listener({detail: {outcome: 'loaded'}});
    assert.equal(owner._galleryExampleRequest, null);
    assert.equal(owner._wiredExample, null);
    assert.equal(cancelled, 1);
    assert.ok(accesses.some(([action, key]) => action === 'get' && key === 'bw-circuit-autosave'));
    assert.ok(changes.some(([action]) => action === 'apply'), 'successful load still publishes');
});
