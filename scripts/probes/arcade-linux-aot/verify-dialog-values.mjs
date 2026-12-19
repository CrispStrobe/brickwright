// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {buildArcadeProbe} from './build.mjs';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay, host} = await createGameplayReplay('verify-dialog-values.mjs');
const proofs = [];
proofs.push(await replay('interest-and-subtitle', `
scene.setBackgroundColor(8)
let amount = 1250
let rate = 3
let showSubtitle = false
game.splash(\`Interest: \${amount * (rate / 100)}\`, showSubtitle)
scene.setBackgroundColor(7)
game.splash("Total " + (amount + amount * (rate / 100)), rate)
`, 16, {3: '+a', 4: '-a', 8: '+a', 9: '-a'}));
proofs.push(await replay('number-labels', `
scene.setBackgroundColor(7)
let show = true
game.showLongText(\`Result: \${0.1 + 0.2}\\nThird: \${1 / 3}\\nMin: \${-2147483648}\\nTiny: \${1 / 10000000}\\nLarge: \${1.5 * (1000000000 * (1000000000 / 1))}\\nValid: \${show}\\nZero: \${-0}\\nUnknown: \${0 / 0}\\nLimit: \${1 / 0}\\nBoundary: \${7.120236347223045e-307}\`, DialogLayout.Full)
scene.setBackgroundColor(9)
`, 12, {3: '+a', 4: '-a'}));
proofs.push(await replay('button-caption', `
scene.setBackgroundColor(7)
let hits = 1
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    hits += 1
    game.splash("Hits " + hits)
})
`, 20, {2: '+b', 3: '-b', 6: '+a', 7: '-a', 11: '+b', 12: '-b', 15: '+a', 16: '-a'}));

const env = {...process.env, SDL_VIDEODRIVER: 'dummy', SDL_AUDIODRIVER: 'dummy'};
async function build (name, source) {
    return buildArcadeProbe(source, join(output, name), name + '.ts', null, host);
}

async function finishFrame (name, source) {
    const game = await build(name, source);
    execFileSync(game.elfPath, ['--probe', game.work, '+b@20', '-b@20', '+a@20', 'wait=400'], {env, timeout: 5000});
    return readFile(join(game.work, 'frame-4.rgb'));
}

const finish = `scene.setBackgroundColor(7)
let winner = false
let score = 3
function remember() {
    game.setGameOverMessage(winner, "Score " + score)
}
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    remember()
    winner = true
    score = 7
    remember()
    score = 99
})
`;
for (const [win, score] of [[false, 3], [true, 7]]) {
    const action = `controller.A.onEvent(ControllerButtonEvent.Pressed, () => { game.gameOver(${win}) })`;
    const actual = await finishFrame('finish-runtime-' + win, finish + action);
    const expected = await finishFrame('finish-literal-' + win,
        `scene.setBackgroundColor(7)\ngame.setGameOverMessage(${win}, "Score ${score}")\n${action}`);
    assert.deepEqual(actual, expected);
}

const overflow = await build('bounded-caption', `let score = 7\ngame.splash("${'x'.repeat(160)}" + score)`);
const rejected = spawnSync(overflow.elfPath, ['--probe', overflow.work], {env, encoding: 'utf8', timeout: 5000});
assert.equal(rejected.status, 1);
assert.match(rejected.stderr, /bounded-caption\.ts:2: Arcade dialog text exceeds 160 characters/);
await writeFile(join(output, 'receipt.json'), JSON.stringify({proofs, finishSnapshots: 2, overflow: rejected.stderr.trim()}, null, 2) + '\n');
