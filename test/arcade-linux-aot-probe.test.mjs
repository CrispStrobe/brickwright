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
    assert.match(c, /arcade_right\(void\) \{\n    game_move\(8, 0\);/);
    assert.match(c, /arcade_left\(void\) \{\n    game_move\(-8, 0\);/);
    assert.match(c, /arcade_a\(void\) \{\n    game_move\(0, -8\);\n    game_tone\(440, 80\);/);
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
