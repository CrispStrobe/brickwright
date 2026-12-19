// SPDX-License-Identifier: BSD-3-Clause
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-image-blit.mjs');
const source = `
scene.setBackgroundColor(8)
const art = img\`
    . 2 3
    4 . 6
\`
const display = image.create(7, 5)
display.fill(5)
let marker = sprites.create(display, SpriteKind.Player)
marker.setPosition(35, 40)
function hit(to: Image, from: Image, transparent: boolean) {
    return to.blit(2, 1, 3, 2, from, 0, 0, 3, 2, transparent, true)
}
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    display.blit(-1, 0, 5, 3, art, 0, 0, 3, 2, true, false)
    display.blit(4, -1, 5, 4, art, -1, 0, 4, 2, false, false)
    marker.x += 8
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    display.setPixel(2, 1, 14)
    display.setPixel(3, 1, 9)
    if (hit(display, art, false)) scene.setBackgroundColor(9)
    display.setPixel(0, 3, 10)
    display.setPixel(1, 3, 14)
    display.blit(1, 3, 5, 1, display, 0, 3, 5, 1, false, false)
    marker.x += 8
})
controller.left.onEvent(ControllerButtonEvent.Pressed, () => {
    display.fill(0)
    display.blit(0, 0, 0, 2, art, 0, 0, 3, 2, false, false)
    if (!hit(display, art, true)) scene.setBackgroundColor(11)
    display.blit(5, 3, 5, 4, art, 1, 0, 3, 2, false, false)
    marker.x += 8
})
`;
const blit = await replay('scaled-and-clipped-image-blit-with-overlap-check', source, 15,
    {2: '+a', 3: '-a', 6: '+b', 7: '-b', 10: '+left', 11: '-left'});
await writeFile(join(output, 'receipt.json'), JSON.stringify({blit}, null, 2) + '\n');
