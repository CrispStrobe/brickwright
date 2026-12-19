// SPDX-License-Identifier: BSD-3-Clause
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-local-values-and-overlap-scope.mjs');
const fractional = await replay('local-scientific-notation', `
let marker = sprites.create(img\`77\`, SpriteKind.Player)
marker.setPosition(12, 30)
function projection(scale: number) {
    const factor: number = -(390625e-8)
    const result = 80 + factor * scale
    return Math.floor(result)
}
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    marker.x = projection(5010)
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    marker.x = projection(-5010)
})
`, 12, {2: '+a', 3: '-a', 8: '+b', 9: '-b'});

const overlap = await replay('overlap-scope-shadows-global-sprite', `
let enemy = sprites.create(img\`22\`, SpriteKind.Player)
enemy.setPosition(20, 45)
let target = sprites.create(img\`77\`, SpriteKind.Enemy)
target.setPosition(50, 45)
function moveOuter() {
    pause(40)
    enemy.y = 63
}
sprites.onOverlap(SpriteKind.Player, SpriteKind.Enemy, (player, enemy) => {
    enemy.x = 75
    player.x = 40
    moveOuter()
    enemy.y = 80
})
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    enemy.x = 50
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    enemy.x = 30
})
`, 16, {2: '+a', 3: '-a', 10: '+b', 11: '-b'});

const tileSource = await readFile(new URL('./tile-registrations-game.ts', import.meta.url), 'utf8');
const tile = await replay('tile-contact-shadows-global-sprite', tileSource.replace(/\brunner\b/g, 'first'), 12,
    {2: '+a', 3: '-a', 5: '+b', 6: '-b', 8: '+a', 9: '-a'});
const wallSource = await readFile(new URL('./wall-registrations-game.ts', import.meta.url), 'utf8');
const wall = await replay('wall-contact-shadows-global-sprite', wallSource.replace(/\btarget\b/g, 'horizontal'), 7, {});

await writeFile(join(output, 'receipt.json'), JSON.stringify({fractional, overlap, tile, wall}, null, 2) + '\n');
