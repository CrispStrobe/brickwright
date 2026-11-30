// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {compileCowgol, cowgolTargetForDevice} from '../overlay/scratch-gui/src/lib/bw-lang/cowgol-compile.js';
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

test('every offered AVR Cowgol example compiles and writes the expected serial output', {
    skip: !process.env.BW_VERIFY_COWGOL_AVR
}, async t => {
    for (const machine of ['arduino-uno', 'arduino-nano', 'atmega328p', 'atmega168p']) {
        await t.test(machine, async () => {
            const rows = examplesForCode.filter(example => matchesCodeExampleScope(example, {machine, language: 'cowgol'}));
            assert.equal(rows.length, 10);
            for (const example of rows) {
                assert.deepEqual(codeExampleMachines(example), [machine]);
                const target = cowgolTargetForDevice(machine);
                const artifact = await compileCowgol(example.source, target);
                const chip = target === 'atmega168p' ? target : 'atmega328p';
                const hex = new TextDecoder().decode(artifact.bytes);
                const adapter = createAvr8jsAdapter({chip, program: parseIntelHex(hex, chip === 'atmega168p' ? 0x4000 : 0x8000)});
                let output = '';
                adapter.onSerial(byte => { output += String.fromCharCode(byte); });
                adapter.advanceNs(100_000_000);
                const suffix = example.id.slice(`cowgol-${machine}-`.length);
                assert.equal(output.replace(/\r/g, '').trim(), outputs[suffix], example.id);
            }
        });
    }
});

test('the ten Scratch-stage Cowgol lessons run with both packaged CP/M compilers', {
    skip: !process.env.BW_VERIFY_COWGOL_CPM
}, async t => {
    const local = createCowgolWasmToolchain({
        bundledBase: new URL('../overlay/scratch-gui/src/lib/cowgol-wasm/dist/', import.meta.url).href
    });
    const rows = examplesForCode.filter(example => matchesCodeExampleScope(example, {machine: 'stage', language: 'cowgol'}));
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
