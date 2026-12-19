// SPDX-License-Identifier: BSD-3-Clause
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-callback-tile-dialogs.mjs');
const original = await readFile(new URL('./tile-frame-dialog-game.ts', import.meta.url), 'utf8');
const callback = original.replace('game.splash("Open the gate")\n    tiles.setTileAt(location, empty)',
    'tiles.setTileAt(location, empty)\n    game.splash("Open the gate")');
const source = callback.replace('    hero.vx = 450\n    marker.vx = 100', `    let distance = 3
    if (distance > 0) {
        hero.x += distance
        marker.x += distance * 10
    }`);
const move = await replay('button-move', source, 20, {3: '+b', 4: '-b', 10: '+a', 11: '-a'},
    [0, 5, 6, 8, 15, 17, 19]);
const sequence = source.replace('game.onUpdate(function () {\n    marker.y = 29 + points\n})\n', '')
    .replace('        marker.x += distance * 10', '        game.splash("Carry on")\n        marker.x += distance * 10 + points');
const chained = await replay('button-move-and-dialog', sequence, 30,
    {3: '+b', 4: '-b', 10: '+a', 11: '-a', 21: '+a', 22: '-a'},
    [0, 6, 8, 16, 18, 19, 26, 28, 29]);
const parallel = source.replace('controller.B.onEvent(ControllerButtonEvent.Pressed, function () {',
    'control.runInParallel(function () {\n    pause(100)')
    .replace('hero.x += distance', 'hero.setPosition(20 + distance, 12)');
const background = await replay('background-move', parallel, 20, {10: '+a', 11: '-a'},
    [0, 7, 9, 15, 17, 19]);
await writeFile(join(output, 'receipt.json'), JSON.stringify({move, chained, background}, null, 2) + '\n');
