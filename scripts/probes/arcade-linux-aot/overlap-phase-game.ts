// SPDX-License-Identifier: BSD-3-Clause
scene.setBackgroundColor(8)
let hero = sprites.create(img`
    7 7 7 7
    7 7 7 7
    7 7 7 7
    7 7 7 7
`, SpriteKind.Player)
hero.setPosition(30, 60)

let enemy = sprites.create(img`
    2 2 2 2
    2 2 2 2
    2 2 2 2
    2 2 2 2
`, SpriteKind.Enemy)
enemy.setPosition(30, 60)

let replaced = false
game.onUpdateInterval(100, function () {
    if (!replaced) {
        enemy.destroy()
        enemy = sprites.create(img`
            5 5 5 5
            5 5 5 5
            5 5 5 5
            5 5 5 5
        `, SpriteKind.Enemy)
        enemy.setPosition(30, 60)
        replaced = true
    }
})

sprites.onOverlap(SpriteKind.Enemy, SpriteKind.Player, (target, player) => {
    player.x += -8
    target.setImage(img`
        9 9 9 9
        9 9 9 9
        9 9 9 9
        9 9 9 9
    `)
})
