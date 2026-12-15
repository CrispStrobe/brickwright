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
const course = tiles.createTilemap(hex`0c000a00000000000000000000000000000000000001000000000000000000000001000000000000000000000001000000000000000000000002000000000000000000000001000000000000000000000101010101000000000000000000000000000000000000000000000000000000000000000000000000000000`, img`
    ............
    .....2......
    .....2......
    .....2......
    .....2......
    .....2......
    ....22222...
    ............
    ............
    ............
`, [empty, brick, coin], TileScale.Eight)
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

let verticalHit = false
let floorHit = false
let collected = false
scene.onHitWall(SpriteKind.Player, (target: Sprite, location: tiles.Location) => {
    if (location.column === 5 && location.row < 5 && target.vx > 0) {
        verticalHit = true
        meter.setImage(img`
            22
            22
        `)
    }
    if (location.row === 6 && target.vy > 0) {
        floorHit = true
    }
})
scene.onOverlapTile(SpriteKind.Player, coin, (target: Sprite, location: tiles.Location) => {
    collected = true
    tiles.setTileAt(location, empty)
})
hero.setVelocity(160, 70)

let phase = 0
game.onUpdate(function () {
    if (phase === 0 && game.runtime() >= 100 && verticalHit && hero.vx === 0 && hero.vy > 0) {
        tiles.setWallAt(tiles.getTileLocation(5, 2), false)
        tiles.setWallAt(tiles.getTileLocation(5, 3), false)
        tiles.setWallAt(tiles.getTileLocation(5, 4), false)
        tiles.setWallAt(tiles.getTileLocation(5, 5), false)
        hero.vx = 160
        phase = 1
    }
    if (phase === 1 && game.runtime() >= 140) {
        hero.setVelocity(0, 300)
        phase = 2
    }
    if (floorHit && collected && hero.vy === 0) {
        meter.setImage(img`
            77
            77
        `)
    }
})
