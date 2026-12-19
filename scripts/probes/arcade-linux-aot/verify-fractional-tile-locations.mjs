// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-fractional-tile-locations.mjs');
const source = `
    const empty = img\`....\n....\n....\n....\`
    const marked = img\`5555\n5555\n5555\n5555\`
    const room = tiles.createTilemap(hex\`03000200000100000000\`,
        img\`...\n.2.\`, [empty, marked], TileScale.Four)
    tiles.setCurrentTilemap(room)
    scene.setBackgroundColor(8)
    const actor = sprites.create(img\`77\`, SpriteKind.Player)
    actor.setFlag(SpriteFlag.GhostThroughWalls, true)
    actor.setPosition(36, 20)
    let operand = 0
    function next(): number {
        operand += 1
        return operand
    }
    function check(cell: tiles.Location): boolean {
        const col = cell.column
        return col === 1.75 && cell.row === 0.875
    }
    controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
        const location = tiles.getTileLocation(next() + 0.75, next() / 2 - 0.125)
        const alias = location
        if (check(alias) && operand === 2 && location.x === 6 && location.y === 2 &&
            tiles.tileAtLocationEquals(location, marked) && !tiles.tileAtLocationIsWall(location)) {
            const neighbor = alias.getNeighboringLocation(CollisionDirection.Bottom)
            if (neighbor.row === 1.875 && tiles.tileAtLocationIsWall(neighbor)) {
                tiles.placeOnTile(actor, neighbor)
                scene.setBackgroundColor(7)
            }
        }
    })
    controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
        const negative = tiles.getTileLocation(-0.75, 0)
        const edge = tiles.getTileLocation(3.125, 1)
        if (negative.column === -0.75 && negative.x === 2 && tiles.tileAtLocationIsWall(negative) &&
            tiles.tileAtLocationEquals(negative, empty) && tiles.tileAtLocationIsWall(edge) &&
            tiles.tileAtLocationEquals(edge, empty)) {
            tiles.setTileAt(negative, marked)
            tiles.setWallAt(negative, true)
            if (tiles.tileAtLocationEquals(tiles.getTileLocation(0, 0), marked) &&
                tiles.tileAtLocationIsWall(tiles.getTileLocation(0, 0))) {
                tiles.placeOnTile(actor, negative)
                scene.setBackgroundColor(6)
            }
        }
    })
`;
const locations = await replay('fractional-tile-readback-and-consumers', source, 12,
    {2: '+a', 3: '-a', 7: '+b', 8: '-b'});
// The startup, positive readback, and negative write branches each display a distinct frame.
assert.equal(new Set(locations.frames.map(frame => frame.sha256)).size, 3);
await writeFile(join(output, 'receipt.json'), JSON.stringify({locations}, null, 2) + '\n');
