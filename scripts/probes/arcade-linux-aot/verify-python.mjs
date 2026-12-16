// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';
import {readArcadeProbeProject} from './project.mjs';

const {output, replay} = await createGameplayReplay('verify-python.mjs');
const authored = {
    'pxt.json': JSON.stringify({name: 'python-colors', dependencies: {device: '*'},
        files: ['main.py', 'main.ts'], preferredEditor: 'pyprj'}),
    'main.ts': 'scene.setBackgroundColor(8)',
    'main.py': `def on_a_pressed():
    scene.set_background_color(7)

def on_a_released():
    scene.set_background_color(4)

scene.set_background_color(2)
controller.A.on_event(ControllerButtonEvent.PRESSED, on_a_pressed)
controller.A.on_event(ControllerButtonEvent.RELEASED, on_a_released)
`
};
const generated = await readArcadeProbeProject('pxt.json', path => authored[path]);
assert.match(generated['main.ts'], /scene.setBackgroundColor\(2\)/);
assert.doesNotMatch(generated['main.ts'], /scene.setBackgroundColor\(8\)/);
const edges = {2: '+a', 4: '-a'};
const python = await replay('python-colors', generated['main.ts'], 6, edges, [0, 2, 4, 5], generated, authored);
assert.equal(new Set(python.frames.map(frame => frame.sha256)).size, 3);

const nullAnimation = await replay('stop-null-movement', `let sprite: Sprite = null
scene.setBackgroundColor(2)
animation.stopAnimation(animation.AnimationTypes.MovementAnimation, sprite)
animation.stopAnimation(animation.AnimationTypes.MovementAnimation, null)
pause(100)
scene.setBackgroundColor(7)
`, 13, {}, [0, 3, 10, 12]);

await writeFile(join(output, 'receipt.json'), JSON.stringify({python, nullAnimation}, null, 2) + '\n');
