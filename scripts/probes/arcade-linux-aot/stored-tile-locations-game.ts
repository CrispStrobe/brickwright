// SPDX-License-Identifier: BSD-3-Clause
scene.setBackgroundColor(15)

const missing = tiles.getTileLocation(0, 0)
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
const coin = img`
    55555555
    55555555
    55555555
    55555555
    55555555
    55555555
    55555555
    55555555
`
const smallEmpty = img`
    ....
    ....
    ....
    ....
`
const goal = img`
    7777
    7777
    7777
    7777
`
const markerTile = img`
    9999
    9999
    9999
    9999
`
const field = tiles.createTilemap(hex`08000600000000000000000000000100000000000000000000000000000000000000000000000000000000000000000000000000`, img`
    ........
    ........
    ........
    ........
    ........
    ........
`, [empty, coin], TileScale.Eight)
const grid = tiles.createTilemap(hex`08000600000000000000000000000100000000000000000000000000000000000000000000000000000000000000000000000000`, img`
    ........
    ........
    ........
    ........
    ........
    ........
`, [smallEmpty, goal, markerTile], TileScale.Four)
tiles.setCurrentTilemap(field)

let saved: tiles.Location = null
const firstCell = tiles.getTileLocation(2, 1)
let target = tiles.getTileLocation(5, 3)
target = firstCell

let player = sprites.create(img`
    44
    44
`, SpriteKind.Player)
player.setPosition(8, 24)
let marker = sprites.create(img`
    44
    44
`, SpriteKind.Food)
marker.setPosition(12, 12)

scene.onOverlapTile(SpriteKind.Player, coin, (runner: Sprite, contact: tiles.Location) => {
    const captured: tiles.Location = contact
    saved = captured
    tiles.setTileAt(captured, empty)
    runner.setImage(img`
        77
        77
    `)
})

function mark(location: tiles.Location) {
    const copy = location
    if (copy.column === 2 && copy.row === 1 && tiles.tileAtLocationEquals(copy, goal)) {
        tiles.setTileAt(copy, markerTile)
        tiles.placeOnTile(player, copy)
        marker.setImage(img`
            99
            99
        `)
    }
}

controller.A.onEvent(ControllerButtonEvent.Pressed, function () {
    if (saved === null) {
        tiles.placeOnTile(player, target)
    }
})

controller.B.onEvent(ControllerButtonEvent.Pressed, function () {
    if (null !== saved && missing === null) {
        tiles.setCurrentTilemap(grid)
        tiles.setTileAt(missing, markerTile)
        mark(saved)
    }
})
