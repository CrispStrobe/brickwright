// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';
import {lowerArcadeProbe} from './lower.mjs';

const {output, replay} = await createGameplayReplay('verify-packed-images-and-scope.mjs');
const images = await replay('packed-image-columns', `
namespace Art {
    export const legacy = image.ofBuffer(hex\`e402030071afeeee6063eeee\`)
    export const mono = image.ofBuffer(hex\`e102090081a00281\`)
}
function newArt() {
    return image.ofBuffer(hex\`87 04 02 00 03 00 00 00 . ed e0 ffff 2a 56 ffff\`)
}
scene.setBackgroundColor(8)
let actor = sprites.create(Art.legacy)
actor.setPosition(36, 36)
let marker = sprites.create(Art.mono)
marker.setPosition(50, 50)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    actor.setImage(newArt())
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    const separate = Art.legacy.clone()
    separate.setPixel(1, 0, 10)
    actor.setImage(separate)
})
`, 17, {4: '+a', 5: '-a', 10: '+b', 11: '-b'});

const scope = await replay('parameter-shadows-global', `
let speed = 3
function faster(speed: number, boost: boolean): number {
    if (boost) {
        speed += 4
        if (speed === 7) speed += 1
    }
    return speed
}
scene.setBackgroundColor(speed)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    const first = faster(speed, true)
    const second = faster(speed, false)
    scene.setBackgroundColor(first + second + speed - 4)
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    speed += 1
    scene.setBackgroundColor(speed)
})
`, 17, {4: '+a', 5: '-a', 10: '+b', 11: '-b', 14: '+a', 15: '-a'});

const privateSource = `
namespace Art {
    export interface Pixel { x: number; y: number }
    const seed = image.ofBuffer(hex\`e402030071afeeee6063eeee\`)
    export function pixel(): number {
        return seed.getPixel(1, 0)
    }
    export function repaint() {
        seed.setPixel(1, 0, 9)
    }
}
namespace Other {
    const seed: Image = image.ofBuffer(hex\`e402030071afeeee6063eeee\`)
    export function pixel(): number {
        return seed.getPixel(1, 0)
    }
}
scene.setBackgroundColor(8)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    Art.repaint()
    scene.setBackgroundColor(Art.pixel())
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    scene.setBackgroundColor(Other.pixel())
})
`;
const privateImages = await replay('private-packed-image-bindings', privateSource, 12,
    {2: '+a', 3: '-a', 7: '+b', 8: '-b'});
assert.throws(() => lowerArcadeProbe(privateSource + '\nscene.setBackgroundColor(Art.seed.getPixel(0, 0))'),
    /Expected a supported integer or Boolean expression/);

await writeFile(join(output, 'receipt.json'), JSON.stringify({images, scope, privateImages}, null, 2) + '\n');
