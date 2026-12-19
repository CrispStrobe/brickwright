// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';
import {lowerArcadeProbe} from './lower.mjs';
import {readArcadeProbeProject} from './project.mjs';

const {output, replay} = await createGameplayReplay('verify-parameter-shadowing.mjs');
const edges = {4: '+a', 5: '-a', 9: '+b', 10: '-b'};
const typescript = await replay('typescript-procedure-parameter-shadowing', `
function value(): number { return 7 }
function adjust(value: number): number {
    value += 2
    return value
}
scene.setBackgroundColor(8)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    scene.setBackgroundColor(adjust(1))
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    scene.setBackgroundColor(value())
})
`, 15, edges);

const authored = {
    'pxt.json': JSON.stringify({name: 'python-parameter-shadowing', dependencies: {device: '*'},
        files: ['main.py'], preferredEditor: 'pyprj'}),
    'main.py': `def value():
    return 7

def adjust(value: number):
    value += 2
    return value

def select_a():
    scene.set_background_color(adjust(1))

def select_b():
    scene.set_background_color(value())

scene.set_background_color(8)
controller.A.on_event(ControllerButtonEvent.PRESSED, select_a)
controller.B.on_event(ControllerButtonEvent.PRESSED, select_b)
`
};
const generated = await readArcadeProbeProject('pxt.json', path => authored[path]);
const native = generated['main.ts'];
assert.match(lowerArcadeProbe(native, 'main.ts', generated), /#line 5 "main.py"/);
const python = await replay('python-procedure-parameter-shadowing', native, 15, edges, null, generated, authored);
assert.deepEqual(python.frames.map(({sha256}) => sha256), typescript.frames.map(({sha256}) => sha256));

await writeFile(join(output, 'receipt.json'), JSON.stringify({typescript, python}, null, 2) + '\n');
