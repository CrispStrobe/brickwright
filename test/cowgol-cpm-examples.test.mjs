// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {runCpmProgram} from '../overlay/scratch-gui/src/lib/bw-debug/cpm-compile.js';
import {createCpmZ80Bench} from '../overlay/scratch-gui/src/lib/bw-debug/cpm-z80-bench.js';
import {compileCowgol, cowgolCpmConfig, cowgolRunProfileFor, cowgolTargetForDevice}
    from '../overlay/scratch-gui/src/lib/bw-lang/cowgol-compile.js';
import {runMachineConfig} from '../overlay/scratch-gui/src/lib/bw-machines/run-machine.js';
import {examplesForCode, matchesCodeExampleScope} from '../overlay/scratch-gui/src/lib/code-example-library.js';
import {createCowgolWasmToolchain} from '../overlay/scratch-gui/src/lib/cowgol-wasm/runtime.js';

const expected = new Map([
    ['message', 'Hello from Cowgol'],
    ['sum', '42'],
    ['counter', '8'],
    ['difference', '18'],
    ['multiply', '16'],
    ['negative', '-15'],
    ['branch', 'below limit'],
    ['loop', '3\n2\n1'],
    ['accumulate', '15'],
    ['use-two-values', '9\n6'],
    ['temperature', '14'],
    ['elapsed-time', '2\n3\n4'],
    ['calibration', '40\n-10'],
    ['histogram', '2\n2\n4'],
    ['range', '-4\n27\n31'],
    ['primes', '2\n3\n5\n7\n11\n13\n17\n19'],
    ['insertion-sort', '-2\n3\n3\n5\n12'],
    ['weighted-sum', '40'],
    ['reverse-digits', '4026'],
    ['status-flags', '4\nindicator enabled\npower disabled'],
    ['ring-buffer', '24\n19\n30'],
    ['inventory', '13']
]);

const bundledBase = new URL('../overlay/scratch-gui/src/lib/cowgol-wasm/dist/', import.meta.url).href;
const local = createCowgolWasmToolchain({bundledBase});
const maxSteps = 8_000_000;

const idFor = (id, machine, target) =>
    `cowgol-${machine ? `${machine}-` : ''}${id}${target === 'i8080-cpm' ? '-8080' : ''}`;

for (const [target, toolchain] of [['z80-cpm', 'cowgol-cpmz'], ['i8080-cpm', 'cowgol-cpm']]) {
    test(`all 22 Cowgol lessons compile and execute through both ${target} entry points`, async t => {
        assert.equal(cowgolTargetForDevice('z80', target), target);
        const rowsFor = machine => examplesForCode.filter(example => matchesCodeExampleScope(example, {
            machine: machine || 'stage', language: 'cowgol', runProfile: cowgolRunProfileFor(machine, target)
        }));
        const stage = rowsFor(null);
        const benchRows = rowsFor('z80');
        for (const rows of [stage, benchRows]) {
            assert.equal(rows.length, expected.size);
            assert.equal(new Set(rows.map(({title}) => title.en)).size, expected.size);
            assert.equal(new Set(rows.map(({source}) => source)).size, expected.size);
            assert.ok(rows.every(example => example.compilerTarget === target));
        }
        for (const [id, expectedText] of expected) {
            await t.test(id, async () => {
                const stageRow = stage.find(row => row.id === idFor(id, null, target));
                const benchRow = benchRows.find(row => row.id === idFor(id, 'z80', target));
                assert.ok(stageRow && benchRow, id);
                assert.equal(stageRow.source, benchRow.source);
                const artifact = await compileCowgol(stageRow.source, target, {
                    local, fetcher: () => assert.fail('the packaged Cowgol compiler runs offline')
                });
                assert.equal(artifact.route, 'wasm');
                assert.equal(artifact.toolchain, toolchain);
                assert.equal(artifact.origin, 0x100);
                assert.equal(artifact.filename, 'program.com');
                const output = `${expectedText}\n`;

                const inApp = await runCpmProgram({bytes: artifact.bytes, maxSteps});
                assert.equal(inApp.terminated, true);
                assert.equal(inApp.exitCode, 0);
                assert.equal(inApp.screen.replace(/\r/g, ''), output);

                const config = {...cowgolCpmConfig({target}), slots: {com: {url: 'local-media:cowgol.com'}}};
                const launch = await runMachineConfig(config, {fetcher: () => ({bytes: artifact.bytes}), dispatch: () => {}});
                assert.equal(launch.detail.kind, 'z80');
                assert.equal(launch.detail.slotId, 'com');
                assert.deepEqual(launch.detail.bytes, artifact.bytes);
                const bench = await createCpmZ80Bench({bytes: launch.detail.bytes});
                for (let steps = 0; steps < maxSteps && !bench.terminated; ++steps) bench.step();
                assert.equal(bench.terminated, true);
                assert.equal(bench.exitCode, 0);
                const report = bench.report();
                assert.equal(report.stdout.replace(/\r/g, ''), output);
                assert.deepEqual(report.unsupported, []);
            });
        }
    });
}
