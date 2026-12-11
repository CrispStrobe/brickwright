// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile, writeFile, mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createAssemblyInterpreter} from '../src/assembler/interpreter.mjs';
import {compileSource} from '../src/compiler/index.mjs';
import {buildCompiledC} from '../src/compiler-targets.mjs';
import {runCompiledWasm} from '../src/compiled-wasm.mjs';
import {runCompiledWasmInWorker} from '../src/compiled-wasm-session.mjs';

for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
    for (const name of ['pixels', 'colour', 'strings', 'keys', 'tone', 'irq']) {
        test(target + ' Electron source, compiled guest, worker · ' + name, async t => {
            const dir = await mkdtemp(join(tmpdir(), 'cb-electron-'));
            t.after(() => rm(dir, {recursive: true, force: true}));
            const output = join(dir, 'test.wasm'), sourcePath = join(dir, 'test.c');
            const source = await readFile(new URL('../examples/assembler/electron/' + name + '.bas', import.meta.url), 'utf8');
            const assembler = 'nmos6502';
            const options = {assembler, machine: 'electron', keys: [-1]};
            await writeFile(sourcePath, compileSource(source, {assembler, target}).c);
            await buildCompiledC({sourcePath, output, target});
            const wasm = await readFile(output);
            const vm = createAssemblyInterpreter(source, options);
            // Consume both streams incrementally even for the 62K-instruction fill.
            let retired = 0;
            function nextStep() {
                for (;;) {
                    const {value, done} = vm.events.next();
                    if (done) return;
                    if (value.step) return value.step;
                }
            }
            let ram;
            const result = await runCompiledWasm(wasm, {...options,
                onGuestStep(s) { retired++; assert.deepEqual(s, nextStep()); },
                onGuestCall(s) { ram = s.memory; }
            });
            assert.equal(nextStep(), undefined);
            const expected = vm.snapshot();
            assert.ok(retired > 0);
            assert.equal(result.exitCode, 0);
            assert.equal(result.text, expected.text);
            assert.deepEqual(result.screen, expected.screen);
            assert.deepEqual(result.electron, expected.electron);
            assert.deepEqual(ram.slice(0x2000, 0x3000), expected.memory.slice(0x2000, 0x3000));
            const worker = await runCompiledWasmInWorker(wasm, options);
            assert.equal(worker.exitCode, 0);
            assert.equal(worker.text, expected.text);
            assert.deepEqual(worker.electron, expected.electron);
        });
    }
}
