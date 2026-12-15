// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {recordOriginal} from '../../lib/arcade-differential/pxt-side.mjs';
import {buildArcadeProbe, compileArcadeProbeHost} from './build.mjs';

const [destination] = process.argv.slice(2);
if (!destination || process.argv.length !== 3) throw new Error('Usage: node verify-fibers.mjs output-directory');
const output = resolve(destination);
await mkdir(output);
const host = compileArcadeProbeHost(join(output, 'host.o'));
const env = {...process.env, SDL_VIDEODRIVER: 'dummy', SDL_AUDIODRIVER: 'dummy'};
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const rgb = frame => Buffer.concat(Array.from(frame.pix,
    pixel => Buffer.from(frame.palette[parseInt(pixel, 16)], 'hex')));

async function replay (name, source, frameCount, events = {}, dependencies = {device: '*'}) {
    const steps = Array.from({length: frameCount - 1}, (_, index) =>
        events[index + 1] ? events[index + 1] + '@20' : 'wait=20');
    const edges = new Map(Object.entries(events).map(([frame, input]) => {
        const key = input.slice(1);
        return [Number(frame) * 2 - 1, {button: key.length === 1 ? key.toUpperCase() : key, down: input[0] === '+'}];
    }));
    const files = {'main.ts': source, 'pxt.json': JSON.stringify({name, files: ['main.ts'], dependencies})};
    const build = await buildArcadeProbe(source, join(output, name), name + '.ts', files, host);
    const trace = execFileSync(build.elfPath, ['--probe', build.work, ...steps], {env, encoding: 'utf8', timeout: 5000})
        .trim().split('\n').map(line => JSON.parse(line));
    let pxt;
    await recordOriginal(source, [{name, edgesAt: index => edges.has(index) ? [edges.get(index)] : []}],
        {fps: 100, seconds: (frameCount * 2 + 4) / 100, files}, (_name, result) => { pxt = result; });
    assert.equal(pxt.status, 'ok', JSON.stringify(pxt).slice(0, 1000));
    const frames = [];
    for (const [index, frame] of trace.entries()) {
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
    await replay('startup-waits', `
        scene.setBackgroundColor(8)
        controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
            scene.setBackgroundColor(1)
        })
        pause(60)
        scene.setBackgroundColor(4)
        controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
            scene.setBackgroundColor(7)
        })
        basic.pause(100)
        scene.setBackgroundColor(5)
    `, 12, {1: '+b', 2: '-b', 4: '+a', 5: '-a', 6: '+b', 7: '-b'}),
    await replay('forever-cadence', `
        let shade = 0
        forever(() => {
            shade = (shade + 1) % 12
            scene.setBackgroundColor(shade + 1)
        })
    `, 12),
    await replay('parallel-locals', `
        scene.setBackgroundColor(4)
        control.runInParallel(() => {
            const color = 2
            pause(60)
            scene.setBackgroundColor(color)
            loops.pause(80)
            scene.setBackgroundColor(color + 2)
        })
        control.runInParallel(() => {
            const color = 7
            basic.pause(100)
            scene.setBackgroundColor(color)
        })
    `, 12),
    await replay('queued-button-presses', `
        let calls = 0
        scene.setBackgroundColor(8)
        controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
            calls++
            const color = 3 + calls
            pause(100)
            scene.setBackgroundColor(color)
        })
        controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
            scene.setBackgroundColor(7)
        })
    `, 14, {1: '+a', 2: '-a', 3: '+a', 4: '-a', 5: '+b', 6: '-b'}),
    await replay('yield-inside-branches-and-loops', `
        scene.setBackgroundColor(8)
        control.runInParallel(() => {
            for (let i = 0; i < 4; i++) {
                if (i === 1) {
                    pause(60)
                    continue
                }
                const shade = i + 2
                pause(40)
                scene.setBackgroundColor(shade)
            }
            let last = 0
            do {
                last++
                pause(40)
                if (last === 2) {
                    scene.setBackgroundColor(11)
                    return
                }
            } while (last < 4)
        })
    `, 20),
    await replay('independent-status-bar-fibers', `
        scene.setBackgroundColor(8)
        const actor = sprites.create(img\`2 2 2 2\`, SpriteKind.Player)
        actor.setPosition(40, 50)
        const bar = statusbars.create(20, 3, StatusBarKind.Energy)
        bar.attachToSprite(actor)
        game.forever(() => {
            pause(60)
            bar.value -= 20
        })
        basic.forever(() => {
            basic.pause(40)
            actor.x += 2
        })
    `, 16, {}, {device: '*', 'pxt-status-bar': 'github:jwunderl/pxt-status-bar#v0.4.2'})
];
await writeFile(join(output, 'receipt.json'), JSON.stringify({proofs}, null, 2) + '\n');
console.log(`${proofs.length} fiber fixtures and ${proofs.reduce((sum, proof) => sum + proof.frames.length, 0)} RGB frames matched`);
