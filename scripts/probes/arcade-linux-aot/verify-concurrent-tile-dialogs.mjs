// SPDX-License-Identifier: BSD-3-Clause
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-concurrent-tile-dialogs.mjs');
const original = await readFile(new URL('./tile-frame-dialog-game.ts', import.meta.url), 'utf8');
const terrain = original.slice(0, original.indexOf('let hero'));
const fixture = (firstMove, secondMove) => terrain + `let first = sprites.create(img\`99\`, SpriteKind.Player)
let second = sprites.create(img\`88\`, SpriteKind.Player)
let marker = sprites.create(img\`77\`, SpriteKind.Food)
first.setPosition(14, 12)
second.setPosition(30, 20)
marker.setPosition(10, 4)
tiles.setTileAt(tiles.getTileLocation(2, 1), gate)
tiles.setTileAt(tiles.getTileLocation(4, 2), gate)
let points = 0

scene.onOverlapTile(SpriteKind.Player, gate, function (player, location) {
    let value = location.column * 10
    let originalTile = location
    tiles.setTileAt(originalTile, empty)
    if (location.row == 1) {
        game.splash("First " + value)
        tiles.setWallAt(tiles.getTileLocation(5, 3), true)
    } else {
        game.showLongText("Second " + value, DialogLayout.Bottom)
    }
    tiles.setTileAt(originalTile, coin)
    points += value + location.row + Math.floor(player.x) - location.column * 8
})
scene.onOverlapTile(SpriteKind.Player, gate, function (player, location) {
    points += location.column
})

${firstMove}
${secondMove}
`;
const edges = {3: '+b', 4: '-b', 6: '+a', 7: '-a', 14: '+down', 15: '-down'};
const frames = [0, 4, 5, 7, 8, 9, 10, 12, 16, 17, 18, 19, 20];
const background = `control.runInParallel(function () {
    pause(140)
    second.x += 3
    points += 20
    marker.x = 10 + points
    if (tiles.tileAtLocationIsWall(tiles.getTileLocation(5, 3))) {
        marker.y = 30
    }
})`;
const controller = await replay('concurrent-controller-contact', fixture(`controller.B.onEvent(ControllerButtonEvent.Pressed, function () {
    first.x += 3
    points += 10
    marker.x = 10 + points
})`, background), 21, edges, frames);
const frame = await replay('concurrent-frame-contact', fixture(`let armed = false
controller.B.onEvent(ControllerButtonEvent.Pressed, function () {
    armed = true
})
game.onUpdate(function () {
    if (armed) {
        armed = false
        let travel = 3
        first.x += travel
        points += travel
        marker.x = 10 + points
    }
})`, background), 21, edges, frames);
// Sample both paths after the first callback's poll and before the second dismissal.
// Controller input lands between simulator frames and on the native probe frame.
const restoredFrames = frames.filter(frame => frame !== 7);
const restored = await replay('restored-scene-contact', fixture(`let pending = false
controller.B.onEvent(ControllerButtonEvent.Pressed, function () {
    pending = true
    first.x += 3
    points += 10
    marker.x = 10 + points
})`, `game.onUpdate(function () {
    if (pending) {
        pending = false
        second.x += 3
        points += 20
        marker.x = 10 + points
    }
})`), 21, edges, restoredFrames);
const physics = await replay('restored-physics-contact', fixture(`control.runInParallel(function () {
    pause(60)
    second.vx = 100
    first.x += 3
    points += 10
    marker.x = 10 + points
})`, `game.onUpdate(function () {
    if (second.x >= 32) {
        second.vx = 0
        marker.x = 10 + points
    }
})`), 21, edges, frames);
await writeFile(join(output, 'receipt.json'), JSON.stringify({controller, frame, restored, physics}, null, 2) + '\n');
