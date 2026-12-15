// SPDX-License-Identifier: BSD-3-Clause
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replayTimeline} = await createGameplayReplay('verify-modal-projectiles.mjs');
const setup = `scene.setBackgroundColor(2)
scene.centerCameraAt(87, 67)
let marker = sprites.create(img\`77\`, SpriteKind.Player)
marker.setPosition(30, 80)
controller.left.onEvent(ControllerButtonEvent.Pressed, function () {
    game.splash("Projectile test")
})
`;
const source = setup + `control.runInParallel(function () {
    music.play(music.tonePlayable(440, 200), music.PlaybackMode.UntilDone)
    scene.centerCameraAt(92, 63)
    sprites.createProjectileFromSide(img\`66\`, 480, 0)
    sprites.createProjectileFromSprite(img\`44\`, marker, -360, 113)
    let bolt = sprites.createProjectile(img\`88\`, 0, -360, SpriteKind.Food)
    bolt.setPosition(60, 100)
})
`;
function commands (frames, events) {
    return Array.from({length: frames - 1}, (_, index) => {
        const edge = events[(index + 1) * 20];
        return edge ? edge + '@20' : 'wait=20';
    });
}

const events = {80: '+left', 100: '-left'};
const projectiles = await replayTimeline('dialog-projectile-motion', source, commands(35, events), events);

const nested = setup + `control.runInParallel(function () {
    music.play(music.tonePlayable(440, 200), music.PlaybackMode.UntilDone)
    sprites.createProjectileFromSprite(img\`88\`, marker, 150, 0)
    music.play(music.tonePlayable(440, 80), music.PlaybackMode.UntilDone)
    game.showLongText("Nested prompt", DialogLayout.Bottom)
})
music.play(music.tonePlayable(880, 360), music.PlaybackMode.UntilDone)
sprites.createProjectileFromSprite(img\`44\`, marker, -113, 0)
`;
// Deliver dismissal edges before the simulator's matching frame polls.
const nativeEdges = {...events, 520: '+down', 540: '-down', 660: '+a', 680: '-a'};
const simulatorEdges = {...events, 510: '+down', 530: '-down', 650: '+a', 670: '-a'};
const stack = await replayTimeline('dialog-projectile-suspension', nested, commands(38, nativeEdges), simulatorEdges);
const mainScene = `scene.setBackgroundColor(2)
scene.centerCameraAt(93, 64)
scene.cameraShake(8, 260)
controller.right.onEvent(ControllerButtonEvent.Pressed, function () {
    sprites.createProjectileFromSide(img\`6666\`, 385, 385)
})
`;
const mainEdges = {80: '+right', 100: '-right'};
const origin = await replayTimeline('projectile-origin-with-camera-shake', mainScene,
    commands(18, mainEdges), {70: '+right', 90: '-right'});
await writeFile(join(output, 'receipt.json'), JSON.stringify({projectiles, stack, origin}, null, 2) + '\n');
