// SPDX-License-Identifier: BSD-3-Clause
scene.setBackgroundColor(15)
let crossing = 0
let zeros = 0
if (!info.hasScore() && !info.hasLife()) {
    if (info.score() === 0 && info.life() === 3 && info.hasScore() && info.hasLife()) {
        scene.setBackgroundColor(13)
    }
}
info.setScore(-2)
info.setLife(3)
info.onScore(1, () => {
    crossing = 99
})
info.onScore(1, () => {
    crossing = crossing * 10 + 1
})
info.onScore(2, () => {
    crossing = crossing * 10 + 2
})
info.onLifeZero(() => {
    if (!info.hasLife() && info.life() === 0) {
        zeros++
        info.setLife(5)
    }
})

let below = sprites.create(img`999
999
999`, SpriteKind.Player)
below.setPosition(3, 3)
below.z = 99
let above = sprites.create(img`777
777
777`, SpriteKind.Food)
above.setPosition(156, 4)
above.z = 101

controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    info.changeScoreBy(5)
    info.setScore(3)
    info.changeLifeBy(-1)
    if (crossing === 12 && info.score() === 3 && info.life() === 2) {
        scene.setBackgroundColor(7)
    }
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    info.setScore(-2)
    info.changeLifeBy(-2)
    if (crossing === 1212 && info.life() === 0) {
        scene.setBackgroundColor(8)
    }
})
controller.left.onEvent(ControllerButtonEvent.Pressed, () => {
    info.showLife(false)
    info.setLife(6)
    info.setScore(1000001)
    info.setBorderColor(4)
    if (zeros === 1 && crossing === 121212) {
        scene.setBackgroundColor(4)
    }
})
controller.right.onEvent(ControllerButtonEvent.Pressed, () => {
    info.showLife(true)
    info.showScore(false)
    info.setLifeImage(img`0e0
eee
0e0`)
    info.setBackgroundColor(-2)
    info.setFontColor(20)
    if (info.backgroundColor() === 1 && info.fontColor() === 15 && info.borderColor() === 4) {
        scene.setBackgroundColor(6)
    }
})
controller.up.onEvent(ControllerButtonEvent.Pressed, () => {
    info.showScore(true)
    info.setScore(1000002)
    info.setFontColor(1)
})
