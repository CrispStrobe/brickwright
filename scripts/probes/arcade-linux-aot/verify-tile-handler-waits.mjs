// SPDX-License-Identifier: BSD-3-Clause
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-tile-handler-waits.mjs');
const original = await readFile(new URL('./tile-frame-dialog-game.ts', import.meta.url), 'utf8');
const terrain = original.slice(0, original.indexOf('let hero'));
const fixture = (waits, registerMove) => terrain + `let actor = sprites.create(img\`99\`, SpriteKind.Player)
let marker = sprites.create(img\`77\`, SpriteKind.Food)
actor.setPosition(14, 12)
marker.setPosition(10, 4)
tiles.setTileAt(tiles.getTileLocation(2, 1), gate)
let points = 0
let ready = false

scene.onOverlapTile(SpriteKind.Player, gate, function (player, location) {
    let value = location.column * 10
    let originalTile = location
    tiles.setTileAt(originalTile, empty)
    ${waits}
    points += value + location.row + Math.floor(player.x) - location.column * 8
    tiles.setTileAt(originalTile, coin)
})
scene.onOverlapTile(SpriteKind.Player, gate, function (player, location) {
    points += location.column
})
control.runInParallel(function () {
    pause(180)
    ready = true
    points += 10
})
${registerMove}
`;
const frameMove = `let armed = false
controller.B.onEvent(ControllerButtonEvent.Pressed, function () { armed = true })
game.onUpdate(function () {
    if (armed) {
        armed = false
        let travel = 3
        actor.x += travel
        marker.x = 10 + points + travel
    }
})`;
const presses = {3: '+b', 4: '-b'};
const timed = await replay('frame-contact-timer-and-conditions', fixture(`for (let pass = 0; pass < 2; pass++) {
        pause(40)
        value += pass + 1
    }
    pauseUntil(() => ready && value > 20, 200)
    value += 4
    pauseUntil(() => value < 0, 75)
    value += 7
    pauseUntil(() => value > 0)`, frameMove), 23, presses,
    [0, 2, 4, 5, 6, 8, 10, 12, 16, 18, 22]);

const musical = await replay('frame-contact-waits-for-music', fixture(`music.play(music.tonePlayable(440, 160), music.PlaybackMode.UntilDone)
    value += 8`, frameMove), 18, presses, [0, 2, 4, 6, 8, 10, 12, 14, 17]);

const controllerMove = `control.runInParallel(function () {
    pause(60)
    actor.x += 3
    marker.x = 10 + points
})`;
const mixed = await replay('background-contact-dialog-then-pause', fixture(`game.splash("First " + value)
    pause(80)
    value += 7
    game.showLongText("Second " + value, DialogLayout.Bottom)`, controllerMove), 25,
    {6: '+a', 7: '-a', 17: '+down', 18: '-down'}, [0, 2, 4, 5, 8, 9, 10, 14, 15, 20, 24]);
const covered = await replay('timed-tile-contact-under-independent-dialog', fixture(`pause(100)
    value += 7`, controllerMove + `
control.runInParallel(function () {
    pause(100)
    game.showLongText("Independent", DialogLayout.Bottom)
})`), 19, {12: '+down', 13: '-down'}, [0, 2, 4, 6, 7, 9, 10, 11, 15, 17, 18]);
const padding = 'scene.onOverlapTile(SpriteKind.Enemy, gate, (player, location) => {})\n'.repeat(62);
const highMask = fixture('pause(80)', frameMove)
    .replace('scene.onOverlapTile(SpriteKind.Player', padding + 'scene.onOverlapTile(SpriteKind.Player');
const fullMask = await replay('tile-contact-handler-64-resumes-in-order', highMask, 16, presses,
    [0, 2, 4, 6, 8, 10, 13, 15]);
await writeFile(join(output, 'receipt.json'), JSON.stringify({timed, musical, mixed, covered, fullMask}, null, 2) + '\n');
