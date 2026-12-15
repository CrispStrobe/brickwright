// SPDX-License-Identifier: BSD-3-Clause
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replayTimeline} = await createGameplayReplay('verify-tile-movement-animations.mjs');
const original = await readFile(new URL('./tile-frame-dialog-game.ts', import.meta.url), 'utf8');
const terrain = original.slice(0, original.indexOf('controller.B.onEvent'))
    .replace('hero.setPosition(20, 12)', 'hero.setPosition(12, 12)');

function fixture (path, duration) {
    return terrain + `let witness = sprites.create(img\`88\`, SpriteKind.Food)
witness.setPosition(5, 3)
controller.B.onEvent(ControllerButtonEvent.Pressed, function () {
    tiles.setTileAt(tiles.getTileLocation(3, 1), gate)
    tiles.setTileAt(tiles.getTileLocation(4, 1), coin)
    animation.runMovementAnimation(hero, "${path}", ${duration}, false)
    animation.runMovementAnimation(witness, "h 20", 200, false)
})
`;
}
function commands (times, edges) {
    return times.slice(1).map((time, index) => {
        const elapsed = time - times[index];
        return edges[time] ? edges[time] + '@' + elapsed : 'wait=' + elapsed;
    });
}
const times = [...Array.from({length: 17}, (_, i) => i * 20), ...Array.from({length: 10}, (_, i) => 330 + i * 20)];
const nativeEdges = {60: '+b', 80: '-b', 240: '+a', 260: '-a'};
const simulatorEdges = {50: '+b', 70: '-b', 230: '+a', 250: '-a'};
const steps = commands(times, nativeEdges);
const boundary = await replayTimeline('tile-dialog-at-path-command-end', fixture('h 3 h 16', 80), steps, simulatorEdges);
const partial = await replayTimeline('tile-dialog-during-path-command', fixture('h 16', 160), steps, simulatorEdges);
const looping = terrain.replaceAll('99999999999999999999', '99')
    .replace('hero.setPosition(12, 12)', 'hero.setPosition(14, 11)') + `controller.B.onEvent(ControllerButtonEvent.Pressed, function () {
    animation.runMovementAnimation(hero, "h 4 v 2", 100, true)
})
controller.right.onEvent(ControllerButtonEvent.Pressed, function () {
    tiles.setTileAt(tiles.getTileLocation(1, 1), gate)
})
`;
// The dialog's poll runs at 290 ms and the new frame worker starts at 340 ms.
const loopTimes = [...Array.from({length: 14}, (_, i) => i * 20), 270, 290, 310, 330,
    ...Array.from({length: 11}, (_, i) => 340 + i * 20)];
const loopNativeEdges = {60: '+b', 80: '-b', 120: '+right', 140: '-right', 260: '+a', 270: '-a'};
const loopSimulatorEdges = {50: '+b', 70: '-b', 110: '+right', 130: '-right', 250: '+a', 270: '-a'};
const loop = await replayTimeline('tile-dialog-during-loop-reset', looping,
    commands(loopTimes, loopNativeEdges), loopSimulatorEdges);
await writeFile(join(output, 'receipt.json'), JSON.stringify({boundary, partial, loop}, null, 2) + '\n');
