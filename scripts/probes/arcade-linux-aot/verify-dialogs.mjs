// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {recordOriginal} from '../../lib/arcade-differential/pxt-side.mjs';
import {buildArcadeProbe, compileArcadeProbeHost, hostDirectory} from './build.mjs';

const [destination] = process.argv.slice(2);
if (!destination || process.argv.length !== 3) throw new Error('Usage: node verify-dialogs.mjs output-directory');
const output = resolve(destination);
await mkdir(output);
const host = compileArcadeProbeHost(join(output, 'host.o'));
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const env = {...process.env, SDL_VIDEODRIVER: 'dummy', SDL_AUDIODRIVER: 'dummy'};
const rgb = frame => Buffer.concat(Array.from(frame.pix,
    pixel => Buffer.from(frame.palette[parseInt(pixel, 16)], 'hex')));

async function replay (name, source, commands) {
    const build = await buildArcadeProbe(source, join(output, name), name + '.ts', null, host);
    const trace = execFileSync(build.elfPath, ['--probe', build.work, ...commands],
        {encoding: 'utf8', env, timeout: 5000}).trim().split('\n').map(line => JSON.parse(line));
    const frames = await Promise.all(trace.map(frame => readFile(join(build.work, 'frame-' + frame.frame + '.rgb'))));
    return {trace, frames};
}

async function differential (name, source, commands, anchors) {
    const {trace, frames} = await replay(name, source, commands);
    const edges = new Map(commands.flatMap((step, index) => {
        const match = /^([+-])(a|b|up|down)@20$/.exec(step);
        if (!match) return [];
        const button = match[2].length === 1 ? match[2].toUpperCase() : match[2];
        return [[index * 2 + 1, {button, down: match[1] === '+'}]];
    }));
    assert.ok(commands.every(step => step === 'wait=20' || step.endsWith('@20')));
    let original;
    await recordOriginal(source, [{name, edgesAt: index => edges.has(index) ? [edges.get(index)] : []}],
        {fps: 100, seconds: (commands.length * 2 + 6) / 100}, (_name, result) => { original = result; });
    assert.equal(original.status, 'ok', JSON.stringify(original).slice(0, 1000));
    const expected = original.frames.map(rgb);
    const comparisons = [];
    for (const [frame, dialog, page, sampleIndex] of anchors) {
        assert.equal(trace[frame].dialog, dialog);
        assert.equal(trace[frame].page, page);
        const sample = original.samples[sampleIndex];
        assert.ok(sample, 'Missing PXT sample ' + sampleIndex);
        const reference = expected[sample.frame];
        assert.ok(frames[frame].equals(reference),
            `${name} native frame ${frame} differs from PXT at ${sample.t} ms: ${sha256(frames[frame])} vs ${sha256(reference)}`);
        comparisons.push({frame, ms: trace[frame].ms, pxtMs: sample.t, dialog, page, sha256: sha256(reference)});
    }
    return comparisons;
}

const startup = await readFile(join(hostDirectory, 'startup-dialog-game.ts'), 'utf8');
const startupCommands = [
    'wait=20', '+a@20', 'wait=20', '-a@20', '+a@20', 'wait=20', '-a@20',
    'wait=20', 'wait=20', 'wait=20', '+a@20', 'wait=20', '-a@20', 'wait=20', 'wait=20'
];
const startupFrames = await differential('startup', startup, startupCommands, [
    [1, 'splash', 0, 2], [4, 'text', 0, 8], [9, undefined, undefined, 18],
    [15, undefined, undefined, 30]
]);

const paged = await readFile(join(hostDirectory, 'paged-dialog-game.ts'), 'utf8');
const pageCommands = [
    'wait=20', '+b@20', '-b@20', 'wait=20', 'wait=20', '+down@20', '-down@20', 'wait=20',
    '+up@20', '-up@20', 'wait=20', '+a@20', '-a@20', 'wait=20', '+down@20', '-down@20',
    'wait=20', 'wait=20', 'wait=20', 'wait=20'
];
const pagedFrames = await differential('paged', paged, pageCommands, [
    [1, undefined, undefined, 2], [5, 'text', 0, 10], [8, 'text', 1, 16],
    [11, 'text', 0, 22], [14, 'text', 1, 28], [20, undefined, undefined, 40]
]);

const layouts = ['Top', 'Bottom', 'Left', 'Right', 'Center', 'Full'];
const layoutFrames = [];
for (const layout of layouts) {
    const source = `scene.setBackgroundColor(7)\ngame.showLongText("Layout check", DialogLayout.${layout})\n`;
    const frames = await differential('layout-' + layout.toLowerCase(), source, ['wait=20'], [[1, 'text', 0, 2]]);
    layoutFrames.push({layout, ...frames[0]});
}

const outcomes = [];
for (const [name, finish, win] of [
    ['modern-win', 'game.gameOver(true)', true],
    ['legacy-loss', 'game.over()', false],
    ['score-callback-loss', 'info.setScore(43)', false]
]) {
    const source = `
scene.setBackgroundColor(7)
info.setScore(42)
game.setGameOverMessage(${win}, "Final score")
info.onScore(43, () => { game.gameOver(false) })
function finishGame() {
    ${finish}
    scene.setBackgroundColor(9)
}
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    finishGame()
    scene.setBackgroundColor(8)
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    scene.setBackgroundColor(2)
})
`;
    const {trace, frames} = await replay(name, source, ['+a@20', '-a@20', '+b@20', 'wait=20']);
    assert.deepEqual(trace.map(state => state.gameOver), [undefined, true, true, true, true]);
    assert.deepEqual(trace.map(state => state.win), [undefined, win, win, win, win]);
    assert.ok(frames.slice(2).every(bytes => bytes.equals(frames[1])));
    assert.notEqual(sha256(frames[0]), sha256(frames[1]));
    assert.deepEqual(frames[1].subarray(0, 3), frames[0].subarray(0, 3), 'Game-over must skip remaining operations');
    outcomes.push({name, win, sha256: sha256(frames[1])});
}
for (const [mode, source, commands] of [
    ['life', `scene.setBackgroundColor(7)
info.setLife(1)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => { info.changeLifeBy(-1) })`,
    ['+a@20', '-a@20', 'wait=20']],
    ['countdown', 'scene.setBackgroundColor(7)\ninfo.startCountdown(0.02)', ['wait=20', '+a@20', '-a@20']]
]) {
    const {trace, frames} = await replay('default-' + mode, source, commands);
    assert.deepEqual(trace.map(state => state.win), [undefined, false, false, false]);
    const panelAt = (60 * 160 + 5) * 3;
    assert.notDeepEqual(frames[1].subarray(panelAt, panelAt + 3), frames[0].subarray(panelAt, panelAt + 3));
    assert.deepEqual(frames[1], frames[3]);
    outcomes.push({name: 'default-' + mode, win: false, sha256: sha256(frames[1])});
}
await writeFile(join(output, 'receipt.json'), JSON.stringify({startupFrames, pagedFrames, layoutFrames, outcomes}, null, 2) + '\n');
console.log(`${startupFrames.length + pagedFrames.length + layoutFrames.length} exact PXT frame comparisons and ${outcomes.length} native game-over traces passed.`);
