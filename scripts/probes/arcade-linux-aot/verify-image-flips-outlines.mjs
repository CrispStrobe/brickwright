// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-image-flips-outlines.mjs');
const flips = await replay('bitmap-flips-share-and-restore', [
    'const odd = img`12345\n6789a\nbcdef`',
    'let left = sprites.create(odd, SpriteKind.Player)',
    'let right = sprites.create(odd, SpriteKind.Player)',
    'let even = sprites.create(img`2345\n6789`, SpriteKind.Food)',
    'left.setPosition(20, 40)',
    'right.setPosition(60, 40)',
    'even.setPosition(100, 40)',
    'controller.A.onEvent(ControllerButtonEvent.Pressed, () => {',
    '    left.image.flipX()',
    '    even.image.flipY()',
    '})',
    'controller.B.onEvent(ControllerButtonEvent.Pressed, () => {',
    '    right.image.flipX()',
    '    even.image.flipY()',
    '})'
].join('\n'), 16, {4: '+a', 5: '-a', 9: '+b', 10: '-b'});
assert.equal(flips.frames[0].sha256, flips.frames.at(-1).sha256);

const rectangles = await replay('bitmap-outlines-clipping-and-degenerate-sizes', [
    'let art = image.create(12, 10)',
    'art.fill(7)',
    'let marker = sprites.create(art, SpriteKind.Player)',
    'marker.setPosition(40, 40)',
    'controller.A.onEvent(ControllerButtonEvent.Pressed, () => {',
    '    marker.image.drawRect(-2, -3, 8, 8, 4)',
    '    art.drawRect(7, 3, 5, 6, 9)',
    '    art.drawRect(2, 1, 1, 5, 2)',
    '    art.drawRect(4, 7, 6, 1, 3)',
    '    art.drawRect(0, 0, 0, 9, 8)',
    '})',
    'controller.B.onEvent(ControllerButtonEvent.Pressed, () => {',
    '    art.drawRect(10, 7, -3, -4, 5)',
    '    art.drawRect(2147483647, 0, 20, 2, 2)',
    '})'
].join('\n'), 16, {4: '+a', 5: '-a', 9: '+b', 10: '-b'});

const overlap = await replay('bitmap-flip-refreshes-collision-bounds', [
    'let marker = sprites.create(img`70000`, SpriteKind.Player)',
    'let goal = sprites.create(img`9`, SpriteKind.Food)',
    'marker.setPosition(40, 40)',
    'goal.setPosition(42, 40)',
    'sprites.onOverlap(SpriteKind.Player, SpriteKind.Food, (player, target) => {',
    '    scene.setBackgroundColor(8)',
    '    target.destroy()',
    '})',
    'controller.A.onEvent(ControllerButtonEvent.Pressed, () => { marker.image.flipX() })'
].join('\n'), 15, {4: '+a', 5: '-a'}, [0, 2, 3, 6, 8, 10, 14]);

const collision = join(output, overlap.name);
const before = await readFile(join(collision, 'frame-3.rgb'));
const after = await readFile(join(collision, 'frame-6.rgb'));
assert.equal(before.subarray(0, 3).toString('hex'), '000000');
assert.equal(after.subarray(0, 3).toString('hex'), '003fad');

await writeFile(join(output, 'receipt.json'), JSON.stringify({flips, rectangles, overlap}, null, 2) + '\n');
