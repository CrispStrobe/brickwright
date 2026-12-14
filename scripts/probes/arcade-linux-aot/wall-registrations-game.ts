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

let horizontal = sprites.create(img`
    4444
    4444
    4444
    4444
`, SpriteKind.Player)
horizontal.setPosition(37, 24)
horizontal.vx = 300
horizontal.setBounceOnWall(true)

let vertical = sprites.create(img`
    4444
    4444
    4444
    4444
`, SpriteKind.Player)
vertical.setPosition(21, 60)
vertical.vy = 300

let ghost = sprites.create(img`
    6666
    6666
    6666
    6666
`, SpriteKind.Player)
ghost.setPosition(32, 43)
ghost.setFlag(SpriteFlag.GhostThroughWalls, true)
ghost.vx = 200

let projectile = sprites.create(img`
    2222
    2222
    2222
    2222
`, SpriteKind.Projectile)
projectile.setPosition(37, 34)
projectile.vx = 300

let marker = sprites.create(img`
    44
    44
`, SpriteKind.Food)
marker.setPosition(12, 12)

let response = 0
scene.onHitWall(SpriteKind.Player, (target: Sprite, contact: tiles.Location) => {
    if (contact.column === 5 && target.vx > 0) {
        response = 1
    } else {
        if (contact.row === 8 && target.vy > 0) {
            response = 2
        }
    }
})
scene.onHitWall(SpriteKind.Player, (target: Sprite, contact: tiles.Location) => {
    if (response === 1) {
        target.setImage(img`
            9999
            9999
            9999
            9999
        `)
    } else {
        if (response === 2) {
            target.setImage(img`
                5555
                5555
                5555
                5555
            `)
        }
    }
    response = 0
})

scene.onHitWall(SpriteKind.Projectile, (target: Sprite, contact: tiles.Location) => {
    target.destroy()
})
scene.onHitWall(SpriteKind.Projectile, (target: Sprite, contact: tiles.Location) => {
    if (contact.column === 5) {
        marker.setImage(img`
            77
            77
        `)
    }
})
