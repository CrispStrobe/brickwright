// SPDX-License-Identifier: BSD-3-Clause
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-animated-speech.mjs');

const scene = `
scene.setBackgroundColor(8)
const actor = sprites.create(img\`55\`, SpriteKind.Player)
actor.setPosition(80, 95)
`;

const untimed = await replay('speech-default-speed-and-idle', scene + `
actor.sayText("Hello!", -1, true)
`, 69, {}, [0, 1, 2, 4, 6, 8, 10, 14, 28, 54, 60, 64, 67, 68]);

const duration = await replay('speech-duration-adjusts-reveal-and-expiration', scene + `
let enabled = true
actor.sayText("Ready? Yes.", 540, enabled, 1, 7)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    enabled = false
    actor.sayText("Again", 180, enabled)
})
`, 45, {32: '+a', 34: '-a'}, [0, 1, 4, 8, 12, 14, 16, 20, 25, 28, 31, 32, 35, 40, 42, 44]);

const pages = await replay('speech-multiline-page-transition-and-replacement', scene + `
actor.sayText("One!\\nTwo.\\nThree\\nFour\\nFive\\nSix\\nSeven\\nEight", 2440, true)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    actor.sayText("Replacement", 420, true, 1, 7)
})
`, 123, {93: '+a', 95: '-a'}, [0, 3, 10, 20, 30, 40, 48, 57, 63, 66, 70, 75, 84, 91, 94, 103, 113, 120, 122]);

const clear = await replay('speech-clear-during-reveal', scene + `
actor.sayText("Hidden soon", 800, true)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    actor.sayText(null)
})
`, 19, {8: '+a', 10: '-a'}, [0, 3, 6, 8, 9, 12, 18]);

// The modal enters between render ticks on the simulator. Compare the
// covered sprite after the modal's first transition frames, through expiry.
const modal = await replay('speech-expires-under-dialog', scene + `
actor.setPosition(80, 50)
actor.sayText("Above the dialog", 420, true)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    game.showLongText("Continue", DialogLayout.Bottom)
})
`, 29, {6: '+a', 8: '-a'}, [0, 2, 4, 11, 14, 18, 19, 20, 21, 22, 25, 28]);

await writeFile(join(output, 'receipt.json'),
    JSON.stringify({untimed, duration, pages, clear, modal}, null, 2) + '\n');
