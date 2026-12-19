// SPDX-License-Identifier: BSD-3-Clause
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-music-dialog-overlap.mjs');
const setup = `let marker = sprites.create(img\`77\`, SpriteKind.Player)
marker.setPosition(10, 29)
let armed = false
let done = false
controller.B.onEvent(ControllerButtonEvent.Pressed, function () { armed = true })
controller.left.onEvent(ControllerButtonEvent.Pressed, function () {
    game.splash("Continue")
    marker.x += 3
})
`;
const background = setup + `control.runInParallel(function () {
    let distance = 20
    music.play(music.tonePlayable(440, 200), music.PlaybackMode.UntilDone)
    marker.x += distance
    done = true
})
game.onUpdate(function () {
    if (done) marker.y = 40
})
`;
const edges = {3: '+b', 4: '-b', 6: '+left', 7: '-left', 20: '+a', 21: '-a'};
const samples = [0, 7, 9, 15, 17, 19, 25, 27];
const worker = await replay('background-music-under-dialog', background, 28, edges, samples);
const source = background.replace('control.runInParallel(function () {', 'game.onUpdate(function () {\n    if (armed) {\n        armed = false')
    .replace('    done = true\n})', '    done = true\n    }\n})');
const frame = await replay('frame-music-under-dialog', source, 28, edges, samples);
const controllerSource = setup.replace('controller.B.onEvent(ControllerButtonEvent.Pressed, function () { armed = true })',
    `controller.B.onEvent(ControllerButtonEvent.Pressed, function () {
    let distance = 20
    music.play(music.tonePlayable(440, 200), music.PlaybackMode.UntilDone)
    marker.x += distance
    done = true
})`) + `game.onUpdate(function () { if (done) marker.y = 40 })`;
const controller = await replay('controller-music-under-dialog', controllerSource, 28, edges, samples);
const nested = code => code.replace('    marker.x += distance\n    done = true',
    '    marker.x += distance\n    game.showLongText("Music finished", DialogLayout.Bottom)\n    marker.x += distance\n    done = true');
const sharedPress = nested(background).replace('game.splash("Continue")', 'game.showLongText("Outer prompt", DialogLayout.Top)');
const shared = await replay('nested-dialog-shared-press', sharedPress, 32,
    {...edges, 20: '+a', 21: '-a'}, [0, 7, 9, 15, 17, 19, 23, 24, 29, 31]);
const separateEdges = {...edges, 20: '+down', 21: '-down', 26: '+a', 27: '-a'};
const nestedFrame = await replay('frame-music-opens-dialog', nested(source), 32, separateEdges,
    [0, 7, 9, 15, 17, 19, 23, 24, 29, 31]);
const twoFibers = nested(background).replace('    game.splash("Continue")', '    pause(20)\n    game.splash("Continue")');
const nestedWorker = await replay('nested-dialog-independent-fibers', twoFibers, 32, separateEdges,
    [0, 9, 11, 15, 17, 19, 23, 24, 29, 31]);
await writeFile(join(output, 'receipt.json'), JSON.stringify({worker, frame, controller, shared, nestedFrame, nestedWorker}, null, 2) + '\n');
