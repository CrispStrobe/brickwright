// SPDX-License-Identifier: BSD-3-Clause
scene.setBackgroundColor(15)
tiles.setCurrentTilemap(tilemap`Workshop`)
scene.centerCameraAt(cameraCenter, 65)

let walker = sprites.create(assets.image`Scout ship`, SpriteKind.Player)
walker.setPosition(20, 24)
let tile = sprites.create(ground, SpriteKind.Food)
tile.setPosition(78, 40)
let catalog = sprites.create(sprites.castle.tileGrass1, SpriteKind.Food)
catalog.setPosition(100, 40)
let indicator = sprites.create(img`44
    44`, SpriteKind.Food)
indicator.setPosition(8, 8)
indicator.setFlag(SpriteFlag.RelativeToCamera, true)
let flash = sprites.create(img`99
    99`, SpriteKind.Projectile)
flash.setPosition(30, 50)
flash.lifespan = 45

let phase = 0
game.onUpdate(function () {
    if (phase === 0 && game.runtime() >= 20 && scene.cameraProperty(CameraProperty.X) === 95 &&
            scene.cameraProperty(CameraProperty.Top) === 5) {
        moveNextToGate()
        phase = 1
    }
    if (phase === 1 && game.runtime() >= 40) {
        tiles.placeOnRandomTile(walker, ground)
        phase = 2
    }
    if (phase === 2 && game.runtime() >= 60) {
        indicator.lifespan = 40
        phase = 3
    }
})
