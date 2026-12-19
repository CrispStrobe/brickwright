// SPDX-License-Identifier: BSD-3-Clause
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replayTimeline} = await createGameplayReplay('verify-modal-animations.mjs');
const setup = `scene.setBackgroundColor(2)
let marker = sprites.create(img\`77\`, SpriteKind.Player)
marker.setPosition(30, 25)
controller.left.onEvent(ControllerButtonEvent.Pressed, function () {
    game.splash("Animation test")
})
`;
const lifecycle = setup + `control.runInParallel(function () {
    music.play(music.tonePlayable(440, 200), music.PlaybackMode.UntilDone)
    let badge = sprites.create(img\`77\`, SpriteKind.Food)
    badge.setPosition(20, 50)
    animation.runImageAnimation(badge, [img\`8888\`, img\`999999\`, img\`aa\`], 40, false)
})
music.play(music.tonePlayable(880, 200), music.PlaybackMode.UntilDone)
animation.runImageAnimation(marker, [img\`66\`, img\`4444\`], 60, true)
music.play(music.tonePlayable(880, 160), music.PlaybackMode.UntilDone)
animation.runImageAnimation(marker, [img\`bb\`, img\`cc\`], 40, true)
music.play(music.tonePlayable(880, 140), music.PlaybackMode.UntilDone)
animation.stopAnimation(animation.AnimationTypes.ImageAnimation, marker)
`;
const events = {80: '+left', 100: '-left'};
function commands (frames, edges) {
    return Array.from({length: frames - 1}, (_, index) => {
        const edge = edges[(index + 1) * 20];
        return edge ? edge + '@20' : 'wait=20';
    });
}
const motion = await replayTimeline('dialog-image-animation', lifecycle, commands(34, events), events);
const nested = setup + `animation.runImageAnimation(marker, [img\`77\`, img\`55\`], 200, true)
control.runInParallel(function () {
    music.play(music.tonePlayable(440, 200), music.PlaybackMode.UntilDone)
    animation.runImageAnimation(marker, [img\`66\`, img\`44\`], 60, true)
    music.play(music.tonePlayable(440, 80), music.PlaybackMode.UntilDone)
    game.showLongText("Nested prompt", DialogLayout.Bottom)
})
music.play(music.tonePlayable(880, 360), music.PlaybackMode.UntilDone)
animation.runImageAnimation(marker, [img\`88\`, img\`aa\`], 40, true)
music.play(music.tonePlayable(880, 120), music.PlaybackMode.UntilDone)
animation.stopAnimation(animation.AnimationTypes.All, marker)
`;
// Deliver PXT input ahead of each matching frame poll.
const nativeEdges = {...events, 520: '+down', 540: '-down', 660: '+a', 680: '-a',
    900: '+left', 920: '-left', 1040: '+a', 1060: '-a'};
const simulatorEdges = {70: '+left', 90: '-left', 510: '+down', 530: '-down', 650: '+a', 670: '-a',
    890: '+left', 910: '-left', 1030: '+a', 1050: '-a'};
const stack = await replayTimeline('dialog-animation-ownership', nested, commands(58, nativeEdges), simulatorEdges);
await writeFile(join(output, 'receipt.json'), JSON.stringify({motion, stack}, null, 2) + '\n');
