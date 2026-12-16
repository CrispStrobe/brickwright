// SPDX-License-Identifier: BSD-3-Clause
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';
import {ARCADE_TILEMAPS_SPEC, readArcadeProbeProject} from './project.mjs';

const {output, replay} = await createGameplayReplay('verify-tilemaps-extension.mjs');
const source = `
scene.setBackgroundColor(8)
const original = tiles.createTilemap(hex\`06000400000000000000000100000000000000000000000000000000\`, img\`
    . . . . . .
    . . . . . .
    . . . . . .
    . . . . . .
\`, [img\`
    . . . .
    . . . .
    . . . .
    . . . .
\`, img\`
    9 9 9 9
    9 9 9 9
    9 9 9 9
    9 9 9 9
\`], TileScale.Four)
const first: tiles.WorldMap = tiles.createMap(original)
const second = tiles.createSmallMap(tiles.createTilemap(hex\`020001000000\`, img\`. .\`, [img\`
    . . . . . . . .
    . . . . . . . .
    . . . . . . . .
    . . . . . . . .
    . . . . . . . .
    . . . . . . . .
    . . . . . . . .
    . . . . . . . .
\`], TileScale.Eight))
let car = sprites.create(img\`2\`, SpriteKind.Player)
tiles.loadMap(first)
tiles.placeOnTile(car, tiles.getTileLocation(1, 1))
let cover = sprites.create(img\`5\`, SpriteKind._TileSprite)
cover.setPosition(20, 12)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    tiles.setTileAt(tiles.getTileLocation(2, 1), img\`
        3 3 3 3
        3 3 3 3
        3 3 3 3
        3 3 3 3
    \`)
    car.vx = 40
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    car.vx = 0
    tiles.loadMap(second)
    car.setPosition(tiles.tilemapColumns() * tiles.tileWidth() - 4, tiles.tilemapRows() * tiles.tileWidth() - 4)
})
controller.up.onEvent(ControllerButtonEvent.Pressed, () => {
    tiles.loadMap(first)
    tiles.placeOnTile(car, tiles.getTileLocation(2, 1))
})
`;
const files = {'main.ts': source, 'pxt.json': JSON.stringify({name: 'linux-tilemaps-extension',
    files: ['main.ts'], dependencies: {device: '*', tilemaps: ARCADE_TILEMAPS_SPEC}})};
const inputs = {3: '+a', 5: '-a', 13: '+b', 15: '-b', 20: '+up', 22: '-up'};
const sampleFrames = [0, 3, 10, 14, 21, 24];
const worldmap = await replay('worldmap-switch', source, 25, inputs, sampleFrames, files);
const listSource = source
    .replace('let car =', `let rooms: tiles.WorldMap[] = []
function setupRooms() { rooms = [first, second] }
setupRooms()
let room = 0
let car =`)
    .replace('tiles.loadMap(first)', 'tiles.loadMap(rooms[room])')
    .replace('tiles.loadMap(second)', 'room += 1\n    tiles.loadMap(rooms[room])')
    .replace('tiles.loadMap(first)', 'room -= 1\n    tiles.loadMap(rooms[room])');
const indexed = await replay('indexed-worldmaps', listSource, 25, inputs, sampleFrames,
    {...files, 'main.ts': listSource});
const archive = process.env.BW_ARCADE_TILEMAPS_ARCHIVE_PROJECT;
let original;
if (archive) {
    const authored = JSON.parse(await readFile(archive, 'utf8'));
    const project = await readArcadeProbeProject('pxt.json', key => {
        if (!Object.hasOwn(authored, key)) throw new Error('Missing archived file ' + key);
        return authored[key];
    });
    original = await replay('archive-worldmap', project['main.ts'], 15,
        {3: '+right', 10: '-right'}, [0, 4, 7, 11, 14], project, authored);
}
await writeFile(join(output, 'receipt.json'), JSON.stringify({worldmap, indexed, original}, null, 2) + '\n');
