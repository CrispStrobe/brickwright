// SPDX-License-Identifier: BSD-3-Clause
// *LOWERCASE on the WASM routes: the binary64 fixtures recorded from the
// native console interpreter, compiled for wasm32-wasi and wasm32-brickwright
// and run in the compiled-WASM host. (The WASM reference interpreter links
// no OSCLI, so it cannot set the flag; it is no oracle for ON.)
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {compileSource} from '../src/compiler/index.mjs';
import {buildExtendedCompiledC} from '../src/compiler-extended-targets.mjs';
import {resolveToolCommand} from '../src/toolchain-command.mjs';
import {runCompiledWasm} from '../src/compiled-wasm.mjs';
import {lowercaseCases} from './compiler-lowercase-cases.mjs';

const compiler = process.env.WASI_CC || (process.env.WASI_SDK_PATH && path.join(process.env.WASI_SDK_PATH, 'bin', 'clang')) || process.env.EMCC || 'emcc';
const available = (() => {
    try {
        const command = resolveToolCommand(compiler, ['--version']);
        return spawnSync(command.executable, command.args, {timeout: 10000}).status === 0;
    } catch { return false; }
})();
const options = {skip: !available && process.env.CRISPBASIC_REQUIRE_WASM_TOOLCHAIN !== '1' && 'WASI compiler unavailable', timeout: 600000};

for (const fixture of lowercaseCases.filter(c => c.profiles.includes('binary64')))
    for (const target of ['wasm32-wasi', 'wasm32-brickwright'])
        test(`compiler *LOWERCASE / ${target}: ${fixture.name}`, options, async t => {
            const directory = await mkdtemp(path.join(os.tmpdir(), 'crispbasic-lowercase-'));
            t.after(() => rm(directory, {recursive: true, force: true}));
            const sourcePath = path.join(directory, 'program.c'), output = path.join(directory, 'program.wasm');
            await writeFile(sourcePath, compileSource(fixture.source, {target, filename: 'lower.bas'}).c);
            await buildExtendedCompiledC({sourcePath, target, output, cc: compiler});
            const result = await runCompiledWasm(await readFile(output), {input: Buffer.from(fixture.input ?? '', 'latin1')});
            assert.equal(Buffer.from(result.stderr).toString('latin1'), '');
            assert.equal(Buffer.from(result.stdout).toString('latin1'), fixture.output);
            assert.equal(result.exitCode, 0);
        });
