// SPDX-License-Identifier: BSD-3-Clause
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-fractional-extrema.mjs');
const extrema = await replay('fractional-motion-extrema', `
let marker = sprites.create(img\`77\`, SpriteKind.Player)
marker.setPosition(30, 50)
let source = sprites.create(img\`22\`, SpriteKind.Food)
source.setPosition(110, 30)
source.setVelocity(-17.5, 6.25)
function fastest(actor: Sprite) {
    return Math.max(Math.abs(actor.vx), Math.abs(actor.vy))
}
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    marker.x = 40 + fastest(source) * 2
    marker.y = 25 + Math.min(Math.abs(source.vx), Math.abs(source.vy)) * 4
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    const missing = 0 / 0
    if (Math.max(missing, 1.5) === 1.5) marker.x += 8
    if (Math.min(1.5, missing) !== Math.min(1.5, missing)) marker.y += 8
})
`, 12, {2: '+a', 3: '-a', 7: '+b', 8: '-b'});
await writeFile(join(output, 'receipt.json'), JSON.stringify({extrema}, null, 2) + '\n');
