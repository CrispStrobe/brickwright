// SPDX-License-Identifier: BSD-3-Clause
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-ordered-locals.mjs');
const source = `
scene.setBackgroundColor(8)
let marker = sprites.create(img\`77\`, SpriteKind.Player)
marker.setPosition(20, 45)
let seed = 0
function next(amount: number): number {
    seed += amount
    return seed
}
function positions(branch: boolean): number {
    let xi, yi = 0
    const first = next(2), second = next(first + 1)
    if (branch) {
        xi = first
        yi = second
    } else {
        xi = second - first
    }
    return xi + yi
}
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    let shift: number, ready: boolean
    if (shift === undefined && ready === undefined) {
        marker.x += 3
    }
    shift = positions(true)
    ready = true
    pause(75)
    if (ready) marker.y += shift
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    marker.x += positions(false)
})
`;
const ordered = await replay('ordered-local-initializers', source, 33,
    {4: '+a', 5: '-a', 13: '+b', 14: '-b', 19: '+a', 20: '-a'},
    [0, 3, 5, 6, 9, 11, 13, 16, 20, 24, 27, 32]);

const captureSource = `
scene.setBackgroundColor(8)
let marker = sprites.create(img\`7\`, SpriteKind.Player)
marker.setPosition(20, 45)
function setup() {
    let distance: number, ticks = 1
    distance = 4
    game.onUpdateInterval(80, () => {
        marker.x += distance + ticks
        ticks += 1
    })
}
setup()
`;
const captured = await replay('ordered-locals-in-interval-closure', captureSource, 21, {}, [0, 1, 5, 9, 13, 17, 20]);
const listSource = `
scene.setBackgroundColor(8)
let marker = sprites.create(img\`7\`, SpriteKind.Player)
marker.setPosition(20, 45)
let resultOrder = 0
namespace Values {
    let table: number[][] = [[7, 3], [5, 6], [7, 6], [9, 8]]
    export function column(i: number) {
        if (i < 0) return [0, 0, 0, 0]
        return [table[0][i], table[1][i], table[2][i], table[3][i]]
    }
}
function select() {
    resultOrder = resultOrder * 10 + 1
    return Values.column(0)
}
function needle(): number {
    resultOrder = resultOrder * 10 + 2
    return 7
}
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    const index = select().indexOf(needle())
    marker.x += resultOrder + index
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    const values = Values.column(0)
    const missing: number[] = []
    const second = values.indexOf(7, -2)
    if (values.indexOf(7, -99) === 0 && values.indexOf(7, 9) === -1 &&
        values.indexOf(1) === -1 && missing.indexOf(7) === -1) {
        marker.y += 6 * (second + 1)
    }
})
`;
const list = await replay('inferred-list-returns-and-indexes', listSource, 18, {5: '+a', 6: '-a', 12: '+b', 13: '-b'});
const results = {ordered, captured, list};
if (process.env.BW_ARCADE_BETTERIMAGE_FILES) {
    const archive = JSON.parse(await readFile(process.env.BW_ARCADE_BETTERIMAGE_FILES, 'utf8'));
    const consumer = archive['main.ts'] + `
scene.setBackgroundColor(8)
let marker = sprites.create(img\`
    2 3
    3 2
\`, SpriteKind.Player)
marker.setPosition(30, 45)
const sourceColors: number[] = [2, 3]
const targetColors: number[] = [6, 9]
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    marker.setImage(images.ReColor(marker.image, sourceColors, targetColors))
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    const canvas = image.create(10, 10)
    images.stampImage(marker.image, canvas, images.DirIdx.CC, 5, 5)
    marker.setImage(canvas)
})
`;
    results.betterimage = await replay('betterimage-library-consumer', consumer, 18, {5: '+a', 6: '-a', 12: '+b', 13: '-b'});
}
await writeFile(join(output, 'receipt.json'), JSON.stringify(results, null, 2) + '\n');
