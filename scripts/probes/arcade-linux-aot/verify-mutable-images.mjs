// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {buildArcadeProbe} from './build.mjs';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay, host} = await createGameplayReplay('verify-mutable-images.mjs');
const env = {...process.env, SDL_VIDEODRIVER: 'dummy', SDL_AUDIODRIVER: 'dummy'};
const rendering = await replay('mutable-image-aliases-clones-and-suspended-locals', `
let shared = image.create(4, 4)
shared.setPixel(0, 0, 7)
let player = sprites.create(shared, SpriteKind.Player)
player.setPosition(40, 40)
let other = sprites.create(img\`6\`, SpriteKind.Food)
other.setPosition(41, 41)
sprites.onOverlap(SpriteKind.Player, SpriteKind.Food, (actor, food) => {
    food.destroy()
    scene.setBackgroundColor(9)
})
namespace Art {
    export let backdrop: Image = null
}
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    const alias = shared
    alias.fill(3)
    const separate = shared.clone()
    separate.fillRect(-1, 0, 3, 2, 5)
    separate.setPixel(4, 0, 8)
    Art.backdrop = separate
    scene.setBackgroundImage(Art.backdrop)
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    let suspended = image.create(4, 2)
    suspended.fill(4)
    pause(60)
    suspended.setPixel(3, 1, 7)
    scene.setBackgroundImage(suspended)
})
controller.left.onEvent(ControllerButtonEvent.Pressed, () => {
    Art.backdrop.setPixel(2, 2, 8)
    scene.setBackgroundImage(Art.backdrop)
    scene.setBackgroundColor(shared.getPixel(0, 0) + Art.backdrop.getPixel(0, 0))
})
controller.right.onEvent(ControllerButtonEvent.Pressed, () => {
    Art.backdrop.fill(11)
    scene.setBackgroundImage(Art.backdrop)
})
`, 34, {4: '+a', 5: '-a', 10: '+b', 11: '-b', 19: '+left', 20: '-left', 25: '+right', 26: '-right'});

const actionSource = `
let actor = sprites.create(img\`2\`)
actor.setPosition(25, 30)
const walk = animation.createAnimation(1, 45)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    const frame = image.create(4, 3)
    frame.fill(8)
    walk.addAnimationFrame(frame)
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    animation.attachAnimation(actor, walk)
    animation.setAction(actor, 1)
})
controller.left.onEvent(ControllerButtonEvent.Pressed, () => {
    walk.getImage().setPixel(1, 1, 7)
})
`;
const actionName = 'mutable-image-retained-by-action-frame';
const actionFiles = {
    'pxt.json': JSON.stringify({name: actionName, files: ['main.ts'], dependencies: {device: '*', animation: '*'}}),
    'main.ts': actionSource
};
const retainedFrame = await replay(actionName, actionSource, 20, {
    4: '+a', 5: '-a', 10: '+b', 11: '-b', 15: '+left', 16: '-left'
}, null, actionFiles);

const empty = await replay('zero-height-mutable-image-and-sprite', `
let gap = image.create(2, 0)
gap.fill(1)
gap.setPixel(0, 0, 9)
gap.fillRect(0, 0, 2, 4, 8)
let marker = sprites.create(gap)
marker.setPosition(38, 40)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    const copy = gap.clone()
    if (copy.height === 0 && copy.width === 2 && copy.getPixel(0, 0) === 0) {
        marker.setImage(copy)
        scene.setBackgroundColor(6)
    }
})
`, 16, {4: '+a', 5: '-a'});

const stress = await buildArcadeProbe(`
let current: Image = image.create(4, 4)
let actor = sprites.create(current)
game.onUpdate(() => {
    actor.destroy()
    current = image.create(4, scene.screenHeight())
    current.fill(6)
    actor = sprites.create(current)
    const discarded = current.clone()
    discarded.setPixel(1, 1, 8)
    current = null
})
`, join(output, 'replacement'), 'replacement.ts', null, host);
const replace = spawnSync(stress.elfPath, ['--probe', stress.work, ...Array(360).fill('wait=20')], {
    env, encoding: 'utf8', timeout: 30000
});
assert.equal(replace.status, 0, replace.stderr);
const trace = replace.stdout.trim().split('\n').map(line => JSON.parse(line));
assert.equal(trace.length, 361);
const heap = trace.at(-1).images;
assert.ok(heap.allocated > 256 && heap.live === 1 && heap.peak <= 3, JSON.stringify(heap));

const immutable = await buildArcadeProbe(`
function paint(art: Image) { art.fill(3) }
paint(img\`2\`)
`, join(output, 'immutable'), 'immutable.ts', null, host);
const refused = spawnSync(immutable.elfPath, ['--probe', immutable.work], {env, encoding: 'utf8', timeout: 5000});
assert.equal(refused.status, 1, refused.stderr);
assert.match(refused.stderr, /immutable\.ts:2: Clone the read-only Arcade image/);

await writeFile(join(output, 'receipt.json'), JSON.stringify({rendering, retainedFrame, empty, heap, immutable: refused.stderr.trim()}, null, 2) + '\n');
