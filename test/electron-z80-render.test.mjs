// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {LiveBbcZ80Runner} from '../overlay/scratch-gui/src/lib/bw-basic/live-bbc-z80.js';
import {liveListing} from '../scripts/lib/electron-z80.mjs';
import {prepareRender} from '../scripts/lib/electron-z80-render.mjs';

const read = (path, encoding) => readFile(new URL('../' + path, import.meta.url), encoding);
const lesson = async id => (await read('packages/crisp-basic/examples/electron-starter/' + id + '.bas', 'utf8'))
    .replaceAll('\r\n', '\n');
const [com, island, planets] = await Promise.all([
    read('overlay/scratch-gui/static/roms/bbcbasic.com'), lesson('island'), lesson('planets')
]);

test('Z80 geometry adaptations reject changes to the coast, wave, tilt and orbit formulas', () => {
    for (const term of ['472+20*SIN', '9*SIN(x/88']) {
        assert.throws(() => prepareRender(island.replace(term, '2*' + term), 'island'), /Review Z80 island/);
    }
    for (const term of ['wireDepth=z*ct', 'orbitY=492-z*planetSlant%']) {
        assert.throws(() => prepareRender(planets.replace(term, term + '*2'), 'planets'), /Review Z80 planets/);
    }
});

// Expected byte counts and SHA-256 digests cover the complete post-RUN
// streams from the unoptimised 70df586e listings. Numbers advance the clock
// in milliseconds. No emulated time passes while a frame is being drawn.
function trace(id, source, inputs, length, digest, language = 'en') {
    let clock = 0;
    const runner = new LiveBbcZ80Runner({com, now: () => clock}).start(liveListing(source, id, language));
    const steps = [];
    let result;
    for (const input of [null, ...inputs, 'Q']) {
        if (typeof input === 'string') assert.ok(runner.feedKey(input.charCodeAt(0)));
        if (typeof input === 'number') clock += input;
        const before = runner._spent;
        result = runner.runToCompletion();
        steps.push(runner._spent - before);
        if (input === 'Q') assert.equal(result.reason, 'ok');
        else assert.ok(result.waiting, result.reason + ' ' + result.output.slice(-120));
    }
    assert.equal(result.output.length, length);
    assert.equal(createHash('sha256').update(result.output, 'latin1').digest('hex'), digest);
    return {steps, total: runner._spent};
}

test('ISLAND preserves every VDU byte through wind, wave comparison and a sailing hint', t => {
    const {steps, total} = trace('island', island, [50, 310, '3', 'T', 'W', 'C', 70, 'N', 'S', 'G'],
        113030, 'a0be5656364a2a171aee867bcf207324ae76eaa51f0687cdda5bb04d3fa95552');
    t.diagnostic('Z80 instructions by step ' + steps.join(', ') + '. Total ' + total);
    assert.ok(steps[1] < 10_000_000, 'daytime redraw');
    assert.ok(total < 165_000_000, 'ISLAND trace exceeds the instruction budget');
});

test('PLANETS preserves clipped spheres and refreshes orbit paths and time dots as the controls change', t => {
    const {steps, total} = trace('planets', planets,
        [50, 310, '2', 'J', '\x8b', '\x8b', '1', 'V', 50, '4', 'E', 'F', '\x8a', 'G', 'G'],
        69221, '085d898a4ac54db6461cc7618a9d1baececcb72d0d39169b44ae4589bf9eaab9');
    t.diagnostic('Z80 instructions by step ' + steps.join(', ') + '. Total ' + total);
    assert.ok(steps[1] < 21_000_000, 'moon redraw');
    assert.ok(steps[12] < 7_000_000, 'cached orbit redraw');
    assert.ok(total < 240_000_000, 'PLANETS trace exceeds the instruction budget');
});

// The two long German traces cost another 862 million Z80 instructions.
if (process.env.BW_ELECTRON_RENDER_EXTENDED === '1') {
    test('German ISLAND wraps its clock, shows a boat, changes wavelength and requests a sailing hint', () => {
        const {total} = trace('island', island,
            [12000, 12000, 12000, 251990, ...'BWC+++----', 190, ...'PNHPSG'],
            222825, '7083622d0e7107ab334c2be31f715589760715dfcf6fd582989934032e8f6e3b', 'de');
        assert.ok(total < 300_000_000);
    });

    test('German PLANETS covers every tilt and slant and changes eccentricity with guides hidden', () => {
        const down = '\x8a', up = '\x8b';
        const {total} = trace('planets', planets, [
            148, 45730, ...down.repeat(3), ...'2J', ...up.repeat(8), ...'J1V4EEEEEFA',
            ...down.repeat(3), ...'FAG3EEGEEEFAG', ...up.repeat(4), ...'3EFFV'
        ], 223442, '17131cba4329ffa3e0c1989a8dbda9ec9fc32b21ae5901884a8567abc6a9e6a5', 'de');
        assert.ok(total < 700_000_000);
    });
}
