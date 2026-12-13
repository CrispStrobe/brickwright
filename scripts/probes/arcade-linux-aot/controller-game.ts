// SPDX-License-Identifier: BSD-3-Clause
scene.setBackgroundColor(15)
let player = sprites.create(img`
    2222
    2..2
    2..2
    2222
`, SpriteKind.Player)
player.setPosition(30, 60)
controller.left.onEvent(ControllerButtonEvent.Pressed, function () {
    player.x += -4
})
controller.right.onEvent(ControllerButtonEvent.Pressed, function () {
    player.x += 8
})
controller.up.onEvent(ControllerButtonEvent.Pressed, function () {
    player.y += -7
})
controller.up.onEvent(ControllerButtonEvent.Released, function () {
    player.y += 3
})
controller.down.onEvent(ControllerButtonEvent.Pressed, function () {
    player.y += 9
})
controller.A.onEvent(ControllerButtonEvent.Pressed, function () {
    player.x += 2
})
controller.B.onEvent(ControllerButtonEvent.Pressed, function () {
    if (controller.up.isPressed()) {
        player.x += 10
    } else {
        player.x += 5
    }
})
controller.B.onEvent(ControllerButtonEvent.Released, function () {
    if (!controller.B.isPressed()) {
        player.y += 2
    }
})
