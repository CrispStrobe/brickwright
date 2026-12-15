// SPDX-License-Identifier: BSD-3-Clause
scene.setBackgroundColor(15)

let hero = sprites.create(img`
    77
    77
`, SpriteKind.Player)
hero.setPosition(28, 60)
hero.vx = 300

let enemy = sprites.create(img`
    22
    22
`, SpriteKind.Enemy)
enemy.setPosition(34, 60)
enemy.vx = -300

let marker = sprites.create(img`
    44
    44
`, SpriteKind.Food)
marker.setPosition(12, 12)

let contacts = 0
sprites.onOverlap(SpriteKind.Enemy, SpriteKind.Player, (target, player) => {
    contacts += 1
    player.vx = -100
    target.vx = 0
    if (contacts === 1) {
        marker.setImage(img`
            55
            55
        `)
    } else {
        marker.setImage(img`
            66
            66
        `)
        target.destroy()
    }
})

controller.A.onEvent(ControllerButtonEvent.Pressed, function () {
    hero.setPosition(28, 60)
    hero.vx = 300
    enemy.setPosition(34, 60)
    enemy.vx = -300
    enemy.setFlag(SpriteFlag.GhostThroughSprites, true)
})

controller.B.onEvent(ControllerButtonEvent.Pressed, function () {
    hero.setPosition(28, 60)
    hero.vx = 300
    enemy.setPosition(34, 60)
    enemy.vx = -300
    enemy.setFlag(SpriteFlag.GhostThroughSprites, false)
})
