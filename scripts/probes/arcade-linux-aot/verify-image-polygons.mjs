// SPDX-License-Identifier: BSD-3-Clause
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-image-polygons.mjs');
let state = 0x190b;
function coordinate () {
    state = (state * 48271) % 2147483647;
    return state % 27 - 4;
}
const plots = [];
for (let index = 0; index < 48; index++) {
    const points = Array.from({length: 8}, coordinate);
    const x = (index % 8) * 19;
    const y = Math.floor(index / 8) * 19;
    plots.push(`const cell${index} = image.create(18, 18)
helpers.imageFillPolygon4(cell${index}, ${points.join(', ')}, ${index % 14 + 1})
canvas.drawImage(cell${index}, ${x}, ${y})`);
}

const polygons = await replay('polygon-column-spans-and-clipping', `
scene.setBackgroundColor(8)
let canvas = image.create(152, 114)
let actor = sprites.create(canvas, SpriteKind.Player)
actor.setPosition(80, 60)
${plots.join('\n')}
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    helpers.imageFillPolygon4(canvas, -6.75, 4.5, 76, 80, 22, -9, 17, 74, 0)
    helpers.imageFillPolygon4(canvas, 100, -20, 100, 8, 100, 65, 100, 40, 4)
    helpers.imageFillPolygon4(canvas, 33, 99, 33, 99, 33, 99, 33, 99, 3)
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    helpers.imageFillPolygon4(canvas, 148, 105, 163, 106, 170, 123, 140, 123, 15)
    helpers.imageFillPolygon4(canvas, -18, 37, 14, 37, 14, 37, -18, 37, 12)
})
`, 12, {2: '+a', 3: '-a', 7: '+b', 8: '-b'});
await writeFile(join(output, 'receipt.json'), JSON.stringify({polygons}, null, 2) + '\n');
