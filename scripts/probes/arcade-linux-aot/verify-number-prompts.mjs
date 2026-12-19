// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {buildArcadeProbe} from './build.mjs';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {host, output, replay} = await createGameplayReplay('verify-number-prompts.mjs');
const source = `
let answer = 0
function enter() {
    while (answer < 3 || answer > 6) {
        answer = game.askForNumber("How many?", 1, true)
    }
}
enter()
scene.setBackgroundColor(answer)
let tile: Image = img\`77\`
let tilesList: Image[] = []
for (let i = 0; i < 2; i++) {
    tile = img\`77\`
    tile.fill(8 + i)
    tilesList.push(tile)
}
let marker = sprites.create(tilesList[0], SpriteKind.Player)
marker.x = answer * 15
let second = sprites.create(tilesList[1], SpriteKind.Food)
second.x = marker.x + 25
`;
const presses = [[3, 'a'], [7, 'down'], [9, 'down'], [11, 'down'], [13, 'down'], [16, 'a'],
    [22, 'down'], [25, 'a'], [29, 'down'], [31, 'down'], [33, 'down'], [37, 'a']];
const edges = Object.fromEntries(presses.flatMap(([frame, button]) => [[frame, '+' + button], [frame + 1, '-' + button]]));
const keypad = await replay('keypad-integer-retry', source, 42, edges,
    [0, 2, 4, 6, 8, 10, 12, 14, 18, 20, 23, 26, 28, 30, 32, 34, 39, 41]);

const serialSource = `
let serial = game.askForNumber("Last Digit of Serial Number", 2, true)
scene.setBackgroundColor(serial)
let marker = sprites.create(img\`55\`, SpriteKind.Player)
marker.x = serial * 10
`;
const serialEdges = Object.fromEntries([[3, 'a'], [5, 'a'], [7, 'b'], [9, 'down'], [11, 'down'],
    [13, 'down'], [15, 'down'], [18, 'a']].flatMap(([frame, button]) =>
    [[frame, '+' + button], [frame + 1, '-' + button]]));
const serial = await replay('keypad-serial-deletion', serialSource, 23, serialEdges,
    [0, 2, 4, 6, 8, 10, 12, 14, 16, 21, 22]);

const nativeSource = `
let answer = game.askForNumber("Count", 2)
let marker = sprites.create(img\`9\`, SpriteKind.Player)
marker.x = answer
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    let second = game.askForNumber("Again", 1)
    marker.y = second * 10
})
`;
const app = await buildArcadeProbe(nativeSource, join(output, 'keyboard-entry'), 'keyboard.ts', null, host);
const env = {...process.env, SDL_VIDEODRIVER: 'dummy', SDL_AUDIODRIVER: 'dummy'};
const commands = ['key=4@20', 'key=9@20', 'key=8@20', 'key=backspace@20', 'key=2@20',
    'key=enter@20', 'wait=40', '+a@20', '-a@20', 'key=5@20', 'key=enter@20', 'wait=40'];
const trace = execFileSync(app.elfPath, ['--probe', app.work, ...commands], {env, encoding: 'utf8'})
    .trim().split('\n').map(line => JSON.parse(line));
assert.equal(trace[0].dialog, 'number');
assert.equal(trace[7].sprites[0].x, 42);
assert.equal(trace[8].dialog, 'number');
assert.equal(trace.at(-1).sprites[0].y, 50);
const fractionalSource = `
let answer = Math.sqrt(4)
answer = game.askForNumber("Signed decimal", 4)
let marker = sprites.create(img\`9\`, SpriteKind.Player)
marker.x = 50 + answer * 10
`;
const fractionalApp = await buildArcadeProbe(fractionalSource, join(output, 'decimal-entry'), 'decimal.ts', null, host);
const decimalKeys = ['key=-@20', 'key=2@20', 'key=.@20', 'key=.@20', 'key=5@20', 'key=enter@20', 'wait=40'];
const decimalTrace = execFileSync(fractionalApp.elfPath, ['--probe', fractionalApp.work, ...decimalKeys], {env, encoding: 'utf8'})
    .trim().split('\n').map(line => JSON.parse(line));
assert.equal(decimalTrace.at(-1).sprites[0].x, 25);
await writeFile(join(output, 'receipt.json'), JSON.stringify({
    keypad, serial, keyboard: {commands, trace}, decimal: {commands: decimalKeys, trace: decimalTrace}
}, null, 2) + '\n');
