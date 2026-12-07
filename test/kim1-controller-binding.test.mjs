// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {ControllerPanel} from 'bw-board/controller.js';
import {loadCircuitModel} from '../scripts/lib/polarity-oracle.mjs';
import {planCircuitMachineSwitch} from '../overlay/scratch-gui/src/lib/circuit-machine-switch.js';
import {addKim1Face, addKim1VideoFace, isKim1FaceBound, isKim1FaceVisible} from '../overlay/scratch-gui/src/lib/controller-machine-faces.js';

const {Circuit} = await loadCircuitModel(fileURLToPath(new URL('../', import.meta.url)));
const source = new URL('../overlay/scratch-gui/examples/kim1-wired-io/circuit.json', import.meta.url);
const kimStates = board => new Map(board.getParts().filter(part => part.kind === 'kim-1')
    .map(part => [part.id, board.getDeviceState(part.id)]));

test('KIM-1 front panel and K-1008 display follow the installed devices independently', () => {
    const circuit = Circuit.fromJSON(JSON.parse(readFileSync(source, 'utf8')));
    const panel = new ControllerPanel();
    const keypad = addKim1Face(panel, 'kim1');
    const screen = addKim1VideoFace(panel, 'kim1');
    const state = () => kimStates(circuit.board);
    assert.ok(isKim1FaceBound(keypad, state()));
    assert.equal(isKim1FaceBound(screen, state()), false);

    circuit.board.setDeviceControl('kim1', 'setK1008', 0x2000);
    assert.ok(isKim1FaceBound(keypad, state()));
    assert.ok(isKim1FaceBound(screen, state()));

    circuit.board.setDeviceControl('kim1', 'setK1008', null);
    assert.ok(isKim1FaceBound(keypad, state()));
    assert.equal(isKim1FaceBound(screen, state()), false);
});

test('ATmega retarget disconnects both KIM-1 faces and preserves their saved placement', () => {
    const circuit = Circuit.fromJSON(JSON.parse(readFileSync(source, 'utf8')));
    const panel = new ControllerPanel();
    const keypad = addKim1Face(panel, 'kim1');
    const screen = addKim1VideoFace(panel, 'kim1');
    const button = panel.addWidget('button', 'button', {}, {x: 16, y: 16});
    circuit.board.setDeviceControl('kim1', 'setK1008', 0x2000);
    const saved = structuredClone(panel.toJSON());
    const visible = (mode, states) => panel.getWidgets().filter(widget => isKim1FaceVisible(widget, mode, states));
    assert.deepEqual(visible('play', kimStates(circuit.board)), [keypad, screen, button]);
    const plan = planCircuitMachineSwitch(circuit.toJSON(), {from: 'kim1', to: 'atmega328p'});
    assert.ok(plan?.removed, 'the switch planner must recognize the built-in kim-1 part');
    const replacement = Circuit.fromJSON(plan.removed);
    assert.ok(replacement.parts.some(part => part.kind === 'led'));
    assert.equal(replacement.parts.some(part => part.kind === 'kim-1'), false);
    assert.deepEqual(visible('play', kimStates(replacement.board)), [button]);
    assert.deepEqual(visible('edit', kimStates(replacement.board)), [keypad, screen, button]);
    assert.equal(isKim1FaceBound(keypad, kimStates(replacement.board)), false);
    assert.equal(isKim1FaceBound(screen, kimStates(replacement.board)), false);
    assert.deepEqual(panel.toJSON(), saved);
    assert.deepEqual(visible('play', kimStates(circuit.board)), [keypad, screen, button]);
});
