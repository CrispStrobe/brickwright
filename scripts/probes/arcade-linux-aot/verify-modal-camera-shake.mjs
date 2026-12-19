// SPDX-License-Identifier: BSD-3-Clause
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replayTimeline} = await createGameplayReplay('verify-modal-camera-shake.mjs');
const source = `scene.setBackgroundColor(2)
scene.centerCameraAt(85, 62)
let marker = sprites.create(img\`77\`, SpriteKind.Player)
marker.setPosition(20, 29)
controller.left.onEvent(ControllerButtonEvent.Pressed, function () {
    game.splash("Camera shake")
    marker.x += scene.cameraProperty(CameraProperty.X) - 80
})
`;
const lifecycle = source + `music.play(music.tonePlayable(440, 200), music.PlaybackMode.UntilDone)
scene.cameraShake(12, 160)
music.play(music.tonePlayable(440, 220), music.PlaybackMode.UntilDone)
scene.cameraShake(9, 400)
music.play(music.tonePlayable(440, 60), music.PlaybackMode.UntilDone)
scene.cameraShake(0, 0)
music.play(music.tonePlayable(440, 40), music.PlaybackMode.UntilDone)
scene.cameraShake(8, 80)
`;
const events = {80: '+left', 100: '-left'};
const steps = Array.from({length: 35}, (_, index) => {
    const edge = events[(index + 1) * 20];
    return edge ? edge + '@20' : 'wait=20';
});
// Match input timestamps as well as samples so the modal frame worker
// starts on the same phase of the 20 ms clock in both runners.
const shake = await replayTimeline('shake-open-dialog', lifecycle, steps, events);

const nested = source + `control.runInParallel(function () {
    music.play(music.tonePlayable(440, 200), music.PlaybackMode.UntilDone)
    scene.cameraShake(12, 400)
    music.play(music.tonePlayable(440, 80), music.PlaybackMode.UntilDone)
    game.showLongText("Nested prompt", DialogLayout.Bottom)
})
music.play(music.tonePlayable(880, 340), music.PlaybackMode.UntilDone)
scene.cameraShake(8, 160)
`;
const stack = await replayTimeline('shake-nested-dialog', nested, steps, events);
await writeFile(join(output, 'receipt.json'), JSON.stringify({shake, stack}, null, 2) + '\n');
