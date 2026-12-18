// SPDX-License-Identifier: BSD-3-Clause
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-startup-dialog-phase.mjs');
const motion = `
scene.setBackgroundColor(8)
let hero = sprites.create(img\`9\`, SpriteKind.Player)
hero.setPosition(80, 60)
controller.moveSprite(hero, 100, 100)
hero.ay = 350
let follower = sprites.create(img\`7\`, SpriteKind.Enemy)
follower.setPosition(8, 88)
follower.follow(hero, 50)
`;
const cases = [
    {name: 'single-splash', close: [5], samples: [0, 4, 5, 6, 8, 9, 10, 11, 12, 13]},
    {name: 'aligned-chain', close: [4, 14], samples: [0, 3, 4, 10, 13, 14, 15, 16, 17, 18, 19, 20]},
    {name: 'half-frame-chain', close: [5, 15], samples: [0, 4, 5, 6, 10, 14, 15, 16, 17, 18, 19, 20]},
    {name: 'five-splash-chain', close: [5, 15, 25, 35, 45],
        samples: [0, 9, 19, 29, 39, 45, 46, 47, 48, 49, 50, 54, 60]}
];
const results = [];
for (const {name, close, samples} of cases) {
    const source = close.map((_frame, index) => `game.splash("Step ${index + 1}")`).join('\n') + motion;
    const events = Object.fromEntries(close.flatMap(frame => [[frame, '+a'], [frame + 3, '-a']]));
    results.push(await replay(name, source, samples.at(-1) + 2, events, samples));
}
await writeFile(join(output, 'receipt.json'), JSON.stringify(results, null, 2) + '\n');
