// SPDX-License-Identifier: BSD-3-Clause
// Real wasm32-wasi and wasm32-brickwright builds of the %% and restored-binding
// fixtures, run by the compiled-WASM host and compared byte for byte with the
// BBCSDL WASM reference interpreter.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {describe, test} from 'node:test';
import {createWasmSession} from '../index.mjs';
import {compileSource} from '../src/compiler/index.mjs';
import {buildExtendedCompiledC} from '../src/compiler-extended-targets.mjs';
import {resolveToolCommand} from '../src/toolchain-command.mjs';
import {runCompiledWasm} from '../src/compiled-wasm.mjs';
import {restoredBindingCases, wideIntegerBinary64Cases, wideIntegerCases} from './compiler-wide-integer-cases.mjs';

const compiler = process.env.WASI_CC || (process.env.WASI_SDK_PATH && path.join(process.env.WASI_SDK_PATH, 'bin', 'clang')) || process.env.EMCC || 'emcc';
const available = (() => {
    try {
        const command = resolveToolCommand(compiler, ['--version']);
        return spawnSync(command.executable, command.args, {timeout: 10000}).status === 0;
    } catch { return false; }
})();
const options = {skip: !available && process.env.CRISPBASIC_REQUIRE_WASM_TOOLCHAIN !== '1' && 'WASI compiler unavailable'};
const fixtures = [...wideIntegerCases, ...wideIntegerBinary64Cases, ...restoredBindingCases];

for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
    describe(`${target}: %% storage and restored bindings`, {...options, concurrency: 4}, () => {
        for (const fixture of fixtures) {
            test(`${target}: ${fixture.id}`, async t => {
                const directory = await mkdtemp(path.join(os.tmpdir(), 'crispbasic-wide-'));
                t.after(() => rm(directory, {recursive: true, force: true}));
                const sourcePath = path.join(directory, 'program.c'), output = path.join(directory, 'program.wasm');
                await writeFile(sourcePath, compileSource(fixture.source, {target, filename: `${fixture.id}.bas`}).c);
                await buildExtendedCompiledC({sourcePath, target, output, cc: compiler});
                const session = createWasmSession();
                t.after(() => session.dispose());
                const reference = await session.run(fixture.source, {filename: `${fixture.id}.bas`});
                assert.equal(reference.status, 'completed', JSON.stringify(reference));
                assert.deepEqual(Buffer.from(reference.output), Buffer.from(fixture.output, 'latin1'));
                const result = await runCompiledWasm(await readFile(output));
                assert.equal(result.exitCode, 0, Buffer.from(result.stderr ?? []).toString());
                assert.deepEqual(Buffer.from(result.stdout), Buffer.from(reference.output));
            });
        }
    });
}
