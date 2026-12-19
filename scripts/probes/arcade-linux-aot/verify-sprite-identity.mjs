// SPDX-License-Identifier: BSD-3-Clause
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-sprite-identity.mjs');
const source = `
let marker = sprites.create(img\`77\`, SpriteKind.Food)
marker.setPosition(30, 30)
let left = sprites.create(img\`22\`, SpriteKind.Player)
left.setPosition(32, 60)
let right = sprites.create(img\`99\`, SpriteKind.Player)
right.setPosition(120, 60)
let target = sprites.create(img\`33\`, SpriteKind.Enemy)
target.setPosition(44, 60)
function attack(attacker: Sprite, defender: Sprite) {
    if (Math.abs(attacker.x - defender.x) < 20) {
        if (attacker == left && attacker !== right) {
            marker.x += 8
        }
        if (right === attacker && left != attacker) {
            marker.y += 8
        }
    }
}
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    attack(left, target)
    attack(right, target)
})
function replace(saved: Sprite) {
    saved.destroy()
    target = sprites.create(img\`55\`, SpriteKind.Enemy)
    target.setPosition(114, 60)
    if (saved != target && target != null && saved != null) {
        marker.x += 8
    }
    attack(right, target)
    attack(left, target)
}
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    replace(target)
})
`;
const identity = await replay('sprite-identity-after-destruction-and-replacement', source, 15,
    {2: '+a', 3: '-a', 7: '+b', 8: '-b', 10: '+a', 11: '-a'});
await writeFile(join(output, 'receipt.json'), JSON.stringify({identity}, null, 2) + '\n');
