// SPDX-License-Identifier: BSD-3-Clause
scene.setBackgroundColor(15)
const first = tiles.createTilemap(hex`06000400000000000000000000010000000000000000000000000000`, img`
    ......
    ...2..
    ......
    ......
`, [img`
        ........
        ........
        ........
        ........
        ........
        ........
        ........
        ........
    `, img`
        22222222
        22222222
        22222222
        22222222
        22222222
        22222222
        22222222
        22222222
    `], TileScale.Eight)
const second = tiles.createTilemap(hex`06000400000000000000000000010000000000000000000000000000`, img`
    ......
    ......
    ......
    ......
`, [img`
        ........
        ........
        ........
        ........
        ........
        ........
        ........
        ........
    `, img`
        88888888
        88888888
        88888888
        88888888
        88888888
        88888888
        88888888
        88888888
    `], TileScale.Eight)

tiles.setCurrentTilemap(first)
let hero = sprites.create(img`
    9999
    9..9
    9..9
    9999
`, SpriteKind.Player)
hero.setPosition(20, 12)
let indicator = sprites.create(img`
    dd
    dd
`, SpriteKind.Food)
indicator.setPosition(10, 40)

let gate = 3
let inFirst = true
controller.right.onEvent(ControllerButtonEvent.Pressed, function () {
    hero.x += 3
})
controller.A.onEvent(ControllerButtonEvent.Pressed, function () {
    tiles.setTileAt(tiles.getTileLocation(gate, 1), img`
        77777777
        77777777
        77777777
        77777777
        77777777
        77777777
        77777777
        77777777
    `)
    tiles.setWallAt(tiles.getTileLocation(gate, 1), false)
    if (tiles.tileAtLocationEquals(tiles.getTileLocation(gate, 1), img`
        77777777
        77777777
        77777777
        77777777
        77777777
        77777777
        77777777
        77777777
    `) &&
        !tiles.tileAtLocationIsWall(tiles.getTileLocation(gate, 1))) {
        indicator.setImage(img`
            77
            77
        `)
    }
})
controller.B.onEvent(ControllerButtonEvent.Pressed, function () {
    if (inFirst) {
        tiles.setCurrentTilemap(second)
        if (!tiles.tileAtLocationEquals(tiles.getTileLocation(gate, 1), img`
        77777777
        77777777
        77777777
        77777777
        77777777
        77777777
        77777777
        77777777
    `)) {
            indicator.setImage(img`
                88
                88
            `)
        }
    } else {
        tiles.setCurrentTilemap(first)
        if (tiles.tileAtLocationEquals(tiles.getTileLocation(gate, 1), img`
        77777777
        77777777
        77777777
        77777777
        77777777
        77777777
        77777777
        77777777
    `) &&
            !tiles.tileAtLocationIsWall(tiles.getTileLocation(gate, 1))) {
            indicator.setImage(img`
                77
                77
            `)
        }
    }
    inFirst = !inFirst
})
controller.up.onEvent(ControllerButtonEvent.Pressed, function () {
    tiles.setWallAt(tiles.getTileLocation(4, 1), true)
    if (tiles.tileAtLocationIsWall(tiles.getTileLocation(4, 1))) {
        indicator.setImage(img`
            44
            44
        `)
    }
})
controller.left.onEvent(ControllerButtonEvent.Pressed, function () {
    tiles.setWallAt(tiles.getTileLocation(-1, 1), false)
    tiles.setTileAt(tiles.getTileLocation(-1, 1), img`
        22222222
        22222222
        22222222
        22222222
        22222222
        22222222
        22222222
        22222222
    `)
    if (tiles.tileAtLocationIsWall(tiles.getTileLocation(-1, 1)) &&
        tiles.tileAtLocationEquals(tiles.getTileLocation(-1, 1), img`
        ........
        ........
        ........
        ........
        ........
        ........
        ........
        ........
    `)) {
        indicator.setImage(img`
            ee
            ee
        `)
    }
})
controller.down.onEvent(ControllerButtonEvent.Pressed, function () {
    tiles.setCurrentTilemap(null)
    if (!tiles.tileAtLocationIsWall(tiles.getTileLocation(-1, 1))) {
        indicator.setImage(img`
            55
            55
        `)
    }
})
