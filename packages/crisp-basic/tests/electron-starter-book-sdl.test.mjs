// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {germanStarterSource} from '../scripts/electron-starter-locale.mjs';
import {suiteRoot} from './helpers/electron-starter.mjs';
import {runSDL} from './helpers/electron-starter-sdl.mjs';

async function german(name) {
    const dictionary = JSON.parse(await readFile(new URL(`de/${name}.json`, suiteRoot), 'utf8'));
    return source => germanStarterSource(source, name, dictionary);
}

for (const de of [false, true]) {
    const lang = de ? 'DE' : 'EN';

    test(`TURTLE ${lang} lists recipes and edits an interior digit with Left and Backspace`, async t => {
        const result = await runSDL(t, 'turtle', `
PROCmain
PRINT "SHAPE=";turtleBodies$(0);",";STR$(turtleX);",";STR$(turtleY);",";STR$(turtleLines%)
`, {
            keys: 'grid\rto leg f 2;r 90\rlist\r edit leg\r' + '\x88'.repeat(5) +
                '\b3\rdo leg\redit leg\r\x8ado leg\rq\r',
            transformDefinitions: de ? await german('turtle') : undefined
        });
        assert.match(result.text, de ? /zeichnet mit Größe N/ : /draws it with size N/);
        assert.match(result.text, /SHAPE=F 3;R 90,4,4,2/);
    });

    test(`SOLVER ${lang} opens the lab, pauses GO, steps, resets and runs a different rule`, async t => {
        const result = await runSDL(t, 'solver', `
PROCmain
PRINT "ROBOT=";robotRule$;",";STR$(walkX%);",";STR$(walkY%);",";STR$(walkSteps%)
`, {
            keys: '\rmaze 7\rlab\r rule rflb\rgo\r step\rreset\rrule lfrb\rstep\rq\r',
            transformDefinitions: de ? await german('solver') : undefined
        });
        assert.match(result.text, de ? /24 Roboter ab S/ : /24 robots from S/);
        assert.match(result.text, de ? /Pause. GO weiter/ : /Paused. GO resumes/);
        assert.match(result.text, /ROBOT=LFRB,1,6,1/);
    });
}

test('SOLVER switches scales through the editor and prompt, visits LAB and draws the 30 by 20 walk', async t => {
    for (const de of [false, true]) {
        const result = await runSDL(t, 'solver', `
PROCmain
PRINT "BIG=";STR$(mazeWidth%);",";STR$(mazeHeight%);",";STR$(walkSteps%);",";STR$(walkBest%)
`, {
            keys: '89n0\rlab\r maze 2\rbig 1\rstep\rq\r',
            capture: true, transformDefinitions: de ? await german('solver') : undefined
        });
        assert.match(result.text, de ? /Wehre[\s\S]*Tunnel[\s\S]*Höfe[\s\S]*24 Roboter/ : /Weirs[\s\S]*Tunnels[\s\S]*Courtyards[\s\S]*24 robots/);
        assert.match(result.text, /BIG=30,20,1,68/);
        // The near and far corners of the 32 by 22 outer rim are both white.
        const frame = result.frame;
        const width = frame.readInt32LE(18), height = frame.readInt32LE(22);
        const stride = (width * 3 + 3) & ~3;
        function sample(x, y) {
            const row = Math.floor(y * Math.abs(height) / 1024);
            const offset = frame.readUInt32LE(10) + (height > 0 ? row : -height - 1 - row) * stride +
                Math.floor(x * width / 1280) * 3;
            return Array.from(frame.subarray(offset, offset + 3));
        }
        assert.ok(sample(144, 208).every(c => c > 200));
        assert.ok(sample(1136, 880).every(c => c > 200));
        assert.ok(sample(176, 240).every(c => c < 60));
    }
});
