// SPDX-License-Identifier: BSD-3-Clause
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';
import {readArcadeProbeProject} from './project.mjs';

const {output, replay} = await createGameplayReplay('verify-image-procedures.mjs');

const name = 'image-arguments-results-gallery-and-sprite-rebind';
const source = `
let actor = sprites.create(Art.select(false), SpriteKind.Player)
actor.setPosition(48, 40)
scene.setBackgroundImage(Art.select(true))
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    actor.setImage(replaceActor())
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    const sample = Art.select(false)
    scene.setBackgroundColor(Art.shade(sample))
    scene.setBackgroundImage(sample)
})
controller.left.onEvent(ControllerButtonEvent.Pressed, () => {
    actor.setImage(Art.select(true))
    scene.setBackgroundColor(Art.readOrdered())
})
function replaceActor(): Image {
    actor = sprites.create(Art.select(true), SpriteKind.Player)
    actor.setPosition(104, 60)
    return Art.select(false)
}
`;
const artwork = `
namespace Art {
    let count = 0
    export function identity(art: Image) {
        return art
    }
    export function select(useGallery: boolean): Image {
        return useGallery ? identity(assets.image\`Scout ship\`) : img\`
            2 3 4 5 6
            6 8 7 9 2
        \`
    }
    export function shade(art: Image) {
        return art.width + art.height + art.getPixel(1, 0) + art.getPixel(-1, 0) + art.getPixel(0, 99)
    }
    function orderedImage() {
        count = 1
        return select(false)
    }
    function index() {
        return count++
    }
    export function readOrdered() {
        return orderedImage().getPixel(index(), index() - 1)
    }
}
`;
const gallery = await readFile(new URL('./project-images/images.g.jres', import.meta.url), 'utf8');
const original = {
    'pxt.json': JSON.stringify({name, files: ['main.ts', 'art.ts', 'images.g.jres'], dependencies: {device: '*'}}),
    'main.ts': source,
    'art.ts': artwork,
    'images.g.jres': gallery
};
const project = await readArcadeProbeProject('pxt.json', key => original[key]);
const images = await replay(name, source, 24, {
    4: '+a', 5: '-a', 8: '+b', 9: '-b', 12: '+left', 13: '-left'
}, null, project, original);
await writeFile(join(output, 'receipt.json'), JSON.stringify({images}, null, 2) + '\n');
