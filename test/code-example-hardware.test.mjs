// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {createCardiacMachine, controlCardiacMachine, runCardiacMachine} from 'bw-board/cardiac-machine.js';
import {createKim1Machine, controlKim1Machine, stepKim1Machine} from 'bw-board/kim1-machine.js';
import {createMicrotronicMachine, controlMicrotronicMachine, stepMicrotronicMachine}
    from 'bw-board/microtronic-machine.js';
import {MicrotronicNative} from 'bw-board/microtronic-native.js';
import {assembleCardiac} from '../overlay/scratch-gui/src/lib/cardiac-program.js';
import {hardwareCodeExamples} from '../overlay/scratch-gui/src/lib/code-example-hardware.js';
import {RcxVirtualHub} from '../overlay/scratch-gui/src/lib/bw-sim/hubs/rcx/rcx-virtual-hub.js';
import {compileWithToolchain, loadToolchain} from '../overlay/scratch-gui/src/lib/nqc-wasm/compiler.js';

const byLanguage = lang => hardwareCodeExamples.filter(item => item.language === lang);
const shortId = example => example.id.split('-starter-')[1];

test('Hardware starter collections match every advertised target and use distinct examples', () => {
    const groups = Map.groupBy(hardwareCodeExamples, example => example.machine);
    const expected = {
        arduboy: 11, attiny85: 12, calliopemini: 24, cardiac: 12, kim1: 12, 'kosmos-cp1': 12,
        // Microtronic: twelve starters plus the wired binary counter (dcd632f45).
        microbit: 24, microtronic: 13, rcx: 12, stm32f030: 12,
        // The Robot Lab's in-app NQC gallery (d75ddcfe7): the RCX starters with no physical machine.
        null: 12
    };
    assert.deepEqual(Object.fromEntries([...groups].map(([machine, rows]) => [machine, rows.length])), expected);
    assert.equal(new Set(hardwareCodeExamples.map(example => example.id)).size, hardwareCodeExamples.length);
    for (const [machine, examples] of groups) {
        assert.equal(new Set(examples.map(item => item.source)).size, expected[machine], machine);
    }
});

test('NQC starters compile and all bytecode programs end with their motors off in the Robot Lab runtime', async () => {
    const toolchain = await loadToolchain();
    for (const example of byLanguage('nqc')) {
        const compiled = await compileWithToolchain(example.source, 'RCX2', toolchain);
        assert.ok(compiled.ok, `${example.id}: ${compiled.log}`);
        const hub = new RcxVirtualHub();
        assert.ok(hub.loadProgram(compiled.bytes).ok, example.id);
        assert.ok(hub.run(), example.id);
        let droveMotor = false;
        for (let step = 1; step <= 500 && hub.status === 'running'; step++) {
            hub.advanceTo(step * 5);
            droveMotor ||= hub.vm.s.outputs.some(output => output.mode === 'on');
        }
        assert.equal(hub.status, 'stopped', example.id);
        assert.ok(droveMotor, example.id);
        assert.ok(hub.vm.s.outputs.every(output => output.mode !== 'on'), example.id);
    }
});

test('CARDIAC assembles and produces the example outputs', () => {
    const expected = {'cardiac-echo': [42], 'cardiac-add': [42], 'cardiac-countdown': [3, 2, 1, 0],
        'cardiac-night-light': [1, 0, 0, 1], 'cardiac-bootstrap': [42], 'cardiac-self-modify': [11, 22, 33],
        literal: [42], subtract: [42], scale: [40], positive: [0], double: [42], 'rotate-digits': [4]};
    for (const example of byLanguage('cardiac')) {
        const assembly = assembleCardiac(example.source);
        assert.ok(assembly.ok, JSON.stringify(assembly.diagnostics));
        const machine = createCardiacMachine({entry: assembly.entry,
            words: assembly.words.map(({address, value}) => ({address, value}))});
        if (example.inputDeck) controlCardiacMachine(machine, 'enqueueInput', example.inputDeck.split('\n').map(Number));
        const result = runCardiacMachine(machine);
        assert.deepEqual(machine.output, expected[shortId(example)], example.id);
        assert.equal(result.reason, shortId(example) === 'cardiac-night-light' ? 'input' : 'halted', example.id);
    }
});

test('KIM-1 examples execute real 6502 opcodes and stop at BRK', () => {
    const scratchValues = {memory: 42, addition: 42, subtraction: 42, loop: 0, index: 42, stack: 42,
        square: 42, subroutine: 42, mask: 10, increment: 42};
    for (const example of byLanguage('kim1')) {
        const machine = createKim1Machine(example.source);
        controlKim1Machine(machine, 'run');
        for (let instruction = 0; instruction < 20 && machine.running; instruction++) {
            stepKim1Machine(machine, {singleStep: false});
        }
        assert.equal(machine.error, null, example.id);
        assert.equal(machine.running, false, example.id);
        const id = shortId(example);
        if (id === 'output' || id === 'input') {
            assert.equal(machine.portA, id === 'output' ? 1 : 0, example.id);
            assert.equal(machine.ddrA, 255, example.id);
        } else {
            assert.equal(machine.ram[0x10], scratchValues[id], example.id);
        }
    }
});

test('Each Microtronic example executes on both models and produces matching results', () => {
    for (const example of byLanguage('microtronic')) {
        const behavioral = createMicrotronicMachine(example.source);
        const native = new MicrotronicNative(example.source);
        const id = shortId(example);
        controlMicrotronicMachine(behavioral, 'run');
        native.control('run');
        for (let step = 0; step < 32; step++) {
            if (id === 'keypad' && step === 1) {
                controlMicrotronicMachine(behavioral, 'key', 'A');
                native.press('A');
            }
            if (behavioral.running) stepMicrotronicMachine(behavioral, {singleStep: false});
            if (native.running) native.tick();
        }
        assert.ok(behavioral.executed > 0, example.id);
        assert.equal(native.executed, behavioral.executed, example.id);
        assert.deepEqual([...native.registers.slice(0, 4)], [...behavioral.registers.slice(0, 4)], example.id);
        assert.equal(native.output, behavioral.output, example.id);
        assert.equal(native.running, behavioral.running, example.id);
    }
});
