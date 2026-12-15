// SPDX-License-Identifier: BSD-3-Clause
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-tile-iteration.mjs');
const map = `
    const empty = img\`....\n....\n....\n....\`
    const stone = img\`9999\n9999\n9999\n9999\`
    const mark = img\`5555\n5555\n5555\n5555\`
    const room = tiles.createTilemap(hex\`0400040001010000000100010000000001000000\`,
        img\`....\n....\n....\n....\`, [empty, stone, mark], TileScale.Four)
`;
const bigImage = (width, height, ink) => Array.from({length: height}, (_, y) =>
    y === 0 || y === height - 1 ? ink.repeat(width) : ink + '.'.repeat(width - 2) + ink).join('\n');
const proofs = [
    await replay('snapshot-and-lexical-sprites', map + `
        scene.setBackgroundColor(8)
        for (const cell of tiles.getTilesByType(stone)) {
            scene.setBackgroundColor(2)
        }
        tiles.setCurrentTilemap(room)
        for (const cell of tiles.getTilesByType(stone)) {
            if (cell.column === 3) break
            if (cell.row === 3) continue
            const piece = sprites.create(img\`33\`, SpriteKind.Food)
            tiles.placeOnTile(piece, cell)
            tiles.setTileAt(cell, mark)
            tiles.setTileAt(tiles.getTileLocation(2, 0), stone)
        }
        controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
            for (let cell of tiles.getTilesByType(mark)) {
                if (cell.column === 1 && cell.row === 0) continue
                tiles.setTileAt(cell, empty)
                pause(60)
                tiles.setTileAt(cell, stone)
            }
        })
    `, 24, {2: '+a', 3: '-a'}, [0, 1, 2, 3, 6, 8, 11, 14, 18, 22]),
    await replay('large-frames-and-tile-directions', map + `
        enum DirectionColor { Outside = -2, Empty, Stone = 6, Mark }
        let color: DirectionColor = DirectionColor.Empty
        scene.setBackgroundColor(8)
        tiles.setCurrentTilemap(room)
        const actor = sprites.create(img\`4\`, SpriteKind.Player)
        actor.setPosition(6.5, 2.5)
        const backdrop = sprites.create(img\`${bigImage(91, 71, '3')}\`, SpriteKind.Food)
        backdrop.setPosition(106, 62)
        controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
            if (actor.tileKindAt(TileDirection.Left, stone) &&
                actor.tileKindAt(TileDirection.Right, empty) &&
                actor.tileKindAt(TileDirection.Top, empty) &&
                actor.tileKindAt(TileDirection.Bottom, stone) &&
                actor.tileKindAt(TileDirection.Center, stone)) {
                color = DirectionColor.Mark
                scene.setBackgroundColor(color)
                backdrop.setImage(img\`${bigImage(140, 103, '2')}\`)
                backdrop.x += Math.floor(actor.x % 2)
            }
        })
    `, 9, {2: '+a', 3: '-a'}),
    await replay('any-button-edges', `
        let pushes = 0
        let releases = 0
        scene.setBackgroundColor(2)
        const actor = sprites.create(img\`44\`, SpriteKind.Player)
        controller.anyButton.onEvent(ControllerButtonEvent.Pressed, () => {
            pushes += 1
            actor.x = 40 + pushes * 5
        })
        controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
            pushes *= 2
            actor.x = 40 + pushes * 5
        })
        controller.anyButton.onEvent(ControllerButtonEvent.Released, () => {
            releases += 1
            actor.y = 40 + releases * 5
            if (controller.anyButton.isPressed()) scene.setBackgroundColor(6)
            else scene.setBackgroundColor(8)
        })
    `, 11, {2: '+a', 3: '+left', 5: '-a', 8: '-left'})
];
await writeFile(join(output, 'receipt.json'), JSON.stringify({proofs}, null, 2) + '\n');
console.log(`${proofs.length} fixtures and ${proofs.reduce((sum, proof) => sum + proof.frames.length, 0)} RGB frames matched`);
