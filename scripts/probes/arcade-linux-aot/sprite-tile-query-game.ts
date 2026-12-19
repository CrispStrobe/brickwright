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
const course = tiles.createTilemap(hex`0c000600000000000000000000000000000100000001000000000000000000000000000000000000000000000000000100000000000000000000000000000000000000000000000000000000`, img`
    ............
    ............
    ............
    ............
    ............
    ............
`, [empty, coin], TileScale.Eight)
tiles.setCurrentTilemap(course)

let hero = sprites.create(img`
    9999
    9999
    9999
    9999
`, SpriteKind.Player)
hero.setPosition(22, 24)
let first = sprites.create(img`
    22
    22
`, SpriteKind.Enemy)
first.setPosition(68, 32)
let second = sprites.create(img`
    22
    22
`, SpriteKind.Enemy)
second.setPosition(76, 32)
let odd = sprites.create(img`
    777
    777
    777
`, SpriteKind.Food)
odd.setPosition(11, 50)

let phase = 0
game.onUpdate(function () {
    if (phase === 0 && game.runtime() >= 20) {
        hero.left = 24
        hero.bottom = 30
        hero.right += 2
        hero.top -= 2
        hero.z = 4
        hero.lifespan = 200
        const hue = randint(9, 4)
        const unchanged = Math.randomRange(1, 1)
        if (scene.screenWidth() === 160 && scene.screenHeight() === 120 &&
                hero.left === 26 && hero.right === 30 && hero.top === 24 && hero.bottom === 28 &&
                hero.z === 4 && hero.lifespan === 200 && Math.floor(odd.left) === 9 && Math.ceil(odd.right) === 13 &&
                sprites.allOfKind(SpriteKind.Enemy).length === 2 && unchanged === 1) {
            scene.setBackgroundColor(hue)
        }
        phase = 1
    }
    if (phase === 1 && game.runtime() >= 40 && tiles.getTilesByType(coin).length === 3 && scene.backgroundColor() === 7) {
        const chosen = tiles.getRandomTileByType(coin)
        tiles.placeOnTile(hero, chosen)
        tiles.setTileAt(chosen, empty)
        if (tiles.getTilesByType(coin).length === 2) {
            scene.setBackgroundColor(8)
        }
        phase = 2
    }
    if (phase === 2 && game.runtime() >= 60) {
        sprites.destroyAllSpritesOfKind(SpriteKind.Enemy)
        if (sprites.allOfKind(SpriteKind.Enemy).length === 0 && sprites.allOfKind(SpriteKind.Player).length === 1) {
            scene.setBackgroundColor(4)
        }
        phase = 3
    }
    if (phase === 3 && game.runtime() >= 100 && hero.lifespan > 100 && hero.lifespan < 130) {
        scene.setBackgroundColor(6)
        phase = 4
    }
})
