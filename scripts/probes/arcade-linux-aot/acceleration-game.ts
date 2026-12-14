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
const course = tiles.createTilemap(hex`0c000a00000000000000000000000000000000000001000000000000000000000001000000000000000000000001000000000000000000000001000000000000000000000001000000000000000000000000000000000000000000000000000000000000000101010101010101000000000000000000000000000000`, img`
    ............
    .....2......
    .....2......
    .....2......
    .....2......
    .....2......
    ............
    ............
    .22222222...
    ............
`, [empty, brick], TileScale.Eight)
tiles.setCurrentTilemap(course)

let falling = sprites.create(img`
    9999
    9999
    9999
    9999
`, SpriteKind.Player)
falling.setPosition(20, 32)
falling.ax = 73
falling.ay = -125
falling.fx = 300
falling.fy = -9

let braking = sprites.create(img`
    5555
    5555
    5555
    5555
`, SpriteKind.Food)
braking.setPosition(30, 30)
braking.setVelocity(500, -500)
braking.fx = 25000
braking.fy = 25000

let wallRunner = sprites.create(img`
    2222
    2222
    2222
    2222
`, SpriteKind.Player)
wallRunner.setPosition(36, 44)
wallRunner.setBounceOnWall(true)
wallRunner.ax = 6000

let steered = sprites.create(img`
    8888
    8888
    8888
    8888
`, SpriteKind.Player)
steered.setPosition(12, 57)
controller.moveSprite(steered, 100, 0)
steered.ax = 75
steered.fx = 100

let marker = sprites.create(img`
    44
    44
`, SpriteKind.Enemy)
marker.setPosition(12, 12)

let phase = 0
game.onUpdate(function () {
    if (phase === 0 && game.runtime() >= 60 && falling.ax === 73 && falling.fy === 0 &&
            Math.floor(falling.vx) === 4 && Math.ceil(falling.vy) === -7) {
        falling.ax = 0
        falling.ay = 125
        steered.ax = 0
        marker.setImage(img`
            77
            77
        `)
        phase = 1
    }
    if (phase === 1 && game.runtime() >= 140 && falling.vx === 0 && Math.ceil(falling.vy) > 0) {
        falling.ax = -40000
        marker.setImage(img`
            66
            66
        `)
        phase = 2
    }
})
