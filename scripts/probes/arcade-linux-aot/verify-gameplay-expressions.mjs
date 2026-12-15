// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {recordOriginal} from '../../lib/arcade-differential/pxt-side.mjs';
import {buildArcadeProbe, compileArcadeProbeHost} from './build.mjs';

const [destination] = process.argv.slice(2);
if (!destination || process.argv.length !== 3) throw new Error('Usage: node verify-gameplay-expressions.mjs output-directory');
const output = resolve(destination);
await mkdir(output);
const host = compileArcadeProbeHost(join(output, 'host.o'));
const env = {...process.env, SDL_VIDEODRIVER: 'dummy', SDL_AUDIODRIVER: 'dummy'};
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const rgb = frame => Buffer.concat(Array.from(frame.pix,
    pixel => Buffer.from(frame.palette[parseInt(pixel, 16)], 'hex')));

async function replay (name, source, frameCount, events = {}, sampleFrames = null) {
    const steps = Array.from({length: frameCount - 1}, (_, index) =>
        events[index + 1] ? events[index + 1] + '@20' : 'wait=20');
    const edges = new Map(Object.entries(events).map(([frame, input]) => {
        const key = input.slice(1);
        return [Number(frame) * 2 - 1, {button: key.length === 1 ? key.toUpperCase() : key, down: input[0] === '+'}];
    }));
    const files = {'main.ts': source, 'pxt.json': JSON.stringify({name, files: ['main.ts'], dependencies: {device: '*'}})};
    const build = await buildArcadeProbe(source, join(output, name), name + '.ts', files, host);
    const trace = execFileSync(build.elfPath, ['--probe', build.work, ...steps], {env, encoding: 'utf8', timeout: 5000})
        .trim().split('\n').map(line => JSON.parse(line));
    let pxt;
    await recordOriginal(source, [{name, edgesAt: index => edges.has(index) ? [edges.get(index)] : []}],
        {fps: 100, seconds: (frameCount * 2 + 4) / 100, files}, (_name, result) => { pxt = result; });
    assert.equal(pxt.status, 'ok', JSON.stringify(pxt).slice(0, 1000));
    const frames = [];
    assert.equal(trace.length, frameCount);
    for (const index of sampleFrames || trace.keys()) {
        const frame = trace[index];
        const sample = pxt.samples[index * 2];
        const expected = rgb(pxt.frames[sample.frame]);
        const actual = await readFile(join(build.work, 'frame-' + index + '.rgb'));
        const originalPoses = sample.sprites.map(({x, y}) => [x, y]);
        const nativePoses = frame.sprites.map(({x, y}) => [x, y]);
        if (!actual.equals(expected) || JSON.stringify(originalPoses) !== JSON.stringify(nativePoses)) {
            await writeFile(join(build.work, 'expected-' + index + '.rgb'), expected);
            await writeFile(join(build.work, 'mismatch-' + index + '.json'), JSON.stringify({originalPoses, nativePoses}));
        }
        assert.deepEqual(nativePoses, originalPoses, `${name} positions for native frame ${index}, PXT ${sample.t} ms`);
        assert.equal(sha256(actual), sha256(expected), `${name} RGB for native frame ${index}, PXT ${sample.t} ms`);
        frames.push({frame: index, pxtMs: sample.t, sha256: sha256(actual)});
    }
    assert.ok(new Set(frames.map(frame => frame.sha256)).size > 1, `${name} must change the framebuffer`);
    console.log(`${name} matched ${frames.length} RGB frames`);
    return {name, sourceSha256: sha256(source), frames};
}

const proofs = [
    await replay('fractional-coordinates', `
        scene.setBackgroundColor(8)
        const actor = sprites.create(img\`2 2 2\`, SpriteKind.Player)
        const marker = sprites.create(img\`5 5\`, SpriteKind.Food)
        actor.setPosition(20.5, 37.25)
        marker.setPosition(actor.right + 4.25, actor.y + actor.height / 2)
        actor.setVelocity(4.5, -2.25)
        controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
            actor.vx += 2.5
            actor.vy -= 1.25
            actor.left += 3.125
            marker.top = actor.bottom + 5.5
        })
        controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
            actor.setPosition(-2.123, 15.375)
            actor.setVelocity(0, 0)
            scene.centerCameraAt(actor.x + 82, 61.5)
            marker.x = actor.right + 9.5
        })
        game.onUpdate(() => {
            if (actor.x > 23.75) scene.setBackgroundColor(6)
            else if (actor.left < 0) scene.setBackgroundColor(13)
            else scene.setBackgroundColor(8)
        })
    `, 15, {3: '+a', 4: '-a', 9: '+b', 10: '-b'}),
    await replay('rounding-and-coercion', `
        scene.setBackgroundColor(8)
        const actor = sprites.create(img\`2 2\`, SpriteKind.Player)
        actor.setPosition(44.25, 30)
        controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
            actor.x = Math.round(actor.x + 0.25)
            actor.y = (scene.screenWidth() / 3) | 0
        })
        controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
            actor.y = Math.floor(actor.x / 2.5)
            actor.x = Math.ceil(8.125 * 4)
        })
    `, 11, {2: '+a', 3: '-a', 6: '+b', 7: '-b'}),
    await replay('probability-and-short-circuit', `
        scene.setBackgroundColor(8)
        const actor = sprites.create(img\`7 7\`, SpriteKind.Player)
        game.onUpdate(() => {
            if (Math.percentChance(0) || !Math.percentChance(100)) scene.setBackgroundColor(2)
            else if (Math.percentChance(40.5)) scene.setBackgroundColor(5)
            else scene.setBackgroundColor(6)
            actor.x = Math.constrain(randint(0, 160), 12, 144)
            if (controller.A.isPressed()) actor.x = Math.constrain(40, 30, 10)
        })
    `, 15, {7: '+a', 8: '-a'})
];

const walls = await readFile(new URL('./tile-wall-response-game.ts', import.meta.url), 'utf8');
proofs.push(await replay('directional-wall-queries', walls + `
    game.onUpdate(() => {
        if (vertical.isHittingTile(CollisionDirection.Bottom)) scene.setBackgroundColor(13)
        else if (horizontal.isHittingTile(CollisionDirection.Right)) scene.setBackgroundColor(3)
        else scene.setBackgroundColor(15)
    })
`, 15));
// Compare the queued and settled states outside the completion boundaries.
// The two clocks can resume a music waiter on adjacent frames.
proofs.push(await replay('queued-music-button', `
    scene.setBackgroundColor(8)
    const actor = sprites.create(img\`2 2\`, SpriteKind.Player)
    controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
        actor.x += 8
        music.play(music.melodyPlayable(music.jumpUp), music.PlaybackMode.UntilDone)
        actor.y += 4
    })
    controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
        scene.setBackgroundColor(7)
    })
`, 72, {1: '+a', 2: '-a', 3: '+a', 4: '-a', 5: '+b', 6: '-b'},
[0, 1, 2, 3, 4, 5, 6, 8, 12, 16, 36, 42, 57, 70, 71]));
await writeFile(join(output, 'receipt.json'), JSON.stringify({proofs}, null, 2) + '\n');
console.log(`${proofs.length} gameplay expression fixtures and ${proofs.reduce((sum, proof) => sum + proof.frames.length, 0)} RGB frames matched`);
