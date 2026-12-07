// SPDX-License-Identifier: BSD-3-Clause
// The large-model runtime supplement is pinned like the required members but
// is never required: an installation is complete without it, and it is
// fetched, verified and cached only when a build asks for it.
import assert from 'node:assert/strict';
import test from 'node:test';
import {cachedSupplement, inspectToolchain, removeToolchain, TOOLCHAIN_FILES, TOOLCHAIN_SUPPLEMENTS,
    TOOLCHAIN_CACHE, GPL_TOOLCHAIN_ORIGIN as ORIGIN, fixtureBytes} from './helpers/toolchain-fixture.mjs';
import {mergeRuntimeSupplement} from '../overlay/scratch-gui/src/lib/sdcc-wasm/compiler.js';
import {readFileSync} from 'node:fs';

// Read the file: the fixture rewrites the imported module's digests in memory.
const inventory = JSON.parse(readFileSync(new URL(
    '../overlay/scratch-gui/src/lib/runtime-package-inventory.json', import.meta.url), 'utf8'));

const urlOf = name => `${ORIGIN}static/sdcc-wasm/${name}`;
function store () {
    const entries = new Map();
    return {entries, caches: {open: async name => {
        assert.equal(name, TOOLCHAIN_CACHE);
        return {match: async url => entries.get(url)?.clone(),
            put: async (url, response) => { entries.set(url, response.clone()); },
            delete: async url => entries.delete(url)};
    }}};
}

test('the production inventory pins the supplement separately from the required members', () => {
    const record = inventory.packages.find(pkg => pkg.id === 'sdcc-wasm');
    const supplement = record.integrity.supplements['runtime-large.json'];
    assert.match(supplement.sha256, /^[a-f0-9]{64}$/);
    assert.equal(supplement.bytes, 1279508);
    assert.match(supplement.sourceRevision, /^[a-f0-9]{40}$/);
    assert.equal(record.files.includes('runtime-large.json'), false);
    assert.deepEqual(TOOLCHAIN_SUPPLEMENTS, ['runtime-large.json']);
    assert.equal(TOOLCHAIN_FILES.includes('runtime-large.json'), false);
});

test('a supplement is fetched once, verified, cached and removed with the toolchain', async () => {
    const {entries, caches} = store();
    const requested = [];
    const fetch = async url => { requested.push(url); return new Response(fixtureBytes('runtime-large.json')); };
    const bytes = await cachedSupplement('runtime-large.json', ORIGIN, {caches, fetch});
    assert.deepEqual([...bytes], [...fixtureBytes('runtime-large.json')]);
    await cachedSupplement('runtime-large.json', ORIGIN, {caches, fetch});
    assert.deepEqual(requested, [urlOf('runtime-large.json')], 'the second request is served from the cache');
    // An installation does not need the supplement to be complete.
    const report = await inspectToolchain(ORIGIN, {caches});
    assert.equal(report.missing.includes('runtime-large.json'), false);
    assert.ok(entries.has(urlOf('runtime-large.json')));
    assert.ok((await removeToolchain(ORIGIN, {caches})).includes('runtime-large.json'));
    assert.equal(entries.has(urlOf('runtime-large.json')), false);
});

test('a tampered supplement or an unknown name is refused', async () => {
    const {caches} = store();
    const tampered = fixtureBytes('runtime-large.json');
    tampered[0] ^= 1;
    await assert.rejects(cachedSupplement('runtime-large.json', ORIGIN, {caches, fetch: async () => new Response(tampered)}),
        /integrity check failed/);
    await assert.rejects(cachedSupplement('extra.json', ORIGIN, {caches, fetch: async () => new Response('x')}),
        /Unknown SDCC package supplement/);
});

test('merging a supplement adds members and never replaces a packed one', () => {
    const runtime = new Map([['/include/stdint.h', Uint8Array.of(1)]]);
    mergeRuntimeSupplement(runtime, {format: 1, supplements: 'runtime.json', files: {
        '/include/stdint.h': Buffer.from([9]).toString('base64'),
        '/lib/large/mcs51.lib': Buffer.from([2, 3]).toString('base64')}});
    assert.deepEqual([...runtime.get('/include/stdint.h')], [1]);
    assert.deepEqual([...runtime.get('/lib/large/mcs51.lib')], [2, 3]);
    assert.throws(() => mergeRuntimeSupplement(runtime, {format: 1, files: {}}), /unsupported/);
});
