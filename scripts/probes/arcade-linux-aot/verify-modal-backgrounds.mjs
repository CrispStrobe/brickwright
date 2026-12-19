// SPDX-License-Identifier: BSD-3-Clause
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-modal-backgrounds.mjs');
const setup = `scene.setBackgroundColor(2)
scene.setBackgroundImage(img\`
    4444
    4444
\`)
let marker = sprites.create(img\`77\`, SpriteKind.Player)
marker.setPosition(10, 29)
controller.left.onEvent(ControllerButtonEvent.Pressed, function () {
    game.splash("Outer prompt")
    marker.x += scene.backgroundColor()
})
`;
const scene = setup + `control.runInParallel(function () {
    music.play(music.tonePlayable(440, 200), music.PlaybackMode.UntilDone)
    marker.x += 3 + scene.backgroundColor()
    scene.setBackgroundColor(4)
    scene.setBackgroundImage(img\`
        6666
        6666
    \`)
    marker.x += scene.backgroundColor()
    game.showLongText("Inner prompt", DialogLayout.Bottom)
    marker.x += scene.backgroundColor()
})
`;
const edges = {4: '+left', 5: '-left', 18: '+down', 19: '-down', 25: '+a', 26: '-a'};
const samples = [0, 5, 7, 13, 15, 17, 21, 23, 28, 31];
const background = await replay('popup-background-ownership', scene, 32, edges, samples);

const art = setup + `controller.B.onEvent(ControllerButtonEvent.Pressed, function () {
    game.showLongText("Future prompt", DialogLayout.Bottom)
})
control.runInParallel(function () {
    music.play(music.tonePlayable(440, 200), music.PlaybackMode.UntilDone)
    game.setDialogTextColor(8)
    game.setDialogFrame(img\`
        666666
        655556
        650056
        650056
        655556
        666666
    \`)
    game.setDialogCursor(img\`
        888
        .8.
    \`)
    game.showLongText("New style", DialogLayout.Bottom)
})
`;
const style = await replay('dialog-style-ownership', art, 37,
    {...edges, 30: '+b', 31: '-b'}, [...samples.slice(0, -1), 32, 34, 36]);
const layer = setup + `music.play(music.tonePlayable(440, 200), music.PlaybackMode.UntilDone)
scene.addBackgroundLayer(img\`
    6666
    6666
\`, 10, BackgroundAlignment.Center)
marker.x += 20
`;
const parallax = await replay('popup-layer-ownership', layer, 32, edges, samples);
await writeFile(join(output, 'receipt.json'), JSON.stringify({background, style, parallax}, null, 2) + '\n');
