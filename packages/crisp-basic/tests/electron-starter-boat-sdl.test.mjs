// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {runSDL} from './helpers/electron-starter-sdl.mjs';

test('guided boat SDL checks a destination, shows a warning, lands, then supports hint and undo', async t => {
    const {text} = await runSDL(t, 'rivergame', '', {main: true, keys: 'BTF12  HUC2XQ'});
    assert.match(text, /1 BOARD[\s\S]*Already here[\s\S]*2 CHECK[\s\S]*Risk: chicken eats grain/);
    assert.match(text, /3 ARRIVE[\s\S]*Chicken and grain alone![\s\S]*U undoes the unsafe crossing/);
    assert.match(text, /Crossing undone[\s\S]*Safe\. SPACE to cross[\s\S]*Board one passenger/);
});

test('the tour boat accepts all seven guided crossings including a return with no cargo', async t => {
    const keys = [...'C0FCG0C'].map(cargo => cargo + ' \r ').join('') + 'Q';
    const {text} = await runSDL(t, 'rivergame', 'Z%=&454C53:T%=16:PROCmain', {keys});
    assert.equal(text.match(/3 ARRIVE/g)?.length, 7);
    assert.match(text, /SAFE ACROSS! A shortest solution/);
    assert.match(text, /Recent: C> 0< F> C< G> 0< C>/);
});

test('the boat visibly carries the passenger to the other side before landing', async t => {
    const body = 'MODE 1:PROCriverPalette:PROCriverReset:PROCriverKey("B"):PROCriverKey("C"):PROCriverKey(" ")\n';
    const docked = await runSDL(t, 'rivergame', body + 'PROCriverDraw', {capture: true});
    const crossed = await runSDL(t, 'rivergame', body + 'PROCriverKey(" "):PROCriverDraw', {capture: true});
    // Compare only the boat area, excluding instructions, counters and the arrow.
    function brightestSide(frame) {
        const width = frame.readInt32LE(18), height = frame.readInt32LE(22);
        const stride = (width * 3 + 3) & ~3;
        const counts = [0, 0];
        for (let row = Math.floor(Math.abs(height) * 0.27); row < Math.abs(height) * 0.43; row++) {
            const offset = frame.readUInt32LE(10) + (height > 0 ? row : -height - 1 - row) * stride;
            for (let x = Math.floor(width * 0.31); x < width * 0.69; x++) {
                if (frame[offset + x * 3 + 2] > 200) counts[Number(x >= width / 2)]++;
            }
        }
        return counts[0] - counts[1];
    }
    assert.ok(brightestSide(docked.frame) > 0, 'loaded boat at near bank');
    assert.ok(brightestSide(crossed.frame) < 0, 'loaded boat at far bank');
});
