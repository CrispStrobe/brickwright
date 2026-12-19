// SPDX-License-Identifier: BSD-3-Clause
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-inventory-kind-index.mjs');
const source = `
namespace SpriteKind {
    export const Never = SpriteKind.create()
}
scene.setBackgroundColor(8)
let marker = sprites.create(img\`77\`, SpriteKind.Player)
marker.setPosition(15, 33)
let first = sprites.create(img\`22\`, SpriteKind.Food)
first.setPosition(22, 70)
let second = sprites.create(img\`55\`, SpriteKind.Food)
second.setPosition(50, 70)

function near(x: number, kind: number, distance: number) {
    const sets = game.currentScene().spritesByKind
    if (kind < 0 || !sets[kind]) return []
    const radius = distance ** 2
    return sets[kind].sprites().filter(actor => (actor.x - x) ** 2 <= radius)
}
function exists(kind: number) {
    return !!game.currentScene().spritesByKind[kind]
}
let before = near(34.5, SpriteKind.Food, 16)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    first.setKind(SpriteKind.Enemy)
    first.setKind(SpriteKind.Food)
    const after = near(34.5, SpriteKind.Food, 16)
    marker.x = after[0].x
    marker.y = before[0].x
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    first.destroy()
    second.destroy()
    if (exists(SpriteKind.Food) && !exists(SpriteKind.Never) &&
        near(34.5, SpriteKind.Food, 16).length === 0 && near(34.5, -1, 16).length === 0 &&
        before.length === 2) {
        marker.x = 100
    }
})
`;
const kindIndex = await replay('sprite-kind-index-distance-and-membership', source, 13,
    {2: '+a', 3: '-a', 7: '+b', 8: '-b'});
const forEach = await replay('sprite-list-foreach-scoped-callback', `
let marker = sprites.create(img\`77\`, SpriteKind.Player)
marker.setPosition(15, 33)
let first = sprites.create(img\`22\`, SpriteKind.Food)
first.setPosition(22, 70)
let second = sprites.create(img\`55\`, SpriteKind.Food)
second.setPosition(50, 70)

function getFood() {
    return sprites.allOfKind(SpriteKind.Food)
}
function visit(offset: number) {
    const sprites = getFood()
    let moved = 0
    sprites.forEach((actor: Sprite) => {
        if (actor === first) {
            sprites.push(first)
            return
        }
        actor.x += offset
        moved++
    })
    marker.x += moved * 10
}
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    visit(8)
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    const food = sprites.allOfKind(SpriteKind.Food)
    marker.y = food[0].x
})
`, 12, {2: '+a', 3: '-a', 7: '+b', 8: '-b'});
await writeFile(join(output, 'receipt.json'), JSON.stringify({kindIndex, forEach}, null, 2) + '\n');
