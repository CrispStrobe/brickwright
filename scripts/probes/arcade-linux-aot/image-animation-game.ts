// SPDX-License-Identifier: BSD-3-Clause
scene.setBackgroundColor(15)

const red = img`
    2222
    2..2
    2..2
    2222
`
const cyanWide = img`
    999999
    9....9
    9....9
    999999
`
const green = img`
    7777
    7..7
    7..7
    7777
`
const orange = img`
    4444
    4..4
    4..4
    4444
`
const blue = img`
    8888
    8..8
    8..8
    8888
`

let walker = sprites.create(red, SpriteKind.Player)
walker.setPosition(30, 60)
let marker = sprites.create(img`dd`, SpriteKind.Food)
marker.setPosition(60, 60)

animation.runImageAnimation(walker, [red, cyanWide, green], 40, true)
animation.runImageAnimation(marker, [img`55`, img`aa`], 40)
let phase = 0
game.onUpdate(function () {
    if (phase === 0 && game.runtime() >= 60) {
        walker.setImage(orange)
        phase += 1
    }
    if (phase === 1 && game.runtime() >= 100) {
        animation.stopAnimation(animation.AnimationTypes.ImageAnimation, walker)
        phase += 1
    }
    if (phase === 2 && game.runtime() >= 120) {
        animation.runImageAnimation(walker, [blue, red], 40, false)
        phase += 1
    }
    if (phase === 3 && game.runtime() >= 180) {
        animation.runImageAnimation(walker, [orange], 40, true)
        phase += 1
    }
    if (phase === 4 && game.runtime() >= 220) {
        walker.destroy()
        walker = sprites.create(green, SpriteKind.Player)
        walker.setPosition(30, 60)
        phase += 1
    }
})
