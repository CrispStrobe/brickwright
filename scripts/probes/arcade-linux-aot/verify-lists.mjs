// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {buildArcadeProbe} from './build.mjs';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {host, output, replay} = await createGameplayReplay('verify-lists.mjs');
const snapshots = `
scene.setBackgroundColor(8)
let marker = sprites.create(img\`7\`, SpriteKind.Player)
marker.setPosition(20, 40)
let first = sprites.create(img\`2\`, SpriteKind.Food)
first.setPosition(34, 30)
let second = sprites.create(img\`3\`, SpriteKind.Food)
second.setPosition(66, 50)
let snapshot: Sprite[] = []
snapshot = sprites.allOfKind(SpriteKind.Food)
let alias = snapshot
snapshot = []
for (const item of alias) {
    marker.x += item.x >> 3
}
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    first.setKind(SpriteKind.Enemy)
    first.setKind(SpriteKind.Food)
    snapshot = sprites.allOfKind(SpriteKind.Food)
    marker.setImage(snapshot[0].image)
    marker.y = 25 + alias.length * 5 + sprites.allOfKind(SpriteKind.Projectile).length
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    marker.setImage(alias[0].image)
    alias.shift()
    marker.y += alias.length * 10
})
`;
const snapshot = await replay('sprite-list-snapshots', snapshots, 19, {4: '+a', 6: '-a', 10: '+b', 12: '-b'});

const retainedSource = `
scene.setBackgroundColor(8)
let marker = sprites.create(img\`7\`, SpriteKind.Player)
marker.setPosition(20, 40)
let original = sprites.create(img\`3\`, SpriteKind.Food)
original.setPosition(80, 40)
let saved: Sprite[] = [original]
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    original.destroy()
    original = sprites.create(img\`2\`, SpriteKind.Food)
    original.setPosition(100, 40)
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    marker.setImage(saved[0].image.clone())
    marker.x = saved[0].x
    saved.shift()
})
`;
const retained = await replay('sprite-list-retains-generation', retainedSource, 24, {4: '+a', 6: '-a', 16: '+b', 18: '-b'});

const activationSource = `
scene.setBackgroundColor(8)
let left = sprites.create(img\`7\`, SpriteKind.Player)
left.setPosition(30, 30)
let right = sprites.create(img\`9\`, SpriteKind.Player)
right.setPosition(90, 75)
function install(center: Sprite, delay: number) {
    let echoes: Sprite[] = []
    let alias = echoes
    game.onUpdateInterval(delay, () => {
        let echo = sprites.create(center.image.clone(), SpriteKind.Food)
        echo.setPosition(center.x + 8 + echoes.length * 8, center.y)
        alias.push(echo)
        for (let i = 0; i < echoes.length; i++) {
            echoes[i].image.replace(7, 7 + i)
        }
        if (echoes.length > 2) {
            echoes[0].destroy()
            echoes.shift()
            center.y += 1
        }
    })
}
install(left, 60)
install(right, 100)
`;
const capture = await replay('sprite-list-closure-activations', activationSource, 27);

const suspendedSource = `
scene.setBackgroundColor(8)
let marker = sprites.create(img\`7\`, SpriteKind.Player)
marker.setPosition(20, 40)
let first = sprites.create(img\`2\`, SpriteKind.Food)
first.setPosition(40, 25)
let second = sprites.create(img\`9\`, SpriteKind.Food)
second.setPosition(80, 75)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    let saved = sprites.allOfKind(SpriteKind.Food)
    for (const item of saved) {
        pause(60)
        marker.setImage(item.image)
        marker.x += item.x >> 2
    }
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => { first.destroy() })
`;
// Button edges reach the two runtimes ten milliseconds apart. Sample the
// settled states on either side of each continuation's transition frame.
const suspended = await replay('sprite-list-waiting-iterator', suspendedSource, 22,
    {4: '+a', 5: '-a', 6: '+b', 8: '-b'}, [0, 3, 4, 5, 7, 8, 10, 12, 16, 21]);

const typedSource = `
scene.setBackgroundColor(8)
let marker = sprites.create(img\`7\`, SpriteKind.Player)
marker.setPosition(20, 40)
let shifts: number[] = [2, 4, 8]
let alias = shifts
let next = false
let update = false
let lookups = 0
function nextIndex() {
    lookups += 1
    return 0
}
function install() {
    let images: Image[] = []
    images.push(img\`2 2\`.clone())
    game.onUpdateInterval(40, () => {
        if (update) {
            images[0].setPixel(1, 0, 9)
        }
    })
    game.onUpdate(() => {
        if (next) {
            next = false
            marker.setImage(images[nextIndex()])
            marker.y += lookups
            images[0] = img\`5 5\`.clone()
            update = true
        }
    })
}
install()
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    alias[1] = 5
    for (const step of shifts) {
        marker.x += step
        if (step === 5) { alias.push(3) }
    }
    marker.y += alias.shift()
    next = true
})
`;
const typed = await replay('typed-lists-image-roots-and-mutation', typedSource, 24,
    {4: '+a', 6: '-a', 12: '+a', 14: '-a'});

const animationSource = `
scene.setBackgroundColor(8)
let left = sprites.create(img\`7\`, SpriteKind.Player)
left.setPosition(30, 40)
let right = sprites.create(img\`8\`, SpriteKind.Player)
right.setPosition(90, 40)
let live: Image[] = []
animation.runImageAnimation(left, live, 60, true)
function prepare(actor: Sprite) {
    let owned: Image[] = [img\`2 2\`.clone(), img\`3 3\`.clone()]
    animation.runImageAnimation(actor, owned, 40, true)
}
prepare(right)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    live.push(img\`9 9\`.clone())
    live.push(img\`5 5\`.clone())
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    live[0] = img\`4 4\`.clone()
    live.shift()
    animation.stopAnimation(animation.AnimationTypes.All, right)
})
`;
const animation = await replay('live-image-list-animation', animationSource, 25,
    {4: '+a', 6: '-a', 15: '+b', 17: '-b'});

const stress = `
let retained: Sprite[] = []
game.onUpdate(() => {
    let item = sprites.create(img\`3\`, SpriteKind.Food)
    retained.push(item)
    if (retained.length > 3) {
        retained[0].destroy()
        retained.shift()
    }
    for (let i = 0; i < 80; i++) {
        let snapshot = sprites.allOfKind(SpriteKind.Food)
    }
})
`;
const built = await buildArcadeProbe(stress, join(output, 'list-collection-stress'), 'stress.ts', null, host);
const stressTrace = execFileSync(built.elfPath, ['--probe', built.work, ...Array(80).fill('wait=20')], {
    env: {...process.env, SDL_VIDEODRIVER: 'dummy', SDL_AUDIODRIVER: 'dummy'}, encoding: 'utf8', timeout: 5000
}).trim().split('\n').map(line => JSON.parse(line));
assert.equal(stressTrace.length, 81);
assert.ok(stressTrace.slice(5).every(frame => frame.sprites.length === 3));
console.log('Collected transient lists across 80 frames with at least 6,400 snapshot allocations.');

await writeFile(join(output, 'receipt.json'), JSON.stringify({snapshot, retained, capture, suspended, typed, animation,
    collectionStress: {frames: stressTrace.length, steadySprites: 3, snapshots: 6400}}, null, 2) + '\n');
