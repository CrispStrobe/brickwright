// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {recordOriginal} from '../../lib/arcade-differential/pxt-side.mjs';
import {buildArcadeProbe, compileArcadeProbeHost} from './build.mjs';

const [destination] = process.argv.slice(2);
if (!destination || process.argv.length !== 3) throw new Error('Usage: node verify-particles.mjs output-directory');
const output = resolve(destination);
await mkdir(output);
const host = compileArcadeProbeHost(join(output, 'host.o'));
const env = {...process.env, SDL_VIDEODRIVER: 'dummy', SDL_AUDIODRIVER: 'dummy'};
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const rgb = frame => Buffer.concat(Array.from(frame.pix,
    pixel => Buffer.from(frame.palette[parseInt(pixel, 16)], 'hex')));

async function replay (name, source, frameCount, events = {}) {
    const steps = Array.from({length: frameCount - 1}, (_, index) => {
        const input = events[index + 1];
        return input ? input + '@20' : 'wait=20';
    });
    const edges = new Map(Object.entries(events).map(([frame, input]) => {
        const key = input.slice(1);
        return [Number(frame) * 2 - 1, {button: key.length === 1 ? key.toUpperCase() : key, down: input[0] === '+'}];
    }));
    const build = await buildArcadeProbe(source, join(output, name), name + '.ts', null, host);
    const trace = execFileSync(build.elfPath, ['--probe', build.work, ...steps],
        {env, encoding: 'utf8', timeout: 5000}).trim().split('\n').map(line => JSON.parse(line));
    let pxt;
    await recordOriginal(source, [{name, edgesAt: index => edges.has(index) ? [edges.get(index)] : []}],
        {fps: 100, seconds: (frameCount * 2 + 4) / 100}, (_name, result) => { pxt = result; });
    assert.equal(pxt.status, 'ok', JSON.stringify(pxt).slice(0, 1000));
    const frames = [];
    for (const [index, frame] of trace.entries()) {
        const sample = pxt.samples[index * 2];
        const expected = rgb(pxt.frames[sample.frame]);
        const actual = await readFile(join(build.work, 'frame-' + index + '.rgb'));
        const originalPoses = sample.sprites.map(({x, y}) => [x, y]);
        assert.deepEqual(frame.sprites.map(({x, y}) => [x, y]), originalPoses,
            `${name} positions for native frame ${index}, PXT ${sample.t} ms`);
        if (!actual.equals(expected)) {
            await writeFile(join(build.work, 'expected-' + index + '.rgb'), expected);
        }
        assert.equal(sha256(actual), sha256(expected), `${name} RGB for native frame ${index}, PXT ${sample.t} ms`);
        frames.push({frame: index, pxtMs: sample.t, sha256: sha256(actual)});
    }
    assert.ok(new Set(frames.map(frame => frame.sha256)).size > 1, `${name} must change the framebuffer`);
    console.log(`${name} matched ${frames.length} RGB frames`);
    return {name, sourceSha256: sha256(source), frames};
}

const proofs = [];
for (const effect of ['starField', 'confetti', 'hearts', 'smiles', 'blizzard', 'bubbles', 'clouds']) {
    proofs.push(await replay(effect, `
        scene.setBackgroundColor(8)
        effects.${effect}.startScreenEffect(160, 50)
    `, 15));
}
const actorSetup = `
    scene.setBackgroundColor(8)
    const actor = sprites.create(img\`
        2 2 2 2 2 2
        2 5 5 5 5 2
        2 5 5 5 5 2
        2 5 5 5 5 2
        2 5 5 5 5 2
        2 2 2 2 2 2
    \`, SpriteKind.Player)
`;
for (const effect of ['spray', 'trail', 'fountain', 'warmRadial', 'coolRadial', 'halo', 'rings', 'fire', 'ashes', 'disintegrate']) {
    proofs.push(await replay(effect, actorSetup + `actor.startEffect(effects.${effect}, 160)`, 15));
}
for (const [name, destroy] of [
    ['member-destroy', 'actor.destroy(effects.fire, 100)'],
    ['namespace-destroy', 'sprites.destroy(actor, effects.ashes, 100)'],
    ['kind-destroy', 'sprites.destroyAllSpritesOfKind(SpriteKind.Player, effects.disintegrate, 100)']
]) {
    proofs.push(await replay(name, actorSetup + `
        sprites.onDestroyed(SpriteKind.Player, (sprite) => {
            scene.setBackgroundColor(12)
        })
        ${destroy}
        actor.destroy()
    `, 16));
}
proofs.push(await replay('screen-end', `
    scene.setBackgroundColor(8)
    effects.starField.startScreenEffect(900, 50)
    effects.starField.startScreenEffect(150, 4)
    controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
        effects.starField.endScreenEffect()
    })
`, 15, {4: '+a', 5: '-a'}));
proofs.push(await replay('particle-controls', actorSetup + `
    actor.startEffect(effects.spray)
    controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
        particles.disableAll()
    })
    controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
        particles.clearAll()
    })
    controller.left.onEvent(ControllerButtonEvent.Pressed, () => {
        particles.enableAll()
    })
    controller.right.onEvent(ControllerButtonEvent.Pressed, () => {
        effects.clearParticles(actor)
    })
`, 18, {4: '+a', 5: '-a', 7: '+b', 8: '-b', 10: '+left', 11: '-left', 13: '+right', 14: '-right'}));
await writeFile(join(output, 'receipt.json'), JSON.stringify({proofs}, null, 2) + '\n');
console.log(`${proofs.length} particle fixtures and ${proofs.reduce((sum, proof) => sum + proof.frames.length, 0)} RGB frames matched`);
