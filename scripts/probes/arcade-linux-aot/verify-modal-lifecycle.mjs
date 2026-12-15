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
await writeFile(join(output, 'receipt.json'), JSON.stringify({callbacks, cleanup}, null, 2) + '\n');
