// SPDX-License-Identifier: BSD-3-Clause
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-dialog-glyphs.mjs');
const proofs = [];
for (const [name, statement] of [
    ['greek-splash', 'game.splash("π = 3.14")'],
    ['japanese-splash', 'game.splash("ヒマワリの種を集めよう", "「ひょこひょこ！」")'],
    ['mixed-splash', 'game.splash("Level 2: Night watch", "지구를 지켜라")'],
    ['korean-long-text', 'game.showLongText("지구가 위험하다", DialogLayout.Bottom)']
]) {
    const source = 'scene.setBackgroundColor(8)\n' + statement;
    proofs.push(await replay(name, source, 8, {3: '+a', 4: '-a'}));
}
const chinese = `scene.setBackgroundColor(8)
game.showLongText("開始。出口在右邊，請小心。這裡有很多石頭，沿著河邊走到橋上。找到地圖後，回到入口。", DialogLayout.Bottom)
`;
proofs.push(await replay('chinese-pages', chinese, 16, {3: '+a', 4: '-a', 6: '+a', 7: '-a', 9: '+a', 10: '-a', 12: '+a', 13: '-a'}));
await writeFile(join(output, 'receipt.json'), JSON.stringify({proofs}, null, 2) + '\n');
