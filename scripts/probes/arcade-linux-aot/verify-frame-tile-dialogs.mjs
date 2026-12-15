// SPDX-License-Identifier: BSD-3-Clause
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-frame-tile-dialogs.mjs');
const original = await readFile(new URL('./tile-frame-dialog-game.ts', import.meta.url), 'utf8');
const terrain = original.slice(0, original.indexOf('game.onUpdate(function () {'))
    .replace('game.splash("Open the gate")\n    tiles.setTileAt(location, empty)',
        'tiles.setTileAt(location, empty)\n    game.splash("Open the gate")');
const fixture = (registration, move) => terrain + `let armed = false
${registration}function () {
    if (armed) {
        armed = false
        let distance = 3
        tiles.setTileAt(tiles.getTileLocation(2, 1), gate)
        tiles.setTileAt(tiles.getTileLocation(3, 1), coin)
        ${move}
        points += distance * 10
    }
})
game.onUpdate(function () {
    marker.x = 10 + points
})
controller.B.onEvent(ControllerButtonEvent.Pressed, function () {
    armed = true
})
`;
const edges = {3: '+b', 4: '-b', 10: '+a', 11: '-a'};
const samples = [0, 5, 6, 8, 12, 14, 17, 19];
const update = await replay('frame-update-move', fixture('game.onUpdate(', 'hero.x += distance'), 20, edges, samples);
const interval = await replay('frame-interval-move',
    fixture('game.onUpdateInterval(20, ', 'hero.setPosition(20 + distance, 12)'), 20, edges, samples);
const directSource = `let armed = false
let points = 0
let marker = sprites.create(img\`77\`, SpriteKind.Player)
marker.setPosition(10, 29)
game.onUpdate(function () {
    if (armed) {
        let distance = 3
        armed = false
        game.splash("Frame paused")
        points += distance * 10
    }
})
game.onUpdate(function () {
    marker.x = 10 + points
})
controller.B.onEvent(ControllerButtonEvent.Pressed, function () {
    armed = true
})
`;
const direct = await replay('frame-direct-dialog', directSource, 20, edges, samples);
await writeFile(join(output, 'receipt.json'), JSON.stringify({update, interval, direct}, null, 2) + '\n');
