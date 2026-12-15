// SPDX-License-Identifier: BSD-3-Clause
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-tile-dialogs.mjs');
let source = await readFile(new URL('./tile-contact-game.ts', import.meta.url), 'utf8');
source = source.replace('hero.setPosition(10, 12)', 'hero.setPosition(20, 12)');
source = source.replace('    if (location.row', `    game.splash("Coin")
    game.showLongText("Collect it", DialogLayout.Bottom)
    points += Math.floor(player.x) - 18
    if (location.row`);
source = source.replace('game.onUpdate(function', `scene.onOverlapTile(SpriteKind.Player, coin, function (player, location) {
    points += location.column
})
game.onUpdate(function`);
const receipt = await replay('tile-dialog', source, 20, {5: '+a', 6: '-a', 13: '+a', 14: '-a'},
    [2, 3, 4, 9, 10, 11, 17, 18, 19]);
await writeFile(join(output, 'receipt.json'), JSON.stringify(receipt, null, 2) + '\n');
