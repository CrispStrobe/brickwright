// SPDX-License-Identifier: BSD-3-Clause
scene.setBackgroundColor(15)

let player = sprites.create(img`7 7
    7 7`, SpriteKind.Player)
player.setPosition(24, 60)
let enemy = sprites.create(img`2 2
    2 2`, SpriteKind.Enemy)
enemy.setPosition(36, 60)
let food = sprites.create(img`6 6
    6 6`, SpriteKind.Food)
food.setPosition(48, 60)
let marker = sprites.create(img`4 4
    4 4`, SpriteKind.Projectile)
marker.setPosition(12, 12)
marker.z = 3

let order = 0

sprites.onOverlap(SpriteKind.Food, SpriteKind.Player, (meal, hero) => {
    order = -1
    marker.setImage(img`2 2
        2 2`)
})

sprites.onOverlap(SpriteKind.Enemy, SpriteKind.Player, (target, hero) => {
    order = 1
    target.setImage(img`8 8
        8 8`)
})

sprites.onOverlap(SpriteKind.Player, SpriteKind.Enemy, (hero, target) => {
    if (order === 1) {
        order = 12
        hero.destroy()
    }
})

sprites.onOverlap(SpriteKind.Food, SpriteKind.Enemy, (meal, target) => {
    if (order === 12) {
        order = 123
        marker.setImage(img`5 5
            5 5`)
    }
})

sprites.onOverlap(SpriteKind.Projectile, SpriteKind.Enemy, (display, target) => {
    if (order === 123) {
        order = 1234
        display.setImage(img`9 9
            9 9`)
    }
})

controller.A.onEvent(ControllerButtonEvent.Pressed, function () {
    enemy.setPosition(24, 60)
    food.setPosition(24, 60)
})

controller.B.onEvent(ControllerButtonEvent.Pressed, function () {
    food.setPosition(48, 60)
    marker.setPosition(24, 60)
})
