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

test('ESP8266 shift-register example uses real GPIOs and powers the register at 3.3 volts', () => {
    const example = catalog.find(entry => entry.id === '08-led-chaser-595-esp8266');
    assert.deepEqual(codeExampleMachines(example), ['esp8266']);
    const source = read(example.files.program);
    const creator = new SB3Creator();
    const [part] = creator.parse(source).stc.parts;
    const circuit = JSON.parse(read(example.files.circuit));
    assert.equal(circuit.vcc, 3.3);
    const wires = circuit.wires.filter(wire => wire.from === 'esp1' && wire.to === 'sr1');
    const pins = Object.fromEntries(wires.map(wire => [wire.toTerminal, wire.fromTerminal.toUpperCase()]));
    assert.equal(pins.ser, part.data.where);
    assert.equal(pins.srclk, part.clock.where);
    assert.equal(pins.rclk, part.latch.where);
    assert.ok(circuit.wires.some(wire => wire.to === 'sr1' && wire.toTerminal === 'vcc' && wire.from === 'vcc1'));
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
