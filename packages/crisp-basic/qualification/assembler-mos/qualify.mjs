// SPDX-License-Identifier: BSD-3-Clause
// The optional ROM process runs a copy of this file outside the checkout.
// The normal check only reads the recorded data and the local source interpreter.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const capture = process.argv[2] === 'rom';
const wasm = process.argv[2] === 'wasm';
assert.ok(capture || wasm || !process.argv[2], 'Usage: node qualify.mjs [rom|wasm]');
const file = name => new URL(name, import.meta.url);
const fixtures = {display: 0, mode: 0, keyboard: 0, escape: 0, buffer: 0, line: 3, limits: 8, clocks: 10, memory: 3};
const hex = bytes => Buffer.from(bytes).toString('hex');

// Compare the service contract. For example, inserting a key leaves a
// Model B buffer index in Y. It belongs to that MOS implementation.
function result(address, request, {a, x, y, p}) {
    const c = p & 1;
    switch (address) {
        case 0xffe0: return ['OSRDCH', a, x, y, c];
        case 0xffe3: return ['OSASCI', a, x, y];
        case 0xffe7: return ['OSNEWL', a, x, y];
        case 0xffec: return ['OSWRCR', a, x, y];
        case 0xffee: return ['OSWRCH', a, x, y];
        case 0xfff1: return request === 0 ? ['OSWORD 0', a, y, c] : ['OSWORD ' + request, a];
        case 0xfff4:
            if (request === 138) return ['OSBYTE 138', a, x, c];
            if (request === 15) return ['OSBYTE 15', a];
            if (request === 126) return ['OSBYTE 126', a, x];
            if (request === 124 || request === 125) return ['OSBYTE ' + request, a, x, y];
            return ['OSBYTE ' + request, a, x, y, c];
        default: throw new Error('Unexpected service address ' + address);
    }
}

async function modelB(source, length) {
    const {MachineSession} = await import('jsbeeb');
    const machine = new MachineSession('B-DFS1.2');
    const vdu = [], calls = [];
    let start, pending, record;
    try {
        await machine.initialise();
        assert.match((await machine.boot()).screenText, /BBC Computer 32K/);
        await machine.loadBasic(source);
        machine.onExecute(pc => {
            if (record) return;
            // Count bytes written by the caller and by other MOS entry
            // points (e.g. OSNEWL) only while the test routine is active.
            if (start && pc === 0xffee) vdu.push(machine.registers().a);
            if (pc < 0x1900 || pc >= 0x4000) return;
            start ??= pc;
            const registers = machine.registers();
            if (pending) {
                assert.equal(pc, pending.pc + 3);
                assert.equal(registers.s, pending.s);
                calls.push(result(pending.address, pending.a, registers));
                pending = null;
            }
            const [opcode, lo, hi] = machine.readMemory(pc, 3);
            if (opcode === 0x20) pending = {...registers, address: lo | hi << 8};
            // All fixtures are straight-line routines with one terminal RTS.
            if (opcode === 0x60) record = {
                code: hex(machine.readMemory(start, pc - start + 1)),
                calls, vdu: hex(vdu), data: length ? hex(machine.readMemory(0x710, length)) : ''
            };
        });
        await machine.type('RUN');
        // runUntilPrompt also stops *inside* OSWORD 0 while reading keys.
        for (let i = 0; !record && i < 100; i++) await machine.runFor(40000);
        assert.ok(record && calls.length, 'No returning test routine: ' + machine.drainOutput().screenText);
        return record;
    } finally {
        machine.destroy();
    }
}

async function interpret(source, assembler, observe) {
    const {createAssemblyInterpreter} = await import('../../src/assembler/interpreter.mjs');
    const runner = createAssemblyInterpreter(source, {assembler});
    for (const {kind, step} of runner.events) if (kind === 'cpu') observe(step);
    return runner.snapshot();
}

async function compiled(source, assembler, target, observe) {
    const [{compileSource}, {buildCompiledC}, {runCompiledWasm}] = await Promise.all([
        import('../../src/compiler/index.mjs'), import('../../src/compiler-targets.mjs'), import('../../src/compiled-wasm.mjs')
    ]);
    const dir = await mkdtemp(join(tmpdir(), 'crispbasic-mos-'));
    try {
        const sourcePath = join(dir, 'guest.c'), output = join(dir, 'guest.wasm');
        await writeFile(sourcePath, compileSource(source, {assembler, target}).c);
        await buildCompiledC({sourcePath, output, target});
        let memory;
        const run = await runCompiledWasm(await readFile(output), {
            assembler, onGuestStep: observe, onGuestCall: call => { memory = call.memory; }
        });
        assert.equal(run.exitCode, 0, Buffer.from(run.stderr).toString());
        assert.equal(run.stderr.length, 0);
        return {text: run.text, memory};
    } finally {
        await rm(dir, {recursive: true, force: true});
    }
}

async function portable(source, length, assembler, target) {
    const code = [], calls = [];
    function observe(step) {
        if (step.service) {
            assert.equal(step.after.s, step.before.s + 2);
            calls.push(result(step.before.pc, step.before.a, step.after));
        } else code.push(...step.bytes);
    }
    const {text, memory} = target === 'source' ? await interpret(source, assembler, observe) :
        await compiled(source, assembler, target, observe);
    return {code: hex(code), calls, vdu: hex(Buffer.from(text, 'latin1')), data: hex(memory.slice(0x710, 0x710 + length))};
}

const reference = file('model-b.json');
const rows = capture ? {} : JSON.parse(await readFile(reference, 'utf8'));
for (const [name, length] of Object.entries(fixtures)) {
    const source = (await readFile(file(name + '.bas'), 'utf8')).replaceAll('\r\n', '\n');
    const sha256 = createHash('sha256').update(source).digest('hex');
    if (capture) {
        rows[name] = {sha256, ...await modelB(source, length)};
    } else {
        for (const assembler of ['nmos6502', 'w65c02']) {
            for (const target of wasm ? ['wasm32-wasi', 'wasm32-brickwright'] : ['source']) {
                const actual = {sha256, ...await portable(source, length, assembler, target)};
                assert.deepEqual(actual, rows[name], [assembler, target, name].join(' '));
            }
        }
    }
    const {code, calls} = rows[name];
    console.log(name, code.length / 2, 'code bytes,', calls.length, 'service calls');
}
if (capture) {
    // Keep the trace scannable with one service return per line.
    const json = JSON.stringify(rows, null, 2).replace(/\[\s+"OS[A-Z0-9 ]+"(?:,\s+\d+)+\s+\]/g,
        row => JSON.stringify(JSON.parse(row)));
    await writeFile(reference, json + '\n');
}
