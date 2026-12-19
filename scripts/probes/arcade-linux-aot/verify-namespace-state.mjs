// SPDX-License-Identifier: BSD-3-Clause
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';
import {readArcadeProbeProject} from './project.mjs';

const {output, replay} = await createGameplayReplay('verify-namespace-state.mjs');

async function verify (name, source, helpers, frames, edges) {
    const original = {
        'pxt.json': JSON.stringify({name, files: ['main.ts', ...Object.keys(helpers)], dependencies: {device: '*'}}),
        'main.ts': source,
        ...helpers
    };
    const project = await readArcadeProbeProject('pxt.json', key => original[key]);
    return replay(name, source, frames, edges, null, project, original);
}

const lazy = await verify('namespace-counter-initializes-lazily', `
if (!Inventory.ready()) scene.setBackgroundColor(8)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    scene.setBackgroundColor(Inventory.allocate())
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    if (Inventory.ready()) scene.setBackgroundColor(9)
})
`, {'inventory.ts': `
namespace Inventory {
    let nextKind: number
    export function ready(): boolean {
        return nextKind !== undefined
    }
    export function allocate(): number {
        if (nextKind === undefined) nextKind = 1
        return nextKind++
    }
}
`}, 24, {4: '+a', 5: '-a', 8: '+b', 9: '-b', 12: '+a', 13: '-a', 18: '+a', 19: '-a'});

const split = await verify('namespace-state-follows-declaration-order-and-private-scope', `
scene.setBackgroundColor(Counters.initial)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    Counters.advance()
    scene.setBackgroundColor(Counters.total)
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    Counters.total++
    scene.setBackgroundColor(Counters.original())
})
`, {
    'first.ts': `
namespace Counters {
    let privateCount = 1
    export let total = 2
    export function original(): number {
        return privateCount + total
    }
}
`,
    'second.ts': `
namespace Counters {
    let privateCount = 4
    export const initial = total + 3
    export function advance() {
        total += ++privateCount
    }
}
`
}, 20, {4: '+a', 5: '-a', 9: '+b', 10: '-b', 14: '+a', 15: '-a'});

const updates = await verify('namespace-undefined-boolean-and-expression-updates', `
scene.setBackgroundColor(8)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    if ((Signals.ready) === undefined) {
        Signals.ready = false
        scene.setBackgroundColor(Signals.update())
    } else if (Signals.ready === false) {
        scene.setBackgroundColor(14)
    }
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    Signals.ready = undefined
    scene.setBackgroundColor(9)
})
`, {'signals.ts': `
namespace Signals {
    export let ready: boolean
    let count = 2
    export function update(): number {
        return count++ + ++count
    }
}
`}, 25, {4: '+a', 5: '-a', 9: '+a', 10: '-a', 14: '+b', 15: '-b', 20: '+a', 21: '-a'});

await writeFile(join(output, 'receipt.json'), JSON.stringify({lazy, split, updates}, null, 2) + '\n');
