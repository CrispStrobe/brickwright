// SPDX-License-Identifier: BSD-3-Clause
scene.setBackgroundColor(8)
let hero = sprites.create(img`
    7 7 7 7
    7 7 7 7
    7 7 7 7
    7 7 7 7
`, SpriteKind.Player)
hero.setPosition(22, 60)

let enemy = sprites.create(img`
    2 2 2 2
    2 2 2 2
    2 2 2 2
    2 2 2 2
`, SpriteKind.Enemy)
enemy.setPosition(30, 60)

let indicator = sprites.create(img`
    9 9
    9 9
`, SpriteKind.Food)
indicator.setPosition(8, 8)
let hits = 0

sprites.onOverlap(SpriteKind.Enemy, SpriteKind.Player, function (target: Sprite, player: Sprite) {
    hits += 1
    if (hits === 1) {
        target.setImage(img`
            5 5 5 5
            5 5 5 5
            5 5 5 5
            5 5 5 5
        `)
        player.y += 1
    } else {
        target.destroy()
        indicator.setImage(img`
            4 4
            4 4
        `)
    }
})

controller.right.onEvent(ControllerButtonEvent.Pressed, function () {
    hero.x += 8
})
controller.left.onEvent(ControllerButtonEvent.Pressed, function () {
    hero.x += -8
})
controller.A.onEvent(ControllerButtonEvent.Pressed, function () {
    hits = 0
    hero.setPosition(22, 60)
    enemy.destroy()
    enemy = sprites.create(img`
        2 2 2 2
        2 2 2 2
        2 2 2 2
        2 2 2 2
    `, SpriteKind.Enemy)
    enemy.setPosition(30, 60)
    indicator.setImage(img`
        9 9
        9 9
    `)
})
