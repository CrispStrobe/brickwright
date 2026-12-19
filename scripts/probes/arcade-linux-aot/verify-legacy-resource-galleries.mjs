// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {resolveProjectInputs} from '../../lib/pxt-node.mjs';
import {createGameplayReplay} from './gameplay-replay.mjs';
import {arcadeProjectAssetLookup, readArcadeProbeProject} from './project.mjs';
import {encodeTileImage} from '../../../overlay/scratch-gui/src/lib/bw-makecode/tile-assets.js';

const {output, replay} = await createGameplayReplay('verify-legacy-resource-galleries.mjs');
const metadata = {namespace: 'art.pack', mimeType: 'image/x-mkcd-f4', dataEncoding: 'base64'};
const hero = encodeTileImage({width: 3, height: 2, pixels: [2, 0, 3, 5, 6, 9]});
const tile = encodeTileImage({width: 8, height: 8, pixels: Array.from({length: 64}, (_, i) => 1 + i % 14)});
const source = `
let runner = sprites.create(art.pack.hero, SpriteKind.Player)
tiles.placeOnTile(runner, tiles.getTileLocation(0, 0))
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    tiles.placeOnTile(runner, tiles.getTileLocation(1, 0))
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    runner.setPosition(27, 21)
})
`;
const config = {
    name: 'legacy-resource-gallery', files: ['main.ts', 'images.pack.jres', 'tiles.pack.jres', 'art.ts', 'setup.ts', 'images.g.jres', 'tsconfig.json'],
    dependencies: {device: '*'}
};
const files = {
    'pxt.json': JSON.stringify(config),
    'main.ts': source,
    'tsconfig.json': JSON.stringify({compilerOptions: {target: 'ES5'}, exclude: ['art.ts', 'setup.ts']}),
    'images.pack.jres': JSON.stringify({'*': metadata, hero}),
    'images.g.jres': JSON.stringify({'*': {...metadata, namespace: 'myImages'}, bonus: hero}),
    'tiles.pack.jres': JSON.stringify({'*': metadata, tile: {data: tile, tilemapTile: true}}),
    'art.ts': `
namespace art.pack {
    //% fixedInstance jres blockIdentity=images._image
    export const hero = image.ofBuffer(hex\`\`);
    //% fixedInstance jres blockIdentity=images._tile
    export const tile = image.ofBuffer(hex\`\`);
}
`,
    'setup.ts': `
const blank = img\`
    ........
    ........
    ........
    ........
    ........
    ........
    ........
    ........
\`
const path = tiles.createTilemap(hex\`020001000001\`, img\`..\`, [blank, art.pack.tile], TileScale.Eight)
tiles.setTilemap(path)
`
};
const {generatedRootFiles} = await resolveProjectInputs('arcade', files);
files['images.g.ts'] = generatedRootFiles['images.g.ts'];
files['pxt.json'] = JSON.stringify({...config, files: [...config.files, 'images.g.ts']});
const project = await readArcadeProbeProject('pxt.json', key => files[key]);
const lookup = arcadeProjectAssetLookup(project);
assert.equal(lookup.lookup('image', 'hero'), null);
assert.equal(lookup.lookup('tile', 'tile'), null);
assert.equal(lookup.lookup('image', 'bonus').width, 3);
const receipt = await replay('legacy-resource-image-and-tile', source, 12,
    {3: '+a', 4: '-a', 8: '+b', 9: '-b'}, null, project, files);
await assert.rejects(() => readArcadeProbeProject('pxt.json', key => key === 'images.pack.jres' ?
    JSON.stringify({'*': metadata}) : files[key]), /missing or ambiguous actual package resource: art.pack.hero/);
await assert.rejects(() => readArcadeProbeProject('pxt.json', key => key === 'images.g.ts' ?
    files[key] + '\nscene.setBackgroundColor(14)\n' : files[key]), /Generated companion differs from pinned MakeCode output/);
const memberCalls = await replay('sprite-parameter-shadows-namespace', `
namespace relay {
    export function destroy(relay: Sprite) {
        relay.destroy()
    }
}
const actor = sprites.create(img\`7 7\`, SpriteKind.Player)
actor.setPosition(20, 40)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    relay.destroy(actor)
})
`, 8, {3: '+a', 4: '-a'});
await writeFile(join(output, 'receipt.json'), JSON.stringify({receipt, memberCalls}, null, 2) + '\n');
