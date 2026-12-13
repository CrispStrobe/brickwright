// SPDX-License-Identifier: BSD-3-Clause
scene.setBackgroundColor(8)
scene.setBackgroundImage(img`
    2 . 3 4
    . 2 . 3
    5 . 5 .
    . 5 . 5
`)

let rear = sprites.create(img`
    7 7 7 7
    7 7 7 7
    7 7 7 7
    7 7 7 7
`, SpriteKind.Player)
rear.setPosition(3, 3)

let front = sprites.create(img`
    . 9 9 .
    9 9 9 9
    9 9 9 9
    . 9 9 .
`, SpriteKind.Enemy)
front.setPosition(3, 3)

let indicator = sprites.create(img`
    5 5
    5 5
`, SpriteKind.Food)
indicator.setPosition(14, 5)

let layer = -1
let hidden = false
let ghost = false
rear.z = layer

function markContact(): void {
    if (rear.overlapsWith(front)) {
        indicator.setImage(img`
            5 5
            5 5
        `)
    } else {
        indicator.setImage(img`
            2 2
            2 2
        `)
    }
}

controller.right.onEvent(ControllerButtonEvent.Pressed, function () {
    layer += 1
    rear.z = layer
})
controller.left.onEvent(ControllerButtonEvent.Pressed, function () {
    hidden = !hidden
    rear.setFlag(SpriteFlag.Invisible, hidden)
    markContact()
})
controller.A.onEvent(ControllerButtonEvent.Pressed, function () {
    ghost = !ghost
    rear.setFlag(SpriteFlag.GhostThroughSprites, ghost)
    if (ghost) {
        scene.setBackgroundColor(12)
        scene.setBackgroundImage(img`
            6 .
            . 6
        `)
    } else {
        scene.setBackgroundImage(null)
    }
    markContact()
})
