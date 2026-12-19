// SPDX-License-Identifier: BSD-3-Clause
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay, replayTimeline} = await createGameplayReplay('verify-retained-dialog-sprites.mjs');
const source = `scene.setBackgroundColor(2)
let marker = sprites.create(img\`77\`, SpriteKind.Player)
marker.setPosition(20, 25)
let saved: Sprite = null
sprites.onDestroyed(SpriteKind.Food, function (food) {
    marker.y += 8
})
controller.B.onEvent(ControllerButtonEvent.Pressed, function () {
    sprites.destroy(saved)
    sprites.create(img\`9999\`, SpriteKind.Food)
})
controller.left.onEvent(ControllerButtonEvent.Pressed, function () {
    game.splash("Sprite references")
})
controller.right.onEvent(ControllerButtonEvent.Pressed, function () {
    marker.x = pinned.x
    marker.y = saved.y
})
control.runInParallel(function () {
    music.play(music.tonePlayable(440, 200), music.PlaybackMode.UntilDone)
    saved = sprites.create(img\`6666\`, SpriteKind.Food)
    saved.setPosition(50, 30)
    let local = sprites.create(img\`4444\`, SpriteKind.Food)
    local.setPosition(90, 45)
    music.play(music.tonePlayable(440, 200), music.PlaybackMode.UntilDone)
    marker.x = saved.x
    marker.y = local.y
    sprites.createProjectileFromSprite(img\`88\`, local, 120, 0)
    scene.cameraFollowSprite(local)
    animation.runImageAnimation(local, [img\`4444\`, img\`44444444\`], 60, true)
})
music.play(music.tonePlayable(880, 220), music.PlaybackMode.UntilDone)
const pinned = sprites.create(img\`aaaa\`, SpriteKind.Food)
pinned.setPosition(115, 63)
`;
const nativeEdges = {80: '+left', 100: '-left', 300: '+a', 320: '-a', 560: '+right', 580: '-right',
    620: '+b', 640: '-b'};
const simulatorEdges = {80: '+left', 100: '-left', 290: '+a', 310: '-a', 550: '+right', 570: '-right',
    610: '+b', 630: '-b'};
const steps = Array.from({length: 34}, (_, index) => {
    const edge = nativeEdges[(index + 1) * 20];
    return edge ? edge + '@20' : 'wait=20';
});
const retained = await replayTimeline('dialog-global-and-local-bindings', source, steps, simulatorEdges);
const bindingNames = Array.from({length: 24}, (_, index) => 'saved' + index);
const declarations = bindingNames.map(name => `let ${name}: Sprite = null`).join('\n');
const assignments = bindingNames.map(name => `    ${name} = sprites.create(img\`66\`, SpriteKind.Food)`).join('\n');
const repeated = `${declarations}
let marker = sprites.create(img\`77\`, SpriteKind.Player)
marker.setPosition(20, 25)
controller.right.onEvent(ControllerButtonEvent.Pressed, function () {
    music.play(music.tonePlayable(440, 100), music.PlaybackMode.UntilDone)
${assignments}
    saved23.setPosition(86, 45)
})
controller.left.onEvent(ControllerButtonEvent.Pressed, function () {
    game.splash("Replace sprite bindings")
})
controller.B.onEvent(ControllerButtonEvent.Pressed, function () {
    marker.x += saved23.x - 80
})
`;
const repeatedEdges = {};
const samples = [0];
for (const offset of [0, 25, 50]) {
    repeatedEdges[offset + 1] = '+right';
    repeatedEdges[offset + 2] = '-right';
    repeatedEdges[offset + 4] = '+left';
    repeatedEdges[offset + 5] = '-left';
    repeatedEdges[offset + 13] = '+a';
    repeatedEdges[offset + 14] = '-a';
    repeatedEdges[offset + 18] = '+b';
    repeatedEdges[offset + 19] = '-b';
    samples.push(offset + 9, offset + 11, offset + 21);
}
const reuse = await replay('dialog-retained-slot-reuse', repeated, 75, repeatedEdges, samples);
await writeFile(join(output, 'receipt.json'), JSON.stringify({retained, reuse}, null, 2) + '\n');
