// SPDX-License-Identifier: BSD-3-Clause
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-controller-repeats.mjs');
const source = `
scene.setBackgroundColor(8)
let first = sprites.create(img\`22\`, SpriteKind.Player)
let second = sprites.create(img\`55\`, SpriteKind.Player)
let activity = sprites.create(img\`77\`, SpriteKind.Food)
first.setPosition(30, 30)
second.setPosition(75, 55)
activity.setPosition(10, 70)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => { first.y += 2 })
controller.anyButton.onEvent(ControllerButtonEvent.Repeated, () => {
    activity.x += 3
    scene.setBackgroundColor(7)
})
controller.A.onEvent(ControllerButtonEvent.Repeated, () => {
    first.x += 3
    scene.setBackgroundColor(8)
})
controller.A.onEvent(ControllerButtonEvent.Released, () => { first.y += 4 })
controller.player2.onButtonEvent(ControllerButton.A, ControllerButtonEvent.Repeated, () => { second.x += 5 })
controller.player2.A.onEvent(ControllerButtonEvent.Released, () => { second.y += 7 })
`;
const inputs = {2: '+a', 5: '-a', 10: '+a', 17: 'pad2:+a', 48: '-a',
    52: '+a', 56: 'pad2:-a', 85: '-a'};
const result = await replay('held-and-released', source, 88, inputs);
await writeFile(join(output, 'receipt.json'), JSON.stringify(result, null, 2) + '\n');
