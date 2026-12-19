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
        const match = /^([+-])(a|b|up|down|left|right)@20$/.exec(step);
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
    [1, 'splash', 0, 2], [2, undefined, undefined, 3], [4, 'text', 0, 8],
    [5, undefined, undefined, 10],
    // The second dialog was opened by the 50 ms poll. Its restored scene
    // renders frame 7 on the shifted phase at 150 ms in pinned MakeCode.
    [7, undefined, undefined, 14],
    [9, undefined, undefined, 18], [15, undefined, undefined, 30]
]);

const paged = await readFile(join(hostDirectory, 'paged-dialog-game.ts'), 'utf8');
const pageCommands = [
    'wait=20', '+b@20', '-b@20', 'wait=20', 'wait=20', '+down@20', '-down@20', 'wait=20',
    '+up@20', '-up@20', 'wait=20', '+a@20', '-a@20', 'wait=20', '+down@20', '-down@20',
    'wait=20', 'wait=20', 'wait=20', 'wait=20'
];
const pagedFrames = await differential('paged', paged, pageCommands, [
    [1, undefined, undefined, 2], [5, 'text', 0, 10], [6, 'text', 1, 12], [8, 'text', 1, 16],
    [9, 'text', 0, 18], [11, 'text', 0, 22], [12, 'text', 1, 24],
    [14, 'text', 1, 28], [20, undefined, undefined, 40]
]);

const layouts = ['Top', 'Bottom', 'Left', 'Right', 'Center', 'Full'];
const layoutFrames = [];
for (const layout of layouts) {
    const source = `scene.setBackgroundColor(7)\ngame.showLongText("Layout check", DialogLayout.${layout})\n`;
    const frames = await differential('layout-' + layout.toLowerCase(), source, ['wait=20'], [[1, 'text', 0, 2]]);
    layoutFrames.push({layout, ...frames[0]});
}

const splashFrames = [];
for (const [name, title, subtitle] of [
    ['splash-border', 'press a or b to change a back ground are you understand press a', null],
    ['splash-subtitle', 'Choose a mode', 'Use the arrow keys to navigate, then press A'],
    ['splash-title', 'Use the arrow keys to navigate, then press A', 'Press A']
]) {
    const source = `scene.setBackgroundColor(7)
game.splash(${JSON.stringify(title)}${subtitle ? ', ' + JSON.stringify(subtitle) : ''})
scene.setBackgroundColor(9)
`;
    const commands = [
        'wait=20', '+b@20', '-b@20', 'wait=20', '+a@20', '-a@20', 'wait=20',
        'wait=20', 'wait=20', 'wait=20'
    ];
    const frames = await differential(name, source, commands, [
        [1, 'splash', 0, 2], [4, 'splash', 0, 8], [10, undefined, undefined, 20]
    ]);
    splashFrames.push({name, frames});
}

const resumeSource = `scene.setBackgroundColor(7)
const player = sprites.create(img\`22\`, SpriteKind.Player)
player.vx = 50
game.onUpdate(() => {
    if (game.runtime() === 20) scene.setBackgroundColor(6)
})
game.splash("Ready?")
scene.setBackgroundColor(9)
const enemy = sprites.create(img\`33\`, SpriteKind.Enemy)
enemy.vx = 50
`;
const resumeFrames = [];
for (const [name, close] of [['resume-before-poll', 3], ['resume-on-poll', 5]]) {
    const commands = Array.from({length: 11}, (_, index) =>
        index + 1 === close ? '+a@20' : index === close ? '-a@20' : 'wait=20');
    const anchors = Array.from({length: commands.length}, (_, index) => {
        const frame = index + 1;
        return [frame, frame < close ? 'splash' : undefined,
            frame < close ? 0 : undefined, frame * 2 - 1];
    });
    resumeFrames.push({name, frames: await differential(name, resumeSource, commands, anchors)});
}

const redrawSource = `scene.setBackgroundColor(7)
let ticks = 0
game.onUpdate(() => {
    ticks += 1
    scene.setBackgroundColor(ticks % 10)
})
`;
const redrawFrames = [];
for (const [name, source, commands, opened, closed] of [
    ['redraw-startup-dialog', redrawSource + 'game.splash("Ready?")', [
        'wait=20', 'wait=20', '+a@20', 'wait=20', '-a@20', 'wait=20'
    ], 0, 3],
    ['redraw-button-dialog', redrawSource + `controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    game.splash("Ready?")
})`, [
        'wait=20', 'wait=20', '+b@20', '-b@20', 'wait=20', '+a@20', '-a@20', 'wait=20'
    ], 3, 6]
]) {
    const anchors = commands.map((_command, index) => {
        const frame = index + 1;
        const modal = frame >= opened && frame < closed;
        return [frame, modal ? 'splash' : undefined, modal ? 0 : undefined, frame * 2];
    });
    redrawFrames.push({name, frames: await differential(name, source, commands, anchors)});
}

const controllerSource = `scene.setBackgroundColor(7)
const player = sprites.create(img\`22\`, SpriteKind.Player)
controller.moveSprite(player, 50, 0)
controller.A.onEvent(ControllerButtonEvent.Released, () => { scene.setBackgroundColor(2) })
game.splash("Ready?")
scene.setBackgroundColor(9)
`;
const controllerCommands = [
    '+right@20', 'wait=20', '+a@20', 'wait=20', 'wait=20', 'wait=20',
    '-a@20', 'wait=20', '-right@20', 'wait=20'
];
const controllerFrames = await differential('dialog-controller', controllerSource, controllerCommands,
    controllerCommands.map((_command, index) => {
        const frame = index + 1;
        return [frame, frame < 3 ? 'splash' : undefined, frame < 3 ? 0 : undefined, frame * 2 - 1];
    }));

const scrollingSubtitle = "Press A when you are ready to start solving the puzzle";
const scrollingSource = `scene.setBackgroundColor(7)
game.splash("Move the player with the D-pad", ${JSON.stringify(scrollingSubtitle)})
`;
const scrolling = await replay('scrolling', scrollingSource, Array.from({length: 400}, () => 'wait=20'));
const textRows = bytes => Buffer.concat([bytes.subarray(49 * 480, 57 * 480), bytes.subarray(59 * 480, 67 * 480)]);
const textAt = time => textRows(scrolling.frames[time / 20]);
assert.deepEqual(textAt(0), textAt(2000), 'Hold at the beginning for two seconds');
assert.notDeepEqual(textAt(2000), textAt(2020), 'Then move the title and subtitle');
assert.notDeepEqual(textAt(2020), textAt(2040), 'Advance one pixel each rendered frame');
const endAt = 2000 + (scrollingSubtitle.length * 6 - 158) * 20;
assert.deepEqual(textAt(endAt), textAt(endAt + 500), 'Hold at the end of the longer subtitle');
assert.deepEqual(textAt(0), textAt(endAt + 2000), 'Return to the beginning for the next hold');

const countdownSource = `scene.setBackgroundColor(8)
info.startCountdown(0.10)
game.splash("Ready?")
`;
const countdown = await replay('countdown-dialog', countdownSource, ['wait=600', '+a@20', '-a@20', 'wait=80']);
assert.deepEqual(countdown.trace.map(frame => [frame.ms, frame.dialog, frame.gameOver]), [
    [0, 'splash', undefined], [600, 'splash', undefined], [620, undefined, undefined],
    [640, undefined, undefined], [720, undefined, true]
]);
const timerRows = frame => frame.subarray(0, 11 * 160 * 3);
assert.deepEqual(timerRows(countdown.frames[0]), timerRows(countdown.frames[1]));
assert.notDeepEqual(timerRows(countdown.frames[1]), timerRows(countdown.frames[2]));
assert.notDeepEqual(timerRows(countdown.frames[2]), timerRows(countdown.frames[3]));
const countdownFrames = countdown.trace.map(({ms, dialog, gameOver}, index) =>
    ({ms, dialog, gameOver, sha256: sha256(countdown.frames[index])}));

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
game.setGameOverEffect(${win}, effects.none)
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
    const {trace, frames} = await replay(name, source, ['+a@20', '-a@20', '+b@20', 'wait=360', 'wait=40']);
    assert.deepEqual(trace.map(state => state.gameOver), [undefined, true, true, true, true, true]);
    assert.deepEqual(trace.map(state => state.win), [undefined, win, win, win, win, win]);
    assert.ok(frames.slice(1, 4).every(bytes => bytes.equals(frames[0])));
    assert.notEqual(sha256(frames[0]), sha256(frames[4]));
    assert.deepEqual(frames[4], frames[5]);
    assert.deepEqual(frames[4].subarray(0, 3), frames[0].subarray(0, 3), 'Game-over must skip remaining operations');
    outcomes.push({name, win, sha256: sha256(frames[4])});
}

for (const [mode, source, commands] of [
    ['life', `scene.setBackgroundColor(7)
info.setLife(1)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => { info.changeLifeBy(-1) })`,
    ['+a@20', '-a@20', 'wait=380']],
    ['countdown', 'scene.setBackgroundColor(7)\ninfo.startCountdown(0.02)', ['wait=20', '+a@20', '-a@380']]
]) {
    const {trace, frames} = await replay('default-' + mode, source, commands);
    assert.deepEqual(trace.map(state => state.win), [undefined, false, false, false]);
    const panelAt = (60 * 160 + 5) * 3;
    assert.notDeepEqual(frames[3].subarray(panelAt, panelAt + 3), frames[0].subarray(panelAt, panelAt + 3));
    assert.deepEqual(frames[1], frames[2]);
    outcomes.push({name: 'default-' + mode, win: false, sha256: sha256(frames[3])});
}
await writeFile(join(output, 'receipt.json'), JSON.stringify({startupFrames, pagedFrames, layoutFrames, splashFrames, resumeFrames, redrawFrames, controllerFrames, countdownFrames, outcomes}, null, 2) + '\n');
console.log(`${startupFrames.length + pagedFrames.length + layoutFrames.length + controllerFrames.length + [...splashFrames, ...resumeFrames, ...redrawFrames].reduce((total, entry) => total + entry.frames.length, 0)} exact PXT frame comparisons and ${outcomes.length} native game-over traces passed.`);
