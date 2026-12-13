// SPDX-License-Identifier: BSD-3-Clause
scene.setBackgroundColor(8)
tiles.setCurrentTilemap(tiles.createTilemap(hex`
    0c000a00
    000000000000000000000000
    000000000100000000000000
    000000000100000000000000
    000000000100000000000000
    000000000100000000000000
    000101010100000000000000
    000000000100000000000000
    000000000000000000000000
    000000000000000000000000
    000000000000000000000000
`, img`
        ............
        ....2.......
        ....2.......
        ....2.......
        ....2.......
        .2222.......
        ....2.......
        ............
        ............
        ............
    `, [img`.`, img`
        e e e e e e e e
        e . . . . . . e
        e . e e e e . e
        e . e . . e . e
        e . e . . e . e
        e . e e e e . e
        e . . . . . . e
        e e e e e e e e
    `], TileScale.Eight))

let hero = sprites.create(img`
    . . . . .
    . 7 7 7 .
    . 7 7 7 .
    . 7 7 7 .
    . . . . .
`, SpriteKind.Player)
hero.setPosition(27, 28)

let indicator = sprites.create(img`
    2 2
    2 2
`, SpriteKind.Food)
indicator.setPosition(12, 12)
indicator.setFlag(SpriteFlag.RelativeToCamera, true)
let hits = 0
let mode = 0

scene.onHitWall(SpriteKind.Player, function (target: Sprite, location: tiles.Location) {
    hits += 1
    if (location.column === 4 && location.row === 3) {
        if (hits === 1) {
            indicator.setImage(img`
                9 9
                9 9
            `)
        } else {
            indicator.setImage(img`
                4 4
                4 4
            `)
        }
    } else {
        if (location.column === 3 && location.row === 5) {
            indicator.setImage(img`
                5 5
                5 5
            `)
        } else {
            indicator.setImage(img`
                c c
                c c
            `)
        }
    }
})

controller.right.onEvent(ControllerButtonEvent.Pressed, function () {
    hero.x += 3
})
controller.left.onEvent(ControllerButtonEvent.Pressed, function () {
    hero.x += 19
})
controller.A.onEvent(ControllerButtonEvent.Pressed, function () {
    if (mode === 0) {
        hero.setFlag(SpriteFlag.GhostThroughWalls, true)
    } else {
        if (mode === 1) {
            hero.setFlag(SpriteFlag.GhostThroughWalls, false)
            hero.setPosition(27, 36)
        } else {
            if (mode === 2) {
                hero.y += 4
            } else {
                hero.setPosition(33, 28)
            }
        }
    }
    mode += 1
})
