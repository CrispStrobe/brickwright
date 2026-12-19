// SPDX-License-Identifier: BSD-3-Clause
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-follow-speech.mjs');

const movement = `
scene.setBackgroundColor(8)
let target = sprites.create(img\`55\`, SpriteKind.Player)
target.setPosition(65, 50)
let follower = sprites.create(img\`2222\`, SpriteKind.Enemy)
follower.setPosition(30, 50)
follower.follow(target, 75, 120)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    target.setPosition(65, 82)
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    follower.unfollow()
})
`;
const pursuit = await replay('follow-turn-and-stop', movement, 29,
    {6: '+a', 8: '-a', 21: '+b', 23: '-b'});

const fractional = await replay('follow-fractional-speed-and-turn-rate', movement
    .replace('follower.follow(target, 75, 120)', 'follower.follow(target, 75.375)')
    .replace('target.setPosition(65, 82)', 'target.setPosition(65, 82)\n    follower.follow(target, 72.5, 120.125)'), 29,
    {6: '+a', 8: '-a', 21: '+b', 23: '-b'});

const lifetime = `
scene.setBackgroundColor(8)
let target = sprites.create(img\`55\`, SpriteKind.Player)
target.setPosition(65, 50)
let follower = sprites.create(img\`2222\`, SpriteKind.Enemy)
follower.setPosition(60, 50)
follower.follow(target)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    target.destroy()
    target = sprites.create(img\`66\`, SpriteKind.Player)
    target.setPosition(95, 50)
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    follower.follow(target, 50)
})
`;
const replacement = await replay('follow-snap-and-target-replacement', lifetime, 24,
    {8: '+a', 10: '-a', 16: '+b', 18: '-b'});

const followTile = `
scene.setBackgroundColor(8)
const clear = img\`....
....
....
....\`
const gate = img\`5555
5555
5555
5555\`
tiles.setCurrentTilemap(tiles.createTilemap(hex\`05000300000000000000000100000000000000\`,
    img\`.....
.....
.....\`, [clear, gate], TileScale.Four))
const target = sprites.create(img\`5\`, SpriteKind.Player)
target.setPosition(8.5, 7)
const follower = sprites.create(img\`2\`, SpriteKind.Enemy)
follower.setPosition(7, 6)
const marker = sprites.create(img\`4\`, SpriteKind.Food)
marker.setPosition(50, 20)
scene.onOverlapTile(SpriteKind.Enemy, gate, (actor, location) => {
    tiles.setTileAt(location, clear)
    marker.x = 50 + actor.y
    pause(80)
    marker.y = 20 + actor.y
})
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    follower.follow(target)
})
`;
const waitingSnap = await replay('follow-snap-waits-for-tile-callback', followTile, 16,
    {3: '+a', 5: '-a'}, [0, 3, 4, 5, 8, 10, 12, 15]);

const speech = `
scene.setBackgroundColor(8)
let speaker = sprites.create(img\`5555
5225
5555\`, SpriteKind.Player)
speaker.setPosition(24, 40)
speaker.vx = 30
speaker.sayText("Ready? Yes.", 160)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    speaker.sayText("This sentence wraps onto a second line.", 200, false, 1, 7)
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    speaker.sayText("")
})
`;
const bubbles = await replay('speech-movement-expiry-and-clear', speech, 24,
    {10: '+a', 12: '-a', 17: '+b', 19: '-b'}, [0, 1, 4, 7, 9, 10, 13, 16, 17, 20, 23]);

const camera = `
scene.setBackgroundColor(8)
scene.centerCameraAt(95, 68)
let speaker = sprites.create(img\`5555\`, SpriteKind.Player)
speaker.setPosition(17, 25)
speaker.sayText("Edge")
let badge = sprites.create(img\`33\`, SpriteKind.Food)
badge.setFlag(SpriteFlag.RelativeToCamera, true)
badge.setPosition(156, 80)
badge.sayText("HUD", 140, false, 1, 7)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    speaker.sayText("Two\\nlines")
    scene.centerCameraAt(84, 64)
})
`;
const viewport = await replay('speech-camera-viewport-and-relative-sprite', camera, 15,
    {4: '+a', 6: '-a'}, [0, 1, 4, 6, 8, 11, 14]);

const values = await replay('speech-scalar-values', `
scene.setBackgroundColor(8)
const actor = sprites.create(img\`55\`, SpriteKind.Player)
actor.setPosition(80, 60)
let score = 42
actor.sayText(score)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    actor.sayText(score < 0)
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    actor.sayText(null)
})
`, 15, {4: '+a', 6: '-a', 10: '+b', 12: '-b'});

await writeFile(join(output, 'receipt.json'),
    JSON.stringify({pursuit, fractional, replacement, waitingSnap, bubbles, viewport, values}, null, 2) + '\n');
