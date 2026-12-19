// SPDX-License-Identifier: BSD-3-Clause
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-frame-callback-registrations.mjs');
const captures = `
scene.setBackgroundColor(8)
let first = sprites.create(img\`77\`, SpriteKind.Player)
let second = sprites.create(img\`33\`, SpriteKind.Player)
first.setPosition(20, 40)
second.setPosition(120, 80)
function install(actor: Sprite, offset: number) {
    let count = 0
    game.onUpdate(() => {
        actor.x = offset + count
    })
    game.onUpdateInterval(40, () => {
        count += 3
    })
    offset += 4
}
install(first, 20)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => { install(second, 80) })
`;
const retained = await replay('frame-callback-shared-activation', captures, 22, {6: '+a', 8: '-a'});

const live = `
scene.setBackgroundColor(8)
let marker = sprites.create(img\`77\`, SpriteKind.Player)
marker.setPosition(20, 40)
let ready = false
let installed = false
function addUpdate() {
    game.onUpdate(() => { marker.x += 1 })
}
function addInterval() {
    game.onUpdateInterval(1000, () => { scene.setBackgroundColor(7) })
}
game.onUpdate(() => {
    if (ready && !installed) {
        installed = true
        addUpdate()
        addInterval()
    }
    marker.x += 2
})
controller.A.onEvent(ControllerButtonEvent.Pressed, () => { ready = true })
`;
const added = await replay('frame-callback-live-priority', live, 17, {5: '+a', 7: '-a'});

const waiting = `
scene.setBackgroundColor(8)
let marker = sprites.create(img\`77\`, SpriteKind.Player)
marker.setPosition(20, 40)
let open = false
function install(actor: Sprite) {
    let offset = 5
    game.onUpdate(() => {
        if (open) {
            open = false
            game.splash("Ready")
            actor.x += offset
            offset += 7
        }
    })
}
install(marker)
controller.B.onEvent(ControllerButtonEvent.Pressed, () => { open = true })
`;
const suspended = await replay('frame-callback-waiting-closure', waiting, 36,
    {3: '+b', 4: '-b', 8: '+a', 10: '-a', 17: '+b', 18: '-b', 23: '+a', 25: '-a'},
    [0, 4, 6, 12, 14, 16, 20, 27, 30, 35]);
const images = `
scene.setBackgroundColor(8)
let marker = sprites.create(img\`2\`, SpriteKind.Player)
marker.setPosition(70, 50)
let inspect = false
function install(actor: Sprite) {
    let backing = img\`7 7\`.clone()
    game.onUpdateInterval(40, () => { backing.setPixel(1, 0, 9) })
    game.onUpdate(() => {
        if (inspect) {
            inspect = false
            actor.setImage(backing)
            backing = image.create(2, 1)
            backing.fill(5)
        }
    })
}
install(marker)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => { inspect = true })
`;
const heldImages = await replay('frame-callback-image-roots', images, 28,
    {11: '+a', 13: '-a', 21: '+a', 23: '-a'});

const masks = `
scene.setBackgroundColor(8)
let marker = sprites.create(img\`9\`, SpriteKind.Player)
let index = 0
function next() {
    index += 1
    return index
}
function project(value: number, amount: number) {
    return value >> amount
}
marker.setPosition(((31 & 7) ^ 5) | 32, -(~(3 << 5)))
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    marker.setPosition(-project(-83, 33), (next() << (next() - 2)) | 20)
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    marker.setPosition(45 - (2147483647 << 1), -(-85.9 >> 1))
})
`;
const bitwise = await replay('signed-bitwise-values', masks, 12, {3: '+a', 5: '-a', 7: '+b', 9: '-b'});
await writeFile(join(output, 'receipt.json'), JSON.stringify({retained, added, suspended, heldImages, bitwise}, null, 2) + '\n');
