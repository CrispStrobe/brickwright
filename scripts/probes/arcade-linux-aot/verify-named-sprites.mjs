// SPDX-License-Identifier: BSD-3-Clause
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-named-sprites.mjs');
const scenery = Array.from({length: 8}, (_, index) =>
    'const fixed' + index + ' = sprites.create(img`3`, SpriteKind.Food)\n' +
    'fixed' + index + '.setPosition(' + (16 + index * 16) + ', 16)').join('\n');

const source = `
scene.setBackgroundColor(8)
${scenery}
let overflow = sprites.create(img\`77 77\`, SpriteKind.Player)
overflow.setPosition(50, 60)
const cover = sprites.create(img\`55 55\`, SpriteKind.Food)
cover.setPosition(50, 60)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    overflow.destroy()
    overflow = sprites.create(img\`22 22\`, SpriteKind.Player)
    overflow.setPosition(50, 60)
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    let projectile = sprites.createProjectileFromSprite(img\`9\`, overflow, 0, 0)
    projectile.setPosition(overflow.x + 14, overflow.y)
    overflow.x += 8
})
`;
const overflow = await replay('named-sprite-overflow', source, 15, {4: '+a', 5: '-a', 9: '+b', 10: '-b'});
const pixels = Array.from({length: 200}, (_, y) =>
    Array.from({length: 200}, (_, x) => (Math.floor(x / 25) + Math.floor(y / 25)) % 3 === 0 ? '3' : '.').join('')).join('\n');
const wideSource = `
scene.setBackgroundColor(8)
const art = img\`
${pixels}
\`
let shade = sprites.create(art, SpriteKind.Player)
shade.setPosition(100, 100)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    let clone = shade.image.clone()
    clone.fill(5)
    shade.setImage(clone)
    shade.x -= 80
    shade.y -= 30
})
`;
const wide = await replay('large-mutable-sprite-image', wideSource, 12, {4: '+a', 5: '-a'});
await writeFile(join(output, 'receipt.json'), JSON.stringify({overflow, wide}, null, 2) + '\n');
