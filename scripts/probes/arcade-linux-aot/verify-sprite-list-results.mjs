// SPDX-License-Identifier: BSD-3-Clause
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-sprite-list-results.mjs');
const source = `
namespace SpriteKind {
    export const Missing = SpriteKind.create()
}
scene.setBackgroundColor(8)
let marker = sprites.create(img\`77\`, SpriteKind.Player)
marker.setPosition(12, 35)
let first = sprites.create(img\`22\`, SpriteKind.Food)
first.setPosition(21, 65)
let second = sprites.create(img\`33\`, SpriteKind.Food)
second.setPosition(44, 65)
let third = sprites.create(img\`44\`, SpriteKind.Food)
third.setPosition(63, 65)
let indexed = sprites.allOfKind(SpriteKind.Food).filter(actor => actor.x < 30)[0]
indexed.x = 24
function near(kind: number, limit: number) {
    if (kind < 0) return []
    return sprites.allOfKind(kind).filter(actor => actor.x <= limit)
}
function launch(saved: Sprite[]) {
    game.onUpdateInterval(180, () => {
        marker.x = saved[0].x + saved[1].x
        marker.setImage(saved[0].image)
    })
}
if (near(-1, 50).length === 0 && near(SpriteKind.Missing, 50).length === 0) {
    marker.y += 8
}
launch(near(SpriteKind.Food, 50))
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    first.destroy()
    let replacement = sprites.create(img\`99\`, SpriteKind.Food)
    replacement.setPosition(95, 55)
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    const current = near(SpriteKind.Food, 50)
    if (current.length === 1) marker.y = current[0].x
})
`;
const list = await replay('sprite-list-procedure-result-and-retained-order', source, 17, {4: '+a', 5: '-a', 12: '+b', 13: '-b'});
await writeFile(join(output, 'receipt.json'), JSON.stringify({list}, null, 2) + '\n');
