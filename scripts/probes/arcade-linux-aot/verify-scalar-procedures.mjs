// SPDX-License-Identifier: BSD-3-Clause
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';
import {readArcadeProbeProject} from './project.mjs';

const {output, replay} = await createGameplayReplay('verify-scalar-procedures.mjs');

const main = `
scene.setBackgroundColor(8)
const actor = sprites.create(img\`55\`, SpriteKind.Player)
actor.setPosition(30, 30)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    if (Planner.shouldMove(actor, 36)) actor.x += Planner.distance(3)
    else actor.y += Planner.distance(2)
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    Planner.distance(1)
    actor.y += 8
})
`;
const files = {
    'pxt.json': JSON.stringify({name: 'scalar-procedures', files: ['main.ts', 'helpers.ts'], dependencies: {device: '*'}}),
    'main.ts': main,
    'helpers.ts': `
namespace Planner {
    export function shouldMove(sprite: Sprite, maximum: number): boolean {
        return horizontal(sprite) < maximum
    }
    function horizontal(sprite: Sprite): number {
        return Math.floor(sprite.x)
    }
    export function distance(stride: number): number {
        if (stride <= 2) return stride + 2
        else return stride * 3
    }
}
`
};
const project = await readArcadeProbeProject('pxt.json', key => files[key]);
const lexical = await replay('scalar-results-from-a-helper-file', main, 18,
    {4: '+a', 5: '-a', 9: '+a', 10: '-a', 13: '+b', 14: '-b'}, null, project, files);

const order = await replay('scalar-results-preserve-expression-order', `
let total = 0
let first = combine(total, advance(3))
let second = advance(2) + total
let third = combine(total, combine(advance(1), total))
scene.setBackgroundColor(first)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    if (total === 6 || advance(10) > 0) scene.setBackgroundColor(second)
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    if (third === 17 && total === 6) scene.setBackgroundColor(7)
    else scene.setBackgroundColor(2)
})
function advance(amount: number): number {
    total += amount
    return total
}
function combine(left: number, right: number): number {
    return left + right
}
`, 16, {4: '+a', 5: '-a', 10: '+b', 11: '-b'});


const merged = await verifySplitNamespace();

async function verifySplitNamespace () {
    const source = `
scene.setBackgroundColor(Dial.base())
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    scene.setBackgroundColor(Dial.adjusted())
})
`;
    const original = {
        'pxt.json': JSON.stringify({name: 'merged-namespace-results', files: ['main.ts', 'dial-a.ts', 'dial-b.ts'],
            dependencies: {device: '*'}}),
        'main.ts': source,
        'dial-a.ts': `
namespace Dial {
    function bias(): number {
        return 2
    }
    export function base(): number {
        return bias()
    }
}
`,
        'dial-b.ts': `
namespace Dial {
    function bias(): number {
        return 4
    }
    export function adjusted(): number {
        return base() + bias()
    }
}
`
    };
    const mergedProject = await readArcadeProbeProject('pxt.json', key => original[key]);
    return replay('merged-namespace-results-and-file-private-functions', source, 12,
        {4: '+a', 5: '-a'}, null, mergedProject, original);
}

await writeFile(join(output, 'receipt.json'), JSON.stringify({lexical, order, merged}, null, 2) + '\n');
