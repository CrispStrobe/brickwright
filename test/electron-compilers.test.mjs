// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {editions, probeCompilers} from '../scripts/probe-electron-compilers.mjs';

test('every activity has two standalone slim editions and a compiled journey', async () => {
    const listings = await editions();
    assert.equal(new Set(listings.map(l => l.filename)).size, 38);
    for (const {source, id, language, filename} of listings) {
        assert.equal(filename, id + '-' + language + '.bas');
        assert.doesNotMatch(source, /FNtr\$|lang%/);
        assert.equal(/\bCHAIN @dir\$/.test(source), id === 'intro');
    }
    await assert.rejects(editions('missing'), /Unknown Electron activity/);
});

test('real compiler distinguishes graphics support and CHAIN from console targets', async () => {
    // Keep the common test quick. The standalone probe exercises the entire matrix.
    const listings = (await editions()).filter(l => ['intro-en.bas', 'piano-de.bas', 'bye-en.bas'].includes(l.filename));
    assert.equal(listings.length, 3);
    const matrix = probeCompilers(listings);
    assert.ok(matrix.some(r => r.name === 'cpmz80' && r.backend === 'crispbasic-c89'));
    assert.deepEqual(matrix.filter(r => r.results.some(result => result.cBytes)).map(r => r.name).sort(),
        ['native-sdl', 'wasm32-brickwright', 'wasm32-wasi']);
    for (const {name, results} of matrix) {
        for (const result of results) {
            const intro = result.filename === 'intro-en.bas';
            if (name === 'native-sdl' || (name.startsWith('wasm32-') && !intro)) {
                assert.ok(result.cBytes > 0, name + ' ' + result.filename);
                continue;
            }
            assert.equal(result.code, intro ? 'unsupported-chain' : 'unsupported-graphics-target');
            assert.ok(result.line > 0 && result.column > 0);
            assert.match(result.message, intro ? /^CHAIN / : result.filename === 'piano-de.bas' ? /^INKEY\$ / : /^GET\$ /);
        }
    }
});
