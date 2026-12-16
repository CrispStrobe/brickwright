// SPDX-License-Identifier: BSD-3-Clause
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay, replayTimeline} = await createGameplayReplay('verify-modal-lifecycle.mjs');
const source = `scene.setBackgroundColor(2)
let marker = sprites.create(img\`77\`, SpriteKind.Player)
marker.setPosition(30, 25)
sprites.onCreated(SpriteKind.Food, function (food) {
    marker.x += 3
    food.setPosition(25, 30)
})
sprites.onDestroyed(SpriteKind.Enemy, function (enemy) {
    marker.y += 15
})
let obstacle = sprites.create(img\`9999\`, SpriteKind.Enemy)
obstacle.setPosition(80, 20)
controller.left.onEvent(ControllerButtonEvent.Pressed, function () {
    game.splash("Outer prompt")
})
controller.right.onEvent(ControllerButtonEvent.Pressed, function () {
    sprites.create(img\`aaaa\`, SpriteKind.Food)
})
control.runInParallel(function () {
    music.play(music.tonePlayable(440, 200), music.PlaybackMode.UntilDone)
    sprites.onCreated(SpriteKind.Food, function (food) {
        food.setPosition(35, 50)
        food.setKind(SpriteKind.Enemy)
    })
    sprites.onCreated(SpriteKind.Food, function (food) {
        food.x += 4
    })
    sprites.onDestroyed(SpriteKind.Enemy, function (enemy) {
        marker.y += 3
    })
    sprites.create(img\`6666\`, SpriteKind.Food)
    music.play(music.tonePlayable(440, 300), music.PlaybackMode.UntilDone)
    marker.x += 5 * sprites.allOfKind(SpriteKind.Enemy).length
    sprites.destroyAllSpritesOfKind(SpriteKind.Enemy)
    sprites.create(img\`8888\`, SpriteKind.Food)
})
control.runInParallel(function () {
    music.play(music.tonePlayable(660, 280), music.PlaybackMode.UntilDone)
    game.showLongText("Inner prompt", DialogLayout.Bottom)
})
control.runInParallel(function () {
    music.play(music.tonePlayable(880, 360), music.PlaybackMode.UntilDone)
    sprites.createProjectileFromSprite(img\`5\`, marker, -480, 0)
})
music.play(music.tonePlayable(880, 340), music.PlaybackMode.UntilDone)
sprites.onCreated(SpriteKind.Food, function (food) {
    food.setPosition(52, 48)
})
sprites.onDestroyed(SpriteKind.Food, function (food) {
    marker.x += 20
})
sprites.onDestroyed(SpriteKind.Projectile, function (shot) {
    marker.x += 8
})
sprites.create(img\`4444\`, SpriteKind.Food)
`;
const nativeEdges = {80: '+left', 100: '-left', 460: '+down', 480: '-down', 620: '+a', 640: '-a',
    720: '+right', 740: '-right'};
const simulatorEdges = {80: '+left', 100: '-left', 450: '+down', 470: '-down', 610: '+a', 630: '-a',
    710: '+right', 730: '-right'};
const steps = Array.from({length: 40}, (_, index) => {
    const edge = nativeEdges[(index + 1) * 20];
    return edge ? edge + '@20' : 'wait=20';
});
const callbacks = await replayTimeline('dialog-lifecycle-ownership', source, steps, simulatorEdges);
const repeated = `let marker = sprites.create(img\`77\`, SpriteKind.Player)
marker.setPosition(20, 25)
controller.right.onEvent(ControllerButtonEvent.Pressed, function () {
    music.play(music.tonePlayable(440, 100), music.PlaybackMode.UntilDone)
    sprites.onCreated(SpriteKind.Food, function (food) {
        marker.x += 5
    })
    sprites.onDestroyed(SpriteKind.Food, function (food) {
        marker.y += 10
    })
    sprites.create(img\`6666\`, SpriteKind.Food)
})
controller.left.onEvent(ControllerButtonEvent.Pressed, function () {
    game.splash("Repeated registrations")
})
`;
const repeatedEdges = {};
const samples = [0];
for (const offset of [0, 22, 44]) {
    repeatedEdges[offset + 1] = '+right';
    repeatedEdges[offset + 2] = '-right';
    repeatedEdges[offset + 4] = '+left';
    repeatedEdges[offset + 5] = '-left';
    repeatedEdges[offset + 13] = '+a';
    repeatedEdges[offset + 14] = '-a';
    samples.push(offset + 9, offset + 11, offset + 18);
}
const cleanup = await replay('dialog-lifecycle-cleanup', repeated, 66, repeatedEdges, samples);
const coveredPrefix = `scene.setBackgroundColor(2)
let marker = sprites.create(img\`77\`, SpriteKind.Player)
marker.setPosition(20, 20)
let snack = sprites.create(img\`9999\`, SpriteKind.Food)
snack.setPosition(70, 25)
controller.left.onEvent(ControllerButtonEvent.Pressed, function () {
    game.splash("Covered scene")
})
`;
const reclassify = coveredPrefix + `control.runInParallel(function () {
    music.play(music.tonePlayable(440, 200), music.PlaybackMode.UntilDone)
    snack.setKind(SpriteKind.Enemy)
    marker.x += 8 * sprites.allOfKind(SpriteKind.Enemy).length
    marker.y += 4 * sprites.allOfKind(SpriteKind.Food).length
    music.play(music.tonePlayable(440, 200), music.PlaybackMode.UntilDone)
    snack.setKind(SpriteKind.Projectile)
    marker.x += 5 * sprites.allOfKind(SpriteKind.Enemy).length
    marker.x += 6 * sprites.allOfKind(SpriteKind.Projectile).length
})
controller.right.onEvent(ControllerButtonEvent.Pressed, function () {
    marker.x += 10 * sprites.allOfKind(SpriteKind.Food).length
    marker.x += 8 * sprites.allOfKind(SpriteKind.Projectile).length
    if (snack.kind() === SpriteKind.Projectile) {
        marker.y += 12
    }
})
`;
const destroyCovered = coveredPrefix + `sprites.onDestroyed(SpriteKind.Food, function (target) {
    marker.y += 30
})
sprites.onDestroyed(SpriteKind.Enemy, function (target) {
    marker.y += 20
})
control.runInParallel(function () {
    music.play(music.tonePlayable(440, 200), music.PlaybackMode.UntilDone)
    sprites.onDestroyed(SpriteKind.Enemy, function (target) {
        marker.y += 7
    })
    snack.setKind(SpriteKind.Enemy)
    marker.x += 8 * sprites.allOfKind(SpriteKind.Enemy).length
    sprites.destroy(snack)
    snack.destroy()
    marker.x += 6 * sprites.allOfKind(SpriteKind.Enemy).length
})
controller.right.onEvent(ControllerButtonEvent.Pressed, function () {
    snack.destroy()
    marker.x += 10 * sprites.allOfKind(SpriteKind.Food).length
    marker.x += 8 * sprites.allOfKind(SpriteKind.Enemy).length
})
`;
const mutationEdges = {4: '+left', 5: '-left', 23: '+a', 24: '-a', 33: '+right', 34: '-right'};
const mutationSamples = [0, 3, 5, 8, 11, 14, 17, 21, 25, 27, 30, 32, 35, 38];
const kinds = await replay('covered-sprite-kind-membership', reclassify, 39, mutationEdges, mutationSamples);
const destruction = await replay('covered-sprite-destruction', destroyCovered, 39, mutationEdges, mutationSamples);
await writeFile(join(output, 'receipt.json'), JSON.stringify({callbacks, cleanup, kinds, destruction}, null, 2) + '\n');
