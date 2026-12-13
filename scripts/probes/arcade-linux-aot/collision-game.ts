// SPDX-License-Identifier: BSD-3-Clause
scene.setBackgroundColor(8)
let player = sprites.create(img`
    7 . 7
    . . .
    7 . 7
`, SpriteKind.Player)
player.setPosition(30, 60)

let obstacle = sprites.create(img`
    . 2 .
    2 2 2
    . 2 .
`, SpriteKind.Player)
obstacle.setPosition(30, 60)

let indicator = sprites.create(img`
    2 2
    2 2
`, SpriteKind.Player)
indicator.setPosition(12, 12)
let offscreen = false

function updateIndicator(): void {
    const touching = player.overlapsWith(obstacle)
    if (touching && !player.overlapsWith(player)) {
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

let shifted = false

controller.right.onEvent(ControllerButtonEvent.Pressed, function () {
    obstacle.setImage(img`
        9 9 9 9
        9 9 9 9
    `)
    updateIndicator()
})
controller.A.onEvent(ControllerButtonEvent.Pressed, function () {
    if (shifted) {
        obstacle.setImage(img`
            . . . .
            . . . .
        `)
    } else {
        // The half-pixel offset affects overlap even though both images still draw.
        obstacle.setImage(img`
            . 9 . 9
            . . . .
            . 9 . 9
        `)
        obstacle.setPosition(31, 60)
        shifted = true
    }
    updateIndicator()
})
controller.left.onEvent(ControllerButtonEvent.Pressed, function () {
    if (offscreen) {
        obstacle.destroy()
    } else {
        obstacle.x += -40
        player.x += -40
        offscreen = true
    }
    updateIndicator()
})
