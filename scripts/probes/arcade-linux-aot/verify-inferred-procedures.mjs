// SPDX-License-Identifier: BSD-3-Clause
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';
import {readArcadeProbeProject} from './project.mjs';

const {output, replay} = await createGameplayReplay('verify-inferred-procedures.mjs');

const name = 'inferred-kind-factory-and-call-order';
const source = `
scene.setBackgroundColor(ItemKind.First)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    scene.setBackgroundColor(ItemKind.nextColor())
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    if (ItemKind.ready()) scene.setBackgroundColor(ItemKind.create())
})
`;
const helper = `
namespace ItemKind {
    let nextKind: number
    export function create() {
        if (nextKind === undefined) nextKind = 1
        return nextKind++
    }
    export const First = create()
    function combine(first: number, second: number) {
        const color = first * 2 + second
        return color % 15
    }
    export function nextColor() {
        return combine(nextKind, create())
    }
    export function ready() {
        return nextKind !== undefined
    }
}
`;
const original = {
    'pxt.json': JSON.stringify({name, files: ['main.ts', 'inventory.ts'], dependencies: {device: '*'}}),
    'main.ts': source,
    'inventory.ts': helper
};
const project = await readArcadeProbeProject('pxt.json', key => original[key]);
const factory = await replay(name, source, 24, {4: '+a', 5: '-a', 8: '+b', 9: '-b', 12: '+a', 13: '-a',
    16: '+b', 17: '-b'}, null, project, original);

await writeFile(join(output, 'receipt.json'), JSON.stringify({factory}, null, 2) + '\n');
