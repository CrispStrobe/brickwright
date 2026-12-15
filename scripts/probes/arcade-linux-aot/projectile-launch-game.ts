// SPDX-License-Identifier: BSD-3-Clause
let launches = 0
sprites.onCreated(SpriteKind.Projectile, actor => {
    if (actor.vx === 0 && actor.vy === 0) {
        launches++
    }
})
let ship = sprites.create(img`
    7 7 7 7
    7 7 7 7
    7 7 7 7
    7 7 7 7`)
ship.setPosition(80, 70)
let launched = sprites.createProjectileFromSprite(img`
    2 2 2 2
    2 2 2 2
    2 2 2 2
    2 2 2 2`, ship, 100, 0)
let side = sprites.createProjectileFromSide(img`
    8 8 8 8
    8 8 8 8
    8 8 8 8
    8 8 8 8`, 100, 0)
let custom = sprites.createProjectile(img`
    5 5 5 5
    5 5 5 5
    5 5 5 5
    5 5 5 5`, 0, -100, SpriteKind.Food)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    if (launches === 2 && ship.kind() === -1 && launched.kind() === SpriteKind.Projectile &&
        side.kind() === SpriteKind.Projectile && custom.kind() === SpriteKind.Food) {
        scene.setBackgroundColor(6)
    }
    animation.runImageAnimation(ship, [img`7 7 7 7`, img`
    9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9
    9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9`], 20, false)
})
scene.setBackgroundColor(15)
