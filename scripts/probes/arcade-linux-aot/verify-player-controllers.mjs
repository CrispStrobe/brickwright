// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {buildArcadeProbe} from './build.mjs';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay, host} = await createGameplayReplay('verify-player-controllers.mjs');
const env = {...process.env, SDL_VIDEODRIVER: 'dummy', SDL_AUDIODRIVER: 'dummy',
    BW_ARCADE_PROBE_PERSIST_SCORES: '', BW_ARCADE_RESTART_BEST: ''};
const movement = `scene.setBackgroundColor(7)
controller.anyButton.onEvent(ControllerButtonEvent.Pressed, () => {
    if (controller.anyButton.isPressed()) scene.setBackgroundColor(8)
    else scene.setBackgroundColor(9)
})
const p1 = sprites.create(img\`22
22\`, SpriteKind.Player)
const p2 = sprites.create(img\`33
33\`, SpriteKind.Player)
const p3 = sprites.create(img\`44
44\`, SpriteKind.Player)
const p4 = sprites.create(img\`55
55\`, SpriteKind.Player)
p1.setPosition(30, 40)
p2.setPosition(60, 40)
p3.setPosition(90, 60)
p4.setPosition(120, 60)
controller.moveSprite(p1, 50, 50)
controller.player2.moveSprite(p2, 60, 40)
controller.player3.moveSprite(p3, 70, 30)
controller.player4.moveSprite(p4, 80, 20)
controller.player2.onButtonEvent(ControllerButton.A, ControllerButtonEvent.Pressed, () => {
    if (controller.player2.isPressed(ControllerButton.A)) {
        p2.y += 8
    }
})
controller.player3.B.onEvent(ControllerButtonEvent.Released, () => { p3.y += 5 })
controller.player4.B.onEvent(ControllerButtonEvent.Pressed, () => {
    controller.player4.stopControllingSprite(p4)
    p4.setVelocity(0, 0)
})
`;
const eventSchedule = {
    2: 'pad2:+up', 3: 'pad4:+down', 4: 'pad3:+left', 5: '+right', 6: 'pad2:+a',
    7: 'pad3:+b', 8: 'pad3:-b', 9: 'pad2:-a', 10: '-right', 11: 'pad2:-up',
    12: 'pad3:-left', 13: 'pad4:+b', 14: 'pad4:-b', 15: 'pad4:-down',
    17: 'pad2:+right', 18: 'pad2:+down', 19: 'pad2:-right', 20: 'pad2:-down'
};
const shared = `const shared = sprites.create(img\`55\`, SpriteKind.Player)
shared.setPosition(60, 60)
controller.player2.moveSprite(shared, 40, 0)
controller.player4.moveSprite(shared, 90, 0)
controller.player4.A.onEvent(ControllerButtonEvent.Pressed, () => {
    controller.player4.stopControllingSprite(shared)
})
`;
const rgb = [
    await replay('four-player-input', movement, 26, eventSchedule, [0, 2, 4, 6, 8, 12, 14, 17, 18, 19, 20, 25]),
    await replay('shared-sprite-input', shared, 16, {
        3: 'pad2:+right', 5: 'pad4:+left', 8: 'pad4:+a', 9: 'pad4:-a', 10: 'pad4:-left', 12: 'pad2:-right'
    })
];
const proofs = [];

async function run (name, executable, commands) {
    const work = join(output, name);
    await mkdir(work);
    const frames = execFileSync(executable, ['--probe', work, ...commands],
        {env, encoding: 'utf8', timeout: 5000}).trim().split('\n').map(line => JSON.parse(line));
    proofs.push({name, commands, frames});
    return {frames, work};
}

const counters = Array.from({length: 4}, (_, index) => {
    const p = index + 1;
    return `info.player${p}.setScore(0)
controller.player${p}.onEvent(ControllerEvent.Connected, () => {
    if (controller.player${p}.connected) info.player${p}.changeScoreBy(1000)
})
controller.player${p}.onEvent(ControllerEvent.Disconnected, () => {
    if (!controller.player${p}.connected) info.player${p}.changeScoreBy(100)
})
controller.player${p}.right.onEvent(ControllerButtonEvent.Pressed, () => { info.player${p}.changeScoreBy(10) })
controller.player${p}.right.onEvent(ControllerButtonEvent.Released, () => { info.player${p}.changeScoreBy(1) })
`;
}).join('\n') + 'controller.A.onEvent(ControllerButtonEvent.Pressed, () => { game.gameOver(true) })';
const scoring = await buildArcadeProbe(counters, join(output, 'input-counter-build'), 'input-counter.ts', null, host);
const scoreCases = [
    ['out-of-order-hotplug', ['pad4:+right', 'pad2:+right', 'pad1:+right', 'pad3:+right', 'pad2:disconnect',
        'pad4:-right', 'pad2:connect', 'pad2:+right', 'pad3:-right', 'pad1:-right', 'a'],
    [1011, 2121, 1011, 1011]],
    ['keyboard-pad-coexistence', ['+right', 'pad:+right', '-right', 'pad:-right', 'a'], [1011, 0, 0, 0]],
    ['axis-hysteresis-and-dpad', ['pad2:x=16000', 'pad2:x=13000', 'pad2:+right', 'pad2:x=11999',
        'pad2:-right', 'pad2:x=9000', 'pad2:x=16500', 'pad2:x=11999', 'a'], [0, 1022, 0, 0]]
];
for (const [name, commands, expected] of scoreCases) {
    const {frames} = await run(name, scoring.elfPath, commands);
    assert.deepEqual(frames.at(-1).playerScores.map(score => score.score), expected, name);
}

const mover = join(output, 'four-player-input', 'arcade-probe');
const digital = await run('digital-motion', mover, ['pad3:+left@20', 'pad3:+down@20', 'pad3:-left@20', 'pad3:-down@20']);
const analog = await run('stick-motion', mover, ['pad3:x=-32768@20', 'pad3:y=32767@20', 'pad3:x=0@20', 'pad3:y=0@20']);
assert.deepEqual(analog.frames, digital.frames);
for (const {frame} of digital.frames) {
    const name = `frame-${frame}.rgb`;
    assert.deepEqual(await readFile(join(analog.work, name)), await readFile(join(digital.work, name)));
}

const ended = await buildArcadeProbe('game.gameOver(true)\n', join(output, 'ending-build'), 'ending.ts', null, host);
const {frames: ending} = await run('player-two-restarts', ended.elfPath, ['pad2:+a@100', 'pad2:-a', 'wait=840', 'pad2:+a']);
assert.equal(ending[1].restartRequested, undefined);
assert.equal(ending[4].restartRequested, true);

const modal = await buildArcadeProbe(`scene.setBackgroundColor(7)
game.splash("Ready")
scene.setBackgroundColor(8)
`, join(output, 'modal-build'), 'modal.ts', null, host);
const {frames: prompt} = await run('player-one-dismisses', modal.elfPath,
    ['wait=20', 'pad2:+a@20', 'pad2:-a@20', 'pad1:+a@20', 'pad1:-a@20', 'wait=40']);
assert.equal(prompt[2].dialog, 'splash');
assert.equal(prompt[4].dialog, undefined);

await writeFile(join(output, 'receipt.json'), JSON.stringify({rgb, proofs}, null, 2) + '\n');
console.log(`${proofs.length} native controller scenarios passed.`);
