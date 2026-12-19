// SPDX-License-Identifier: BSD-3-Clause
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {resolveProjectInputs} from '../../lib/pxt-node.mjs';
import {createGameplayReplay} from './gameplay-replay.mjs';
import {readArcadeProbeProject} from './project.mjs';

const {output, replay} = await createGameplayReplay('verify-legacy-tilemap-companions.mjs');
const gallery = await readFile(new URL('./project-tilemaps/tilemap.g.jres', import.meta.url), 'utf8');
const source = `
scene.setBackgroundColor(8)
tiles.setTilemap(tilemap\`Workshop\`)
let hero = sprites.create(img\`9\`, SpriteKind.Player)
tiles.placeOnTile(hero, tiles.getTileLocation(2, 1))
scene.onOverlapTile(SpriteKind.Player, myTiles.opened, (player, location) => {
    game.over(false, effects.slash)
})
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    tiles.setTileAt(tiles.getTileLocation(4, 1), myTiles.opened)
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    tiles.placeOnTile(hero, tiles.getTileLocation(4, 1))
})
`;
const config = {name: 'legacy-tilemap-companion', files: ['main.ts', 'tilemap.g.jres'], dependencies: {device: '*'}};
const files = {'main.ts': source, 'tilemap.g.jres': gallery, 'pxt.json': JSON.stringify(config)};
const {generatedRootFiles} = await resolveProjectInputs('arcade', files);
const saved = generatedRootFiles['tilemap.g.ts']
    .replace('helpers._registerFactory("tilemap", ', 'helpers.registerTilemapFactory(')
    .replace(/(, TileScale\.Sixteen\));/g, '$1')
    .replace(/\n    helpers\._registerFactory\("tile", function\(name: string\) \{[\s\S]*?\n    \}\)\n/, '');
const legacy = {...files, 'tilemap.g.ts': saved,
    'pxt.json': JSON.stringify({...config, files: [...config.files, 'tilemap.g.ts']})};
const project = await readArcadeProbeProject('pxt.json', key => legacy[key]);
const receipt = await replay('legacy-companion-tile-slash', source, 112,
    {3: '+a', 4: '-a', 9: '+b', 10: '-b'}, [0, 3, 5, 8, 12, 16, 22, 30, 43, 62, 82, 110], project, legacy);
await writeFile(join(output, 'receipt.json'), JSON.stringify(receipt, null, 2) + '\n');
