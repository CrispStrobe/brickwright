// SPDX-License-Identifier: BSD-3-Clause
scene.setBackgroundColor(8)
scene.setBackgroundImage(img`
    2 . 3 2
    . 2 3 .
`)
scene.addBackgroundLayer(img`
    9 . 5 5 9 . 5 5
    9 . 5 5 9 . 5 5
    9 9 9 9 9 9 9 9
    9 9 9 9 9 9 9 9
`, 2, BackgroundAlignment.Bottom)
scene.addBackgroundLayer(img`
    6 . 6
    6 6 6
    6 . 6
`, 5, BackgroundAlignment.Left)

let hero = sprites.create(img`
    . 7 .
    7 7 7
    7 5 7
    7 7 7
    . 7 .
`, SpriteKind.Player)
hero.setPosition(80, 60)

let marker = sprites.create(img`
    4 4 4
    4 2 4
    4 4 4
`, SpriteKind.Enemy)
marker.setPosition(91, 60)

let hud = sprites.create(img`
    3 3
    3 3
`, SpriteKind.Food)
hud.setPosition(12, 12)
hud.setFlag(SpriteFlag.RelativeToCamera, true)
hud.z = 10

let cycle = 0
let manualX = 70
let manualY = 54
scene.cameraFollowSprite(hero)

controller.right.onEvent(ControllerButtonEvent.Pressed, function () {
    hero.x += 14
    hero.y += 5
})
controller.left.onEvent(ControllerButtonEvent.Pressed, function () {
    scene.centerCameraAt(manualX, manualY)
})
controller.A.onEvent(ControllerButtonEvent.Pressed, function () {
    if (cycle === 1) {
        hero.x += 3
        hero.y += -1
        hero.destroy()
        hero = sprites.create(img`
            . 2 2 2 .
            2 2 5 2 2
            . 2 2 2 .
        `, SpriteKind.Player)
        hero.setPosition(100, 70)
    } else {
        scene.cameraFollowSprite(hero)
    }
    cycle += 1
})
