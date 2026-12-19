// SPDX-License-Identifier: BSD-3-Clause
scene.setBackgroundColor(15)

const empty = img`
    ....
    ....
    ....
    ....
`
const gold = img`
    5555
    5555
    5555
    5555
`
tiles.setCurrentTilemap(tiles.createTilemap(hex`0400040000000000000000000000000000000000`, img`
    ....
    ....
    ....
    ....
`, [empty, gold], TileScale.Four))

let hero = sprites.create(img`
    222
    222
    222
`, SpriteKind.Player)
let marker = sprites.create(img`
    999
    999
    999
`, SpriteKind.Food)
const digitPair = randint(1, 7) * 10 + Math.randomRange(1, 7)
const enabled = (true || randint(0, 1) === 0) && (false ? randint(0, 1) === 0 : true)
hero.setPosition(20 + digitPair, randint(24, 50) + randint(0, 9))
marker.setPosition(Math.max(randint(90, 110), randint(100, 130)), 75)
if (enabled && randint(0, 5) < randint(6, 12)) {
    tiles.setTileAt(tiles.getTileLocation(randint(0, 3), randint(0, 3)), gold)
}

function moveMarker(x: number, y: number) {
    marker.setPosition(x, y)
}

controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    hero.setPosition(randint(20, 50), randint(25, 45))
    hero.setVelocity(randint(1, 12), randint(13, 25))
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    moveMarker(randint(10, 30) % randint(32, 50) + 60, randint(38, 56))
    tiles.setWallAt(tiles.getTileLocation(randint(0, 3), randint(0, 3)), randint(0, 4) < randint(5, 9))
})
controller.left.onEvent(ControllerButtonEvent.Pressed, () => {
    hero.setPosition(randint(randint(30, 50), randint(51, 65)), randint(41, 58))
})
