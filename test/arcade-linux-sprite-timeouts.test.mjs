// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {lowerArcadeProbe} from '../scripts/probes/arcade-linux-aot/lower.mjs';

const source = [
    'let actor = sprites.create(img`7`, SpriteKind.Player)',
    'function pickup(source: Sprite) {',
    '    sprites.allOfKind(SpriteKind.Food).forEach(item => {',
    '        const delay = Math.abs(source.x - item.x) + 60.5',
    '        setTimeout(() => { item.destroy(); source.x += 8 }, delay)',
    '    })',
    '}',
    'controller.A.onEvent(ControllerButtonEvent.Pressed, () => { pickup(actor) })'
].join('\n');

test('Arcade one-shot timeouts retain each Sprite list item and its outer parameter', () => {
    const c = lowerArcadeProbe(source, 'sprite-timeouts.ts');
    assert.match(c, /\.sprite_count = 2/);
    assert.match(c, /game_schedule_timeout\(arcade_timer_0_step, /);
    assert.match(c, /arcade_timer_0_schedule\([^\n]+arcade_each_item_/);
});

test('Arcade timeout capture refuses reassigned parameters and other unsupported locals', () => {
    assert.throws(() => lowerArcadeProbe(source.replace('}, delay)', '}, delay); item = source')),
        /Capture an unchanged Arcade Sprite parameter/);
    assert.throws(() => lowerArcadeProbe(source.replace('source.x += 8', 'source.x += delay')),
        /Capture an unchanged Arcade Sprite parameter/);
});

test('Arcade Sprite iteration cannot recursively call its enclosing procedure', () => {
    assert.throws(() => lowerArcadeProbe(source.replace(
        'const delay = Math.abs(source.x - item.x) + 60.5',
        'const delay = Math.abs(source.x - item.x) + 60.5; pickup(item)'
    )), /Arcade procedures cannot call themselves/);
});
