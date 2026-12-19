// SPDX-License-Identifier: BSD-3-Clause
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-image-row-buffers.mjs');
const source = `
scene.setBackgroundColor(8)
const source = img\`
    2 3 4
    5 6 7
    8 9 a
\`
const canvas = image.create(5, 3)
let actor = sprites.create(canvas, SpriteKind.Player)
actor.setPosition(40, 35)
const bytes: Buffer = control.createBuffer(5)
const alias = bytes
function transfer(destination: Image, buffer: Buffer, offset: number) {
    source.getRows(offset, buffer)
    destination.setRows(1, buffer)
}
if (bytes.length == 5 && bytes[0] == 0 && bytes[-1] == 0) {
    alias[0] = 260
    alias[1] = -250
    alias[2] = 257
    alias[99] = 7
    canvas.setRows(0, bytes)
}
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    transfer(canvas, bytes, 1)
    actor.x += Math.trunc(-2.75)
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    const local = pins.createBuffer(7)
    local[6] = 11
    source.getRows(1, local)
    source.getRows(-1, local)
    canvas.setRows(3, local)
    canvas.setRows(6, local)
    if (local[6] == 11 && local[8] == 0) {
        actor.y += 14
    }
})
`;
const rows = await replay('buffer-bytes-and-column-major-image-transfer', source, 13,
    {2: '+a', 3: '-a', 7: '+b', 8: '-b'});
const affine = await replay('buffered-affine-image-with-signed-offsets', `
scene.setBackgroundColor(8)
const art = img\`
    2 3 4
    5 . 7
    8 9 a
\`
const display = image.create(5, 3)
let actor = sprites.create(display, SpriteKind.Player)
actor.setPosition(35, 40)
function render(from: Image, to: Image, dx: number) {
    const fixedScale = 390625e-8
    const column = pins.createBuffer(to.height)
    for (let x = 0; x < to.width; x++) {
        to.getRows(x, column)
        let offset = x + dx
        for (let y = 0; y < to.height; y++, offset += y) {
            const reciprocal = 1 / (2 + y)
            const sx = Math.trunc(offset * fixedScale * 256 * reciprocal)
            if (sx < 0 || sx >= from.width) continue
            const color = from.getPixel(sx, y)
            if (color && color > 0) column[y] = color
        }
        to.setRows(x, column)
    }
}
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    render(art, display, 1)
    actor.x += 8
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    render(art, display, -2)
    actor.x += 8
})
`, 13, {2: '+a', 3: '-a', 7: '+b', 8: '-b'});

await writeFile(join(output, 'receipt.json'), JSON.stringify({rows, affine}, null, 2) + '\n');
