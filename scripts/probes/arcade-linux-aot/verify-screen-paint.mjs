// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';
import {lowerArcadeProbe} from './lower.mjs';

const {output, replay} = await createGameplayReplay('verify-screen-paint.mjs');
const source = `
scene.setBackgroundColor(8)
let health = 42
const actor = sprites.create(img\`
    33333
    33333
    33333
    33333
    33333
\`, SpriteKind.Player)
actor.setPosition(20, 15)
game.onPaint(() => {
    screen.fillRect(-2, 1, 26, 22, 6)
    screen.fillRect(158, 118, 8, 8, 9)
    screen.fillRect(11, -40000, 13, 40001, 1)
})
game.onPaint(() => {
    screen.fillRect(8, 8, 3, 3, 11)
})
game.onShade(() => {
    screen.fillRect(20, 14, 3, 3, 2)
    if (health > 0) {
        screen.print("P1: " + health, 0, 0, 9)
        screen.print("!", 6, 9)
    } else {
        screen.fill(3)
        screen.print("KO!\\nWIN", 10, 5, 0)
    }
})
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    health -= 7
    actor.x += 8
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    health = 0
})
`;
const painted = await replay('ordered-paint-and-shade-fighting-hud', source, 12,
    {2: '+a', 3: '-a', 7: '+b', 8: '-b'});
assert.throws(() => lowerArcadeProbe('game.onShade(() => { pause(1) })'), /Use screen.fill/);
assert.throws(() => lowerArcadeProbe('screen.print("early", 0, 0)'), /inside game.onPaint or game.onShade/);
assert.throws(() => lowerArcadeProbe('let hp = 42; game.onPaint(() => { screen.print("HP " + hp++, 0, 0) })'),
    /side-effect-free Arcade paint expressions/);
await writeFile(join(output, 'receipt.json'), JSON.stringify({painted}, null, 2) + '\n');
