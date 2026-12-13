// SPDX-License-Identifier: BSD-3-Clause
namespace myTiles {
    export const empty = img`
        ........
        ........
        ........
        ........
        ........
        ........
        ........
        ........
    `
    export const closedGate = img`
        22222222
        22222222
        22222222
        22222222
        22222222
        22222222
        22222222
        22222222
    `
    export const blueGate = img`
        88888888
        88888888
        88888888
        88888888
        88888888
        88888888
        88888888
        88888888
    `
    export const openGate = img`
        77777777
        77777777
        77777777
        77777777
        77777777
        77777777
        77777777
        77777777
    `
}

const heroImage = img`
    9999
    9..9
    9..9
    9999
`
const openIndicator = img`
    77
    77
`

scene.setBackgroundColor(15)
const background = img`3`
scene.setBackgroundImage(background)
const first = tiles.createTilemap(hex`06000400000000000000000000010000000000000000000000000000`, img`
    ......
    ...2..
    ......
    ......
`, [myTiles.empty, myTiles.closedGate], TileScale.Eight)
const second = tiles.createTilemap(hex`06000400000000000000000000010000000000000000000000000000`, img`
    ......
    ......
    ......
    ......
`, [myTiles.empty, myTiles.blueGate], TileScale.Eight)

tiles.setCurrentTilemap(first)
let hero = sprites.create(heroImage, SpriteKind.Player)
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
    tiles.setTileAt(tiles.getTileLocation(gate, 1), myTiles.openGate)
    tiles.setWallAt(tiles.getTileLocation(gate, 1), false)
    if (tiles.tileAtLocationEquals(tiles.getTileLocation(gate, 1), myTiles.openGate) &&
        !tiles.tileAtLocationIsWall(tiles.getTileLocation(gate, 1))) {
        indicator.setImage(openIndicator)
    }
})
controller.B.onEvent(ControllerButtonEvent.Pressed, function () {
    if (inFirst) {
        tiles.setCurrentTilemap(second)
        if (!tiles.tileAtLocationEquals(tiles.getTileLocation(gate, 1), myTiles.openGate)) {
            indicator.setImage(img`
                88
                88
            `)
        }
    } else {
        tiles.setCurrentTilemap(first)
        if (tiles.tileAtLocationEquals(tiles.getTileLocation(gate, 1), myTiles.openGate) &&
            !tiles.tileAtLocationIsWall(tiles.getTileLocation(gate, 1))) {
            indicator.setImage(openIndicator)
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
    tiles.setTileAt(tiles.getTileLocation(-1, 1), myTiles.closedGate)
    if (tiles.tileAtLocationIsWall(tiles.getTileLocation(-1, 1)) &&
        tiles.tileAtLocationEquals(tiles.getTileLocation(-1, 1), myTiles.empty)) {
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
