// SPDX-License-Identifier: BSD-3-Clause
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';
import {ARCADE_TEXT_SPEC} from './project.mjs';

const {output, replay} = await createGameplayReplay('verify-text-procedures.mjs');
const source = `scene.setBackgroundColor(8)
let n = 0
function nextNumber(): number {
    n += 1
    return n
}
function show(message: string, x: number, y: number = 25) {
    let caption = textsprite.create(message)
    caption.setPosition(x, y)
}
function addPrefix(prefix: string, message: string, lower: boolean = true) {
    if (lower) {
        message = prefix + message
    }
    show(message, 85, 44)
}
show("default 水", 65)
show("count " + nextNumber() + "/" + nextNumber(), 70, 65)
show(\`call \${nextNumber()}/\${nextNumber()}/\${n} \${false}\`, 85, 85)
addPrefix("status: ", "ok")
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    addPrefix("ignored", "override", false)
    show("callback " + nextNumber(), 60, 106)
})
`;
const files = {'main.ts': source, 'pxt.json': JSON.stringify({name: 'native-text-procedures',
    files: ['main.ts'], dependencies: {device: '*', 'arcade-text': ARCADE_TEXT_SPEC}})};
const sprites = await replay('text-procedures', source, 12, {3: '+a', 5: '-a'}, [0, 3, 5, 11], files);
const dialog = await replay('text-procedure-dialog', `
scene.setBackgroundColor(8)
function prompt(message: string, ink = 7) {
    game.splash(message)
    scene.setBackgroundColor(ink)
    game.splash(message + " again")
}
prompt("Ready")
`, 16, {3: '+a', 4: '-a', 8: '+a', 9: '-a'});
await writeFile(join(output, 'receipt.json'), JSON.stringify({sprites, dialog}, null, 2) + '\n');
