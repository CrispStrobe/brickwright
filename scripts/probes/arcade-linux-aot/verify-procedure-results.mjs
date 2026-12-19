// SPDX-License-Identifier: BSD-3-Clause
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';
import {ARCADE_TEXT_SPEC} from './project.mjs';

const {output, replay} = await createGameplayReplay('verify-procedure-results.mjs');
const captions = `
scene.setBackgroundColor(8)
let count = 0
namespace Captions {
    export function next(active: boolean): string {
        count += 1
        return active ? "Count " + count : "Idle"
    }
}
function label() {
    return "1:" + Captions.next(true) + " / 2:" + Captions.next(true)
}
let message: string = label()
let caption = textsprite.create(message)
caption.setPosition(80, 35)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    caption.setText(Captions.next(false) + " / " + Captions.next(true))
})
`;
const files = {'main.ts': captions, 'pxt.json': JSON.stringify({name: 'native-result-captions',
    files: ['main.ts'], dependencies: {device: '*', 'arcade-text': ARCADE_TEXT_SPEC}})};
const text = await replay('returned-text-captions', captions, 13, {4: '+a', 5: '-a'}, [0, 3, 5, 12], files);

const collections = `
scene.setBackgroundColor(8)
let marker = sprites.create(img\`77\`, SpriteKind.Player)
marker.setPosition(25, 50)
let food = sprites.create(img\`2\`, SpriteKind.Food)
food.setPosition(70, 40)
function readings(): number[] {
    return [3, 10, 15]
}
function pictures(): Image[] {
    let copy = marker.image.clone()
    copy.fill(9)
    return [copy, img\`5\`]
}
function targets(): Sprite[] {
    return sprites.allOfKind(SpriteKind.Food)
}
let saved = pictures()
let roster = targets()
marker.x += readings()[1]
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    marker.setImage(saved[0])
    marker.x += roster[0].x >> 2
    roster.shift()
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    marker.y += roster.length * 10 + targets().length * 5
    marker.setImage(saved[1])
})
`;
const lists = await replay('returned-typed-lists', collections, 16, {4: '+a', 5: '-a', 9: '+b', 10: '-b'});
await writeFile(join(output, 'receipt.json'), JSON.stringify({text, lists}, null, 2) + '\n');
