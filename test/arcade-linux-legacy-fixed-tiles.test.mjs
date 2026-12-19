// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {lowerArcadeProbe} from '../scripts/probes/arcade-linux-aot/lower.mjs';
import {readArcadeProbeProject} from '../scripts/probes/arcade-linux-aot/project.mjs';
import {resolveProjectInputs} from '../scripts/lib/pxt-node.mjs';

test('legacy fixed tile galleries expose members and keep absent tagged lookups unavailable', async () => {
    const galleryFile = new URL('../scripts/probes/arcade-linux-aot/project-tilemaps/tilemap.g.jres', import.meta.url);
    const gallery = JSON.parse(await readFile(galleryFile, 'utf8'));
    const tile = entry => ({data: entry.data, mimeType: entry.mimeType, tilemapTile: true});
    const fixed = {'*': gallery['*'], transparency16: tile(gallery.clear), flag: tile(gallery.opened)};
    const source = 'const room = tiles.createTilemap(hex`0100010001`, img`.`, [myTiles.transparency16, myTiles.flag], TileScale.Sixteen)\ntiles.setCurrentTilemap(room)';
    const config = {name: 'legacy-fixed-tiles', dependencies: {device: '*'}, files: ['main.ts', 'tilemap.g.jres']};
    const input = {'main.ts': source, 'tilemap.g.jres': JSON.stringify(fixed), 'pxt.json': JSON.stringify(config)};
    const {generatedRootFiles} = await resolveProjectInputs('arcade', input);
    const canonical = generatedRootFiles['tilemap.g.ts'];
    const legacy = canonical.replace(/\n    helpers\._registerFactory\("tile", function\(name: string\) \{[\s\S]*?\n    \}\)\n/, '');
    assert.notEqual(legacy, canonical);
    const files = {...input, 'pxt.json': JSON.stringify({...config, files: [...config.files, 'tilemap.g.ts']})};
    const readProject = saved => readArcadeProbeProject('pxt.json', key => key === 'tilemap.g.ts' ? saved : files[key]);
    const project = await readProject(legacy);
    assert.match(lowerArcadeProbe(source, 'main.ts', project), /game_set_tilemap\(/);
    assert.throws(() => lowerArcadeProbe(source.replace('myTiles.flag', 'assets.tile`flag`'), 'main.ts', project),
        /Unknown Arcade project tile/);
    await assert.rejects(readProject(legacy.replace('image.ofBuffer(hex``)', 'image.ofBuffer(hex`00`)')),
        /Generated companion differs from pinned MakeCode output/);
});
