// SPDX-License-Identifier: BSD-3-Clause
scene.setBackgroundColor(15)
let player = sprites.create(img`
    7777
    7..7
    7..7
    7777
`, SpriteKind.Player)
player.setPosition(30, 60)
let startedOnTime = game.runtime() === 0

let stride = 1
let moved = false

game.onUpdate(function () {
    player.x += stride
    if (startedOnTime) {
        player.x += 2
        startedOnTime = false
    }
    stride = 1
    moved = true
})
game.onUpdate(function () {
    if (moved) {
        player.y += 1
    }
    moved = false
    if (game.runtime() >= 60) {
        player.y += 2
    }
})
game.onUpdateInterval(40, function () {
    stride = 4
})
