// SPDX-License-Identifier: BSD-3-Clause
scene.setBackgroundColor(15)
let originX = -14
let originY = -10
let hero = sprites.create(img`
    7777
    7..7
    7..7
    7777
`, SpriteKind.Player)
hero.setPosition(originX, originY)
let marker = sprites.create(img`
    99
    99
`, SpriteKind.Food)
marker.x = 8
marker.y = 9
scene.centerCameraAt(0, 0)

controller.right.onEvent(ControllerButtonEvent.Pressed, function () {
    hero.setImage(img`
        777
        7.7
        7.7
        7.7
        777
    `)
    marker.setPosition(Math.floor(hero.x), Math.ceil(hero.y) + hero.height)
})
controller.A.onEvent(ControllerButtonEvent.Pressed, function () {
    hero.y = Math.round(hero.x) + 20
    marker.x = Math.ceil(hero.x) + hero.width
})
controller.left.onEvent(ControllerButtonEvent.Pressed, function () {
    hero.x -= hero.width
})
controller.B.onEvent(ControllerButtonEvent.Pressed, function () {
    hero.setPosition(Math.ceil(hero.x) + 180, hero.height + 130)
    scene.centerCameraAt(Math.floor(hero.x), Math.floor(hero.y))
})
controller.down.onEvent(ControllerButtonEvent.Pressed, function () {
    hero.x = originX + 2
    hero.y = originY + 2
    scene.centerCameraAt(0, 0)
})
