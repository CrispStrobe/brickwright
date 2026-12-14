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
const course = tiles.createTilemap(hex`06000400000000000000000001010100000000000000000000000000`, img`
    ......
    ....2.
    ......
    ......
`, [empty, coin], TileScale.Eight)
tiles.setCurrentTilemap(course)
let hero = sprites.create(img`
    9999
    9..9
    9..9
    9999
`, SpriteKind.Player)
hero.setPosition(10, 12)
let score = sprites.create(img`
    77
    77
`, SpriteKind.Food)
score.setPosition(10, 29)

let points = 0
scene.onOverlapTile(SpriteKind.Player, coin, function (player: Sprite, location: tiles.Location) {
    if (location.row === 1 && location.column >= 2) {
        points += 1
        tiles.setTileAt(location, empty)
    }
})
game.onUpdate(function () {
    score.x = 10 + points * 3
})
controller.right.onEvent(ControllerButtonEvent.Pressed, function () {
    hero.x += 3
})
controller.down.onEvent(ControllerButtonEvent.Pressed, function () {
    hero.setFlag(SpriteFlag.GhostThroughTiles, true)
    tiles.setTileAt(tiles.getTileLocation(3, 1), coin)
})
controller.up.onEvent(ControllerButtonEvent.Pressed, function () {
    hero.setFlag(SpriteFlag.GhostThroughTiles, false)
})
controller.B.onEvent(ControllerButtonEvent.Pressed, function () {
    hero.setFlag(SpriteFlag.GhostThroughWalls, true)
    hero.x = 31
})
