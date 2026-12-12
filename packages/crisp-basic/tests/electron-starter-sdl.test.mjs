// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {runSDL} from './helpers/electron-starter-sdl.mjs';

const journeys = {
    intro: 'xN\rQ\r',
    keyboard: '1asdfjkl;1234567890 aA sS dD fF zZ a small step starts a long journeyQ',
    sketch: 'ddwwuyp2sspcQ', piano: 'a s+d-] kZp ppQ',
    dodgems: 'dwasrQ', marslander: 'hph0awdpprQ', bugzap: '1ad hph3x2pprQ', gomoku: 'd w rQ',
    clock: '99\r23\r59\r58\rR0\r0\r0\rQ',
    biorhythms: '29/02/1900\r29/02/2000\r01/03/2000\rQ',
    message: 'xQ', bye: 'nn x', patterns: 'nrQ', island: 'Q', planets: 'Q',
    greeter: 'Chris\rGS3GQ', rivergame: 'h0uchc0fcg0cuhRQ',
    turtle: 'repeat 4 [f 140; l 90]\rink 3\rstar\rz\rh\r HOME\rspiral\rq\r', solver: '3npnpnx2n pQ'
};

for (const [name, keys] of Object.entries(journeys)) test(`${name}: real SDL main accepts input and exits`, {timeout: 30000}, async t => {
    await runSDL(t, name, '', {main: true, keys});
});

test('one running BASIC listing can show the same practice record in both languages', async t => {
    const {text} = await runSDL(t, 'keyboard', `
MODE 1:OFF
PROCkeyboardLesson(1,0):PROCtypeTimed("x",10):PROCtypeTimed("a",50)
PROCrankKeys:PROCprogressPage(0)
lang%=1:PROCprogressPage(0)
lang%=0:PROCprogressPage(0)
`);
    assert.deepEqual(text.match(/Hits 1   Misses 1|Treffer 1   Fehler 1/g),
        ['Hits 1   Misses 1', 'Treffer 1   Fehler 1', 'Hits 1   Misses 1']);
});

test('keyboard SPACE begins all lessons again after returning from the case lesson', async t => {
    const {text} = await runSDL(t, 'keyboard', '', {main: true, keys: '2\t Q'});
    const caseAt = text.indexOf('2 / CASE');
    assert.ok(caseAt >= 0, 'first select the case lesson');
    assert.ok(text.lastIndexOf('1 / FIND') > caseAt, 'SPACE at the menu restarts at the first lesson');
});

const palette = 'MODE 1\nOFF\nCOLOUR 0,0\nCOLOUR 1,7\nCOLOUR 2,6\nCOLOUR 3,1\nCOLOUR 1\n';
const scenes = {
    clock: 'PROCclockSet(23,59,58,0):PROCclockDraw',
    sketch: 'PROCsketchInit:PROCsketchScreen\nPROCsketchMove(120,80):PROCsketchCursor',
    piano: 'PROCpianoInit:PROCpianoAction("A"):PROCpianoAction("D"):PROCpianoAction("]"):PROCpianoAction("K"):PROCpianoDraw(12)',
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

test('piano rest flushes a sounding note through the actual activity audio procedure', async t => {
    const {audio} = await runSDL(t, 'piano', `
PROCpianoInit:PROCpianoTempo(-110)
PROCpianoAction("A"):PROCpianoSound
WAIT 12
PROCpianoAction(" "):PROCpianoSound
WAIT 30
SOUND OFF
`, {recordAudio: true});
    assert.ok(audio.length > 16384, 'record both the tone and the rest');
    assert.ok(new Set(audio.subarray(0, -8192)).size > 8, 'the note actually sounded');
    const tail = audio.subarray(-8192);
    const samples = new Set();
    for (let offset = 0; offset + 1 < tail.length; offset += 2) samples.add(tail.readInt16LE(offset));
    assert.equal(samples.size, 1, 'the rest leaves a constant silence baseline instead of a continuing tone');
});

test('CLOCK switches between dial, large digits and both, and resets with the fourth choice', async t => {
    const {text} = await runSDL(t, 'clock', '', {main: true, keys: '\r1234' + '7\r8\r9\rQ'});
    assert.match(text, /12:00:0\d[\s\S]*HOURS[\s\S]*MINUTES[\s\S]*SECONDS[\s\S]*12:00:0\d/);
    assert.match(text, /07:08:0?9|07:08:10/);
});

test('MESSAGE shows the reverse side and lets the reader flip back', async t => {
    const {text} = await runSDL(t, 'message', '', {main: true, keys: ' b  '});
    assert.equal(text.match(/SIDE A/g)?.length, 2);
    assert.equal(text.match(/SIDE B/g)?.length, 2);
    assert.match(text, /PATTERNS[\s\S]*MARSLANDER[\s\S]*BUGZAP[\s\S]*ISLAND[\s\S]*PLANETS/);
});

test('PIANO keeps the score across layouts and explains both rows when asked', async t => {
    const {text} = await runSDL(t, 'piano', '', {main: true, keys: 'A\t4C?xOZP\tQ'});
    assert.match(text, /Studio[\s\S]*Electron[\s\S]*Print ON  2\/96  1\/4[\s\S]*Note C4/);
    assert.match(text, /ONE TUNE, TWO KEYBOARDS[\s\S]*Print OFF  2\/96[\s\S]*Note A3/);
    assert.match(text, /Studio[\s\S]*Print ON  2\/96/);
});

test('SOLVER lets a turtle navigate gates, inspect a hint and resume after search', async t => {
    const {text} = await runSDL(t, 'solver', '', {
        main: true, keys: '3t' + String.fromCharCode(139, 137) + 'wwwwwwawwhnturq'
    });
    assert.match(text, /TURTLE +X 1 +Y 1 +Facing North[\s\S]*Shortest 22/);
    assert.match(text, /Last action R 90[\s\S]*Last action F 1/);
    assert.match(text, /Hint +Move ahead North[\s\S]*PAUSED[\s\S]*TURTLE +X 7 +Y 4 +Facing North/);
    assert.match(text, /One action undone[\s\S]*Steps 0/);
});

test('SOLVER reports a detour and lets the player undo a completed walk', async t => {
    const {text} = await runSDL(t, 'solver', '', {main: true, keys: '2dEtwSwAwuwQ'});
    assert.match(text, /Shortest 1/);
    assert.match(text, /Ahead exit/);
    assert.equal(text.match(/Finished! Extra steps 2/g)?.length, 2);
    assert.match(text, /Finished! Extra steps 2[\s\S]*One action undone/);
});

test('Bugzap SDL switches between ten tries and endless play and resets the challenge', async t => {
    const {text} = await runSDL(t, 'bugzap', '', {main: true, keys: 'c3 rcpq'});
    assert.match(text, /TEN TRIES +\.{10}[\s\S]*QUICK[\s\S]*C endless[\s\S]*C ten tries/);
});

test('Courier previews both shift lengths and cancellation on the actual course selector', async t => {
    const {text} = await runSDL(t, 'dodgems', '', {main: true, keys: 'Ti4K Q'});
    assert.match(text, /T new game on three rings[\s\S]*RING 1 -> 2[\s\S]*RING 1 -> 3[\s\S]*RING 1 -> 1/);
    assert.match(text, /Next bridge: I in[\s\S]*White circle marks your destination/);
});

test('Bugzap trainer displays both bonuses and explains the aiming mark', async t => {
    const {text} = await runSDL(t, 'bugzap', '', {main: true, keys: '1hhQ'});
    assert.match(text, /Value 25 +Drop \+0 +Run \+0[\s\S]*Line up with V[\s\S]*On 1, aim for V[\s\S]*Line up with V/);
});

test('Mars Courier keeps full thrust through a help visit while paused and shows how to cut it', async t => {
    const {text} = await runSDL(t, 'marslander', '', {main: true, keys: 'bpHHPbQ'});
    assert.match(text, /FULL BURN! B cuts thrust[\s\S]*B full thrust\. B again cuts it\.[\s\S]*FULL BURN! B cuts thrust/);
});
