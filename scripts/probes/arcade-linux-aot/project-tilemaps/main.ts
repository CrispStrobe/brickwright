// SPDX-License-Identifier: BSD-3-Clause
scene.setBackgroundColor(15)

const workshop = tilemap`Workshop`
const annex = tilemap`levelB`
tiles.setCurrentTilemap(workshop)

let walker = sprites.create(img`99
    99`, SpriteKind.Player)
walker.setPosition(44, 24)
let marker = sprites.create(img`44
    44`, SpriteKind.Food)
marker.setPosition(8, 8)
marker.setFlag(SpriteFlag.RelativeToCamera, true)

scene.onHitWall(SpriteKind.Player, (target: Sprite, location: tiles.Location) => {
    if (location.column === 3 && location.row === 1) {
        marker.setImage(img`22
            22`)
    }
})

controller.right.onEvent(ControllerButtonEvent.Pressed, function () {
    walker.x += 3
})

controller.A.onEvent(ControllerButtonEvent.Pressed, function () {
    const gate = tiles.getTileLocation(3, 1)
    tiles.setWallAt(gate, false)
    tiles.setTileAt(gate, assets.tile`Open gate`)
    walker.x += 3
})

controller.B.onEvent(ControllerButtonEvent.Pressed, function () {
    tiles.setCurrentTilemap(annex)
})

controller.up.onEvent(ControllerButtonEvent.Pressed, function () {
    tiles.setCurrentTilemap(workshop)
})

controller.down.onEvent(ControllerButtonEvent.Pressed, function () {
    tiles.setTilemap(tilemap`Workshop`)
    walker.setPosition(44, 24)
})
