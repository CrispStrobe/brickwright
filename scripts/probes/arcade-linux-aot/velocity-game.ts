// SPDX-License-Identifier: BSD-3-Clause
scene.setBackgroundColor(15)
let ship = sprites.create(img`
    9999
    9..9
    9..9
    9999
`, SpriteKind.Player)
ship.setPosition(30, 60)
let horizontal = 37
ship.setVelocity(horizontal, -23)

let phase = 0
game.onUpdate(function () {
    if (phase === 0 && game.runtime() >= 40) {
        ship.vx = -ship.vx
        phase = 1
    }
    if (phase === 1 && game.runtime() >= 60) {
        ship.setVelocity(800, -800)
        phase = 2
    }
    if (phase === 2 && game.runtime() >= 80) {
        if (ship.vx === 500 && ship.vy === -500) {
            ship.vy = 0
        }
        phase = 3
    }
    if (phase === 3 && game.runtime() >= 100) {
        ship.setVelocity(0, 0)
        phase = 4
    }
})
