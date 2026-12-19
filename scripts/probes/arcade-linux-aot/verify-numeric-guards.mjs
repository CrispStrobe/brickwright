// SPDX-License-Identifier: BSD-3-Clause
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-numeric-guards.mjs');
const numeric = await replay('short-circuit-numeric-guards', `
let marker = sprites.create(img\`77\`, SpriteKind.Player)
marker.setPosition(30, 30)
let calls = 0
function record() {
    calls += 1
    return true
}
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    const zero = 0
    const negative = -8
    if (zero && record()) marker.y += 28
    if (negative || record()) marker.x += 8
    if (negative && record()) marker.x += 16
    if (calls === 1) marker.y += 8
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    const missing = 0 / 0
    const fraction = 1 / 4
    if (missing && record()) marker.y += 28
    if (missing || record()) marker.y += 8
    if (fraction && record()) marker.x += 8
    if (calls === 3) marker.y += 8
})
`, 12, {2: '+a', 3: '-a', 7: '+b', 8: '-b'});
await writeFile(join(output, 'receipt.json'), JSON.stringify({numeric}, null, 2) + '\n');
