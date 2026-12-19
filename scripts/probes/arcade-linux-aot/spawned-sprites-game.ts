// SPDX-License-Identifier: BSD-3-Clause
scene.setBackgroundColor(15)

let current: Sprite = null
let wave: Sprite = null
controller.moveSprite(current, 90, 90)
let created = 0
let destroyed = 0
sprites.onCreated(SpriteKind.Food, actor => {
    created++
    actor.z = 1
})
sprites.onDestroyed(SpriteKind.Food, actor => {
    destroyed++
})

const hero = sprites.create(img`
    9 9
    9 9
`, SpriteKind.Player)
hero.setPosition(80, 60)

controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    if (current === null) {
        current = sprites.create(img`2 2`, SpriteKind.Food)
    } else {
        current = sprites.create(img`5 5`, SpriteKind.Food)
    }
    current.setPosition(20 + 10 * created, 30)
    controller.moveSprite(current, 100, 100)
    controller.player1.stopControllingSprite(current)
})

controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    sprites.destroy(current)
    wave = sprites.create(img`8 8`, SpriteKind.Food)
    wave.setPosition(100, 50)
    animation.runImageAnimation(wave, [img`8 8`, img`e e`], 20, false)
    // The slot just retired above can now belong to wave.
    sprites.destroy(current)
    current = null
})

controller.left.onEvent(ControllerButtonEvent.Pressed, () => {
    current = sprites.createProjectileFromSprite(img`6 6`, hero, 90, 0)
    current.lifespan = 80
})

controller.right.onEvent(ControllerButtonEvent.Pressed, () => {
    current = null
    if (current === null) {
        sprites.create(img`9 9 9`, SpriteKind.Enemy)
    }
})

let dispatched = false
game.onUpdateInterval(80, () => {
    if (!dispatched && game.runtime() >= 80) {
        dispatched = true
        wave = sprites.create(img`3 3`, SpriteKind.Food)
        wave.setPosition(110, 30)
    }
})
game.onUpdate(() => {
    scene.setBackgroundColor(destroyed === 0 ? 15 : 12)
})
