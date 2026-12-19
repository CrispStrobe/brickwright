// SPDX-License-Identifier: BSD-3-Clause
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-modal-cameras.mjs');
const setup = `scene.setBackgroundColor(2)
scene.centerCameraAt(85, 62)
let marker = sprites.create(img\`77\`, SpriteKind.Player)
marker.setPosition(20, 29)
controller.left.onEvent(ControllerButtonEvent.Pressed, function () {
    game.splash("Outer prompt")
    marker.x += scene.cameraProperty(CameraProperty.X) - 80
})
`;
const tone = 'music.play(music.tonePlayable(440, 200), music.PlaybackMode.UntilDone)';
const centers = setup + `control.runInParallel(function () {
    ${tone}
    marker.x += 3 + scene.cameraProperty(CameraProperty.X) - 80
    scene.centerCameraAt(92, 64)
    marker.y += scene.cameraProperty(CameraProperty.X) - 80
    game.showLongText("Inner prompt", DialogLayout.Bottom)
    marker.x += scene.cameraProperty(CameraProperty.X) - 80
})
`;
const events = {4: '+left', 5: '-left', 18: '+down', 19: '-down', 25: '+a', 26: '-a'};
const nested = await replay('nested-camera-centers', centers, 32, events, [0, 5, 7, 13, 15, 17, 21, 23, 28, 31]);

const follow = setup + `${tone}
marker.setPosition(85, 65)
scene.cameraFollowSprite(marker)
marker.y += 5
marker.x += scene.cameraProperty(CameraProperty.Y) - 60
`;
const followed = await replay('dialog-camera-follows-parent-sprite', follow, 32, events, [0, 5, 7, 13, 15, 28, 31]);
await writeFile(join(output, 'receipt.json'), JSON.stringify({nested, followed}, null, 2) + '\n');
