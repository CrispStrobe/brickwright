// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {buildArcadeProbe} from './build.mjs';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay, host} = await createGameplayReplay('verify-ending.mjs');
const env = {...process.env, SDL_VIDEODRIVER: 'dummy', SDL_AUDIODRIVER: 'dummy', BW_ARCADE_RESTART_BEST: ''};
const endings = [];
for (const [name, win, scoring, scored] of [
    ['scored-win', true, 'HighScore', true],
    ['scored-loss', false, 'LowScore', true],
    ['unjudged-win', true, 'None', true],
    ['trophy-win', true, 'HighScore', false],
    ['sleepy-loss', false, 'HighScore', false]
]) {
    const source = `scene.setBackgroundColor(7)
game.setGameOverEffect(${win}, effects.none)
game.setGameOverScoringType(game.ScoringType.${scoring})
${scored ? 'info.setScore(42)' : ''}
controller.A.onEvent(ControllerButtonEvent.Pressed, function () {
    scene.setBackgroundColor(8)
    game.gameOver(${win})
})
`;
    endings.push(await replay(name, source, 56, {3: '+a', 4: '-a'},
        [0, 3, 10, 20, 24, 30, 40, 49, 53, 55]));
}

const restart = [];
for (const [mode, firstScore, secondScore, effect] of [
    ['HighScore', 42, 12], ['LowScore', 12, 42], ['HighScore', 42, 12, 'dissolve']
]) {
    const source = `scene.setBackgroundColor(7)
info.setScore(${firstScore})
game.setGameOverScoringType(game.ScoringType.${mode})
${effect ? `game.setGameOverEffect(true, effects.${effect})` : ''}
controller.right.onEvent(ControllerButtonEvent.Pressed, () => { info.setScore(${secondScore}) })
controller.A.onEvent(ControllerButtonEvent.Pressed, () => { game.gameOver(true) })
`;
    const name = ['restart', mode, effect].filter(Boolean).join('-');
    const build = await buildArcadeProbe(source, join(output, name), name + '.ts', null, host);
    const second = join(build.work, 'second-run');
    await mkdir(second);
    const commands = ['+a@20', '-a@20', '+b@200', '-b@20', 'wait=700', '+b@20',
        'restart:' + second, '+right@20', '-right@20', '+a@20', 'wait=400'];
    const frames = execFileSync(build.elfPath, ['--probe', build.work, ...commands],
        {env, encoding: 'utf8', timeout: 5000}).trim().split('\n').map(line => JSON.parse(line));
    const first = frames.slice(0, 7), resumed = frames.slice(7);
    assert.equal(first[1].bestScore, firstScore);
    assert.equal(first[3].restartRequested, undefined);
    assert.equal(first[6].restartRequested, true);
    assert.equal(resumed[0].ms, 0);
    assert.equal(resumed[0].gameOver, undefined);
    assert.equal(resumed.at(-1).win, true);
    assert.equal(resumed.at(-1).bestScore, firstScore);
    assert.notDeepEqual(await readFile(join(second, 'frame-4.rgb')), await readFile(join(second, 'frame-0.rgb')));
    restart.push({mode, ...(effect && {effect}), first, resumed});
}
const audio = [];
for (const [mode, settings, win, before, after] of [
    ['default-win', '', true, true, false],
    ['default-loss', '', false, true, false],
    ['once', 'game.setGameOverPlayable(true, music.tonePlayable(440, 120), false)', true, true, false],
    ['loop', 'game.setGameOverPlayable(false, music.tonePlayable(220, 100), true)', false, true, true],
    ['silent', 'game.setGameOverPlayable(true, null, false)', true, false, false],
    ['legacy', 'game.setGameOverSound(true, music.powerUp)', true, true, false]
]) {
    const source = `music.play(music.tonePlayable(880, 1500), music.PlaybackMode.LoopingInBackground)
${settings}
controller.A.onEvent(ControllerButtonEvent.Pressed, () => { game.gameOver(${win}) })
`;
    const build = await buildArcadeProbe(source, join(output, 'audio-' + mode), mode + '.ts', null, host);
    const frames = execFileSync(build.elfPath, ['--probe', build.work, 'wait=40', '+a@20', '-a@20', 'wait=4000'],
        {env, encoding: 'utf8', timeout: 5000}).trim().split('\n').map(line => JSON.parse(line));
    assert.ok(frames[1].music.peak > 0, mode);
    assert.equal(frames[2].music.starts, before ? 2 : 1, mode);
    assert.equal(frames[2].music.peak > 0, before, mode);
    assert.equal(frames[4].music.peak > 0, after, mode);
    audio.push({mode, frames});
}
const effectSource = `scene.setBackgroundColor(7)
game.setGameOverEffect(true, effects.confetti)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => { game.gameOver(true) })
`;
const effect = await buildArcadeProbe(effectSource, join(output, 'effect'), 'effect.ts', null, host);
const effectCommands = ['+a@20', '-a@20', ...Array(25).fill('wait=20')];
execFileSync(effect.elfPath, ['--probe', effect.work, ...effectCommands], {env, timeout: 5000});
const effectFrames = await Promise.all(effectCommands.map((_, index) =>
    readFile(join(effect.work, 'frame-' + index + '.rgb'))));
assert.notDeepEqual(effectFrames[10], effectFrames[0], 'The configured effect runs before the panel opens.');
assert.notDeepEqual(effectFrames[15], effectFrames[10], 'The effect keeps moving after gameplay ends.');
assert.notDeepEqual(effectFrames[23], effectFrames[15], 'The result panel appears over the effect.');
await writeFile(join(output, 'receipt.json'), JSON.stringify({endings, restart, audio, effect: 'confetti'}, null, 2) + '\n');
console.log(`${restart.length} native restart, ${audio.length} audio and one particle scenario passed.`);
