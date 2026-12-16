// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir, mkdtemp, readFile, readdir, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {stagePinnedBrowserAssets} from '../scripts/lib/stage-pinned-browser-assets.mjs';
import {packagePortablePc} from '../scripts/package-portable-players.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');

test('offline player staging reuses verified files and repairs only the changed file', async t => {
    const target = await mkdtemp(join(tmpdir(), 'portable-player-test-'));
    t.after(() => rm(target, {recursive: true, force: true}));
    const bytes = {'index.html': '<p>Player</p>', 'src/worker.js': 'export {};'};
    const config = {
        label: 'Test player',
        sourceUrl: name => name,
        files: Object.fromEntries(Object.entries(bytes).map(([name, content]) => [name, sha(content)]))
    };
    const requests = [];
    const fetch = async path => {
        requests.push(path);
        return new Response(bytes[path]);
    };
    await stagePinnedBrowserAssets(target, config, fetch);
    assert.deepEqual(requests.sort(), ['index.html', 'src/worker.js']);
    requests.length = 0;
    await stagePinnedBrowserAssets(target, config, fetch);
    assert.deepEqual(requests, []);
    await writeFile(join(target, 'src/worker.js'), 'modified');
    await stagePinnedBrowserAssets(target, config, fetch);
    assert.deepEqual(requests, ['src/worker.js']);
    assert.equal(await readFile(join(target, 'src/worker.js'), 'utf8'), bytes['src/worker.js']);
});

test('a late player asset failure leaves every installed file intact', async t => {
    const root = await mkdtemp(join(tmpdir(), 'portable-player-test-'));
    t.after(() => rm(root, {recursive: true, force: true}));
    const target = join(root, 'assets');
    await mkdir(target);
    await writeFile(join(target, '0.js'), 'old content');
    const config = {
        label: 'Test player',
        sourceUrl: name => name,
        files: Object.fromEntries(Array.from({length: 10}, (_, index) => [`${index}.js`, sha('new content')]))
    };
    await assert.rejects(stagePinnedBrowserAssets(target, config,
        async path => new Response(path === '9.js' ? 'wrong bytes' : 'new content')), /9\.js: SHA-256 mismatch/);
    assert.deepEqual(await readdir(root), ['assets']);
    assert.deepEqual(await readdir(target), ['0.js']);
    assert.equal(await readFile(join(target, '0.js'), 'utf8'), 'old content');
});

test('the 386 installer resolves its player and runtime files from one immutable supplier revision', async t => {
    const root = await mkdtemp(join(tmpdir(), 'portable-player-test-'));
    t.after(() => rm(root, {recursive: true, force: true}));
    const requests = [];
    await assert.rejects(packagePortablePc(join(root, 'assets'), async url => {
        requests.push(url);
        return new Response(null, {status: 404});
    }), /386 PC player asset .*: HTTP 404/);
    assert.ok(requests.length > 0);
    const pin = new URL(requests[0]).pathname.split('/')[3];
    assert.match(pin, /^[a-f0-9]{40}$/);
    for (const url of requests) assert.equal(new URL(url).pathname.split('/')[3], pin);
    assert.ok(requests.some(url => url.endsWith('/packages/pc-emulator/player/index.html')));
    assert.deepEqual(await readdir(root), []);
});
