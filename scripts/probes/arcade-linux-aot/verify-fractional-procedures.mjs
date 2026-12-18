// SPDX-License-Identifier: BSD-3-Clause
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-fractional-procedures.mjs');
const calls = await replay('fractional-procedure-calls', `
let order = 0
namespace Aim {
    export function distance(x: number, y: number): number {
        return Math.sqrt(x * x + y * y)
    }
    export function adjust(value: number, shift: boolean) {
        const original = value++
        return shift ? original + 0.25 : value
    }
}
function next(value: number): number {
    order = order * 10 + value
    return value / 4
}
function steer(actor: Sprite, x: number, y: number) {
    actor.setVelocity(Aim.adjust(x, true), Aim.adjust(y, false))
}
let hero = sprites.create(img\`6666\`, SpriteKind.Player)
hero.setPosition(50.5, 50.25)
scene.setBackgroundColor(8)

controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    order = 0
    steer(hero, next(1) * 32, -next(2) * 32)
    if (order === 12) scene.setBackgroundColor(Math.round(Aim.distance(5, 2)))
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    steer(hero, 6, 9)
    scene.setBackgroundColor(Math.ceil(Aim.distance(2, 1)))
})
controller.left.onEvent(ControllerButtonEvent.Pressed, () => {
    const angle = Math.atan2(7.5, -12.25)
    const shot = sprites.createProjectileFromSprite(img\`9999\`, hero, 40 * Math.cos(angle), 40 * Math.sin(angle))
    shot.setFlag(SpriteFlag.AutoDestroy, true)
})
`, 37, {4: '+a', 5: '-a', 14: '+b', 15: '-b', 24: '+left', 25: '-left'});

const suspension = await replay('fractional-procedure-suspension', `
let actor = sprites.create(img\`7777\`, SpriteKind.Player)
actor.setPosition(40, 40)
function glide(x: number, y: number) {
    pause(60)
    actor.setPosition(x, y)
    scene.setBackgroundColor(Math.floor(x - y))
}
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    glide(57.5, 45.75)
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    glide(50, 42)
})
`, 28, {4: '+a', 5: '-a', 14: '+b', 15: '-b'},
    [0, 4, 5, 8, 9, 13, 14, 15, 18, 19, 27]);

await writeFile(join(output, 'receipt.json'), JSON.stringify({calls, suspension}, null, 2) + '\n');
