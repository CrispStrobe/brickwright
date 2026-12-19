// SPDX-License-Identifier: BSD-3-Clause
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-ending-effects.mjs');
const source = 'scene.setBackgroundImage(img`\n' +
    Array.from({length: 120}, (_, y) => Array.from({length: 160}, (_, x) =>
        '235789abcd'[(Math.floor(y / 3) + Math.floor(x / 8)) % 10]).join('')).join('\n') + '\n`)\n';
const proofs = [];
const cases = [
    ['modern-loss', '', 'game.gameOver(false)'],
    ['modern-win', '', 'game.gameOver(true)'],
    ['confetti-after-camera-move', 'scene.centerCameraAt(95, 78)', 'game.gameOver(true)'],
    ['legacy-no-effect', '', 'game.over(false)'],
    ['legacy-confetti', '', 'game.over(false, effects.confetti)'],
    ['legacy-melt', '', 'game.over(true, effects.melt)'],
    ['legacy-splatter', '', 'game.over(false, effects.splatter)'],
    ['legacy-dissolve', '', 'game.over(false, effects.dissolve)'],
    ['configured-dissolve', 'game.setGameOverEffect(false, effects.dissolve)', 'game.gameOver(false)'],
    ['legacy-keeps-explicit', 'game.setGameOverEffect(true, effects.none)', 'game.over(true, effects.confetti)'],
    ['legacy-keeps-other-default', 'game.setGameOverEffect(true, effects.none)', 'game.over(false, effects.none)'],
    ['clear-old-particles', 'effects.confetti.startScreenEffect()\ngame.setGameOverEffect(false, effects.none)', 'game.gameOver(false)']
];
const selection = process.env.BW_ARCADE_ENDING_CASE;
const chosen = selection ? cases.filter(([name]) => name === selection) : cases;
if (!chosen.length) throw new Error(`Unknown Arcade ending case ${selection}.`);
for (const [name, settings, ending] of chosen) {
    const game = source + `${settings}
controller.A.onEvent(ControllerButtonEvent.Pressed, () => { ${ending} })
`;
    proofs.push(await replay(name, game, 108, {3: '+a', 4: '-a'},
        [0, 3, 4, 6, 9, 10, 15, 20, 24, 28, 37, 46, 61, 81, 103, 107]));
}
await writeFile(join(output, 'receipt.json'), JSON.stringify({proofs}, null, 2) + '\n');
