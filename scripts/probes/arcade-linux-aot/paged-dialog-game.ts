// SPDX-License-Identifier: BSD-3-Clause
scene.setBackgroundColor(5)
const marker = sprites.create(img`2 2 2`, SpriteKind.Player)
marker.setPosition(130, 75)
game.setDialogTextColor(10)
game.setDialogFrame(img`
    6 6 6
    6 1 6
    6 6 6
`)
game.setDialogCursor(img`
    2 . 2
    . 2 .
`)
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    game.showLongText("First page\\nOne line\\nTwo lines\\nThree lines\\nSecond page\\nLast line", DialogLayout.Top)
    scene.setBackgroundColor(9)
})
