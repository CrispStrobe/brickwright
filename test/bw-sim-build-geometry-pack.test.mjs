// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {gzipSync} from 'node:zlib';
import {packRobotBuildLDraw} from '../scripts/pack-robot-build-ldraw.mjs';
import {fetchBuildLDraw} from '../overlay/scratch-gui/src/lib/bw-sim/ldraw/build-pack.js';

import {setLDrawFallback} from '../overlay/scratch-gui/src/lib/bw-sim/ldraw/ldraw-fetch.js';

const root = new URL('../overlay/scratch-gui/', import.meta.url);
const packPath = 'static/sim-lab/robot-build-ldraw.pack';
const local = url => {
    try {
        return new Response(readFileSync(new URL(url, root)));
    } catch (error) {
        if (error.code !== 'ENOENT') throw error;
        return new Response(null, {status: 404});
    }
};
const parts = ['45601.dat', '54696p01.dat', 'chess_custom_board_gasket_00.dat'];

test('the packed Build drawing matches the checked-in source and avoids individual requests', async () => {
    packRobotBuildLDraw({check: true});
    const requests = [];
    const packed = await fetchBuildLDraw(parts, {
        fetchImpl: async url => {
            requests.push(url.split('?')[0]);
            return local(url);
        }
    });
    const unpacked = await fetchBuildLDraw(parts, {fetchImpl: async url => local(url), Decompress: null});
    assert.deepEqual(requests, [packPath]);
    assert.deepEqual(packed.files, unpacked.files);
    assert.deepEqual(packed.missing, []);
});

test('a missing or unreadable pack still loads the original geometry', async () => {
    const expected = await fetchBuildLDraw(parts, {fetchImpl: async url => local(url), Decompress: null});
    for (const response of [new Response(null, {status: 404}), new Response('invalid gzip')]) {
        const result = await fetchBuildLDraw(parts, {
            fetchImpl: async url => url.startsWith(packPath) ? response : local(url)
        });
        assert.deepEqual(result.files, expected.files);
        assert.deepEqual(result.missing, expected.missing);
    }
});

const packedResponse = entries => new Response(gzipSync(JSON.stringify(entries)));

test('opening the LDraw catalogue cannot substitute its local index when Build reads the vendored pack', async () => {
    const requests = [];
    setLDrawFallback({
        get local () { assert.fail('Build should read the lock from the pack'); },
        get library () { assert.fail('the stocked parts should not use the remote library'); }
    });
    try {
        const result = await fetchBuildLDraw(parts.map(part => `parts/${part}`), {fetchImpl: async url => {
            requests.push(url.split('?')[0]);
            return local(url);
        }});
        assert.deepEqual(result.missing, []);
        assert.deepEqual(requests, [packPath]);
    } finally { setLDrawFallback(null); }
});

test('a valid gzip with malformed or duplicate index entries falls back to original files', async () => {
    const expected = await fetchBuildLDraw(parts, {fetchImpl: async url => local(url), Decompress: null});
    for (const entries of [
        [['ldraw/parts/45601.dat', 'wrong'], ['ldraw/LDConfig.ldr', 1]],
        [['ldraw/parts/45601.dat', 'wrong'], ['ldraw/parts/45601.dat', 'also wrong']]
    ]) {
        const actual = await fetchBuildLDraw(parts, {
            fetchImpl: async url => url.startsWith(packPath) ? packedResponse(entries) : local(url)
        });
        assert.deepEqual(actual.files, expected.files);
    }
});

test('a stale packed lock cannot hide newly installed Build assets', async () => {
    const requested = [];
    const result = await fetchBuildLDraw(['new.dat'], {fetchImpl: async url => {
        requested.push(url.split('?')[0]);
        if (url.startsWith(packPath)) return packedResponse([
            ['ldraw/ldraw-lock.json', '{"files":{}}'],
            ['ldraw/LDConfig.ldr', '0 Old Colours\n']
        ]);
        if (url.endsWith('ldraw-lock.json')) return Response.json({files: {'parts/new.dat': {}}});
        if (url.endsWith('parts/new.dat')) return new Response('0 Added part\n');
        if (url.endsWith('LDConfig.ldr')) return new Response('0 Current colours\n');
        return new Response(null, {status: 404});
    }});
    assert.deepEqual(result.missing, []);
    assert.equal(result.read('parts/new.dat'), '0 Added part\n');
    assert.equal(result.read('LDConfig.ldr'), '0 Current colours\n');
    assert.deepEqual(requested, [packPath, 'static/ldraw/ldraw-lock.json', 'static/ldraw/parts/new.dat', 'static/ldraw/LDConfig.ldr']);
});
