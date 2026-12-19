// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {buildArcadeProbe} from './build.mjs';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay, host} = await createGameplayReplay('verify-buffer-lists.mjs');
const source = `
scene.setBackgroundColor(8)
let marker = sprites.create(img\`77\`, SpriteKind.Player)
marker.setPosition(30, 45)
namespace Lighting {
    export let bands: Buffer[]
    export function setup() {
        bands = []
        const first = control.createBuffer(3)
        first[0] = 260
        bands.push(first)
        bands.push(control.createBuffer(2))
    }
    export function length(): number {
        return bands[0].length
    }
}
Lighting.setup()
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    let saved = Lighting.bands
    let alias = saved[0]
    Lighting.setup()
    pause(75)
    saved[0][1] = -250
    saved[0][-1] = 99
    saved[0][3] = 99
    marker.x += alias[0] + alias[1] + alias[2] + alias[-1] + alias[3]
    marker.y += Lighting.length()
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    const slots = [control.createBuffer(2), Lighting.bands[1]]
    const band = slots[0]
    slots[1] = band
    slots[1][1] = 11
    marker.y += band[1] + slots[1].length
})
`;
const buffers = await replay('buffer-list-aliases-across-wait', source, 21,
    {4: '+a', 5: '-a', 14: '+b', 15: '-b'}, [0, 3, 5, 6, 9, 11, 13, 16, 20]);

const guards = [
    {
        name: 'buffer-list-missing-index',
        source: 'let slots: Buffer[] = []; let value = slots[0][0]; scene.setBackgroundColor(value)',
        diagnostic: /buffer-list-missing-index\.ts:1: Arcade list index 0 is out of bounds/
    },
    {
        name: 'buffer-list-invalid-length',
        source: 'let slots: Buffer[] = []; slots.push(control.createBuffer(-1)); scene.setBackgroundColor(2)',
        diagnostic: /buffer-list-invalid-length\.ts:1: Arcade Buffer length must be from 0 to 4096/
    }
];
for (const {name, source: invalid, diagnostic} of guards) {
    const build = await buildArcadeProbe(invalid, join(output, name), name + '.ts', null, host);
    const {status, stderr} = spawnSync(build.elfPath, ['--probe', build.work, 'wait=20'], {
        env: {...process.env, SDL_VIDEODRIVER: 'dummy', SDL_AUDIODRIVER: 'dummy'}, encoding: 'utf8', timeout: 5000
    });
    assert.equal(status, 1, stderr);
    assert.match(stderr, diagnostic);
}
await writeFile(join(output, 'receipt.json'), JSON.stringify({buffers, guards: guards.map(({name}) => name)}, null, 2) + '\n');
