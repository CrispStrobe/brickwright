// SPDX-License-Identifier: BSD-3-Clause
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-tile-dialog-locals.mjs');
const original = await readFile(new URL('./tile-frame-dialog-game.ts', import.meta.url), 'utf8');
const terrain = original.slice(0, original.indexOf('game.onUpdate(function () {'))
    .replace('    game.splash("Open the gate")\n    tiles.setTileAt(location, empty)\n    points += 10', `    let award = location.column * 3
    let originalTile = location
    for (let pass = 0; pass < 2; pass++) {
        if (pass === 0) {
            game.splash("Open the gate", "Points " + award)
        } else {
            game.showLongText("Collect " + award, DialogLayout.Bottom)
        }
        award += Math.floor(player.x) - 17 + pass
    }
    tiles.setTileAt(originalTile, empty)
    points += award`);

const moving = terrain + original.slice(original.indexOf('game.onUpdate(function () {'));
const edges = {3: '+b', 4: '-b', 10: '+a', 11: '-a', 19: '+down', 20: '-down'};
// The independent moving marker exposes an early restart that a static pose hides.
const live = await replay('moving-tile-contact-locals', moving, 32, edges,
    [0, 5, 6, 8, 13, 15, 17, ...Array.from({length: 11}, (_, index) => 21 + index)]);

const frameSource = terrain + `let armed = false
game.onUpdate(function () {
    if (armed) {
        armed = false
        let travel = 3
        tiles.setTileAt(tiles.getTileLocation(2, 1), gate)
        tiles.setTileAt(tiles.getTileLocation(3, 1), coin)
        hero.x += travel
        points += travel
    }
})
game.onUpdate(function () {
    marker.x = 10 + points
})
controller.B.onEvent(ControllerButtonEvent.Pressed, function () {
    armed = true
})
`;
const frame = await replay('frame-tile-contact-locals', frameSource, 32, edges,
    [0, 5, 6, 8, 13, 15, 17, 22, 24, 28, 31]);
const repeated = original.slice(0, original.indexOf('controller.B.onEvent'))
    .replace('    game.splash("Open the gate")\n    tiles.setTileAt(location, empty)\n    points += 10', `    let award = location.column * 3
    let originalTile = location
    if (award > 0) {
        game.splash("Tile " + award)
        award += location.row
    }
    tiles.setTileAt(originalTile, empty)
    points += award`) + `controller.B.onEvent(ControllerButtonEvent.Pressed, function () {
    tiles.setTileAt(tiles.getTileLocation(2, 1), gate)
    tiles.setTileAt(tiles.getTileLocation(3, 1), gate)
})
`;
const consecutive = await replay('consecutive-tile-callback-locals', repeated, 32,
    {3: '+b', 4: '-b', 10: '+a', 11: '-a', 19: '+a', 20: '-a'},
    [0, 5, 6, 8, 13, 15, 17, 22, 24, 28, 31]);
await writeFile(join(output, 'receipt.json'), JSON.stringify({live, frame, consecutive}, null, 2) + '\n');
