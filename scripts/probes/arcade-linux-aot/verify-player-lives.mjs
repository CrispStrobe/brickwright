// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {buildArcadeProbe} from './build.mjs';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay, host} = await createGameplayReplay('verify-player-lives.mjs');
const env = {...process.env, SDL_VIDEODRIVER: 'dummy', SDL_AUDIODRIVER: 'dummy',
    BW_ARCADE_PROBE_PERSIST_SCORES: '', BW_ARCADE_RESTART_BEST: ''};
// Force the pinned simulator to link every player definition before its
// multiplayer HUD traverses the player array.
const setup = `scene.setBackgroundColor(7)
let linkedPlayers = info.player1.number + info.player2.number + info.player3.number + info.player4.number
`;
const corners = setup + `info.setLife(3)
let p2Default = info.player2.life()
info.player2.setLife(p2Default + 6)
info.player2.setScore(123456)
info.player3.setLife(4)
info.player4.setLife(999)
info.player4.setScore(7)
controller.player2.A.onEvent(ControllerButtonEvent.Pressed, () => { info.player2.changeLifeBy(-2) })
controller.player3.A.onEvent(ControllerButtonEvent.Pressed, () => { info.player3.changeLifeBy(2) })
controller.player4.B.onEvent(ControllerButtonEvent.Pressed, () => { info.player4.showLife = !info.player4.showLife })
`;
const ordered = setup + `let order = 0
info.player2.setLife(1)
info.player4.setLife(1)
info.player2.onLifeZero(() => { scene.setBackgroundColor(15) })
info.player2.onLifeZero(() => {
    if (!info.player2.hasLife() && info.player2.life() === 0) {
        order = order * 10 + 2
        info.setScore(order)
    }
})
info.player4.onLifeZero(() => {
    order = order * 10 + 4
    info.setScore(order)
})
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    if (info.player4.hasLife()) info.player4.setLife(0)
    if (info.player2.hasLife()) info.player2.changeLifeBy(-1)
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => { info.player2.setLife(1) })
`;
const hidden = setup + `info.player2.setLife(1)
info.player2.showLife = false
info.player2.showPlayer = false
info.player4.setLife(2)
info.player4.setScore(9)
info.player2.onLifeZero(() => { game.gameOverPlayerWin(info.player4.number) })
game.setGameOverEffect(true, effects.none)
controller.player2.A.onEvent(ControllerButtonEvent.Pressed, () => { info.player2.changeLifeBy(-1) })
`;
const continuing = setup + `info.player1.setLife(1)
info.player3.setLife(2)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => { info.setLife(0) })
controller.player3.B.onEvent(ControllerButtonEvent.Pressed, () => {
    if (!info.player1.hasLife() && info.player3.life() === 2) scene.setBackgroundColor(8)
})
`;
const customHeart = setup + `info.setLifeImage(img\`
    . 3 .
    3 1 3
    . 3 .
\`)
info.player2.setLife(6)
info.player2.setScore(501)
info.player3.setLife(7)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => { info.player3.showLife = false })
`;
const single = setup + `info.player1.setLife(1)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => { info.player1.changeLifeBy(-1) })
`;

const proofs = [
    await replay('four-lives-corners', corners, 23, {3: 'pad2:+a', 5: 'pad2:-a', 7: 'pad3:+a',
        9: 'pad3:-a', 11: 'pad4:+b', 14: 'pad4:-b'}, [0, 3, 5, 7, 9, 12, 14, 20]),
    await replay('life-zero-order', ordered, 27, {3: '+a', 5: '-a', 8: '+b', 10: '-b',
        13: '+a', 15: '-a'}, [0, 2, 5, 7, 9, 12, 15, 20]),
    await replay('hidden-life-elimination', hidden, 57, {3: 'pad2:+a', 5: 'pad2:-a'}, [0, 3, 10, 20, 25, 30, 50]),
    await replay('unhandled-death-continues', continuing, 20, {3: '+a', 5: '-a',
        9: 'pad3:+b', 11: 'pad3:-b'}, [0, 2, 5, 8, 10, 12, 18]),
    await replay('multiplayer-custom-heart', customHeart, 16, {3: '+a', 5: '-a'}, [0, 2, 5, 9, 14]),
    await replay('single-player-life-alias', single, 48, {3: '+a', 5: '-a'}, [0, 2, 5, 10, 20, 25, 40])
];

async function probe (name, source, commands) {
    const work = join(output, name);
    const compiled = await buildArcadeProbe(source, work, name + '.ts', null, host);
    const frames = execFileSync(compiled.elfPath, ['--probe', work, ...commands],
        {env, encoding: 'utf8', timeout: 5000}).trim().split('\n').map(line => JSON.parse(line));
    return {name, frames};
}

const orderAudit = await probe('score-proves-order', ordered +
    'controller.up.onEvent(ControllerButtonEvent.Pressed, () => { game.gameOver(false) })',
['a@60', 'wait=40', 'b@20', 'a@40', 'wait=40', 'up@20']);
assert.equal(orderAudit.frames.at(-1).score, 242);
assert.equal(orderAudit.frames.at(-1).win, false);

const hiddenAudit = await probe('hidden-callback-winner', hidden, ['pad2:a@20', 'wait=420']);
assert.equal(hiddenAudit.frames.at(-1).winner, 4);
assert.deepEqual(hiddenAudit.frames.at(-1).playerScores, [{player: 4, score: 9}]);

const singleAudit = await probe('implicit-loss-stays-silent', single, ['a@20', 'wait=420']);
assert.equal(singleAudit.frames.at(-1).win, false);
assert.equal(singleAudit.frames.at(-1).music, undefined);

const wrapping = await probe('signed-life-arithmetic', setup + `let uninitialized = info.player3.hasLife()
info.player2.setLife(2147483647)
info.player4.setLife(1)
if (uninitialized) info.setScore(999)
info.player2.onLifeZero(() => {
    if (!info.player2.hasLife() && info.player2.life() === 0 && info.player4.hasLife()) {
        info.setScore(info.player4.life() + 40)
        game.gameOver(false)
    }
})
info.player2.changeLifeBy(1)`, ['wait=20', 'wait=420']);
assert.equal(wrapping.frames.at(-1).score, 41);

await writeFile(join(output, 'receipt.json'), JSON.stringify({proofs, native: [orderAudit, hiddenAudit, singleAudit, wrapping]}, null, 2) + '\n');
console.log(`${proofs.length} PXT life replays and four native lifecycle scenarios passed.`);
