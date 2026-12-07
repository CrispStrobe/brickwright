// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {compileCowgol, cowgolAvrDetail, cowgolTargetForDevice}
    from '../overlay/scratch-gui/src/lib/bw-lang/cowgol-compile.js';
import {codeExampleMachines, examplesForCode, matchesCodeExampleScope, resolveCodeExampleTarget}
    from '../overlay/scratch-gui/src/lib/code-example-library.js';
import {createAvr8jsAdapter} from 'bw-board/avr8js-adapter.js';
import {parseIntelHex} from 'bw-board/intel-hex.js';
import {createCowgolWasmToolchain} from '../overlay/scratch-gui/src/lib/cowgol-wasm/runtime.js';
import {runCpmProgram} from '../overlay/scratch-gui/src/lib/bw-debug/cpm-compile.js';

const outputs = {
    message: 'Hello from Cowgol', sum: '42', counter: '8', difference: '18', multiply: '16',
    negative: '-15', branch: 'below limit', loop: '3\n2\n1', accumulate: '15', 'use-two-values': '9\n6'
};

const stageResponse = {id: 'cowgol-branch', language: 'cowgol', kind: 'stage'};
const nanoResponse = {...stageResponse, id: 'cowgol-arduino-nano-branch', machine: 'arduino-nano', kind: 'simulator'};

test('the example scope and loader resolve the same target', () => {
    assert.equal(matchesCodeExampleScope(stageResponse, {machine: 'arduino-nano', language: 'cowgol'}), false);
    assert.equal(matchesCodeExampleScope(nanoResponse, {machine: 'arduino-nano', language: 'cowgol'}), true);
    assert.equal(resolveCodeExampleTarget(stageResponse, null, 'arduino-nano'), null);
    assert.equal(resolveCodeExampleTarget(nanoResponse, 'arduino-nano', 'arduino-nano'), 'arduino-nano');
    const shared = {machine: 'arduino-uno', machines: ['arduino-nano', 'arduino-uno']};
    assert.equal(resolveCodeExampleTarget(shared, null, 'arduino-nano'), 'arduino-nano');
    assert.equal(resolveCodeExampleTarget(shared, 'arduino-uno', 'arduino-nano'), 'arduino-uno');
});

const avrOutputs = {
    ...outputs,
    temperature: '14', 'elapsed-time': '2\n3\n4', calibration: '40\n-10', histogram: '2\n2\n4', range: '-4\n27\n31',
    primes: '2\n3\n5\n7\n11\n13\n17\n19', 'insertion-sort': '-2\n3\n3\n5\n12', 'weighted-sum': '40',
    'reverse-digits': '4026', 'status-flags': '4\nindicator enabled\npower disabled', 'ring-buffer': '24\n19\n30',
    inventory: '13', 'pulse-d13': '3', 'button-mirror': '0\n1\n1\n0', 'binary-leds': '0\n1\n2\n3\n4\n5\n6\n7'
};
const avrMachines = ['arduino-uno', 'arduino-nano', 'atmega328p', 'atmega168p'];
const avrExamples = machine => examplesForCode.filter(example => matchesCodeExampleScope(example, {
    machine, language: 'cowgol', runProfile: 'bw-cowgol-native-run'
}));

test('the hosted AVR Cowgol profiles each list twenty-five examples for their own board', () => {
    for (const machine of avrMachines) {
        // The wired CrispLib Circuit lessons have Cowgol variants for the Uno too; they
        // build firmware for a bench, so they are not part of the console set.
        const all = avrExamples(machine);
        const rows = all.filter(example => !example.crispLibCircuit);
        assert.ok(all.filter(example => example.crispLibCircuit).every(example => example.kind === 'circuit'), machine);
        assert.deepEqual(rows.map(example => example.id).sort(),
            Object.keys(avrOutputs).map(lesson => `cowgol-${machine}-${lesson}`).sort());
        assert.equal(new Set(rows.map(example => example.title.en)).size, rows.length, machine);
        for (const example of rows) {
            assert.deepEqual(codeExampleMachines(example), [machine]);
            assert.equal(example.compilerTarget, cowgolTargetForDevice(machine));
        }
    }
});

function runAvrLesson (adapter, lesson) {
    const pins = new Map();
    const ledEdges = [];
    const binary = [];
    let buttonPressed = false;
    let timestamp = 0n;
    let pullupEnabled = false;
    let output = '';
    adapter.attachBoard({
        advanceTo (ns) { timestamp = ns; },
        readPin (name) { return Number(name === 'D2' && !buttonPressed); },
        setPin (name, mode, high) {
            if (name === 'D2' && mode === 'input-pullup') pullupEnabled = true;
            if (mode !== 'pushpull' || pins.get(name) === high) return;
            if (name === 'D13' && pins.has(name)) ledEdges.push([timestamp, high]);
            pins.set(name, high);
        }
    });
    adapter.onSerial(byte => {
        output += String.fromCharCode(byte);
        if (lesson === 'binary-leds' && byte === 10) {
            binary.push(Number(pins.get('D8')) | Number(pins.get('D9')) << 1 | Number(pins.get('D10')) << 2);
        }
    });

    switch (lesson) {
    case 'pulse-d13':
        adapter.advanceNs(700_000_000);
        assert.deepEqual(ledEdges.map(([, high]) => high), [true, false, true, false, true, false]);
        for (let i = 1; i < ledEdges.length; i++) {
            const duration = ledEdges[i][0] - ledEdges[i - 1][0];
            assert.ok(duration >= 100_000_000n && duration < 102_000_000n, `D13 interval ${duration} ns`);
        }
        break;
    case 'button-mirror':
        adapter.advanceNs(200_000_000);
        buttonPressed = true;
        adapter.advanceNs(600_000_000);
        buttonPressed = false;
        adapter.advanceNs(500_000_000);
        assert.equal(pullupEnabled, true);
        assert.deepEqual(ledEdges.map(([, high]) => high), [true, false]);
        break;
    case 'binary-leds':
        adapter.advanceNs(1_300_000_000);
        assert.deepEqual(binary, [0, 1, 2, 3, 4, 5, 6, 7]);
        assert.deepEqual(['D8', 'D9', 'D10'].map(pin => pins.get(pin)), [false, false, false]);
        break;
    default:
        adapter.advanceNs(120_000_000);
        break;
    }

    return output.replace(/\r/g, '').trim();
}

test('every hosted AVR Cowgol example compiles, drives GPIO or serial, and exits', {
    skip: !process.env.BW_VERIFY_COWGOL_AVR && "set BW_VERIFY_COWGOL_AVR=1 with the build's BW_COWGOL_COMPILE_ENDPOINT and BW_COWGOL_HOSTED_TARGETS to compile on the hosted service"
}, async t => {
    for (const machine of avrMachines) {
        await t.test(machine, async machineTest => {
            const target = cowgolTargetForDevice(machine);
            const expectedChip = target === 'atmega168p' ? target : 'atmega328p';
            for (const example of avrExamples(machine)) {
                await machineTest.test(example.id, async () => {
                    const artifact = await compileCowgol(example.source, example.compilerTarget, {local: null});
                    const {firmware} = cowgolAvrDetail(artifact.bytes, {target});
                    assert.equal(firmware.device, expectedChip);
                    assert.equal(firmware.fCpu, 16_000_000);
                    const program = parseIntelHex(firmware.text, expectedChip === 'atmega168p' ? 0x4000 : 0x8000);
                    const adapter = createAvr8jsAdapter({chip: firmware.device, clockHz: firmware.fCpu, program});
                    const lesson = example.id.slice(`cowgol-${machine}-`.length);
                    assert.equal(runAvrLesson(adapter, lesson), avrOutputs[lesson], example.id);
                    assert.equal(adapter.cpu.data[artifact.memory_layout.halted_addr], 1, example.id);
                    assert.equal(adapter.cpu.data[artifact.memory_layout.status_addr], 0, example.id);
                });
            }
        });
    }
});

test('the ten Scratch-stage Cowgol lessons run with both packaged CP/M compilers', {
    skip: !process.env.BW_VERIFY_COWGOL_CPM && "set BW_VERIFY_COWGOL_CPM=1 with the build's BW_COWGOL_COMPILE_ENDPOINT and BW_COWGOL_HOSTED_TARGETS to compile on the hosted service"
}, async t => {
    const local = createCowgolWasmToolchain({
        bundledBase: new URL('../overlay/scratch-gui/src/lib/cowgol-wasm/dist/', import.meta.url).href
    });
    const stage = examplesForCode.filter(example => matchesCodeExampleScope(example, {machine: 'stage', language: 'cowgol'}));
    for (const target of ['z80-cpm', 'i8080-cpm']) {
        const rows = stage.filter(example => example.compilerTarget === target);
        assert.equal(rows.length, 22);
        assert.equal(new Set(rows.map(example => example.title.en)).size, rows.length);
        assert.ok(rows.every(example => example.runProfile === `bw-cowgol-in-app-${target}`));
    }
    const rows = stage.filter(example => Object.hasOwn(outputs, example.id.slice('cowgol-'.length)));
    assert.equal(rows.length, 10);
    for (const target of ['z80-cpm', 'i8080-cpm']) {
        await t.test(target, async () => {
            for (const example of rows) {
                const artifact = await compileCowgol(example.source, target, {local, endpoint: null});
                const result = await runCpmProgram({bytes: artifact.bytes, maxSteps: 8_000_000});
                assert.equal(result.terminated, true, example.id);
                assert.equal(result.exitCode, 0, example.id);
                assert.equal(result.screen.trim().split(/\r?\n/).map(line => line.trim()).join('\n'),
                    outputs[example.id.slice('cowgol-'.length)], example.id);
            }
        });
    }
});
