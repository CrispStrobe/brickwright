// SPDX-License-Identifier: BSD-3-Clause
scene.setBackgroundColor(9)
game.splash("Linux Arcade", "Press A")
scene.setBackgroundColor(8)
game.showLongText("A opens the next scene.", DialogLayout.Bottom)
scene.setBackgroundColor(7)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    scene.setBackgroundColor(5)
})
