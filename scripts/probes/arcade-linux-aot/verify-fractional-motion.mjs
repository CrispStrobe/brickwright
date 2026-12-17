// SPDX-License-Identifier: BSD-3-Clause
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-fractional-motion.mjs');
const motion = await replay('fractional-motion-through-bindings', `
let horizontal = 0
let vertical: number = 0
let length = 0
let hero = sprites.create(img\`6666\`, SpriteKind.Player)
hero.setPosition(50.5, 50.25)

function aim(actor: Sprite, x: number, y: number, duration: number) {
    horizontal = x - actor.x
    vertical = y - actor.y
    length = Math.sqrt(horizontal * horizontal + vertical * vertical)
    const vx = horizontal / duration
    let vy = 0
    vy = vertical / duration
    actor.setVelocity(vx, vy)
}

controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    hero.setPosition(50.5, 50.25)
    aim(hero, 63, 45, 1)
    if (length > 13.5) scene.setBackgroundColor(8)
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    hero.setPosition(83.25, 62.5)
    aim(hero, 72, 70, 1)
    if (horizontal < 0 && vertical > 0) scene.setBackgroundColor(Math.round(length))
})
controller.left.onEvent(ControllerButtonEvent.Pressed, () => {
    hero.setPosition(50, 50)
    aim(hero, 50, 50, 0)
    scene.setBackgroundColor(5)
})
controller.right.onEvent(ControllerButtonEvent.Pressed, () => {
    aim(hero, 58, 45, 0)
    scene.setBackgroundColor(6)
})
`, 41, {4: '+a', 5: '-a', 14: '+b', 15: '-b', 24: '+left', 25: '-left', 34: '+right', 35: '-right'});
const projectiles = await replay('fractional-projectile-launches', `
let hero = sprites.create(img\`7777\`, SpriteKind.Player)
let marker = sprites.create(img\`2222\`, SpriteKind.Food)
hero.setPosition(65.5, 65.25)
marker.setPosition(48.25, 83.5)
scene.setBackgroundColor(8)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    const angle = Math.atan2(marker.y - hero.y, marker.x - hero.x)
    const aimed = sprites.createProjectileFromSprite(img\`9999\`, hero, 30 * Math.cos(angle), 30 * Math.sin(angle))
    aimed.setFlag(SpriteFlag.AutoDestroy, true)
    const separation = Math.abs(marker.x - hero.x)
    if (separation > 17.125) scene.setBackgroundColor(5)
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    const side = sprites.createProjectileFromSide(img\`3333\`, -30.25, 4.5)
    side.setFlag(SpriteFlag.AutoDestroy, true)
    const custom = sprites.createProjectile(img\`4444\`, 20 * Math.sin(0.5), 10.25, SpriteKind.Enemy, marker)
    custom.setFlag(SpriteFlag.AutoDestroy, true)
})
`, 37, {4: '+a', 5: '-a', 14: '+b', 15: '-b'});

await writeFile(join(output, 'receipt.json'), JSON.stringify({motion, projectiles}, null, 2) + '\\n');
