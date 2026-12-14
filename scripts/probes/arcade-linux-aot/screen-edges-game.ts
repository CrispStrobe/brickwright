// SPDX-License-Identifier: BSD-3-Clause
scene.setBackgroundColor(15)
scene.centerCameraAt(100, 70)

let bounded = sprites.create(img`
    .....
    .777.
    .7.7.
    .777.
    .....
`, SpriteKind.Player)
bounded.setPosition(22, 12)
bounded.setStayInScreen(true)
bounded.setVelocity(-80, -90)

let ball = sprites.create(img`
    9999
    9..9
    9..9
    9999
`, SpriteKind.Enemy)
ball.setPosition(177, 40)
ball.setBounceOnWall(true)
ball.vx = 300

let missile = sprites.create(img`
    2222
    2222
    2222
    2222
`, SpriteKind.Projectile)
missile.setPosition(176, 89)
missile.setFlag(SpriteFlag.AutoDestroy, true)
missile.vx = 150

let hud = sprites.create(img`
    dd
    dd
`, SpriteKind.Food)
hud.setPosition(156, 100)
hud.setFlag(SpriteFlag.RelativeToCamera, true)
hud.setFlag(SpriteFlag.AutoDestroy, true)
hud.vx = 100

let phase = 0
game.onUpdate(function () {
    if (phase === 0 && game.runtime() >= 80) {
        scene.centerCameraAt(104, 75)
        phase = 1
    }
    if (phase === 1 && game.runtime() >= 120) {
        bounded.setFlag(SpriteFlag.StayInScreen, false)
        phase = 2
    }
})
