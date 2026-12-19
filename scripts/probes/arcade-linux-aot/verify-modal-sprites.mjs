// SPDX-License-Identifier: BSD-3-Clause
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-modal-sprites.mjs');
const source = `scene.setBackgroundColor(2)
scene.centerCameraAt(84, 62)
let marker = sprites.create(img\`77\`, SpriteKind.Player)
marker.setPosition(20, 29)
controller.left.onEvent(ControllerButtonEvent.Pressed, function () {
    game.splash("Outer prompt")
})
control.runInParallel(function () {
    music.play(music.tonePlayable(440, 200), music.PlaybackMode.UntilDone)
    scene.centerCameraAt(92, 63)
    let badge = sprites.create(img\`8888\`, SpriteKind.Food)
    badge.setPosition(10, 48)
    badge.x += 8
    sprites.create(img\`66\`, SpriteKind.Food)
})
control.runInParallel(function () {
    music.play(music.tonePlayable(660, 300), music.PlaybackMode.UntilDone)
    game.showLongText("Inner prompt", DialogLayout.Bottom)
})
music.play(music.tonePlayable(880, 380), music.PlaybackMode.UntilDone)
sprites.create(img\`4444\`, SpriteKind.Food)
`;
const trace = await replay('dialog-sprite-ownership', source, 42,
    {4: '+left', 5: '-left', 26: '+down', 27: '-down', 34: '+a', 35: '-a'},
    [0, 5, 7, 12, 14, 17, 20, 22, 24, 28, 30, 32, 37, 41]);
const reusable = `controller.right.onEvent(ControllerButtonEvent.Pressed, function () {
    music.play(music.tonePlayable(440, 100), music.PlaybackMode.UntilDone)
    for (let index = 0; index < 30; index++) {
        sprites.create(img\`6\`, SpriteKind.Food)
    }
})
controller.left.onEvent(ControllerButtonEvent.Pressed, function () {
    game.splash("Temporary sprites")
})
`;
const repeatedEvents = {};
const repeatedSamples = [0];
for (const offset of [0, 22, 44]) {
    repeatedEvents[offset + 1] = '+right';
    repeatedEvents[offset + 2] = '-right';
    repeatedEvents[offset + 4] = '+left';
    repeatedEvents[offset + 5] = '-left';
    repeatedEvents[offset + 13] = '+a';
    repeatedEvents[offset + 14] = '-a';
    repeatedSamples.push(offset + 9, offset + 11, offset + 18);
}
const reuse = await replay('dialog-sprite-slot-reuse', reusable, 66, repeatedEvents, repeatedSamples);
await writeFile(join(output, 'receipt.json'), JSON.stringify({trace, reuse}, null, 2) + '\n');
