// SPDX-License-Identifier: BSD-3-Clause
scene.setBackgroundColor(8)

// Rows are tile indices. The first four hex bytes hold width and height in little-endian order.
const world = tiles.createTilemap(hex`
    18001200
    000000010101020202000000010101020202000000010101
    000101010101020202000000010101020202000000010101
    010101020202000000010101020202000000010101020202
    010101020202000000010101020202000000010101020202
    020202000000010101020202000000010101020202000000
    020202000000010101020202000000010101020202000000
    000000010101020202000000010101020202000000010101
    000000010101020202000000010101020202000000010101
    010101020202000000010101020202000000010101020202
    010101020202000000010101020202000000010101020202
    020202000000010101020202000000010101020202000000
    020202000000010101020202000000010101020202000000
    000000010101020202000000010101020202000000010101
    000000010101020202000000010101020202000000010101
    010101020202000000010101020202000000010101020202
    010101020202000000010101020202000000010101020202
    020202000000010101020202000000010101020202000000
    020202000000010101020202000000010101020202000002
`, img`
        ........................
        ........................
        ........................
        ........................
        ........................
        ........................
        ........................
        ........................
        ........................
        ........................
        ........................
        ........................
        ........................
        ........................
        ........................
        ........................
        ........................
        ........................
    `, [
    img`
        .
    `,
    img`
        77777777
        77777777
        77777777
        77777777
        77777777
        77777777
        77777777
        77777777
    `,
    img`
        9.9.9.9.
        .9.9.9.9
        9.9.9.9.
        .9.9.9.9
        9.9.9.9.
        .9.9.9.9
        9.9.9.9.
        .9.9.9.9
    `
], TileScale.Eight)

// Rows are tile indices. The first four hex bytes hold width and height in little-endian order.
const room = tiles.createTilemap(hex`
    05000400
    0001010202
    0001020200
    0000020100
    0101000102
`, img`
        .....
        .....
        .....
        .....
    `, [
    img`
        .
    `,
    img`
        44444444
        44444444
        44444444
        44444444
        44444444
        44444444
        44444444
        44444444
    `,
    img`
        .5.5.5.5
        5.5.5.5.
        .5.5.5.5
        5.5.5.5.
        .5.5.5.5
        5.5.5.5.
        .5.5.5.5
        5.5.5.5.
    `
], TileScale.Sixteen)

let under = sprites.create(img`
    2 2 2 2
    2 2 2 2
    2 2 2 2
    2 2 2 2
`, SpriteKind.Player)
under.setPosition(12, 12)
under.z = -1
tiles.setCurrentTilemap(world)

let above = sprites.create(img`
    9 9 9 9
    9 9 9 9
    9 9 9 9
    9 9 9 9
`, SpriteKind.Food)
above.setPosition(20, 12)
above.z = -1

let hero = sprites.create(img`
    . 5 5 .
    5 5 5 5
    5 5 5 5
    . 5 5 .
`, SpriteKind.Player)
tiles.placeOnTile(hero, tiles.getTileLocation(3, 2))

let hud = sprites.create(img`
    3 3
    3 3
`, SpriteKind.Food)
hud.setPosition(8, 8)
hud.setFlag(SpriteFlag.RelativeToCamera, true)
hud.z = 10

let column = 23
let row = 17
let cycle = 0
scene.cameraFollowSprite(hero)

controller.right.onEvent(ControllerButtonEvent.Pressed, function () {
    tiles.placeOnTile(hero, tiles.getTileLocation(column, row))
    scene.cameraFollowSprite(hero)
})
controller.left.onEvent(ControllerButtonEvent.Pressed, function () {
    scene.centerCameraAt(0, 0)
})
controller.A.onEvent(ControllerButtonEvent.Pressed, function () {
    if (cycle === 0) {
        tiles.setTilemap(room)
        tiles.placeOnTile(hero, tiles.getTileLocation(4, 3))
    } else {
        if (cycle === 1) {
            tiles.setCurrentTilemap(null)
            tiles.placeOnTile(hero, tiles.getTileLocation(6, 5))
        } else {
            tiles.setCurrentTilemap(world)
            tiles.placeOnTile(hero, tiles.getTileLocation(3, 2))
        }
    }
    cycle += 1
    scene.cameraFollowSprite(hero)
})
