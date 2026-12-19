// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {buildArcadeProbe} from './build.mjs';
import {createGameplayReplay} from './gameplay-replay.mjs';
import {ARCADE_TEXT_SPEC} from './project.mjs';

const {host, output, replay} = await createGameplayReplay('verify-string-prompts.mjs');
const source = `
let answer = game.askForString("Enter a name", 13, true)
let caption = textsprite.create(answer)
caption.setPosition(80, 60)
`;
const files = {'main.ts': source, 'pxt.json': JSON.stringify({name: 'linux-string-prompt',
    files: ['main.ts'], dependencies: {device: '*', 'arcade-text': ARCADE_TEXT_SPEC}})};
const presses = [[3, 'a'], [5, 'right'], [7, 'a'], [9, 'b'], [11, 'down'], [13, 'down'],
    [15, 'down'], [17, 'a'], [19, 'up'], [21, 'up'], [23, 'up'], [25, 'a'],
    [27, 'down'], [29, 'down'], [31, 'down'], [33, 'right'], [35, 'a']];
const edges = Object.fromEntries(presses.flatMap(([frame, button]) => [[frame, '+' + button], [frame + 1, '-' + button]]));
const controller = await replay('alphabet-keyboard-editing', source, 42, edges,
    [0, ...presses.slice(0, -1).map(([frame]) => frame + 1), 39, 41], files);

const keyboardSource = `
let caption = textsprite.create("Before")
caption.setPosition(80, 60)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    let answer: string = game.askForString("Text", 2)
    caption.setText(answer)
})
`;
const keyboardFiles = {...files, 'main.ts': keyboardSource};
const app = await buildArcadeProbe(keyboardSource, join(output, 'keyboard-entry'), 'keyboard.ts', keyboardFiles, host);
const env = {...process.env, SDL_VIDEODRIVER: 'dummy', SDL_AUDIODRIVER: 'dummy'};
const commands = ['+a@20', '-a@20', 'key=h@20', 'key=i@20', 'key=z@20',
    'key=backspace@20', 'key=o@20', 'key=enter@20', 'wait=40'];
const trace = execFileSync(app.elfPath, ['--probe', app.work, ...commands], {env, encoding: 'utf8'})
    .trim().split('\n').map(line => JSON.parse(line));
assert.equal(trace[1].dialog, 'string');
assert.equal(trace.at(-1).dialog, undefined);
const expectedSource = 'let caption = textsprite.create("Before")\ncaption.setPosition(80, 60)\ncaption.setText("ho")\n';
const expected = await buildArcadeProbe(expectedSource, join(output, 'expected-text'), 'expected.ts',
    {...files, 'main.ts': expectedSource}, host);
execFileSync(expected.elfPath, ['--probe', expected.work, 'wait=20'], {env, timeout: 5000});
assert.deepEqual(await readFile(join(app.work, 'frame-' + trace.at(-1).frame + '.rgb')),
    await readFile(join(expected.work, 'frame-1.rgb')));
const confirmationSource = `
let answer = game.ask("Begin?", "Read the controls")
scene.setBackgroundColor(answer ? 7 : 2)
let marker = sprites.create(img\`7\`, SpriteKind.Player)
marker.x = answer ? 70 : 25
`;
// The first PXT screen flush is at 200 ms. Sample the confirmation after that flush.
const held = {3: '+a', 39: '-a', 44: '+a', 48: '-a'};
const accept = await replay('confirm-after-release', confirmationSource, 58, held, [12, 20, 33, 39, 42, 54, 57]);
const cancel = await replay('cancel-confirmation', confirmationSource, 55, {43: '+b', 47: '-b'}, [12, 25, 39, 52, 54]);
const nestedSource = `
let tries = 0
let speaker = sprites.create(img\`7\`, SpriteKind.Player)
speaker.setPosition(80, 60)
function next() {
    tries += 1
    return tries
}
function message(first: number, decision: boolean, text: string, last: number) {
    return "" + first + " " + decision + " " + text + " " + last
}
speaker.sayText(message(next(), game.ask("Begin?"), game.askForString("Name", 1, true), next()))
scene.setBackgroundColor(8)
`;
const nestedEdges = {43: '+a', 47: '-a'};
for (const [frame, button] of [[53, 'a'], [57, 'down'], [59, 'down'], [61, 'down'], [63, 'right'], [65, 'a']]) {
    nestedEdges[frame] = '+' + button;
    nestedEdges[frame + 1] = '-' + button;
}
const nested = await replay('two-prompt-speech', nestedSource, 74, nestedEdges, [12, 39, 52, 56, 70, 73]);
await writeFile(join(output, 'receipt.json'), JSON.stringify({controller, keyboard: {commands, answer: 'ho', trace}, accept, cancel, nested},
    null, 2) + '\n');
