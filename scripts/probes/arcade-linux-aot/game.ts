// SPDX-License-Identifier: BSD-3-Clause
scene.setBackgroundColor(1)
let cursor = sprites.create(img`
    . 2 2 .
    2 5 5 2
    2 5 5 2
    . 2 2 .
`, SpriteKind.Player)
cursor.setPosition(30, 60)

controller.right.onEvent(ControllerButtonEvent.Pressed, function () {
    cursor.x += 8
})
controller.left.onEvent(ControllerButtonEvent.Pressed, function () {
    cursor.x += -8
})
controller.A.onEvent(ControllerButtonEvent.Pressed, function () {
    cursor.y += -8
    music.playTone(440, 80)
})
