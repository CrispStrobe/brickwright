// SPDX-License-Identifier: BSD-3-Clause
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-event-sprite-replacement.mjs');
const lifecycle = await replay('nested-lifecycle-sprite-replacement', `
scene.setBackgroundColor(8)
let prize: Sprite = null
let marker = sprites.create(img\`77\`, SpriteKind.Projectile)
marker.setPosition(15, 35)
sprites.onCreated(SpriteKind.Food, (food) => {
    if (prize == null) marker.x = 23
    else marker.x = 37
    food.y = 62
})
sprites.onCreated(SpriteKind.Player, (player) => {
    prize = sprites.create(img\`55\`, SpriteKind.Food)
    prize.x = player.x
})
sprites.onDestroyed(SpriteKind.Player, (player) => {
    prize = null
    if (player.width === 2) marker.y = 54
})
let player = sprites.create(img\`22\`, SpriteKind.Player)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    player = sprites.create(img\`33\`, SpriteKind.Player)
    player.setPosition(90, 45)
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    player.destroy()
    if (prize == null) marker.x = 70
})
`, 13, {3: '+a', 4: '-a', 8: '+b', 9: '-b'});

const terrainSource = await readFile(new URL('./wall-registrations-game.ts', import.meta.url), 'utf8');
const terrain = terrainSource.slice(0, terrainSource.indexOf('let horizontal'));
const wall = await replay('wall-callback-keeps-destroyed-sprite-after-replacement', terrain + `
let incoming: Sprite = null
let replacement: Sprite = null
let marker = sprites.create(img\`77\`, SpriteKind.Food)
marker.setPosition(18, 19)
scene.onHitWall(SpriteKind.Projectile, (original, at) => {
    original.destroy()
    replacement = sprites.create(img\`99\`, SpriteKind.Projectile)
    tiles.placeOnTile(replacement, tiles.getTileLocation(4, 4))
    replacement.setVelocity(-17.5, 0)
})
scene.onHitWall(SpriteKind.Projectile, (original, at) => {
    if (original !== (null) && original.width === 4 && at.column === 5) scene.setBackgroundColor(8)
})
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    incoming = sprites.create(img\`2222\`, SpriteKind.Projectile)
    incoming.setPosition(37, 34)
    incoming.vx = 300
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    if (replacement != null) replacement.x = 52
})
`, 13, {2: '+a', 3: '-a', 8: '+b', 9: '-b'});

await writeFile(join(output, 'receipt.json'), JSON.stringify({lifecycle, wall}, null, 2) + '\n');
