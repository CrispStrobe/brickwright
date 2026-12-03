// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {buildSeatedFromDeclarations} from 'bw-circuit-ui/model/infer-seated.js';
import {loadCircuitModel} from '../scripts/lib/polarity-oracle.mjs';
import examples from '../overlay/scratch-gui/src/lib/code-example-pseudocode-pins.js';
import {examplesForCode, matchesCodeExampleScope, resolveCodeExampleTarget} from '../overlay/scratch-gui/src/lib/code-example-library.js';
import {INTEGRATED, SB3Creator, runCreatedProgram, stepFrames} from './helpers/bw-vm.mjs';

const expectedLedMasks = {
    'power-light': [1],
    pulse: [1, 0],
    'double-flash': [1, 0, 1, 0],
    'duty-cycle': [1, 0, 1, 0, 1, 0],
    toggle: [1, 0],
    alarm: [1, 0, 1, 0],
    selector: [1],
    counter: [1, 0, 1, 0, 1, 0],
    alternator: [1, 2, 1, 2],
    chase: [1, 2, 4, 1, 2, 4],
    'two-bit': [0, 1, 2, 3],
    accelerate: [1, 0, 1, 0, 1, 0]
};

test('W65C02 selects the same twelve verified Eater circuit programs under the W65C02 machine', () => {
    const scope = machine => examplesForCode.filter(example => examples.includes(example) &&
        matchesCodeExampleScope(example, {language: 'pseudocode', machine}));
    const alias = scope('w65c02');
    assert.equal(alias.length, 12);
    assert.deepEqual(alias, scope('eater6502'));
    for (const lesson of alias) {
        assert.equal(resolveCodeExampleTarget(lesson, null, 'w65c02'), 'w65c02', lesson.id);
        assert.equal(lesson.circuitId, 'eater6502-blink', lesson.id);
        assert.match(lesson.source, /^DEVICE EATER6502\n/);
    }
});

for (const [machine, lessons] of Map.groupBy(examples, example => example.machine)) {
    test(`${machine}: all twelve GPIO programs drive their actual seated or shipped circuit`, async () => {
        const {Circuit} = await loadCircuitModel(INTEGRATED);
        assert.equal(lessons.length, 12, machine);
        for (const example of lessons) {
            const {id, source, circuitId} = example;
            assert.ok(examplesForCode.includes(example), id);
            assert.ok(matchesCodeExampleScope(example, {language: 'pseudocode', machine}), id);
            const creator = new SB3Creator();
            creator.parse(source);
            assert.equal(creator.project.stc?.device, machine, id);
            assert.deepEqual(creator.warnings, [], id);
            const circuit = circuitId ? Circuit.fromJSON(JSON.parse(readFileSync(new URL(
                `../overlay/scratch-gui/examples/${circuitId}/circuit.json`, import.meta.url), 'utf8'))) : new Circuit(5);
            if (!circuitId) buildSeatedFromDeclarations(circuit, creator.project.stc);
            assert.equal(circuit.netlistError, null, id);
            if (machine === 'atmega328p' || machine === 'esp8266') {
                const controller = circuit.parts.find(part => part.params?.device === machine);
                assert.ok(controller, id);
                assert.equal(circuit.board.getVcc(), machine === 'esp8266' ? 3.3 : 5, id);
                assert.equal(Boolean(controller.seat), machine === 'atmega328p', id);
                assert.ok(creator.project.stc.pins.every(pin =>
                    controller.terminals.includes(pin.where.toLowerCase())), id);
            }
            circuit.board.setPower(true);
            const count = creator.project.stc.pins.length;
            const leds = circuit.parts.filter(part => part.kind === 'led').slice(0, count);
            assert.equal(leds.length, count, id);
            assert.ok(leds.every(part => part.seat), id);
            let ms = 100000;
            const run = await runCreatedProgram(creator, {
                frames: 0, circuitBoard: circuit.board,
                observeRun: ({vm, state}) => {
                    if (state === 'constructed') vm.runtime.updateCurrentMSecs = () => { vm.runtime.currentMSecs = ms; };
                }
            });
            try {
                assert.ok(run.greenFlagThreadsStarted > 0, id);
                const masks = [];
                for (let frame = 0; frame < 64; frame++) {
                    await stepFrames(run.vm, 1, 25);
                    circuit.advanceTo(circuit.board.getTime() + 100_000n);
                    const mask = leds.reduce((bits, part, index) => Math.abs(circuit.board.branchCurrent(part.id, 'anode')) >
                        0.001 ? bits | (1 << index) : bits, 0);
                    if (masks.at(-1) !== mask) masks.push(mask);
                    ms += 25;
                }
                const key = id.split('-pseudocode-gpio-')[1];
                const expected = expectedLedMasks[key];
                // The VM may yield between turning off the last LED and
                // starting the next chase iteration.
                const observed = key === 'chase' ? masks.filter(Boolean) : masks;
                assert.deepEqual(observed.slice(0, expected.length), expected, id);
                assert.deepEqual(run.errors, [], id);
            } finally {
                run.vm.quit();
            }
        }
    });
}
