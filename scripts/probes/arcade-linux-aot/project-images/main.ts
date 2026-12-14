// SPDX-License-Identifier: BSD-3-Clause
scene.setBackgroundColor(15)
scene.setBackgroundImage(assets.image`Mission backdrop`)

const scout = assets.image`Scout ship`
let hero = sprites.create(scout, SpriteKind.Player)
hero.setPosition(20, 40)

let marker = sprites.create(assets.image`ship`, SpriteKind.Food)
marker.setPosition(32, 40)

animation.runImageAnimation(hero, [scout, assets.image`Engine wake`], 20, false)

controller.B.onEvent(ControllerButtonEvent.Pressed, function () {
    scene.setBackgroundImage(null)
    marker.setImage(assets.image`Engine wake`)
})
