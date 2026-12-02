// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {scopeAfter} from './helpers/js-scope.mjs';

const source = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/circuit-tab.jsx', import.meta.url), 'utf8');
const body = scopeAfter(source, 'async loadExamples ()');

test('the checked-in Circuit Gallery uses the same loader as the overlay', () => {
    const mirror = readFileSync(new URL('../packages/scratch-gui/src/components/tw-pseudocode/circuit-tab.jsx', import.meta.url), 'utf8');
    assert.equal(scopeAfter(mirror, 'async loadExamples ()'), body);
});

test('a malformed Circuit Gallery index is reported and the next open retries it', async () => {
    const example = {id: '01-blink'};
    for (const [badIndex, restoredIndex] of [
        [{message: 'temporarily unavailable'}, [example]],
        [{examples: {length: 1}}, {examples: [example]}],
        [null, [example]]
    ]) {
        let requests = 0;
        const loadExamples = new Function('fetch', 'pt', `return async function () ${body}`)(async url => {
            assert.equal(url, 'examples/index.json');
            return {ok: true, json: async () => requests++ ? restoredIndex : badIndex};
        }, (_locale, key, {message}) => `${key}: ${message}`);
        const host = {props: {locale: 'en'}, state: {}, _markReactUpdate () {}, setState (update) {
            Object.assign(this.state, typeof update === 'function' ? update(this.state) : update);
        }};

        assert.equal(await loadExamples.call(host), null);
        assert.match(host.state.examplesError, /^examples\.notVendored:/);
        assert.equal(host.state.examples, undefined);
        assert.deepEqual(await loadExamples.call(host), [example]);
        assert.equal(host.state.examplesError, null);
        assert.deepEqual(await loadExamples.call(host), [example]);
        assert.equal(requests, 2);
    }
});
