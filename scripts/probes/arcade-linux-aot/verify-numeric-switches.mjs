// SPDX-License-Identifier: BSD-3-Clause
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-numeric-switches.mjs');
const enumSource = `
scene.setBackgroundColor(8)
let marker = sprites.create(img\`77\`, SpriteKind.Player)
marker.setPosition(30, 45)
let reads = 0
namespace Gallery {
    export enum Axis { Width = -2, Height = 4 }
    export function measure(img: Image, axis: Axis): number {
        switch (axis) {
            case Axis.Width:
            case 0:
                return img.width
            default:
                return 1
            case Axis.Height:
                return img.height
        }
    }
}
function selectAxis(): number {
    reads += 1
    return -2
}
const picture = img\`
    2 2 2
    2 2 2
\`
switch (selectAxis()) {
    case -2:
        marker.x += 8 * reads
        break
    default:
        marker.x += 25
}
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    marker.x += Gallery.measure(picture, Gallery.Axis.Width) * 3
    marker.y += Gallery.measure(picture, Gallery.Axis.Height) * 4
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    marker.x += Gallery.measure(picture, 0) * 4
    marker.y += Gallery.measure(picture, 23) * 6
})
`;
const dispatch = await replay('switch-enum-dispatch', enumSource, 18, {5: '+a', 6: '-a', 12: '+b', 13: '-b'});

const fallthroughSource = `
scene.setBackgroundColor(8)
let marker = sprites.create(img\`7\`, SpriteKind.Player)
marker.setPosition(20, 45)
let choice = 20
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    switch (choice) {
        case 20:
            marker.y += 6
            choice = 55
            pause(75)
        default:
            marker.x += 10
        case 55:
            marker.y += 4
            break
    }
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    for (let i = 0; i < 4; i++) {
        switch (i) {
            case 0:
                continue
            case 1:
                if (marker.y > 0) break
            default: {
                const step = 3
                marker.y += step
                break
            }
        }
        marker.x += 5
    }
})
`;
const flow = await replay('switch-fallthrough-and-wait', fallthroughSource, 21, {4: '+a', 5: '-a', 14: '+b', 15: '-b'},
    [0, 3, 5, 6, 9, 11, 13, 16, 20]);
await writeFile(join(output, 'receipt.json'), JSON.stringify({dispatch, flow}, null, 2) + '\n');
