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
    // Since sb3-creator #301 the ESP8266 runs the lesson's own program, retargeted,
    // on a generated bench (the hand-written 08-led-chaser-595-esp8266 entry is gone);
    // #301's generator gate checks the derived program against that bench.
    const example = catalog.find(entry => entry.id === '08-led-chaser-595');
    assert.ok(example.devices.includes('esp8266'));
    assert.equal(catalog.some(entry => entry.id === '08-led-chaser-595-esp8266'), false);
    const circuit = JSON.parse(read(example.benches.esp8266));
    assert.equal(circuit.vcc, 3.3);
    const mcu = circuit.parts.find(item => item.kind === 'mcu');
    assert.deepEqual(mcu.params, {device: 'esp8266'});
    const register = circuit.parts.find(item => item.kind === 'shift_register');
    const drive = Object.fromEntries(circuit.wires.filter(wire => wire.from === mcu.id && wire.to === register.id)
        .map(wire => [wire.toTerminal, wire.fromTerminal]));
    assert.deepEqual(Object.keys(drive).sort(), ['clock', 'data', 'latch']);
    for (const pin of Object.values(drive)) {
        assert.match(pin, /^gp\d+$/, `${pin} is an ESP8266 GPIO`);
        assert.ok(mcu.terminals.includes(pin), `${pin} is declared on the ESP8266 part`);
    }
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
