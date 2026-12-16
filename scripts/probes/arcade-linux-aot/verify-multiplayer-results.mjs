// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {buildArcadeProbe} from './build.mjs';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay, host} = await createGameplayReplay('verify-multiplayer-results.mjs');
const proofs = [];
for (const [name, settings, ending, winner, best] of [
    ['two-player-high', 'info.setScore(12)\ninfo.player2.setScore(42)', 'game.gameOver(true)', 2, 42],
    ['two-player-low', `info.player1.setScore(72)
info.player4.setScore(18)
game.setGameOverScoringType(game.ScoringType.LowScore)`, 'game.gameOver(true)', 4, 18],
    ['four-player-tie', `info.setLife(3)
info.setScore(7)
info.player2.setScore(60)
info.player3.setScore(60)
info.player4.setScore(-12)`, 'game.gameOver(true)', 2, 60],
    ['one-scored-player', 'info.player3.setScore(31)', 'game.gameOver(true)', 3, 31],
    ['no-ranking', `info.player2.setScore(7)
info.player4.setScore(8)
game.setGameOverScoringType(game.ScoringType.None)`, 'game.gameOver(true)', 0, undefined],
    ['score-grid-loss', 'info.player1.setScore(-9)\ninfo.player4.setScore(3)', 'game.gameOver(false)', 0, undefined],
    ['explicit-unscored-winner', 'info.player1.setScore(90)', 'game.gameOverPlayerWin(info.player4.number)', 4, undefined],
    ['explicit-scored-winner', `info.player2.setScore(5)
info.player3.setScore(99)
info.player3.showScore = false
info.player3.showPlayer = false
game.setGameOverMessage(true, "${'${Winner}'} / ${'${winner_short}'}")`, 'game.gameOverPlayerWin(2)', 2, undefined],
    ['player-score-callback', `info.setScore(2)
info.player2.setScore(7)
info.player2.onScore(10, () => {
    game.gameOverPlayerWin(info.player2.id())
})`, 'if (info.player2.hasScore()) { info.player2.changeScoreBy(12 - info.player2.score()) }', 2, undefined]
]) {
    // The pinned simulator's lazy player definitions leave holes in its
    // player array when a project references only players 1 and 4.
    const source = `scene.setBackgroundColor(7)
let linkedPlayers = info.player1.number + info.player2.number + info.player3.number + info.player4.number
game.setGameOverEffect(true, effects.none)
game.setGameOverEffect(false, effects.none)
${settings}
controller.A.onEvent(ControllerButtonEvent.Pressed, () => { ${ending} })
`;
    proofs.push(await replay(name, source, 56, {3: '+a', 4: '-a'}, [0, 3, 10, 20, 25, 35, 49, 53]));
    const work = join(output, name + '-ranking');
    const build = await buildArcadeProbe(source, work, name + '.ts', null, host);
    const trace = execFileSync(build.elfPath, ['--probe', work, '+a@20', '-a@20', 'wait=900'], {
        env: {...process.env, SDL_VIDEODRIVER: 'dummy', SDL_AUDIODRIVER: 'dummy', BW_ARCADE_RESTART_BEST: '',
            BW_ARCADE_PROBE_PERSIST_SCORES: ''},
        encoding: 'utf8', timeout: 5000
    });
    const final = JSON.parse(trace.trim().split('\n').at(-1));
    assert.equal(final.winner, winner, name);
    assert.equal(final.bestScore, best, name);
    proofs.at(-1).result = final;
}
await writeFile(join(output, 'receipt.json'), JSON.stringify({proofs}, null, 2) + '\n');
