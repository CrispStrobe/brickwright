// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {SB3Creator, runCreatedProgram, stepFrames, quitStrandedVMs} from './helpers/bw-vm.mjs';
import {loadCircuitModel} from '../scripts/lib/polarity-oracle.mjs';
import {releaseCircuitProgramPins} from '../overlay/scratch-gui/src/lib/circuit-program-pins.js';

test('ATtiny88 thermostat warms the NTC, cools and restarts, then releases the heater on Stop', async () => {
    const {Circuit} = await loadCircuitModel(process.cwd());
    const example = new URL('../overlay/scratch-gui/examples/04-thermostat/', import.meta.url);
    const circuit = Circuit.fromJSON(JSON.parse(readFileSync(new URL('circuit.attiny88.json', example), 'utf8')));
    const board = circuit.board;
    board.setPower(true);
    const retargeted = SB3Creator.retargetPseudocode(readFileSync(new URL('program.bw', example), 'utf8'), 'attiny88');
    assert.equal(retargeted.ok, true);
    const creator = new SB3Creator();
    creator.parse(retargeted.pseudocode);
    let elapsed = Date.now();
    const {vm, errors} = await runCreatedProgram(creator, {frames: 0, circuitBoard: board});
    try {
        vm.runtime.updateCurrentMSecs = () => { vm.runtime.currentMSecs = elapsed; };
        const transitions = [];
        for (let step = 0; step < 20 && transitions.length < 3; step++) {
            await stepFrames(vm, 1, 500);
            const heater = board.getPinState('PB0')?.driveHigh;
            if (heater !== undefined && transitions.at(-1)?.heater !== heater) {
                transitions.push({heater, temperature: board.partTemperature('NTC_thermistor')});
            }
            elapsed += 500;
            board.advanceTo(BigInt(step + 1) * 500000000n);
        }
        assert.deepEqual(errors, []);
        assert.deepEqual(transitions.map(({heater}) => heater), [true, false, true]);
        assert.ok(transitions[1].temperature > transitions[0].temperature + 1);
        assert.ok(transitions[2].temperature < transitions[1].temperature - 1);
        assert.ok(board.ledBrightnessNow('LED_heater') > 0);
        const stopTime = board.timeNs;
        releaseCircuitProgramPins(board, creator.project.stc);
        assert.equal(board.getPinState('PB0').mode, 'input');
        assert.equal(board.ledBrightnessNow('LED_heater'), 0);
        assert.equal(board.powered, true);
        assert.equal(board.timeNs, stopTime);
    } finally {
        vm.quit();
        quitStrandedVMs();
    }
});
