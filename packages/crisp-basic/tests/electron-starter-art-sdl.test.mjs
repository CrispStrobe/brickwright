// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {runSDL} from './helpers/electron-starter-sdl.mjs';

// SDL's MODE 9 has 640 x 512 pixels and 1280 x 1024 graphics units.
// Check the actual framebuffer, accounting for the BMP scan direction.
function pixelReader(frame) {
    const width = frame.readInt32LE(18), height = frame.readInt32LE(22);
    assert.equal(width, 640);
    assert.equal(Math.abs(height), 512);
    assert.equal(frame.readUInt16LE(28), 24);
    const offset = frame.readUInt32LE(10);
    return (x, y) => {
        const row = height > 0 ? y : 511 - y;
        return frame.readUIntLE(offset + (row * width + x) * 3, 3);
    };
}

test('sketch SDL: cassette travel, green row bounded by cyan box, then D draws a line', async t => {
    const up = String.fromCharCode(139);
    const {frame, text} = await runSDL(t, 'sketch', '', {
        main: true, capture: true, keys: '++6bkkk\r8nn2 f' + up + 'd' + up + 'Q'
    });
    assert.match(text, /ROW FILL/);
    const at = pixelReader(frame);
    const black = at(160, 160), cyan = at(320, 280), green = at(390, 304);
    assert.equal(new Set([black, cyan, green]).size, 3);
    assert.equal(at(416, 304), cyan, 'the right edge remains intact');
    assert.equal(at(321, 304), green);
    assert.equal(at(415, 304), green);
    assert.equal(at(319, 304), black);
    assert.equal(at(417, 304), black);
    assert.equal(at(390, 314), black, 'row fill is not a flood fill');
    assert.equal(at(352, 314), green, 'D switches to drawing without moving right');
});

test('sketch SDL: no cursor trails after travel, guide, preview, erasure, undo and recovery', async t => {
    const direct = '++6bkkk \r';
    const edited = direct + '8nn0onn\rhxucu8jjjjmmmm5lojjxhx';
    const first = await runSDL(t, 'sketch', '', {main: true, capture: true, keys: direct + 'Q'});
    const last = await runSDL(t, 'sketch', '', {main: true, capture: true, keys: edited + 'Q'});
    assert.match(last.text, /Drawing with the keys/);
    assert.match(last.text, /Picture restored/);
    const before = pixelReader(first.frame), after = pixelReader(last.frame);
    assert.notEqual(before(350, 281), before(160, 160), 'box interior is painted');
    for (let y = 73; y <= 407; y++) {
        for (let x = 25; x <= 615; x++) {
            if (before(x, y) !== after(x, y)) assert.fail(`unexpected pixel at ${x},${y}`);
        }
    }
});

test('patterns SDL: two digits, pause, step, retune, replay and start another pair from full view', async t => {
    const {text} = await runSDL(t, 'patterns', '', {
        main: true, keys: '34p ' + String.fromCharCode(137) + 'mc\rv11vQ'
    });
    assert.match(text, /Second digit: 3_/);
    assert.match(text, /Fans 34/);
    assert.match(text, /Paused\s+5\/160/);
    assert.match(text, /4 lines \/ group/);
    assert.match(text, /Fans 11/);
});

test('patterns SDL: edge-to-edge fans survive single stepping and repaint without progressive drift', async t => {
    const body = `
MODE 9
OFF
seed%=RND(-127)
PROCpatternNew
PROCpatternKey("3"):PROCpatternKey("4"):PROCpatternKey("V")
FOR i%=1 TO 10:PROCpatternBatch:NEXT
IF patternGroups%<>160 OR patternBatches%<>10 ERROR 100,"Incomplete pattern"
`;
    const {frame} = await runSDL(t, 'patterns', body, {capture: true});
    const {frame: replay} = await runSDL(t, 'patterns', body + `
PROCpatternKey(" ")
IF patternGroups%<>1 OR NOT patternPaused% ERROR 100,"Expected one group"
FOR i%=1 TO 10:PROCpatternBatch:NEXT
PROCpatternKey("V"):PROCpatternKey("V")
`, {capture: true});
    assert.ok(frame.equals(replay), 'same line ordering after replay and a view round trip');
    const at = pixelReader(frame);
    for (const x of [0, 639]) {
        const colours = new Set();
        for (let y = 0; y < 512; y++) colours.add(at(x, y));
        assert.ok(colours.size >= 4, 'the fans extend to both sides of the screen');
    }
});

test('planets SDL: the yellow moon is visible, fully occluded, then partly occluded at high tilt', async t => {
    async function moonPixels(keys, expected) {
        const {frame, text} = await runSDL(t, 'planets', '', {main: true, keys: keys + 'Q', capture: true});
        assert.match(text, expected);
        const at = pixelReader(frame);
        let visible = 0;
        for (let y = 90; y < 410; y++) {
            for (let x = 280; x <= 360; x++) {
                const rgb = at(x, y);
                if ((rgb >> 16) > 200 && ((rgb >> 8) & 255) > 140 && (rgb & 255) < 130) visible++;
            }
        }
        return visible;
    }
    const front = await moonPixels('1', /In front/);
    const behind = await moonPixels('2', /Hidden behind/);
    const partial = await moonPixels('2' + String.fromCharCode(139).repeat(5), /Partly hidden/);
    assert.ok(front > 100);
    assert.equal(behind, 0);
    assert.ok(partial > 0 && partial < front);
});

test('island SDL: daylight, sunset and starry night redraw while paused, with reflected light', async t => {
    const {frame, text} = await runSDL(t, 'island', '', {main: true, keys: 'p12tb3Q', capture: true});
    assert.match(text, /Day[\s\S]*Dusk[\s\S]*Night/);
    assert.match(text, /Wind on/);
    assert.match(text, /Paused/);
    const at = pixelReader(frame);
    const bright = rgb => (rgb >> 16) > 210 && (rgb & 255) > 210;
    let stars = 0, reflection = 0;
    for (let y = 340; y < 435; y++) {
        for (let x = 10; x < 140; x++) if ((at(x, y) >> 16) > 130) stars++;
    }
    for (let y = 80; y < 250; y++) {
        for (let x = 490; x < 590; x++) if (bright(at(x, y))) reflection++;
    }
    assert.ok(stars > 0 && stars < 150, 'stars remain visible above the horizon');
    assert.ok(reflection > 200, 'moonlight reaches the water');
});
