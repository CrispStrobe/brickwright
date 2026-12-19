// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {buildArcadeProbe} from './build.mjs';
import {createGameplayReplay} from './gameplay-replay.mjs';
import {readArcadeProbeProject} from './project.mjs';

const {output, replay, host} = await createGameplayReplay('verify-nullable-images.mjs');
const name = 'nullable-images-guards-and-reassignment';
const source = `
let foreground: Image = null
let uninitialized: Image
let fallbacks = 0

function fallback() {
    fallbacks++
    return img\`8 9 2
               3 4 5\`
}

if (!foreground && foreground === null && foreground !== undefined &&
    uninitialized === undefined && uninitialized !== null &&
    foreground == undefined && uninitialized == null) {
    scene.setBackgroundColor(2)
}
scene.setBackgroundImage(img\`7 7 7 7
                            7 7 7 7\`)

controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    foreground = Layers.select(false, null) || fallback()
    Layers.set(foreground)
    if (foreground && foreground.width > 1) {
        scene.setBackgroundImage(Layers.layer)
        scene.setBackgroundColor(3 + fallbacks)
    }
})

controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    const retained = Layers.layer
    Layers.set(null)
    scene.setBackgroundImage(Layers.layer)
    if (retained) scene.setBackgroundColor(retained.getPixel(0, 0))
})

controller.left.onEvent(ControllerButtonEvent.Pressed, () => {
    const kept = foreground
    foreground = undefined
    if (!foreground && foreground === undefined && Layers.layer === null) {
        const restored = kept || fallback()
        scene.setBackgroundImage(restored)
        scene.setBackgroundColor(9 + fallbacks)
    }
})

controller.right.onEvent(ControllerButtonEvent.Pressed, () => {
    scene.setBackgroundImage(foreground)
    scene.setBackgroundColor(5)
})
`;
const helpers = `
namespace Layers {
    export let layer: Image = null
    export function set(art: Image) { layer = art }
    export function select(keep: boolean, art: Image) {
        return keep ? art : undefined
    }
}
`;
const files = {
    'pxt.json': JSON.stringify({name, files: ['main.ts', 'layers.ts'], dependencies: {device: '*'}}),
    'main.ts': source,
    'layers.ts': helpers
};
const project = await readArcadeProbeProject('pxt.json', key => files[key]);
const nullable = await replay(name, source, 26, {4: '+a', 5: '-a', 9: '+b', 10: '-b', 14: '+left', 15: '-left',
    19: '+right', 20: '-right'}, null, project, files);

const empty = await buildArcadeProbe('let missing: Image\nscene.setBackgroundColor(missing.width)',
    join(output, 'empty-read'), 'empty-image.ts', null, host);
const failed = spawnSync(empty.elfPath, ['--probe', empty.work], {
    encoding: 'utf8', env: {...process.env, SDL_VIDEODRIVER: 'dummy', SDL_AUDIODRIVER: 'dummy'}, timeout: 5000
});
assert.equal(failed.status, 1, failed.stderr);
assert.match(failed.stderr, /empty-image\.ts:2: Read an empty Arcade image/);

await writeFile(join(output, 'receipt.json'), JSON.stringify({nullable, emptyRead: failed.stderr.trim()}, null, 2) + '\n');
