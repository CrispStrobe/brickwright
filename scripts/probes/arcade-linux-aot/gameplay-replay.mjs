// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {recordOriginal} from '../../lib/arcade-differential/pxt-side.mjs';
import {buildArcadeProbe, compileArcadeProbeHost} from './build.mjs';

export async function createGameplayReplay (script, {captureMusic = false, observeDialogPolls = false, compareSprites} = {}) {
    const [destination] = process.argv.slice(2);
    if (!destination || process.argv.length !== 3) throw new Error(`Usage: node ${script} output-directory`);
    const output = resolve(destination);
    await mkdir(output);
    const host = compileArcadeProbeHost(join(output, 'host.o'));
    const env = {...process.env, SDL_VIDEODRIVER: 'dummy', SDL_AUDIODRIVER: 'dummy'};
    const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
    const rgb = frame => Buffer.concat(Array.from(frame.pix,
        pixel => Buffer.from(frame.palette[parseInt(pixel, 16)], 'hex')));

    function buttonEdge (input) {
        const match = /^(?:pad([1-4]):)?([+-])(left|right|up|down|a|b)$/.exec(input);
        assert.ok(match, `Unknown Arcade replay input ${input}`);
        const [, player, edge, key] = match;
        return {button: key.length === 1 ? key.toUpperCase() : key, down: edge === '+',
            ...(player && {player: Number(player)})};
    }

    function replay (name, source, frameCount, events = {}, sampleFrames = null, projectFiles = null, originalFiles = projectFiles) {
        const steps = Array.from({length: frameCount - 1}, (_, index) =>
            events[index + 1] ? events[index + 1] + '@20' : 'wait=20');
        const edges = new Map(Object.entries(events).map(([frame, input]) => [Number(frame) * 2 - 1, buttonEdge(input)]));
        return compareReplay(name, source, steps, edges, sampleFrames, projectFiles, false, originalFiles);
    }

    function replayTimeline (name, source, steps, events) {
        // The PXT recorder applies an input at t before taking its t + 10 ms sample.
        const edges = new Map(Object.entries(events).map(([ms, input]) => [Number(ms) / 10, buttonEdge(input)]));
        return compareReplay(name, source, steps, edges, null, null, true);
    }

    async function compareReplay (name, source, steps, edges, sampleFrames, projectFiles, matchFrameTime = false, originalFiles = projectFiles) {
        const files = projectFiles || {'main.ts': source, 'pxt.json': JSON.stringify({name, files: ['main.ts'], dependencies: {device: '*'}})};
        const build = await buildArcadeProbe(source, join(output, name), name + '.ts', files, host);
        // The probe reports every live sprite at each sample. Long replays of
        // crowded maps can exceed Node's default subprocess output buffer.
        // Fixed-step MakeCode samples are ten milliseconds after each
        // regular frame. Observe the condition queue at that offset
        // without advancing the native scene's physics again.
        const betweenFrames = observeDialogPolls && !matchFrameTime;
        const commands = betweenFrames ?
            ['poll=10', ...steps.flatMap(step => [step.replace(/20$/, '10'), 'poll=10'])] : steps;
        const observations = execFileSync(build.elfPath, ['--probe', build.work, ...commands], {
            env, encoding: 'utf8', timeout: 5000, maxBuffer: 16 * 1024 * 1024
        }).trim().split('\n').map(line => JSON.parse(line));
        const trace = betweenFrames ? observations.filter(({frame}) => frame % 2 === 1) : observations;
        assert.equal(trace.length, steps.length + 1);
        let pxt;
        await recordOriginal(source, [{name, edgesAt: index => edges.has(index) ? [edges.get(index)] : []}],
            {fps: 100, seconds: (trace.at(-1).ms + 60) / 1000, files: originalFiles || files, captureMusic}, (_name, result) => { pxt = result; });
        assert.equal(pxt.status, 'ok', JSON.stringify(pxt).slice(0, 1000));
        const frames = [];
        for (const index of sampleFrames || trace.keys()) {
            const frame = trace[index];
            const sample = matchFrameTime ? pxt.samples.find(({t}) => t === frame.ms + 10) : pxt.samples[index * 2];
            assert.ok(sample, `${name} has no PXT sample for native frame ${index}`);
            const expected = rgb(pxt.frames[sample.frame]);
            const actual = await readFile(join(build.work, 'frame-' + frame.frame + '.rgb'));
            const originalPoses = sample.sprites.map(({x, y}) => [x, y]);
            const bounds = frame.dialogBounds;
            const entryPrompt = frame.dialog === 'number' || frame.dialog === 'string';
            const confirmation = frame.dialog === 'confirm';
            if (bounds && !entryPrompt && !confirmation) {
                // The built-in dialog is the first sprite. Authored sprites
                // created in this scene follow it in creation order.
                assert.equal(sample.sprites.length, 1 + frame.dialogSprites.length, `${name} modal scene at ${sample.t} ms`);
                assert.equal(sample.sprites[0].kind, -1, `${name} modal sprite at ${sample.t} ms`);
                assert.ok(sample.sprites[0].image?.startsWith(`${bounds.width}x${bounds.height}:`),
                    `${name} modal dimensions at ${sample.t} ms`);
            }
            // The ending scene displays a captured framebuffer and no live sprites.
            const nativePoses = frame.gameOver ? [] : bounds && !confirmation ?
                (entryPrompt ? frame.dialogSprites :
                    [[bounds.x + bounds.width / 2, bounds.y + bounds.height / 2], ...frame.dialogSprites]) :
                frame.sprites.map(({x, y}) => [x, y]);
            if (!actual.equals(expected) || JSON.stringify(originalPoses) !== JSON.stringify(nativePoses)) {
                await writeFile(join(build.work, 'expected-' + index + '.rgb'), expected);
                await writeFile(join(build.work, 'mismatch-' + index + '.json'), JSON.stringify({originalPoses, nativePoses}));
            }
            assert.deepEqual(nativePoses, originalPoses, `${name} positions for native frame ${index}, PXT ${sample.t} ms`);
            if (compareSprites) compareSprites(frame, sample, name, index);
            assert.equal(sha256(actual), sha256(expected), `${name} RGB for native frame ${index}, PXT ${sample.t} ms`);
            frames.push({frame: index, pxtMs: sample.t, sha256: sha256(actual), ...(bounds && {dialog: frame.dialog, bounds})});
        }
        assert.ok(new Set(frames.map(frame => frame.sha256)).size > 1, `${name} must change the framebuffer`);
        console.log(`${name} matched ${frames.length} RGB frames`);
        return {name, sourceSha256: sha256(source), frames, ...(captureMusic && {musicTrace: pxt.musicTrace, trace})};
    }
    return {output, replay, replayTimeline, host};
}
