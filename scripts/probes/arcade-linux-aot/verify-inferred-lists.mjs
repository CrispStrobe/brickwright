// SPDX-License-Identifier: BSD-3-Clause
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-inferred-lists.mjs');
const inferredSource = `
scene.setBackgroundColor(8)
let source = image.create(2, 1)
source.fill(2)
let marker = sprites.create(img\`77\`, SpriteKind.Player)
marker.setPosition(30, 45)
let gallery = [source, img\`55\`]
function prepare() {
    const frames = [gallery[0].clone(), gallery[1].clone()]
    frames[1].fill(6)
    return frames
}
let copies = prepare()
source.fill(9)
pause(70)
marker.setImage(gallery[0])
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    marker.setImage(copies[1])
    gallery[1].fill(4)
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    marker.setImage(gallery[1])
})
`;
const inferred = await replay('inferred-image-list-identity', inferredSource, 20, {7: '+a', 8: '-a', 13: '+b', 14: '-b'},
    [0, 1, 2, 5, 6, 9, 12, 15, 19]);

const randomSource = `
scene.setBackgroundColor(8)
let marker = sprites.create(img\`5\`, SpriteKind.Player)
marker.setPosition(70, 50)
let frames = [img\`2\`, img\`3\`, img\`4\`, img\`5\`]
let one = [img\`7\`]
let empty: Image[] = []
function use(first: Image, second: Image) {
    marker.setImage(first)
    marker.x += second.getPixel(0, 0)
}
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    marker.setImage(empty._pickRandom())
    marker.setImage(one._pickRandom())
    use(frames._pickRandom(), frames._pickRandom())
    marker.y += randint(1, 9)
})
`;
const random = await replay('typed-list-random-order', randomSource, 20,
    {4: '+a', 5: '-a', 8: '+a', 9: '-a', 13: '+a', 14: '-a'});
await writeFile(join(output, 'receipt.json'), JSON.stringify({inferred, random}, null, 2) + '\n');
