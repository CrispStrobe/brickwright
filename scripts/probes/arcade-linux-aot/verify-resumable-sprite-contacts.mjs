// SPDX-License-Identifier: BSD-3-Clause
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-resumable-sprite-contacts.mjs');
const original = await readFile(new URL('./tile-frame-dialog-game.ts', import.meta.url), 'utf8');
const terrain = original.slice(0, original.indexOf('let hero'));
const destruction = terrain + `let first = sprites.create(img\`99\`, SpriteKind.Player)
let second = sprites.create(img\`88\`, SpriteKind.Player)
let marker = sprites.create(img\`77\`, SpriteKind.Food)
first.setPosition(20, 12)
second.setPosition(36, 20)
marker.setPosition(10, 4)
let points = 0
scene.onOverlapTile(SpriteKind.Player, gate, function (actor, location) {
    if (location.row == 1) {
        sprites.destroy(actor)
    } else {
        actor.destroy()
    }
})
scene.onOverlapTile(SpriteKind.Player, gate, function (actor, location) {
    points += Math.floor(actor.x) + location.column
})
game.onUpdate(function () { marker.x = 10 + points })
controller.B.onEvent(ControllerButtonEvent.Pressed, function () {
    tiles.setTileAt(tiles.getTileLocation(2, 1), gate)
    tiles.setTileAt(tiles.getTileLocation(4, 2), gate)
})
`;
const destroy = await replay('destroy-two-tile-contact-actors', destruction, 13,
    {3: '+b', 4: '-b'}, [0, 2, 4, 6, 9, 12]);
const suspension = `scene.setBackgroundColor(15)
let first = sprites.create(img\`9999\`, SpriteKind.Player)
let second = sprites.create(img\`9999\`, SpriteKind.Player)
let snackFirst = sprites.create(img\`88\`, SpriteKind.Food)
let snackSecond = sprites.create(img\`88\`, SpriteKind.Food)
let marker = sprites.create(img\`77\`, SpriteKind.Projectile)
first.setPosition(20, 20)
second.setPosition(40, 40)
snackFirst.setPosition(18, 30)
snackSecond.setPosition(38, 50)
marker.setPosition(10, 4)
let points = 0
sprites.onOverlap(SpriteKind.Player, SpriteKind.Food, function (actor, item) {
    let value = Math.floor(actor.x) - 16
    points += value
    pause(100)
    points += value + (Math.floor(item.x) % 10)
    item.destroy()
})
game.onUpdate(function () { marker.x = 10 + points })
controller.B.onEvent(ControllerButtonEvent.Pressed, function () {
    snackFirst.setPosition(20, 20)
    snackSecond.setPosition(40, 40)
})
`;
const overlap = await replay('overlap-pauses-per-sprite-pair', suspension, 17,
    {3: '+b', 4: '-b'}, [0, 2, 4, 5, 6, 7, 9, 11, 16]);
await writeFile(join(output, 'receipt.json'), JSON.stringify({destroy, overlap}, null, 2) + '\n');
