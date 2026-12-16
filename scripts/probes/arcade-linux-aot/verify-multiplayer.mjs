// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';
import {readArcadeProbeProject} from './project.mjs';

const {output, replay} = await createGameplayReplay('verify-multiplayer.mjs');
const source = `const second = mp.playerSelector(mp.PlayerNumber.Two)
scene.setBackgroundColor(7)
let first = sprites.create(img\`2\`, SpriteKind.Player)
first.setPosition(30, 50)
let original = sprites.create(img\`4\`, SpriteKind.Player)
original.setPosition(60, 55)
let replacement = sprites.create(img\`9\`, SpriteKind.Player)
replacement.setPosition(90, 65)
mp.setPlayerSprite(mp.playerSelector(mp.PlayerNumber.One), first)
mp.moveWithButtons(second, 50, 0)
mp.setPlayerSprite(second, original)
mp.setPlayerState(second, MultiplayerState.life, 3)
mp.onButtonEvent(mp.MultiplayerButton.A, ControllerButtonEvent.Pressed, function (player) {
    if (mp.getPlayerProperty(player, mp.PlayerProperty.Index) == 1) {
        mp.changePlayerStateBy(player, MultiplayerState.score, 7)
        mp.changePlayerStateBy(player, MultiplayerState.life, -1)
        if (mp.getPlayerState(player, MultiplayerState.score) == 7) {
            mp.setPlayerSprite(player, replacement)
            const actor = mp.getPlayerSprite(player)
            actor.setPosition(100, 65)
            scene.setBackgroundColor(8)
        }
    }
})
mp.onButtonEvent(mp.MultiplayerButton.B, ControllerButtonEvent.Pressed, (player) => {
    if (mp.getPlayerProperty(player, mp.PlayerProperty.Number) == 2) {
        mp.setPlayerSprite(player, null)
        scene.setBackgroundColor(5)
    }
})
`;
const projectFiles = (name, source) => ({'main.ts': source, 'pxt.json': JSON.stringify({name, files: ['main.ts'],
    dependencies: {device: '*', multiplayer: '*'}})});
const edges = {2: 'pad2:+right', 5: 'pad2:-right', 7: 'pad2:+a', 8: 'pad2:-a',
    10: 'pad2:+right', 13: 'pad2:-right', 15: 'pad2:+b', 16: 'pad2:-b'};
const proof = await replay('mp-local', source, 19, edges, [0, 4, 6, 9, 12, 14, 17, 18], projectFiles('mp-local', source));
assert.ok(new Set(proof.frames.map(frame => frame.sha256)).size >= 4);
const winnerSource = `scene.setBackgroundColor(7)
let linkedPlayers = info.player1.number + info.player2.number + info.player3.number + info.player4.number
game.setGameOverEffect(true, effects.none)
mp.setPlayerState(mp.playerSelector(mp.PlayerNumber.Two), MultiplayerState.score, 7)
mp.setPlayerState(mp.playerSelector(mp.PlayerNumber.Three), MultiplayerState.score, 12)
mp.onButtonEvent(mp.MultiplayerButton.A, ControllerButtonEvent.Pressed, (player) => {
    mp.gameOverPlayerWin(player)
})
`;
const winner = await replay('mp-winner', winnerSource, 52, {3: 'pad2:+a', 4: 'pad2:-a'},
    [0, 3, 10, 25, 45, 50], projectFiles('mp-winner', winnerSource));
const resultDirectory = join(output, 'ranking');
await mkdir(resultDirectory);
const trace = execFileSync(join(output, 'mp-winner', 'arcade-probe'),
    ['--probe', resultDirectory, 'pad2:+a@20', 'pad2:-a@20', 'wait=900'],
    {encoding: 'utf8', timeout: 5000, env: {...process.env, SDL_VIDEODRIVER: 'dummy', SDL_AUDIODRIVER: 'dummy',
        BW_ARCADE_RESTART_BEST: '', BW_ARCADE_PROBE_PERSIST_SCORES: ''}});
winner.result = JSON.parse(trace.trim().split('\n').at(-1));
assert.equal(winner.result.winner, 2);
assert.deepEqual(winner.result.playerScores.filter(player => player.score != null).map(player => player.score), [7, 12]);
await writeFile(join(output, 'receipt.json'), JSON.stringify({local: proof, winner}, null, 2) + '\n');

const archivePath = process.env.BW_ARCADE_MULTIPLAYER_ARCHIVE_PROJECT;
if (archivePath) {
    const original = JSON.parse(await readFile(archivePath, 'utf8'));
    const project = await readArcadeProbeProject('pxt.json', key => {
        if (!Object.hasOwn(original, key)) throw new Error('Missing archived file ' + key);
        return original[key];
    });
    const archiveEdges = {2: 'pad2:+right', 11: 'pad2:-right', 13: 'pad2:+down', 19: 'pad2:-down',
        22: 'pad2:+a', 24: 'pad2:-a'};
    const receipt = await replay('archive-template', project['main.ts'], 28, archiveEdges,
        [0, 6, 12, 17, 20, 23, 27], project, original);
    await writeFile(join(output, 'archive-receipt.json'), JSON.stringify(receipt, null, 2) + '\n');
}
