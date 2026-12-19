// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {lowerArcadeProbe} from '../scripts/probes/arcade-linux-aot/lower.mjs';

test('Arcade infers Sprite[] results from a producer, a filter, and an empty branch', () => {
    const source = `
function all(kind: number) {
    return sprites.allOfKind(kind)
}
function near(kind: number, x: number) {
    if (kind < 0) return []
    return all(kind).filter(actor => actor.x <= x)
}
let selected = near(SpriteKind.Food, 50)
scene.setBackgroundColor(selected.length)
`;
    const c = lowerArcadeProbe(source, 'sprite-list-result.ts');
    assert.match(c, /return game_create_list\(ARCADE_LIST_SPRITE, 0, NULL,/);
    assert.match(c, /return game_sprites_of_kind\(/);
    assert.match(c, /arcade_sprite_filter_\d+\(/);
    assert.match(c, /arcade_loop_step\(arcade_loop_budget,/);
    assert.match(c, /if \(.+captured_1.*\) game_list_push\(result, item,/);
});

test('Arcade retains type checks on inferred Sprite[] returns and filter predicates', () => {
    const source = `
function near(limit: number) {
    return sprites.allOfKind(SpriteKind.Food).filter(actor => actor.x <= limit)
}
scene.setBackgroundColor(near(50).length)
`;
    assert.throws(() => lowerArcadeProbe(source.replace('actor.x <= limit', 'actor.x')), /Expected an Arcade boolean value/);
    assert.throws(() => lowerArcadeProbe(source.replace('return sprites', 'if (limit < 0) return [0]\n    return sprites')),
        /Return compatible numbers, booleans, strings, images, tilemap data or typed lists/);
});

test('Arcade emits one filter helper when indexing a typed result directly', () => {
    const source = `
let actor = sprites.allOfKind(SpriteKind.Food).filter(item => item.x < 10)[0]
actor.x = 5
`;
    const c = lowerArcadeProbe(source, 'sprite-list-index.ts');
    const helperReferences = [...c.matchAll(/arcade_sprite_filter_(\d+)\(/g)].map(([, index]) => index);
    assert.deepEqual(helperReferences, ['0', '0', '0']);
});
