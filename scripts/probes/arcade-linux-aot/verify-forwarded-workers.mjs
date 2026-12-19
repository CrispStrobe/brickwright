// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-forwarded-workers.mjs');
const namedSource = `
scene.setBackgroundColor(8)
let marker = sprites.create(img\`77\`, SpriteKind.Player)
marker.setPosition(30, 40)
let requests = 0
namespace tasks {
    export function advance(): void {
        requests += 1
        let distance = requests * 10
        pause(55)
        marker.x += distance
    }
}
control.runInParallel(tasks.advance)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    control.runInParallel(tasks.advance)
    control.runInParallel(tasks.advance)
})
`;
// PXT is sampled 10 ms after the native frame. Use samples before and after the wakes.
const named = await replay('named-workers-independent-locals', namedSource, 17,
    {2: '+a', 4: '-a'}, [0, 1, 2, 3, 5, 6, 8, 12, 16]);

const forwardedSource = `
scene.setBackgroundColor(8)
let left = sprites.create(img\`7\`, SpriteKind.Player)
left.setPosition(25, 30)
let right = sprites.create(img\`8\`, SpriteKind.Player)
right.setPosition(85, 65)
function queueAfterWait(handler: () => void) {
    pause(75)
    control.runInParallel(handler)
}
function forward(worker: () => void) {
    control.runInParallel(() => queueAfterWait(worker))
}
function show(actor: Sprite, art: Image) {
    actor.setImage(art)
    actor.x += 8
}
function install(actor: Sprite, ink: number) {
    let art = actor.image.clone()
    forward(() => show(actor, art))
    art.fill(ink)
}
install(left, 9)
install(right, 5)
`;
// The PXT draw at 90 ms already includes the writes from the 75 ms wake.
const forwarded = await replay('forwarded-captures-survive-wait', forwardedSource, 17, {},
    [0, 1, 2, 3, 5, 6, 8, 12, 16]);
const forwardedWork = join(output, forwarded.name);
const env = {...process.env, SDL_VIDEODRIVER: 'dummy', SDL_AUDIODRIVER: 'dummy'};
const trace = execFileSync(join(forwardedWork, 'arcade-probe'),
    ['--probe', forwardedWork, ...Array(8).fill('wait=20')], {env, encoding: 'utf8', timeout: 5000})
    .trim().split('\n').map(line => JSON.parse(line));
const collection = trace.map(({frame, callbackContexts}) => ({frame, ...callbackContexts}));
assert.equal(collection[3].live, 4, 'both setup and forwarding contexts survive the wait');
assert.deepEqual(collection.at(-1), {frame: 8, allocated: 4, live: 0});

const repeatedSource = `
scene.setBackgroundColor(8)
let marker = sprites.create(img\`5\`, SpriteKind.Player)
marker.setPosition(10, 55)
function pulse() {
    marker.x += 5
    pause(55)
}
function schedule(handler: () => void) {
    forever(handler)
}
schedule(pulse)
`;
const repeated = await replay('forwarded-forever-procedure', repeatedSource, 18);

await writeFile(join(output, 'receipt.json'), JSON.stringify({named, forwarded, repeated, collection}, null, 2) + '\n');
