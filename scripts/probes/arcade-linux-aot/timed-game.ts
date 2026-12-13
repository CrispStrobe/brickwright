// SPDX-License-Identifier: BSD-3-Clause
scene.setBackgroundColor(8)
let cursor = sprites.create(img`
    . 2 2 .
    2 5 5 2
    2 5 5 2
    . 2 2 .
`, SpriteKind.Player)
cursor.setPosition(30, 60)

let pulses = 0

function movePulse(): void {
    pulses += 1
    cursor.x += 3
}

game.onUpdateInterval(200, function () {
    movePulse()
})

// When both intervals open on a frame, this sees the new pulse count.
game.onUpdateInterval(400, () => {
    cursor.y += -pulses
})

controller.right.onEvent(ControllerButtonEvent.Pressed, function () {
    cursor.x += 8
})
