// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {buildArcadeProbe} from './build.mjs';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {host, output, replay} = await createGameplayReplay('verify-sprite-coordinate-boundaries.mjs');
const coordinates = `
scene.setBackgroundColor(8)
let marker = sprites.create(img\`77
77\`, SpriteKind.Player)
marker.setPosition(35, 40)
function divisor() {
    return 0
}
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    marker.setPosition(70, scene.screenHeight() / divisor())
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    marker.setPosition(-1 / divisor(), 55)
    marker.x = 0 / divisor()
    marker.bottom = -1 / divisor()
    marker.vx = 1 / divisor()
})
`;
const motion = await replay('nonfinite-sprite-coordinates', coordinates, 15, {4: '+a', 5: '-a', 9: '+b', 10: '-b'});

const images = `
scene.setBackgroundColor(8)
let gallery = [img\`2\`, img\`3\`]
let cursor = sprites.create(gallery[0], SpriteKind.Player)
cursor.setPosition(60, 40)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    cursor.setImage(gallery[gallery.length - 1])
    cursor.setImage(gallery[gallery.length])
    cursor.y += 10
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    if (gallery[-1] === undefined) {
        cursor.setImage(gallery[gallery.length] || gallery[0])
        cursor.x += 8
    }
})
`;
const indexes = await replay('missing-image-list-positions', images, 15, {4: '+a', 5: '-a', 9: '+b', 10: '-b'});

const env = {...process.env, SDL_VIDEODRIVER: 'dummy', SDL_AUDIODRIVER: 'dummy'};
const guardCases = [
    {name: 'finite-coordinate-guard',
        source: 'let actor = sprites.create(img`3`, SpriteKind.Player)\nactor.setPosition(9000000.5, 40)',
        error: /outside the guarded fixed-point range/},
    {name: 'number-index-guard',
        source: 'let numbers: number[] = [1]\nscene.setBackgroundColor(numbers[numbers.length])',
        error: /Arcade list index 1 is out of bounds/}
];
const guards = [];
for (const {name, source, error} of guardCases) {
    const app = await buildArcadeProbe(source, join(output, name), name + '.ts', null, host);
    const result = spawnSync(app.elfPath, ['--probe', app.work, 'wait=20'], {env, encoding: 'utf8', timeout: 5000});
    assert.equal(result.status, 1, name);
    assert.match(result.stderr, error);
    guards.push({name, diagnostic: result.stderr.trim()});
}
await writeFile(join(output, 'receipt.json'), JSON.stringify({motion, indexes, guards}, null, 2) + '\n');
