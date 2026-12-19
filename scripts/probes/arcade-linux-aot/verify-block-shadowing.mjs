// SPDX-License-Identifier: BSD-3-Clause
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-block-shadowing.mjs');
const source = `
let marker = sprites.create(img\`77\`, SpriteKind.Player)
marker.setPosition(15, 20)
function paint() {
    let color = 4
    let total = 0
    for (let i = 0; i < 3; i++) {
        let color = i + 1
        color *= 2
        total += color
    }
    marker.x = 20 + total
    marker.y = 25 + color
}
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    paint()
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    let color = 8
    if (color > 0) {
        let color = 3
        pause(40)
        color *= 5
        marker.x = 50 + color
    }
    marker.y = 55 + color
})
`;
// Compare on both sides of the scheduler's wake boundary. PXT samples
// frame 7 ten milliseconds after the native frame.
const shadows = await replay('block-local-shadowing-and-fiber-resume', source, 17,
    {2: '+a', 3: '-a', 6: '+b', 8: '-b'}, [0, 1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13, 14, 15, 16]);
await writeFile(join(output, 'receipt.json'), JSON.stringify({shadows}, null, 2) + '\n');
