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

const mixed = `PRINT "N=";
INPUT ""n%
PRINT "Key=";
A%=129:X%=0:Y%=0
key%=(USR(&FFF4) DIV 256) AND 255
A%=key%:CALL &FFEE:CALL &FFE7
PRINT n%
END`;
const line = await readFile(new URL('../examples/assembler/nmos6502/line.bas', import.meta.url), 'utf8');
for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
    for (const assembler of ['nmos6502', 'w65c02']) {
        test(assembler + ' shared BASIC/MOS I/O, watch writes and output limits on ' + target, async t => {
            const dir = await mkdtemp(join(tmpdir(), 'cb-mos-'));
            t.after(() => rm(dir, {recursive: true, force: true}));
            const output = join(dir, 'test.wasm'), sourcePath = join(dir, 'test.c');
            for (const [source, input, expected] of [[mixed, '42\nZ', 'N=\r\nKey=Z\n\r        42\r\n'],
                [line, 'Ada\r\n', 'Name? Ada\n\rHello, Ada\r\nLength 3\r\n']]) {
                await writeFile(sourcePath, compileSource(source, {assembler, target}).c);
                await buildCompiledC({sourcePath, output, target});
                const wasm = await readFile(output);
                const vm = createAssemblyInterpreter(source, {assembler, input});
                const steps = Array.from(vm.events).filter(e => e.step).map(e => e.step);
                const actual = [], chunks = [];
                const result = await runCompiledWasm(wasm, {assembler, input,
                    onGuestStep: s => actual.push(s), onStdout: chunk => chunks.push(chunk)});
                assert.equal(result.exitCode, 0, Buffer.from(result.stderr).toString());
                assert.equal(result.text, expected);
                assert.equal(Buffer.concat(chunks).toString('latin1'), expected);
                assert.equal(result.text, vm.snapshot().text);
                assert.deepEqual(result.screen, vm.snapshot().screen);
                assert.deepEqual(actual, steps);
                const worker = await runCompiledWasmInWorker(wasm, {assembler, input});
                assert.equal(worker.text, expected);
                await assert.rejects(runCompiledWasm(wasm, {assembler, input, maxOutputBytes: 7}),
                    e => e.code === 'output-limit' && Buffer.from(e.stdout).toString('latin1') === expected.slice(0, 7));
            }
        });
    }
}
