// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {buildArcadeProbe, compileArcadeProbeHost} from './build.mjs';
import {createGameplayReplay} from './gameplay-replay.mjs';
import {lowerArcadeProbe} from './lower.mjs';

const {output, replay} = await createGameplayReplay('verify-tilemap-data-properties.mjs');
const source = `
namespace ReadMap {
    export enum Measure { Columns, Rows, PixelWidth, PixelHeight, TileWidth }
    export function preserve(data: tiles.TileMapData): tiles.TileMapData { return data }
    export function property(data: tiles.TileMapData, prop: Measure): number {
        switch (prop) {
            case Measure.Columns: return data.width;
            case Measure.Rows: return data.height;
            case Measure.PixelWidth: return data.width << data.scale;
            case Measure.PixelHeight: return data.height << data.scale;
            case Measure.TileWidth: return 1 << data.scale;
        }
    }
}
const empty = img\`.\`
const measured = tiles.createTilemap(hex\`03000200000000000000\`, img\`
    ...
    ...
\`, [empty], TileScale.Eight)
const active = tiles.createTilemap(hex\`0100010000\`, img\`.\`, [empty], TileScale.Sixteen)
tiles.setCurrentTilemap(active)
let marker = sprites.create(img\`77\`, SpriteKind.Player)
marker.setPosition(20, 20)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    const persisted = ReadMap.preserve(measured)
    marker.x += ReadMap.property(persisted, ReadMap.Measure.PixelWidth)
    marker.y += ReadMap.property(persisted, ReadMap.Measure.PixelHeight)
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    marker.x += ReadMap.property(measured, ReadMap.Measure.Columns)
    marker.y += ReadMap.property(measured, ReadMap.Measure.Rows)
    scene.setBackgroundColor(ReadMap.property(measured, ReadMap.Measure.TileWidth))
})
`;
const properties = await replay('inactive-tilemap-data-properties', source, 12,
    {2: '+a', 3: '-a', 7: '+b', 8: '-b'});

assert.throws(() => lowerArcadeProbe(source.replace('case Measure.Rows: return data.height;', '')),
    /Return a result on every Arcade procedure path/);
const invalidSource = source + '\nscene.setBackgroundColor(ReadMap.property(measured, 27))\n';
const host = compileArcadeProbeHost(join(output, 'guard-host.o'));
const guard = await buildArcadeProbe(invalidSource, join(output, 'invalid-enum'), 'invalid-enum.ts', null, host);
const failed = spawnSync(guard.elfPath, ['--probe', guard.work], {
    env: {...process.env, SDL_VIDEODRIVER: 'dummy', SDL_AUDIODRIVER: 'dummy'}, encoding: 'utf8', timeout: 5000
});
assert.equal(failed.status, 1, failed.stderr);
assert.match(failed.stderr, /invalid-enum\.ts:\d+: Arcade enum result switch received an out-of-range value/);
await writeFile(join(output, 'receipt.json'), JSON.stringify({properties, invalidEnumDiagnostic: failed.stderr.trim()}, null, 2) + '\n');
