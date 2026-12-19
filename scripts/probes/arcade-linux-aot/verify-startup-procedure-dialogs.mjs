// SPDX-License-Identifier: BSD-3-Clause
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-startup-procedure-dialogs.mjs');
const original = await readFile(new URL('./tile-frame-dialog-game.ts', import.meta.url), 'utf8');
const terrain = original.slice(0, original.indexOf('game.onUpdate(function () {'))
    .replace('game.splash("Open the gate")\n    tiles.setTileAt(location, empty)',
        'tiles.setTileAt(location, empty)\n    game.splash("Open the gate")');
const setTiles = [
    'tiles.setTileAt(tiles.getTileLocation(2, 1), gate)',
    'tiles.setTileAt(tiles.getTileLocation(3, 1), coin)'
];
const startup = terrain + `${setTiles.join('\n')}
hero.x += 3
marker.x = 10 + points + 30
game.onUpdate(function () {
    marker.y = 29 + points
})
`;
const start = await replay('startup-move', startup, 19, {9: '+a', 10: '-a'},
    [0, 3, 6, 8, 13, 15, 17]);
const advance = `function advance(distance: number) {
    let tally = distance * 10
    hero.x += distance
    distance += 1
    points += tally + distance
}
`;
const invoke = [...setTiles, 'advance(3)', 'marker.x = 10 + points'];
const withProcedure = terrain + advance + `controller.B.onEvent(ControllerButtonEvent.Pressed, function () {
    ${invoke.join('\n    ')}
})
`;
const edges = {3: '+b', 4: '-b', 10: '+a', 11: '-a'};
const samples = [0, 5, 6, 8, 15, 17, 19];
const procedure = await replay('procedure-move', withProcedure, 20, edges, samples);
const frameSource = terrain + advance + `let armed = false
game.onUpdate(function () {
    if (armed) {
        armed = false
        ${invoke.join('\n        ')}
    }
})
controller.B.onEvent(ControllerButtonEvent.Pressed, function () { armed = true })
`;
const frame = await replay('frame-procedure-move', frameSource, 20, edges, samples);
const startupEdges = {9: '+a', 10: '-a'};
const startupSamples = [0, 3, 6, 8, 13, 15, 17];
const loopSource = terrain + `for (let index = 0; index < 2; index++) {
    let distance = 3
    if (index === 0) {
        ${setTiles.join('\n        ')}
        hero.x += distance
    }
    points += (index + 1) * distance
}
marker.x = 10 + points
`;
const loop = await replay('startup-loop-move', loopSource, 19, startupEdges, startupSamples);
const startupCall = terrain + invoke.join('\n') + '\n' + advance;
const call = await replay('startup-procedure-move', startupCall, 19, startupEdges, startupSamples);
const mixed = terrain + `if (points === 0) {
    ${invoke.join('\n    ')}
}
pause(50)
marker.y = 40
` + advance;
const control = await replay('startup-branch-procedure', mixed, 19, startupEdges, startupSamples);
await writeFile(join(output, 'receipt.json'), JSON.stringify({start, procedure, frame, loop, call, control}, null, 2) + '\n');
