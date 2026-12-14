// SPDX-License-Identifier: BSD-3-Clause
scene.setBackgroundColor(15)

const trail: Image[] = assets.animation`Trail cycle`
let walker = sprites.create(img`444
    444
    444`, SpriteKind.Player)
walker.setPosition(20, 40)
let marker = sprites.create(img`444
    444
    444`, SpriteKind.Food)
marker.setPosition(42, 40)

animation.runImageAnimation(walker, trail, 40, true)
animation.runImageAnimation(marker, assets.animation`walk`)

let phase = 0
game.onUpdate(function () {
    if (phase === 0 && game.runtime() >= 100) {
        animation.stopAnimation(animation.AnimationTypes.ImageAnimation, walker)
        phase = 1
    }
    if (phase === 1 && game.runtime() >= 160) {
        animation.runImageAnimation(walker, assets.animation`walk`, 60, false)
        phase = 2
    }
})
