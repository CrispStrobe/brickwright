// SPDX-License-Identifier: BSD-3-Clause
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';
import {readArcadeProbeProject} from './project.mjs';

const {output, replay} = await createGameplayReplay('verify-namespace-procedures.mjs');

async function verify (name, source, helper, frames, edges, samples = null) {
    const original = {
        'pxt.json': JSON.stringify({name, files: ['main.ts', 'helpers.ts'], dependencies: {device: '*'}}),
        'main.ts': source,
        'helpers.ts': helper
    };
    const files = await readArcadeProbeProject('pxt.json', key => original[key]);
    return replay(name, source, frames, edges, samples, files, original);
}

const setup = `
scene.setBackgroundColor(8)
const actor = sprites.create(img\`55\`, SpriteKind.Player)
actor.setPosition(30, 30)
const other = sprites.create(img\`77\`, SpriteKind.Player)
other.setPosition(90, 60)
`;

const lexical = await verify('namespaced-sprite-procedure-and-private-helper', setup + `
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    Motion.advance(actor, Motion.Axis.Horizontal)
    Motion.rebindLocally(actor, other)
})
`, `
namespace Motion {
    export enum Axis {
        Horizontal,
        Vertical
    }
    export const marked = img\`9\`
    function apply(sprite: Sprite, axis: Axis) {
        if (axis === Axis.Horizontal) sprite.x += 8
        else sprite.y += 8
        sprite.setImage(marked)
    }
    export function advance(sprite: Sprite, axis: Axis) {
        apply(sprite, axis)
    }
    export function rebindLocally(sprite: Sprite, replacement: Sprite) {
        sprite = replacement
        const local = sprite
        apply(local, Axis.Vertical)
    }
}
`, 15, {4: '+a', 5: '-a', 9: '+a', 10: '-a'});

// The input harness delivers native and reference events on either side of
// the same 20 ms frame boundary. Sample around each pause completion.
const suspended = await verify('namespace-sprite-parameter-survives-suspension-and-global-rebind', `
scene.setBackgroundColor(8)
let selected: Sprite = null
selected = sprites.create(img\`5\`, SpriteKind.Player)
selected.setPosition(30, 35)
const other = sprites.create(img\`7\`, SpriteKind.Player)
other.setPosition(90, 70)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    Motion.later(selected)
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    selected = other
})
`, `
namespace Motion {
    export function later(sprite: Sprite) {
        if (sprite === null) return
        pause(140)
        move(sprite)
    }
    function move(sprite: Sprite) {
        sprite.x += 12
    }
}
`, 22, {3: '+a', 4: '-a', 6: '+b', 7: '-b', 13: '+a', 14: '-a'},
    [0, 1, 3, 5, 6, 8, 10, 11, 13, 16, 18, 20, 21]);

await writeFile(join(output, 'receipt.json'), JSON.stringify({lexical, suspended}, null, 2) + '\n');
