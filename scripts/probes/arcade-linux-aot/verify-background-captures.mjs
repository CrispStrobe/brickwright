// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {buildArcadeProbe} from './build.mjs';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {host, output, replay} = await createGameplayReplay('verify-background-captures.mjs');
const sharedSource = `
scene.setBackgroundColor(8)
let first = sprites.create(img\`77\`, SpriteKind.Player)
first.setPosition(20, 25)
let second = sprites.create(img\`99\`, SpriteKind.Player)
second.setPosition(75, 65)
function launch(actor: Sprite, offset: number) {
    let count = offset
    let imageState = actor.image.clone()
    let trail: Image[] = [imageState]
    control.runInParallel(() => {
        pause(85)
        count += 11
        trail[0].setPixel(1, 0, 5)
        actor.setImage(trail[0])
        pause(45)
        count += 7
    })
    count += 1
    game.onUpdateInterval(40, () => {
        actor.x += count
        count += 1
    })
}
launch(first, 1)
launch(second, 2)
`;
const shared = await replay('shared-background-and-interval', sharedSource, 12);

const independentSource = `
scene.setBackgroundColor(8)
let marker = sprites.create(img\`2\`, SpriteKind.Player)
marker.setPosition(20, 30)
let left = sprites.create(img\`7\`, SpriteKind.Food)
left.setPosition(48, 65)
function launch(actor: Sprite) {
    let local = actor.image.clone()
    control.runInParallel(() => {
        pause(115)
        local.setPixel(0, 0, 9)
        marker.setImage(local)
        marker.x = actor.x + 30
    })
}
launch(left)
controller.B.onEvent(ControllerButtonEvent.Pressed, () => { left.destroy() })
`;
const independent = await replay('background-only-roots', independentSource, 14,
    {3: '+b', 5: '-b'});

const repeatSource = `
scene.setBackgroundColor(8)
let marker = sprites.create(img\`3\`, SpriteKind.Player)
marker.setPosition(30, 40)
function repeatOn(actor: Sprite) {
    let stride = 2
    forever(() => {
        actor.x += stride
        stride += 1
        if (stride === 5) { return }
        pause(25)
    })
}
repeatOn(marker)
`;
const repeat = await replay('background-repeat-capture', repeatSource, 14);
const clearSource = `
scene.setBackgroundColor(8)
let marker = sprites.create(img\`77.77\`, SpriteKind.Player)
marker.setPosition(30, 45)
let stamp = sprites.create(img\`9\`, SpriteKind.Food)
stamp.setPosition(80, 60)
function release(actor: Sprite) {
    let pi = Math.PI
    control.runInParallel(() => {
        pause(35)
        stamp.x = Math.round(100 + Math.cos(pi / 3) * 20)
        pause(40)
        actor.setImage(img\`\`)
        stamp.y = Math.round(60 + Math.sin(pi / 2) * 18)
    })
}
release(marker)
`;
const clarified = await replay('background-pi-and-null-image', clearSource, 12);

const stressSource = `
let marker = sprites.create(img\`2\`, SpriteKind.Player)
marker.x = 20
let launches = 0
function launch(actor: Sprite, x: number) {
    control.runInParallel(() => {
        pause(15)
        actor.x = 20 + x % 40
    })
}
game.onUpdate(() => {
    if (launches < 85) {
        launch(marker, launches)
        launches += 1
    }
})
`;
const app = await buildArcadeProbe(stressSource, join(output, 'worker-context-collection'), 'background-collection.ts', null, host);
const env = {...process.env, SDL_VIDEODRIVER: 'dummy', SDL_AUDIODRIVER: 'dummy'};
const trace = execFileSync(app.elfPath, ['--probe', app.work, ...Array(95).fill('wait=20')], {env, encoding: 'utf8'})
    .trim().split('\n').map(line => JSON.parse(line));
assert.equal(trace.at(-1).callbackContexts.allocated, 85);
assert.equal(trace.at(-1).callbackContexts.live, 0);
assert.ok(trace.every(row => (row.callbackContexts?.live ?? 0) <= 1));
console.log('Reclaimed 85 worker-only contexts after their scripts finished.');
await writeFile(join(output, 'receipt.json'), JSON.stringify({
    shared, independent, repeat, clarified, collection: trace.map(({frame, callbackContexts}) => ({frame, ...callbackContexts}))
}, null, 2) + '\n');
