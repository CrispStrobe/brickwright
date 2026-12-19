// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {lowerArcadeProbe} from '../scripts/probes/arcade-linux-aot/lower.mjs';

const source = [
    'function near(kind: number, x: number, radius: number) {',
    '    const sets = game.currentScene().spritesByKind',
    '    if (!sets[kind]) return []',
    '    const distance = radius ** 2',
    '    return sets[kind].sprites().filter(actor => (actor.x - x) ** 2 <= distance)',
    '}',
    'scene.setBackgroundColor(near(SpriteKind.Player, 2.5, 6).length)'
].join('\n');

test('Arcade lowers a guarded snapshot of the scene kind index and a squared distance', () => {
    const c = lowerArcadeProbe(source, 'inventory-kind-index.ts');
    assert.match(c, /struct arcade_scene_kind_index value_\d+ = game_scene_kind_index\(\)/);
    assert.match(c, /game_has_sprite_kind\(value_\d+, value_\d+\)/);
    assert.match(c, /game_snapshot_sprite_kind\(value_\d+, value_\d+, __FILE__, __LINE__\)/);
    assert.match(c, /pow\(.+, 2\.0\)/);
    assert.throws(() => lowerArcadeProbe(source.replace('radius ** 2', 'radius ** 3'), 'inventory-kind-index.ts'),
        /inventory-kind-index\.ts:4:\d+ Use an Arcade squared distance with a literal exponent of 2/);
    assert.throws(() => lowerArcadeProbe(source.replace('const sets', 'let sets')),
        /Capture the Arcade scene sprite kind index in a local const/);
});

test('Arcade Sprite list forEach has its own return and evaluates the list once', () => {
    const script = [
        'function selected() { return sprites.allOfKind(SpriteKind.Food) }',
        'function inspect() {',
        '    const sprites = selected()',
        '    sprites.forEach((value: Sprite) => {',
        '        if (value.x > 50) return',
        '        value.y = 25',
        '    })',
        '}',
        'inspect()'
    ].join('\n');
    const c = lowerArcadeProbe(script, 'sprite-list-for-each.ts');
    assert.match(c, /struct arcade_list \*arcade_each_list_\d+ = value_\d+/);
    assert.match(c, /const int32_t arcade_each_length_\d+ = game_list_length/);
    assert.match(c, /goto (arcade_each_return_\d+);[\s\S]*?\1:;/);
    assert.throws(() => lowerArcadeProbe(script.replace('value.y = 25', 'sprites.create(img`7`, SpriteKind.Food)')),
        /Use push or shift to update an Arcade list/);
});
