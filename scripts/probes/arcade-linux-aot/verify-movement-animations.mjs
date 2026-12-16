// SPDX-License-Identifier: BSD-3-Clause
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replayTimeline} = await createGameplayReplay('verify-movement-animations.mjs');
function commands (frames, edges = {}) {
    return Array.from({length: frames - 1}, (_, index) => {
        const edge = edges[(index + 1) * 20];
        return edge ? edge + '@20' : 'wait=20';
    });
}

const paths = `scene.setBackgroundColor(2)
let marker = sprites.create(img\`7777\`, SpriteKind.Player)
marker.setPosition(20, 25)
animation.runMovementAnimation(marker, "M 28 24.7 l 18 2 H 58 v 17 Q 66 66 78 49 t 12 -5 C 95 19 108 55 115 45 s 10 -16 16 0 Z", 900, false)
let bob = sprites.create(img\`8888\`, SpriteKind.Food)
bob.setPosition(50, 78)
animation.runMovementAnimation(bob, animation.animationPresets(animation.bobbing), 180, true)
`;
const main = await replayTimeline('arcade-movement-paths', paths, commands(52), {});

const dialogs = `scene.setBackgroundColor(2)
let marker = sprites.create(img\`7777\`, SpriteKind.Player)
marker.setPosition(30, 25)
animation.runMovementAnimation(marker, "h 40 v 20", 400, false)
controller.left.onEvent(ControllerButtonEvent.Pressed, function () {
    game.splash("Movement animation")
})
control.runInParallel(function () {
    music.play(music.tonePlayable(440, 200), music.PlaybackMode.UntilDone)
    animation.runMovementAnimation(marker, "q 13 -15 30 25", 240, false)
    music.play(music.tonePlayable(440, 80), music.PlaybackMode.UntilDone)
    game.showLongText("Nested prompt", DialogLayout.Bottom)
})
music.play(music.tonePlayable(880, 360), music.PlaybackMode.UntilDone)
animation.runImageAnimation(marker, [img\`999999\`, img\`66\`], 20, true)
animation.runMovementAnimation(marker, "m 4 2 l 24 6", 120, true)
music.play(music.tonePlayable(880, 120), music.PlaybackMode.UntilDone)
animation.stopAnimation(animation.AnimationTypes.MovementAnimation, marker)
`;
const nativeEdges = {80: '+left', 100: '-left', 520: '+down', 540: '-down', 660: '+a', 680: '-a'};
const simulatorEdges = {70: '+left', 90: '-left', 510: '+down', 530: '-down', 650: '+a', 670: '-a'};
const stack = await replayTimeline('arcade-dialog-movement-animations', dialogs, commands(45, nativeEdges), simulatorEdges);
const controls = `scene.setBackgroundColor(2)
let marker = sprites.create(img\`77\`, SpriteKind.Player)
marker.setPosition(30, 25)
animation.runMovementAnimation(marker, "l 35 8", 120, true)
animation.runImageAnimation(marker, [img\`77\`, img\`99\`], 20, true)
controller.A.onEvent(ControllerButtonEvent.Pressed, function () {
    animation.runMovementAnimation(marker, "L 120 65", 205.5, true)
})
controller.B.onEvent(ControllerButtonEvent.Pressed, function () {
    animation.stopAnimation(animation.AnimationTypes.ImageAnimation, marker)
})
controller.right.onEvent(ControllerButtonEvent.Pressed, function () {
    animation.stopAnimation(animation.AnimationTypes.All, marker)
})
`;
const nativeControls = {260: '+a', 280: '-a', 360: '+b', 380: '-b', 520: '+right', 540: '-right'};
const controlSteps = commands(29, nativeControls);
const simulatorControls = {250: '+a', 270: '-a', 350: '+b', 370: '-b', 510: '+right', 530: '-right'};
const control = await replayTimeline('arcade-movement-loop-and-stop', controls, controlSteps, simulatorControls);
const arcs = `let marker = sprites.create(img\`77\`, SpriteKind.Player)
marker.setPosition(20, 45)
animation.runMovementAnimation(marker, "q 13 -20 26 0 a 4 8 15 1 0 17 26 t 26 0 A 12 6 55 0 1 130 60 l 18 4 z", 480, true)
`;
const arcTiming = await replayTimeline('arcade-path-arc-time-slots', arcs, commands(50), {});
await writeFile(join(output, 'receipt.json'), JSON.stringify({main, stack, control, arcTiming}, null, 2) + '\n');
