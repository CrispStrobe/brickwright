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
const gate = img`
    44444444
    44444444
    44444444
    44444444
    44444444
    44444444
    44444444
    44444444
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
const course = tiles.createTilemap(hex`06000400000000000000000000000000000000000000000000000000`, img`
    ......
    ......
    ......
    ......
`, [empty, coin, gate], TileScale.Eight)
tiles.setCurrentTilemap(course)

let hero = sprites.create(img`
    99999999999999999999
    99999999999999999999
    99999999999999999999
    99999999999999999999
`, SpriteKind.Player)
hero.setPosition(20, 12)
let marker = sprites.create(img`
    77
    77
`, SpriteKind.Food)
marker.setPosition(10, 29)
let points = 0

scene.onOverlapTile(SpriteKind.Player, gate, function (player, location) {
    game.splash("Open the gate")
    tiles.setTileAt(location, empty)
    points += 10
})
scene.onOverlapTile(SpriteKind.Player, coin, function (player, location) {
    tiles.setTileAt(location, empty)
    points += 1
})
game.onUpdate(function () {
    marker.y = 29 + points
})
controller.B.onEvent(ControllerButtonEvent.Pressed, function () {
    tiles.setTileAt(tiles.getTileLocation(2, 1), gate)
    tiles.setTileAt(tiles.getTileLocation(3, 1), coin)
    hero.vx = 450
    marker.vx = 100
})
