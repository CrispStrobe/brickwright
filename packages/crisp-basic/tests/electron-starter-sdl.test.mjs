// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {runSDL} from './helpers/electron-starter-sdl.mjs';

const journeys = {
    intro: 'xN\rQ\r',
    keyboard: ' a small step starts a long journeyQ',
    sketch: 'ddwwp2sspcQ', piano: 'awsedftgyhujkQ',
    dodgems: 'dwasrQ', marslander: 'awdrQ', bugzap: 'ad rQ', gomoku: 'd w rQ',
    clock: '99\r23\r59\r58\rR0\r0\r0\rQ',
    biorhythms: '29/02/1900\r29/02/2000\r01/03/2000\rQ',
    message: 'xQ', patterns: 'nrQ', island: 'Q', planets: 'Q',
    greeter: 'Chris\rGS3GQ', rivergame: 'c0fcg0cRQ',
    turtle: 'F 100\rL 90\rU\rF 50\rD\rQ\r', solver: 'd cprQ'
};

for (const [name, keys] of Object.entries(journeys)) test(`${name}: real SDL main accepts input and exits`, {timeout: 30000}, async t => {
    await runSDL(t, name, '', {main: true, keys});
});

const palette = 'MODE 1\nOFF\nCOLOUR 0,0\nCOLOUR 1,7\nCOLOUR 2,6\nCOLOUR 3,1\nCOLOUR 1\n';
const scenes = {
    clock: 'PROCclockSet(23,59,58,0):PROCclockDraw',
    sketch: 'PROCsketchInit:PROCsketchScreen\nPROCsketchMove(120,80):PROCsketchCursor',
    piano: 'PROCpianoDraw(4)',
    patterns: 'PROCpatternNew\nFOR smoke%=1 TO 10:PROCpatternBatch:NEXT',
    island: 'PROCislandScene:PROCislandSea(600)',
    planets: 'PROCplanetsInit:PROCplanetsHeading:PROCplanetsUpdate(0):PROCplanetsDraw',
    dodgems: 'PROCsetup:PROCnew:PROCdraw', marslander: 'PROCsetup:PROCnew:PROCdraw',
    bugzap: 'PROCsetup:PROCnew:PROCdraw', gomoku: 'PROCsetup:PROCnew:PROCdraw',
    biorhythms: 'PROCcurves(10000)', rivergame: 'PROCriverReset:PROCriverDraw',
    turtle: 'PROCturtleReset:PROCturtleCanvas', solver: 'PROCmazeInit:PROCmazeDraw(1,1)'
};

export {scenes, palette};

for (const [name, body] of Object.entries(scenes)) test(`${name}: full SDL produces a populated graphics frame`, async t => {
    const {frame} = await runSDL(t, name, palette + body, {capture: true});
    assert.equal(frame.toString('ascii', 0, 2), 'BM');
    assert.equal(frame.readUInt16LE(28), 24);
    const width = frame.readInt32LE(18), height = Math.abs(frame.readInt32LE(22));
    assert.ok(width >= 320 && height >= 256);
    const pixels = frame.subarray(frame.readUInt32LE(10));
    assert.ok(new Set(pixels).size >= 2, 'drawing should contain different colour components');
    // Exclude the header/footer while including the playable field's edges.
    const stride = (width * 3 + 3) & ~3;
    const colours = new Set();
    for (let y = Math.floor(height / 8); y < height * 7 / 8; y++) {
        for (let x = Math.floor(width / 16); x < width * 15 / 16; x++) {
            const p = y * stride + x * 3;
            colours.add(pixels.readUIntLE(p, 3));
        }
    }
    assert.ok(colours.size >= 2, 'playfield must include visible geometry');
});

test('piano notes reach the SDL audio mixer', async t => {
    const {audio} = await runSDL(t, 'piano',
        'SOUND 17,-12,FNpianoPitch(FNpianoIndex("A")),5\nWAIT 35\nSOUND OFF', {recordAudio: true});
    assert.ok(audio.length > 1024, 'audio callback produced samples');
    assert.ok(new Set(audio).size > 8, 'tone changes sample values; silence is insufficient');
});
