// SPDX-License-Identifier: BSD-3-Clause
scene.setBackgroundColor(1)
let cursor = sprites.create(img`
    . 2 2 .
    2 5 5 2
    2 5 5 2
    . 2 2 .
`, SpriteKind.Player)
cursor.setPosition(30, 60)

const step = 8
let moves = 0
let boosted = false

function moveBy(multiplier: number, alongY: boolean): void {
    let distance = multiplier * step
    if (alongY) {
        cursor.y += distance
    } else {
        cursor.x += distance
    }
}

controller.right.onEvent(ControllerButtonEvent.Pressed, function () {
    if (moves === 0 && !boosted) {
        moveBy(1, false)
    } else {
        moveBy(2, false)
    }
    moves += 1
})
controller.A.onEvent(ControllerButtonEvent.Pressed, function () {
    boosted = true
    if (moves > 0) {
        moveBy(-1, boosted)
    } else {
        moveBy(1, boosted)
    }
    music.playTone(440, 80)
})
controller.left.onEvent(ControllerButtonEvent.Pressed, function () {
    if (boosted) {
        moveBy(-2, false)
    } else {
        moveBy(-1, false)
    }
})
