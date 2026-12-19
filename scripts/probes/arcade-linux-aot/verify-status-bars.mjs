// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {recordOriginal} from '../../lib/arcade-differential/pxt-side.mjs';
import {buildArcadeProbe, compileArcadeProbeHost} from './build.mjs';

const [destination] = process.argv.slice(2);
if (!destination || process.argv.length !== 3) throw new Error('Usage: node verify-status-bars.mjs output-directory');
const output = resolve(destination);
await mkdir(output);
const host = compileArcadeProbeHost(join(output, 'host.o'));
const env = {...process.env, SDL_VIDEODRIVER: 'dummy', SDL_AUDIODRIVER: 'dummy'};
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const rgb = frame => Buffer.concat(Array.from(frame.pix,
    pixel => Buffer.from(frame.palette[parseInt(pixel, 16)], 'hex')));

async function replay (name, source, frameCount, events = {}, version = 'v0.4.2') {
    const steps = Array.from({length: frameCount - 1}, (_, index) =>
        events[index + 1] ? events[index + 1] + '@20' : 'wait=20');
    const edges = new Map(Object.entries(events).map(([frame, input]) => {
        const key = input.slice(1);
        return [Number(frame) * 2 - 1, {button: key.length === 1 ? key.toUpperCase() : key, down: input[0] === '+'}];
    }));
    const dependencies = {device: '*', 'pxt-status-bar': 'github:jwunderl/pxt-status-bar#' + version};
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
    return {name, version, sourceSha256: sha256(source), frames};
}

const controls = {2: '+a', 3: '-a', 5: '+b', 6: '-b', 8: '+a', 9: '-a'};
const landscape = `
    scene.setBackgroundColor(8)
    const hp = statusbars.create(20, 7, StatusBarKind.Health)
    hp.setPosition(50, 30)
    hp.setLabel("HP", 1)
    hp.setBarBorder(1, 13)
    hp.setColor(7, 2, 4)
    hp.max = 80
    hp.value = 60
    controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
        hp.value -= 15
    })
    controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
        hp.setStatusBarFlag(StatusBarFlag.LabelAtEnd, true)
        hp.setStatusBarFlag(StatusBarFlag.InvertFillDirection, true)
        hp.setBarSize(7, 21)
        hp.positionDirection(CollisionDirection.Right)
        hp.setOffsetPadding(-6, 3)
    })
`;
const proofs = [
    await replay('layout-v041', landscape, 12, controls, 'v0.4.1'),
    await replay('layout-v042', landscape, 12, controls)
];
proofs.push(await replay('attachment', `
    scene.setBackgroundColor(8)
    const actor = sprites.create(img\`
        2 2 2 2
        2 2 2 2
        2 2 2 2
        2 2 2 2
    \`, SpriteKind.Player)
    actor.setPosition(45, 50)
    const a = statusbars.create(13, 3, StatusBarKind.Energy)
    const b = statusbars.create(3, 10, StatusBarKind.Magic)
    a.attachToSprite(actor, 3, 6)
    b.attachToSprite(actor)
    b.setStatusBarFlag(StatusBarFlag.NoAutoDestroy, true)
    controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
        actor.x += 8
        const local = statusbars.getStatusBarAttachedTo(StatusBarKind.Energy, actor)
        local.value -= 40
    })
    controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
        actor.destroy()
    })
`, 10, {2: '+a', 3: '-a', 5: '+b', 6: '-b'}));
proofs.push(await replay('threshold-and-zero', `
    namespace StatusBarKind {
        export const Fuel = StatusBarKind.create()
    }
    const bar = statusbars.create(20, 4, StatusBarKind.Fuel)
    statusbars.onStatusReached(StatusBarKind.Fuel, statusbars.StatusComparison.LTE, statusbars.ComparisonType.Percentage,
        50, (status: StatusBarSprite) => {
            if (status.value < 50) {
                scene.setBackgroundColor(12)
            }
        })
    statusbars.onZero(StatusBarKind.Fuel, (status: StatusBarSprite) => {
        status.setColor(5, 14)
    })
    controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
        bar.value -= 60
    })
    controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
        bar.value = bar.max
        bar.setStatusBarFlag(StatusBarFlag.IgnoreValueEvents, true)
    })
`, 13, {2: '+a', 3: '-a', 5: '+a', 6: '-a', 8: '+b', 9: '-b', 10: '+a', 11: '-a'}));
proofs.push(await replay('smooth-transition', `
    scene.setBackgroundColor(8)
    const bar = statusbars.create(12, 4, StatusBarKind.Magic)
    bar.setStatusBarFlag(StatusBarFlag.SmoothTransition, true)
    controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
        bar.value = 25
    })
    controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
        bar.setStatusBarFlag(StatusBarFlag.HideTargetPreview, true)
    })
`, 23, {2: '+a', 3: '-a', 14: '+b', 15: '-b'}));
proofs.push(await replay('local-creation-and-replacement', `
    scene.setBackgroundColor(8)
    let target: Sprite = null
    controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
        sprites.destroy(target)
        target = sprites.create(img\`2 2 2 2\`, SpriteKind.Player)
        target.setPosition(30, 45)
        const local = statusbars.create(20, 3, StatusBarKind.EnemyHealth)
        local.attachToSprite(target, 3)
        local.value = 25
    })
    controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
        statusbars.getStatusBarAttachedTo(StatusBarKind.EnemyHealth, target).value = 75
    })
`, 14, {2: '+a', 3: '-a', 5: '+b', 6: '-b', 8: '+a', 9: '-a'}));
await writeFile(join(output, 'receipt.json'), JSON.stringify({proofs}, null, 2) + '\n');
console.log(`${proofs.length} status bar fixtures and ${proofs.reduce((sum, proof) => sum + proof.frames.length, 0)} RGB frames matched`);
