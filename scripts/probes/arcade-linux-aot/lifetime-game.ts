// SPDX-License-Identifier: BSD-3-Clause
scene.setBackgroundColor(8)
let back = sprites.create(img`
    7 7 7 7
    7 7 7 7
    7 7 7 7
    7 7 7 7
`, SpriteKind.Player)
back.setPosition(30, 60)

let front = sprites.create(img`
    2 . . 2
    . 2 2 .
    . 2 2 .
    2 . . 2
`, SpriteKind.Player)
front.setPosition(30, 60)
let raised = false

controller.left.onEvent(ControllerButtonEvent.Pressed, function () {
    front.destroy()
    front.destroy()
    front.x += 3
})
controller.right.onEvent(ControllerButtonEvent.Pressed, function () {
    front.destroy()
    front = sprites.create(img`
        9 . 9
        . 9 .
        9 . 9
    `, SpriteKind.Player)
    front.setPosition(30, 60)
})
controller.A.onEvent(ControllerButtonEvent.Pressed, function () {
    if (raised) {
        back.destroy()
        front.destroy()
    } else {
        back.destroy()
        back = sprites.create(img`
            5 5 5
            5 5 5
            5 5 5
        `, SpriteKind.Player)
        back.x += -50
        raised = true
    }
})
