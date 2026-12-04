// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {gunzipSync} from 'node:zlib';
import {createDebugSession, createDebugTarget} from 'bw-board';
import {compileCowgol, cowgolDosConfig, cowgolDosVariantForDevice, cowgolEaterDetail, cowgolRiscvDetail,
    cowgolRiscvImage, cowgolRunProfileFor, cowgolTargetForDevice} from '../overlay/scratch-gui/src/lib/bw-lang/cowgol-compile.js';
import {createI8086DosBench} from '../overlay/scratch-gui/src/lib/bw-debug/i8086-dos-bench.js';
import {createI80386DosBench} from '../overlay/scratch-gui/src/lib/bw-debug/i80386-dos-bench.js';
import retroExamples from '../overlay/scratch-gui/src/lib/code-example-retro.js';
import {matchesCodeExampleScope} from '../overlay/scratch-gui/src/lib/code-example-library.js';

const endpoint = process.env.BW_COWGOL_COMPILE_ENDPOINT || 'https://stc-compiler.vercel.app/compile';
const expected = {
    'message': 'Hello from Cowgol',
    'sum': '42',
    'counter': '8',
    'difference': '18',
    'multiply': '16',
    'negative': '-15',
    'branch': 'below limit',
    'loop': '3\n2\n1',
    'accumulate': '15',
    'use-two-values': '9\n6',
    'larger-measurement': '28\n9',
    'average-measurements': '14'
};
const targets = {eater6502: ['eater6502'], riscv32: ['riscv32'], dos: ['i8086', 'i80386']};
const normalize = output => output.replace(/\r/g, '').trimEnd();

async function runEater (artifact) {
    const {rom, machineConfig6502: config} = cowgolEaterDetail(artifact.bytes);
    const {target, adapter} = await createDebugTarget('eater6502', {rom, config});
    const bytes = [];
    adapter.onSerial(byte => bytes.push(byte));
    const session = createDebugSession(target, {onChange() {}});
    session.start();
    for (let frame = 0; frame < 60 && !adapter.machine.cpu.stopped; frame++) {
        adapter.advanceNs(5_000_000);
    }
    assert.equal(adapter.machine.cpu.stopped, true, 'the Cowgol ROM should execute STP');
    return Buffer.from(bytes).toString('ascii');
}

async function runRiscv (artifact) {
    const {image} = cowgolRiscvDetail(artifact.image);
    const {target, adapter} = await createDebugTarget('riscv32', {image});
    const bytes = [];
    adapter.onSerial(byte => bytes.push(byte));
    const session = createDebugSession(target, {onChange() {}});
    session.start();
    for (let frame = 0; frame < 100 && !adapter.exited(); frame++) adapter.advanceNs(5_000_000);
    assert.equal(adapter.exited(), true, 'the Cowgol guest should exit');
    assert.equal(adapter.exitCode(), 0);
    return Buffer.from(bytes).toString('ascii');
}

async function runDos (artifact, machine, text) {
    const variant = cowgolDosVariantForDevice(machine);
    const config = cowgolDosConfig({variant, display: true});
    assert.equal(config.machine, machine);
    assert.deepEqual(config.bootOrder, ['exe']);
    const create = variant === '80386' ? createI80386DosBench : createI8086DosBench;
    const output = [];
    const bench = await create({bytes: artifact.bytes, format: 'exe', variant, onChar: char => output.push(char)});
    assert.equal(bench.machine.config.variant, variant);
    for (let step = 0; step < 300_000 && !bench.terminated; ++step) bench.step();
    assert.equal(bench.terminated, true, 'the MZ program should terminate through DOS');
    assert.equal(bench.exitCode, 0);
    assert.equal(bench.screenText().map(line => line.trimEnd()).filter(Boolean).join('\n'), text,
        'the DOS text screen must contain the same output as the serial callback');
    return output.join('');
}

async function runExample (machine, artifact, text) {
    const output = await (machine === 'eater6502' ? runEater(artifact) :
        machine === 'riscv32' ? runRiscv(artifact) : runDos(artifact, machine, text));
    assert.equal(normalize(output), text, machine);
}

function lessonsFor (machine, compilerTarget) {
    const prefix = `cowgol-${machine}-`;
    const runProfile = cowgolRunProfileFor(machine, compilerTarget);
    const rows = retroExamples.filter(example => matchesCodeExampleScope(example, {
        machine, language: 'cowgol', runProfile
    }));
    assert.ok(rows.every(row => row.compilerTarget === compilerTarget && row.routes.includes(compilerTarget) &&
        row.runProfile === runProfile && row.id.startsWith(prefix)), machine);
    const programs = new Map(rows.map(row => [row.id.slice(prefix.length), row.source]));
    assert.deepEqual([...programs.keys()].sort(), Object.keys(expected).sort(), machine);
    assert.equal(new Set(programs.values()).size, programs.size, machine);
    return programs;
}

test('Hosted Cowgol profiles expose twelve matching lessons and execute the recorded greeting', async t => {
    const fixture = JSON.parse(gunzipSync(readFileSync(new URL(
        './fixtures/cowgol-hosted-native-hello.json.gz', import.meta.url))));
    for (const [compilerTarget, machines] of Object.entries(targets)) {
        const {base64, compiler_commit: revision, image} = fixture.targets[compilerTarget];
        assert.match(revision, /^[0-9a-f]{40}$/);
        const bytes = Buffer.from(base64, 'base64');
        const artifact = {bytes, ...(compilerTarget === 'riscv32' && {image: cowgolRiscvImage(bytes, image)})};
        for (const machine of machines) {
            await t.test(machine, async () => {
                const code = lessonsFor(machine, compilerTarget).get('message');
                assert.equal(createHash('sha256').update(code).digest('hex'), fixture.sourceSha256);
                await runExample(machine, artifact, expected.message);
            });
        }
    }
});

test('Hosted Cowgol compiles and executes all scoped lessons on the board and DOS Code targets', {
    skip: !process.env.BW_VERIFY_COWGOL_HOSTED && 'set BW_VERIFY_COWGOL_HOSTED=1 to compile on the hosted service (at most 40 requests a minute)'
}, async t => {
    for (const [compilerTarget, machines] of Object.entries(targets)) {
        await t.test(compilerTarget, async t => {
            const lessons = lessonsFor(machines[0], compilerTarget);
            for (const machine of machines) {
                assert.equal(cowgolTargetForDevice(machine), compilerTarget);
                assert.deepEqual(lessonsFor(machine, compilerTarget), lessons);
            }
            for (const [lesson, source] of lessons) {
                await t.test(lesson, async () => {
                    const artifact = await compileCowgol(source, compilerTarget, {endpoint, local: null,
                        signal: AbortSignal.timeout(60000)});
                    assert.equal(artifact.route, 'hosted');
                    for (const machine of machines) await runExample(machine, artifact, expected[lesson]);
                });
            }
        });
    }
});
