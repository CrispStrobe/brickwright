// SPDX-License-Identifier: BSD-3-Clause
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-sprite-timeouts.mjs');
const source = `
let marker = sprites.create(img\`77\`, SpriteKind.Player)
marker.setPosition(20, 20)
let one = sprites.create(img\`22\`, SpriteKind.Food)
one.setPosition(30, 65)
let two = sprites.create(img\`333\`, SpriteKind.Food)
two.setPosition(100, 65)
function pickup(source: Sprite, item: Sprite) {
    source.x += item.width * 4
    item.destroy()
}
function schedule(source: Sprite) {
    sprites.allOfKind(SpriteKind.Food).forEach(item => {
        const delay = pickupDelay(source, item)
        setTimeout(() => {
            pickup(source, item)
        }, delay)
    })
}
function pickupDelay(source: Sprite, item: Sprite): number {
    return Math.abs(item.x - source.x) + 60.5
}
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    schedule(marker)
    setTimeout(() => {
        marker.y += 8
    }, 0)
    setTimeout(() => {
        marker.y += 70
    }, -0.5)
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    one.destroy()
    const replacement = sprites.create(img\`4444\`, SpriteKind.Food)
    replacement.setPosition(55, 85)
})
`;
const pickup = await replay('sprite-foreach-timeout-keeps-each-item', source, 17,
    {2: '+a', 3: '-a', 4: '+b', 5: '-b'}, [0, 1, 2, 3, 4, 6, 7, 8, 10, 12, 14, 16]);
await writeFile(join(output, 'receipt.json'), JSON.stringify({pickup}, null, 2) + '\n');
