// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdir, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-suspending-captures.mjs');
const actors = `
scene.setBackgroundColor(8)
let left = sprites.create(img\`77\`, SpriteKind.Player)
let right = sprites.create(img\`99\`, SpriteKind.Food)
left.setPosition(20, 35)
right.setPosition(60, 75)
`;

const activations = await replay('setup-captures-across-two-waits', actors + `
function setup(actor: Sprite, offset: number) {
    let count = offset
    const ink: Image[] = [actor.image.clone()]
    pause(45)
    ink[0].setPixel(1, 0, 5)
    game.onUpdateInterval(80, () => {
        actor.x += count
        actor.setImage(ink[0])
    })
    pause(120)
    count += 3
}
setup(left, 1)
setup(right, 4)
`, 26, {}, [0, 1, 3, 5, 6, 9, 10, 12, 14, 17, 18, 21, 25]);

const concurrent = await replay('setup-captures-in-concurrent-workers', actors + `
function setup(actor: Sprite, offset: number) {
    let count = offset
    pause(40)
    game.onUpdateInterval(80, () => { actor.x += count })
    pause(120)
    count += 3
}
control.runInParallel(() => { setup(left, 1) })
control.runInParallel(() => { setup(right, 4) })
`, 20, {}, [0, 1, 3, 5, 6, 9, 10, 13, 14, 17, 19]);

const nested = await replay('setup-loop-captures-across-waits', actors + `
function setup() {
    let shared = 0
    for (let index = 0; index < 2; index++) {
        let own = index + 1
        pause(45)
        game.onUpdateInterval(100, () => {
            shared += 1
            left.x += own
            right.y = 70 + shared
        })
        pause(55)
        own += 2
    }
}
setup()
`, 20, {}, [0, 1, 3, 5, 6, 9, 10, 12, 14, 17, 19]);

const worker = await replay('setup-outlives-completed-worker', actors + `
function setup() {
    let offset = 2
    control.runInParallel(() => { offset += 7 })
    pause(115)
    left.x += offset
}
setup()
`, 11, {}, [0, 2, 4, 5, 7, 9, 10]);
const workerFramesDir = join(output, 'worker-context-collection');
await mkdir(workerFramesDir);
const workerFrames = execFileSync(join(output, worker.name, 'arcade-probe'),
    ['--probe', workerFramesDir, 'wait=40', 'wait=40', 'wait=40', 'wait=40'],
    {env: {...process.env, SDL_VIDEODRIVER: 'dummy', SDL_AUDIODRIVER: 'dummy'}, encoding: 'utf8', timeout: 5000})
    .trim().split('\n').map(line => JSON.parse(line));
assert.deepEqual(workerFrames.map(({callbackContexts}) => callbackContexts?.live ?? 0), [1, 1, 1, 0, 0]);
assert.equal(workerFrames.at(-1).callbackContexts.allocated, 1);

const sprite = await replay('setup-inlined-from-overlap', actors + `
let registered = false
function install(actor: Sprite) {
    let count = 2
    game.onUpdateInterval(80, () => { actor.x += count })
    count += 3
}
sprites.onOverlap(SpriteKind.Player, SpriteKind.Food, (who, other) => {
    if (!registered) {
        registered = true
        install(who)
    }
})
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    right.setPosition(20, 35)
})
`, 16, {5: '+a', 6: '-a'});

await writeFile(join(output, 'receipt.json'), JSON.stringify({activations, concurrent, nested, worker, sprite,
    workerCollection: workerFrames.map(({frame, callbackContexts}) => ({frame, ...callbackContexts}))}, null, 2) + '\n');
