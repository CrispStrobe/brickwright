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
const hazard = img`
    22222222
    22222222
    22222222
    22222222
    22222222
    22222222
    22222222
    22222222
`
const course = tiles.createTilemap(hex`08000600000000000000000000000100010000000000000000000000000002000000000000000000000000000000000000000000`, img`
    ........
    ........
    ........
    ........
    ........
    ........
`, [empty, coin, hazard], TileScale.Eight)
tiles.setCurrentTilemap(course)

let first = sprites.create(img`
    44
    44
`, SpriteKind.Player)
first.setPosition(8, 12)
let second = sprites.create(img`
    44
    44
`, SpriteKind.Player)
second.setPosition(8, 20)
let enemy = sprites.create(img`
    44
    44
`, SpriteKind.Enemy)
enemy.setPosition(8, 28)

scene.onOverlapTile(SpriteKind.Player, coin, (runner: Sprite, contact: tiles.Location) => {
    tiles.setTileAt(contact, empty)
    runner.setImage(img`
        77
        77
    `)
})

scene.onOverlapTile(SpriteKind.Player, coin, (runner: Sprite, contact: tiles.Location) => {
    if (tiles.tileAtLocationEquals(contact, empty)) {
        if (contact.column === 2) {
            runner.setImage(img`
                99
                99
            `)
        } else {
            runner.setImage(img`
                88
                88
            `)
        }
    }
})

scene.onOverlapTile(SpriteKind.Enemy, hazard, (runner: Sprite, contact: tiles.Location) => {
    tiles.setTileAt(contact, empty)
    runner.setImage(img`
        aa
        aa
    `)
})

let entered = false
controller.A.onEvent(ControllerButtonEvent.Pressed, function () {
    if (!entered) {
        first.setPosition(20, 12)
        second.setPosition(36, 12)
        enemy.setPosition(20, 28)
        entered = true
    } else {
        first.setFlag(SpriteFlag.GhostThroughTiles, false)
    }
})

controller.B.onEvent(ControllerButtonEvent.Pressed, function () {
    first.setFlag(SpriteFlag.GhostThroughTiles, true)
    first.setImage(img`
        44
        44
    `)
    tiles.setTileAt(tiles.getTileLocation(2, 1), coin)
})
