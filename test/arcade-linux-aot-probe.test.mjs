// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {lowerArcadeProbe} from '../scripts/probes/arcade-linux-aot/lower.mjs';

const source = await readFile(new URL('../scripts/probes/arcade-linux-aot/game.ts', import.meta.url), 'utf8');

test('the Arcade probe lowers the authored image, position, movement and tone to C', () => {
    const c = lowerArcadeProbe(source);
    assert.match(c, /pixels\[\] = \{0, 2, 2, 0, 2, 5, 5, 2,/);
    assert.match(c, /game_position\(30, 60\)/);
    assert.match(c, /arcade_right\(void\) \{[\s\S]*?game_move\(8, 0\);/);
    assert.match(c, /arcade_left\(void\) \{[\s\S]*?game_move\(-8, 0\);/);
    assert.match(c, /arcade_a\(void\) \{[\s\S]*?game_move\(0, -8\);[\s\S]*?game_tone\(440, 80\);/);
    const changed = lowerArcadeProbe(source.replace('cursor.x += 8', 'cursor.x += 13').replace('440, 80', '660, 45'));
    assert.match(changed, /game_move\(13, 0\)/);
    assert.match(changed, /game_tone\(660, 45\)/);
    assert.equal(lowerArcadeProbe(source), c);
});

test('the Arcade probe refuses unsupported operations at the authored location', () => {
    assert.throws(() => lowerArcadeProbe(source.replace('cursor.x += 8', 'pause(100)')),
        /game\.ts:12:5 A callback can move the sprite/);
    assert.throws(() => lowerArcadeProbe(source.replace('ControllerButtonEvent.Pressed', 'ControllerButtonEvent.Repeated')),
        /game\.ts:11:1 Add one synchronous Pressed callback/);
    assert.throws(() => lowerArcadeProbe(source.replace('30, 60', 'player.x, 60')), /Expected an integer literal/);
    assert.throws(() => lowerArcadeProbe(source.replace('2 5 5 2', '2 5 2')), /Expected a rectangular Arcade image/);
});

const valuesSource = await readFile(new URL('../scripts/probes/arcade-linux-aot/values-game.ts', import.meta.url), 'utf8');

test('integer and Boolean state, scoped values and typed procedures lower with authored locations', () => {
    const c = lowerArcadeProbe(valuesSource, 'values-game.ts');
    assert.match(c, /static int32_t value_0;/);
    assert.match(c, /static bool value_2;/);
    assert.match(c, /void arcade_procedure_0\(int32_t value_3, bool value_4\)/);
    assert.match(c, /#line 16 "values-game.ts"\s+int32_t value_5 = arcade_checked_number\(\(int64_t\)\(value_3\) \* \(value_0\)/);
    assert.match(c, /if \(value_4\) \{[\s\S]*?game_move\(0, value_5\);[\s\S]*?else \{[\s\S]*?game_move\(value_5, 0\);/);
    assert.match(c, /arcade_procedure_0\(2, false\)/);
    assert.match(c, /arcade_checked_number\(\(int64_t\)\(value_1\) \+ \(1\), __FILE__, __LINE__\)/);
    assert.equal(lowerArcadeProbe(valuesSource, 'values-game.ts'), c);
});

for (const [label, before, after, diagnostic] of [
    ['fractional literal', 'const step = 8', 'const step = 1.5', /signed 32-bit integer literal/],
    ['out-of-range literal', 'const step = 8', 'const step = 2147483648', /signed 32-bit integer literal/],
    ['number used as Boolean', 'if (alongY) {', 'if (distance) {', /Expected an Arcade boolean value/],
    ['wrong argument type', 'moveBy(1, false)', 'moveBy(1, 0)', /Expected an Arcade boolean value/],
    ['mutated const', 'moves += 1', 'step += 1', /“step” is a const value/],
    ['mixed comparison', 'moves === 0', 'moves === true', /Expected an Arcade number value/],
    ['unsupported division', 'multiplier * step', 'multiplier / step', /supported integer or Boolean expression/],
    ['unbraced branch', 'if (boosted) {\n        moveBy(-2, false)\n    }', 'if (boosted) moveBy(-2, false);', /Use braces/],
    ['procedural recursion', 'let distance = multiplier * step', 'moveBy(multiplier, alongY)', /Procedure calls are available only in button handlers/],
    ['shadowed global', 'let distance = multiplier * step', 'let moves = multiplier * step', /“moves” is already in scope/]
]) {
    test(`the value profile refuses ${label} at an authored position`, () => {
        assert.ok(valuesSource.includes(before));
        assert.throws(() => lowerArcadeProbe(valuesSource.replace(before, after), 'edited.ts'),
            error => /^edited\.ts:\d+:\d+ /.test(error.message) && diagnostic.test(error.message));
    });
}
