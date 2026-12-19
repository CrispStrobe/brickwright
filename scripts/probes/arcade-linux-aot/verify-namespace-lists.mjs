// SPDX-License-Identifier: BSD-3-Clause
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-namespace-lists.mjs');
const imageSource = `
scene.setBackgroundColor(8)
let marker = sprites.create(img\`77\`, SpriteKind.Player)
marker.setPosition(30, 45)
namespace Gallery {
    let originals: Image[] = [img\`22\`, img\`55\`]
    export let art: Image[] = originals
    export function oldWidth(): number {
        return originals[0].width
    }
    export function recolor() {
        originals[0].fill(9)
    }
}
let saved = Gallery.art
Gallery.art = [img\`44\`]
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    Gallery.recolor()
    marker.setImage(saved[0])
    marker.x += Gallery.oldWidth() * 4
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    marker.setImage(Gallery.art[0])
    marker.y += 8
})
`;
const images = await replay('namespace-image-list-alias', imageSource, 18, {5: '+a', 6: '-a', 12: '+b', 13: '-b'});

const spriteSource = `
scene.setBackgroundColor(8)
let marker = sprites.create(img\`7\`, SpriteKind.Player)
marker.setPosition(20, 45)
let item = sprites.create(img\`3\`, SpriteKind.Food)
item.setPosition(75, 58)
namespace Registry {
    export let retained: Sprite[]
    let positions: number[] = [5, 6]
    export function setup() {
        if (retained === undefined) retained = sprites.allOfKind(SpriteKind.Food)
    }
    export function shiftMarker(positions: number[]) {
        marker.x += positions[0]
    }
    export function usePrivate() {
        shiftMarker(positions)
    }
}
Registry.setup()
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    let copy = Registry.retained
    Registry.retained = []
    pause(75)
    marker.setImage(copy[0].image)
    Registry.shiftMarker([8])
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    Registry.retained = undefined
    Registry.setup()
    marker.y = Registry.retained[0].y
    Registry.usePrivate()
})
`;
const sprites = await replay('namespace-sprite-list-across-wait', spriteSource, 21, {4: '+a', 5: '-a', 14: '+b', 15: '-b'},
    [0, 3, 5, 6, 9, 11, 13, 16, 20]);
const tableSource = `
scene.setBackgroundColor(8)
let marker = sprites.create(img\`7\`, SpriteKind.Player)
marker.setPosition(30, 45)
namespace Directions {
    export let table: number[][] = [[2, 3], [5, 7]]
}
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    marker.x += Directions.table[1][0]
    let saved = Directions.table
    Directions.table = [[11, 13]]
    pause(75)
    saved[1][0] = 9
    marker.y += saved[1][0]
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    for (const row of Directions.table) {
        marker.x += row[0] + row.length
    }
    marker.y += Directions.table[0][1]
})
`;
const table = await replay('namespace-number-table-roots', tableSource, 22, {4: '+a', 5: '-a', 14: '+b', 15: '-b'},
    [0, 3, 5, 6, 9, 11, 13, 16, 21]);
await writeFile(join(output, 'receipt.json'), JSON.stringify({images, sprites, table}, null, 2) + '\n');
