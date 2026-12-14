// SPDX-License-Identifier: BSD-3-Clause
scene.setBackgroundColor(15)
const empty = img`
    ........
    ........
    ........
    ........
    ........
    ........
    ........
    ........
`
const brick = img`
    88888888
    88888888
    88888888
    88888888
    88888888
    88888888
    88888888
    88888888
`
const course = tiles.createTilemap(hex`0c000a00000000000000000000000000000000000001000000000000000000000001000000000000000000000001000000000000000000000001000000000000000000000001000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000`, img`
    ............
    .....2......
    .....2......
    .....2......
    .....2......
    .....2......
    ............
    ............
    ............
    ............
`, [empty, brick], TileScale.Eight)
tiles.setCurrentTilemap(course)

let hero = sprites.create(img`
    9999
    9..9
    9..9
    9999
`, SpriteKind.Player)
hero.setPosition(30, 18)
let meter = sprites.create(img`
    44
    44
`, SpriteKind.Food)
meter.setPosition(12, 12)

controller.moveSprite(hero, 100, 75)
controller.A.onEvent(ControllerButtonEvent.Pressed, function () {
    controller.moveSprite(hero, 100, 0)
    hero.vy = 40
})
let controlDisabled = false
controller.B.onEvent(ControllerButtonEvent.Pressed, function () {
    if (controlDisabled) {
        controller.moveSprite(hero, 100, 0)
    } else {
        controller.moveSprite(hero, 0, 0)
        hero.vx = 35
    }
    controlDisabled = !controlDisabled
})
game.onUpdate(function () {
    if (Math.round(hero.vx) === -71 && Math.round(hero.vy) === 53) {
        meter.setImage(img`
            77
            77
        `)
    } else {
        if (Math.round(hero.vx) === 0 && Math.round(hero.vy) === 75) {
            meter.setImage(img`
                22
                22
            `)
        } else {
            meter.setImage(img`
                44
                44
            `)
        }
    }
})
