// SPDX-License-Identifier: BSD-3-Clause
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-numeric-fallback.mjs');
const source = `
scene.setBackgroundColor(8)
let marker = sprites.create(img\`77\`, SpriteKind.Player)
marker.setPosition(20, 45)
let leftCalls = 0
let rightCalls = 0
function left(value: number) {
    leftCalls += 1
    return value
}
function fallback() {
    rightCalls += 1
    return 7
}
function keep(value: number) {
    return left(value) || fallback()
}
function fractional(value: number): number {
    return value || 2.5
}
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    const positive = keep(6)
    const negative = keep(-4)
    const zero = keep(0)
    marker.x += positive - negative + zero
    marker.y += leftCalls * 3 + rightCalls * 2
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    const notNumber = Math.sqrt(-1) || fallback()
    const positiveInfinity = (1 / 0 || fallback()) | 0
    const negativeInfinity = (-1 / 0 || fallback()) | 0
    const negativeZero = (-0.0 || fallback()) | 0
    marker.x += (notNumber + positiveInfinity + negativeInfinity + negativeZero) | 0
    marker.y += (fractional(0) + fractional(-0.5)) * 2 + rightCalls
})
`;
const numeric = await replay('numeric-fallback-short-circuit', source, 18,
    {4: '+a', 5: '-a', 11: '+b', 12: '-b'});
await writeFile(join(output, 'receipt.json'), JSON.stringify({numeric}, null, 2) + '\n');
