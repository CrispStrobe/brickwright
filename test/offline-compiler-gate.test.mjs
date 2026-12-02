import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';

import {isHostedCompilerRequest} from '../scripts/lib/offline-compiler-policy.mjs';
import {findCircuitGalleryExample} from '../scripts/lib/circuit-gallery-example.mjs';

const request = (url, method = 'POST') => ({url: () => url, method: () => method});

test('offline gate blocks only external compiler POSTs', () => {
    const app = 'http://localhost:8617/';
    assert.equal(isHostedCompilerRequest(request('https://stc-compiler.vercel.app/compile'), app), true);
    assert.equal(isHostedCompilerRequest(
        request('http://localhost:8617/static/sdcc-wasm/runtime.json', 'GET'), app), false);
    assert.equal(isHostedCompilerRequest(request('https://example.com/telemetry'), app), false);
    assert.equal(isHostedCompilerRequest(
        request('https://stc-compiler.vercel.app/compile', 'GET'), app), false);
});

test('browser proof retains the zero-request assertion and debugger evidence', async () => {
    const source = await readFile(new URL('../scripts/verify-debug-frames-watch.mjs', import.meta.url), 'utf8');
    assert.match(source, /route\.abort\('blockedbyclient'\)/);
    assert.match(source, /hostedCompilerRequests\.length === 0/);
    assert.match(source, /phase=running/);
    assert.match(source, /data-debug-frames/);
    assert.match(source, /data-step-cycle/);
});

test('listing proof retains cache invalidation and offline linked evidence', async () => {
    const source = await readFile(new URL('../scripts/verify-local-asm-listing.mjs', import.meta.url), 'utf8');
    assert.match(source, /route\.abort\('blockedbyclient'\)/);
    assert.match(source, /hosted\.length === 0/);
    assert.match(source, /main\\\.c:\\d\+:/);
    // The second-listing verdict compares two DOWNLOADED artifacts, never the
    // CodeMirror viewport (which is the same runtime prologue for any two
    // programs and failed identical runs by render timing on 2026-09-05).
    assert.match(source, /text !== linkedRows/);
    assert.equal((source.match(/await downloadListing\(\)/g) || []).length, 2, 'the listing must be downloaded twice');
    assert.doesNotMatch(source, /second !== firstListing/, 'the viewport comparison is gone');
    assert.match(source, /contenteditable/);
});

for (const compact of [false, true]) {
    test(`the ${compact ? 'compact' : 'wide'} Circuit gallery locates the exact offline lesson`, async () => {
        const id = 'arduino-02-blink-without-delay';
        const title = 'Blink Without Delay';
        const actions = [];
        const row = {};
        const more = {first: () => more, click: async () => actions.push('More')};
        const examples = {
            first: () => examples,
            or: alternative => {
                assert.equal(alternative, more);
                return {first: () => ({waitFor: async () => actions.push('toolbar ready')})};
            },
            isVisible: async () => !compact,
            click: async () => actions.push('Examples')
        };
        const page = {
            getByRole: (role, options) => {
                if (role === 'tab') {
                    assert.deepEqual(options, {name: 'Circuit', exact: true});
                    return {click: async () => actions.push('Circuit')};
                }
                assert.equal(role, 'button');
                assert.deepEqual(options, {name: 'More circuit controls', exact: true});
                return more;
            },
            locator: selector => {
                if (selector === '[data-testid="bw-circuit-panel-examples"]:visible') return examples;
                assert.equal(selector, `[data-example-id="${id}"]:visible`);
                return {getByText: (text, options) => {
                    assert.equal(text, title);
                    assert.deepEqual(options, {exact: true});
                    return row;
                }};
            },
            getByPlaceholder: selector => {
                assert.match('Search 157 examples', selector);
                return {first: () => ({fill: async value => actions.push(value)})};
            }
        };
        assert.equal(await findCircuitGalleryExample(page, id, title), row);
        assert.deepEqual(actions, ['Circuit', 'toolbar ready', ...(compact ? ['More'] : []), 'Examples', title]);
    });
}

test('the offline lesson proof selects the shipped AVR variant and waits for the edit to apply', async () => {
    const source = await readFile(new URL('../scripts/verify-offline-lesson-image.mjs', import.meta.url), 'utf8');
    assert.match(source, /findCircuitGalleryExample\(page, EXAMPLE, 'Blink Without Delay'\)/);
    assert.match(source, /\[data-device-chooser-select\]'\)\.selectOption\('arduino-uno'\)/);
    assert.match(source, /selectRightPaneView\(page, 'Debugger'\)/);
    assert.match(source, /waitForBlocksLoaded\(page, \{timeout: 60000\}\)/);
    assert.match(source, /offOrigin\.length === 0/);
    assert.match(source, /hostedCompilerRequests\.length > before/);
    assert.match(source, /afterEdit === 'error'/);
});
