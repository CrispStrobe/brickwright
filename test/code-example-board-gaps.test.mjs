// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {compileRiscvC} from 'bw-board/riscv-cc-wasm.js';
import examples from '../overlay/scratch-gui/src/lib/code-example-board-gaps.js';
import {codeExampleMachines, matchesCodeExampleScope} from '../overlay/scratch-gui/src/lib/code-example-library.js';
import {codeLanguageRoutes} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {readStdioC} from '../overlay/scratch-gui/src/lib/sb3-creator-c-stdio.js';
import {importPackageSource} from './helpers/package-source.mjs';

const find = id => examples.find(example => example.id === id);

test('board examples declare exactly supported machine and language profiles', () => {
    assert.equal(new Set(examples.map(example => example.id)).size, examples.length);
    for (const example of examples) {
        assert.ok(example.title.en && example.title.de);
        assert.equal(example.routes.length, 1, example.id);
        const machines = codeExampleMachines(example);
        for (const machine of machines.length ? machines : [null]) {
            assert.ok(matchesCodeExampleScope(example, {machine: machine || 'stage', language: example.language}),
                `${example.id} for ${machine}`);
            const route = codeLanguageRoutes(example.language, machine, {remoteToolchains: true})
                .find(item => item.id === example.routes[0]);
            assert.ok(route && ['browser', 'simulator', 'guest'].includes(route.kind) && route.available !== false,
                `${example.id} must have an active route on ${machine || 'Scratch stage'}`);
        }
    }
});

test('the C via Blocks gallery listing converts to the expected Scratch speech', () => {
    const example = find('c-direct-stage-message');
    assert.equal(example.runProfile, 'bw-run-direct-c');
    assert.equal(readStdioC(example.source).pseudocode,
        'SPRITE Main:\n  WHEN flag clicked:\n    say "A message from C via Blocks!"\n');
});

test('the offline shecc gallery listing executes on the RISC-V machine', async () => {
    const example = find('c-shecc-array-sum');
    assert.equal(example.riscvCRoute, 'browser');
    const {RiscV32Machine} = await importPackageSource('bw-board/riscv32-machine.js');
    const {image} = await compileRiscvC(example.source);
    const machine = new RiscV32Machine().loadImage(image);
    machine.run(10_000);
    assert.equal(machine.exitCode, 0);
    assert.equal(machine.output, 'Array total: 42\n');
});

test('the ACK C gallery listing executes on its Linux 68K, DOS 8086 and Z80 ROM profiles', async t => {
    const {ackInAppRoutes, ackMachineConfig, compileAck} =
        await import('../overlay/scratch-gui/src/lib/bw-lang/ack.js');
    const loadCompiler = () => import('../overlay/scratch-gui/static/ack-wasm-cpm/ack.mjs');
    for (const platform of ['linux68k', 'msdos86', 'z80bench']) {
        await t.test(platform, async () => {
            const example = find(`c-ack-in-app-${platform}`);
            const route = ackInAppRoutes('c').find(item => item.platform === platform);
            const bytes = await compileAck(example.source, route, {loadCompiler});
            if (platform === 'linux68k') {
                const {runLinux68k} = await import('../overlay/scratch-gui/static/musashi/linux68k.mjs');
                const result = await runLinux68k(bytes);
                assert.equal(result.exitCode, 0);
                assert.equal(result.stdout, 'ACK execution 42\n');
                return;
            }
            if (platform === 'msdos86') {
                const {createI8086DosBench} = await import('../overlay/scratch-gui/src/lib/bw-debug/i8086-dos-bench.js');
                const bench = await createI8086DosBench({bytes, variant: '8086', format: 'com'});
                for (let step = 0; step < 200_000 && !bench.terminated; step++) bench.step();
                assert.equal(bench.exitCode, 0);
                assert.match(bench.screenText().join('\n'), /ACK execution 42/);
                return;
            }
            const {Z80Machine} = await importPackageSource('bw-board/z80-machine.js');
            const {machineConfig} = ackMachineConfig(route);
            const machine = new Z80Machine(machineConfig);
            const latch = machine.chips[machineConfig.latchConsole];
            const write = latch.write.bind(latch);
            let stdout = '';
            latch.write = (register, byte) => {
                write(register, byte);
                stdout += String.fromCharCode(byte);
            };
            machine.load(bytes);
            for (let step = 0; step < 60_000 && !stdout.includes('\n'); step++) machine.step();
            assert.equal(stdout.trim(), 'ACK execution 42');
        });
    }
});
