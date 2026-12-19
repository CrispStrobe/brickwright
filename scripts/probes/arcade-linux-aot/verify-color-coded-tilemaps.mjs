// SPDX-License-Identifier: BSD-3-Clause
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-color-coded-tilemaps.mjs');
const filesFor = (name, source) => ({
    'pxt.json': JSON.stringify({name, files: ['main.ts'], dependencies: {device: '*', 'color-coded-tilemap': '*'}}),
    'main.ts': source
});
const source = `
scene.setBackgroundColor(8)
const exact = image.create(8, 8)
exact.fill(5)
const small = image.create(3, 5)
small.fill(6)
scene.setTile(1, exact)
scene.setTile(2, small)
const level = img\`
    1 1 3 3 2 2
    1 0 0 0 0 2
    1 0 4 0 0 2
    1 1 3 3 2 2
\`
scene.setTileMap(level, TileScale.Eight)
const player = sprites.create(img\`9\`, SpriteKind.Player)
scene.placeOnRandomTile(player, 4)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    exact.fill(7)
    small.fill(10)
    level.setPixel(4, 1, 1)
    scene.placeOnRandomTile(player, 12)
    level.setPixel(4, 2, 4)
    for (const tile of scene.getTilesByType(4)) {
        level.setPixel(4, 2, 0)
        scene.place(tile, player)
    }
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    scene.setTileMap(null)
})
controller.left.onEvent(ControllerButtonEvent.Pressed, () => {
    scene.setTileMap(level)
    scene.placeOnRandomTile(player, 4)
})
controller.right.onEvent(ControllerButtonEvent.Pressed, () => {
    scene.setTile(2, small)
    scene.setTileMap(level, TileScale.Eight)
    scene.placeOnRandomTile(player, 4)
})
`;
const legacy = await replay('legacy-maps-live-art-and-cache', source, 15, {
    2: '+a', 3: '-a', 5: '+b', 6: '-b', 8: '+left', 9: '-left', 11: '+right', 12: '-right'
}, null, filesFor('legacy-maps-live-art-and-cache', source));
const wallSource = `
scene.setBackgroundColor(8)
const level = img\`
    2 2 2 2 2 2 2 2
    2 0 0 1 0 0 0 2
    2 0 0 1 0 0 0 2
    2 0 0 1 0 0 0 2
    2 2 2 2 2 2 2 2
\`
scene.setTileMap(level, TileScale.Eight)
const wall = image.create(8, 8)
wall.fill(7)
scene.setTile(1, wall, true)
const player = sprites.create(img\`9\`, SpriteKind.Player)
player.setPosition(19, 20)
player.vx = 50
scene.onHitWall(SpriteKind.Player, (sprite, location) => {
    scene.setBackgroundColor(3)
})
scene.onHitTile(SpriteKind.Player, 1, (sprite) => {
    scene.setBackgroundColor(5)
    sprite.setKind(SpriteKind.Enemy)
})
scene.onHitTile(SpriteKind.Player, 2, (sprite) => {
    scene.setBackgroundColor(6)
})
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    scene.setTile(1, wall)
    player.vx = 50
})
`;
const walls = await replay('legacy-color-shared-wall-flag', wallSource, 18, {9: '+a', 10: '-a'}, null,
    filesFor('legacy-color-shared-wall-flag', wallSource));
await writeFile(join(output, 'receipt.json'), JSON.stringify({legacy, walls}, null, 2) + '\n');
