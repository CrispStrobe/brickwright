// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync, statSync} from 'node:fs';
import {test} from 'node:test';
import {codeExampleLanguagesForMachine, codeExampleMachines, examplesForCode, matchesCodeExampleScope}
    from '../overlay/scratch-gui/src/lib/code-example-library.js';
import {resolveExampleBench} from '../overlay/scratch-gui/src/lib/example-bench.js';
import {lowerMachinePseudocode, machinePseudocodeProfileFor} from '../overlay/scratch-gui/src/lib/machine-pseudocode.js';
import SB3Creator from '../overlay/scratch-gui/src/lib/sb3-creator.js';

const root = new URL('../overlay/scratch-gui/examples/', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');
const catalog = JSON.parse(read('index.json'));

test('every declared Circuit gallery source and advertised bench resolves to a real file', () => {
    let checked = 0;
    for (const example of catalog) {
        if (!example.files?.program || !example.files?.circuit) continue;
        const authored = example.authored || example.device;
        assert.ok(read(example.files.program).trim(), example.id);
        for (const machine of codeExampleMachines(example)) {
            const result = resolveExampleBench(example, machine, authored);
            assert.ok(result.path && !result.error, `${example.id} on ${machine}`);
            assert.ok(statSync(new URL(result.path, root)).size, result.path);
            const circuit = JSON.parse(read(result.path));
            assert.ok(circuit.parts.length > 0, result.path);
            for (const language of codeExampleLanguagesForMachine(example, machine)) {
                assert.equal(matchesCodeExampleScope(example, {machine, language}), true, example.id);
            }
            checked++;
        }
    }
    assert.ok(checked > 100);
});

test('ESP8266 shift-register example uses real GPIOs and the 3.3 volt bench', () => {
    const example = catalog.find(entry => entry.id === '08-led-chaser-595');
    const target = 'esp8266';
    assert.ok(codeExampleMachines(example).includes(target));
    const bench = resolveExampleBench(example, target, example.authored);
    assert.equal(bench.retargeted, true);
    assert.equal(bench.path, '08-led-chaser-595/circuit.esp8266.json');
    const result = SB3Creator.retargetPseudocode(read(example.files.program), target);
    assert.equal(result.ok, true);
    const [part] = new SB3Creator().parse(result.pseudocode).stc.parts;
    assert.equal(part.type, '74hc595');
    const circuit = JSON.parse(read(bench.path));
    assert.equal(circuit.vcc, 3.3);
    const register = circuit.parts.find(item => item.id === 'SR_leds');
    assert.equal(register.kind, 'shift_register');
    const wires = circuit.wires.filter(wire => wire.from === 'MCU' && wire.to === register.id);
    const pins = Object.fromEntries(wires.map(wire => [wire.toTerminal, wire.fromTerminal.toUpperCase()]));
    assert.deepEqual(pins, {data: 'GP5', clock: 'GP4', latch: 'GP14'});
    for (const key of Object.keys(pins)) assert.equal(pins[key], part[key].where);
    // The shared bench supplies the breadboard rail. The register model
    // uses circuit.vcc and exposes output enable instead of a VCC pin.
    assert.ok(circuit.wires.some(wire => wire.from === 'VCC' && wire.fromTerminal === 'vcc' &&
        wire.to.board === register.seat.boardId && wire.to.hole.includes('+')));
    assert.ok(circuit.wires.some(wire => wire.to === register.id && wire.toTerminal === 'oe' && wire.from === 'GND'));
    assert.equal(circuit.parts.filter(item => item.kind === 'led' && item.seat).length, 8);
});

test('Eater Pseudocode takes the selected lesson through the native compiler and retains its port bits', () => {
    const profile = machinePseudocodeProfileFor('eater6502');
    assert.equal(profile.id, 'pseudocode-eater6502-rom');
    for (const id of ['alarm', 'alternator']) {
        const example = examplesForCode.find(item => item.id === `eater6502-pseudocode-gpio-${id}`);
        assert.equal(example.circuitId, 'eater6502-blink');
        const creator = new SB3Creator();
        const project = creator.parse(example.source);
        assert.equal(project.stc.pins.length, id === 'alarm' ? 1 : 2);
        assert.match(lowerMachinePseudocode(SB3Creator, example.source, 'eater6502'), /\bmain\(/);
    }
});
