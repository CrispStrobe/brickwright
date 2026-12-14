// SPDX-License-Identifier: BSD-3-Clause
const cameraCenter = 95
const ground = myTiles.opened

function moveNextToGate() {
    const current = walker.tilemapLocation()
    const next = current.getNeighboringLocation(CollisionDirection.Right)
    if (current.column === 1 && current.row === 1 && next.x === 40 && next.y === 24) {
        walker.setPosition(next.x, next.y)
        indicator.setImage(img`77
            77`)
    }
}
