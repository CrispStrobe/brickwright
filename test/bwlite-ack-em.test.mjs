// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtemp, readFile, readdir, rm, symlink, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {ackWasmBundle, loadAckCompiler} from './helpers/ack-wasm-package.mjs';

const cli = fileURLToPath(new URL('../bin/bwlite.mjs', import.meta.url));
const call = (cwd, ...args) => spawnSync(process.execPath, [cli, 'ack', ...args], {
    cwd, encoding: 'utf8', env: {...process.env, NODE_NO_WARNINGS: '1'}, timeout: 120000
});

const fixture = async t => {
    const path = await mkdtemp(join(tmpdir(), 'bwlite-ack-em-test-'));
    t.after(() => rm(path, {recursive: true, force: true}));
    return path;
};

async function compileC (compiler, target, code) {
    const {artifact} = await compiler.compile({language: 'c', target, files: {'program.c': code}, optimize: 1});
    return artifact;
}

test('the ACK CLI runs all three bundled linked EM models and returns the guest exit code', async t => {
    const cwd = await fixture(t);
    const {createCompiler} = await loadAckCompiler();
    const compiler = createCompiler({baseURL: ackWasmBundle, timeoutMs: 90000});
    t.after(() => compiler.dispose());
    for (const target of ['em22', 'em24', 'em44']) {
        const name = `${target}.out`;
        const program = await compileC(compiler, target,
            '#include <stdio.h>\nint main(void) { puts("Hello EM"); return 17; }\n');
        await writeFile(join(cwd, name), program);
        const result = call(cwd, 'em-run', name);
        assert.equal(result.error, undefined);
        assert.equal(result.status, 17, result.stderr);
        assert.equal(result.stdout, 'Hello EM\n');
        assert.equal(result.stderr, '');
    }

    const loop = await compileC(compiler, 'em44', 'int main(void) { for (;;) {} }\n');
    await writeFile(join(cwd, 'loop.out'), loop);
    const stopped = call(cwd, 'em-run', 'loop.out', '--timeout-ms', '250');
    assert.equal(stopped.status, 2, stopped.stderr);
    assert.match(stopped.stderr, /timed out|execution exceeded/i);
});

test('the ACK CLI refuses invalid files and source/output aliases before linking', async t => {
    const cwd = await fixture(t);
    const source = ' mes 2,4,4\n';
    await writeFile(join(cwd, 'source.e'), source);
    await symlink('source.e', join(cwd, 'alias.e'));
    const invalid = call(cwd, 'em-run', 'source.e');
    assert.equal(invalid.status, 2);
    assert.match(invalid.stderr, /linked ACK EM/);
    const same = call(cwd, 'em-build', 'source.e', '-o', 'alias.e');
    assert.equal(same.status, 2);
    assert.match(same.stderr, /output path must differ/);
    assert.equal(await readFile(join(cwd, 'source.e'), 'utf8'), source);
    assert.equal(call(cwd, 'em-run', 'source.e', '--timeout-ms', '0').status, 2);
});

test('external EM links and runs offline through a qualified package', async t => {
    const cwd = await fixture(t);
    const directory = fileURLToPath(ackWasmBundle);
    const manifest = JSON.parse(await readFile(join(directory, 'manifest.json'), 'utf8'));
    const chosenPackage = process.env.BW_ACK_WASM_PACKAGE ? ['--package', directory] : [];
    if (!chosenPackage.length) assert.ok(manifest.capabilities.externalEm, 'bundled ACK must support external EM44');
    const source = ' mes 2,4,4\n exp $main\n exp $answer\n pro $main,0\n cal $answer\n lfr 4\n ret 4\n end 0\n';
    await writeFile(join(cwd, 'main.e'), source);
    await writeFile(join(cwd, 'answer.e'), ' mes 2,4,4\n exp $answer\n pro $answer,0\n loc 42\n ret 4\n end 0\n');
    await writeFile(join(cwd, 'program.out'), 'previous artifact');
    const build = call(cwd, 'em-build', 'main.e', 'answer.e', '-o', 'program.out', ...chosenPackage);
    if (!manifest.capabilities.externalEm) {
        assert.equal(build.status, 2);
        assert.match(build.stderr, /does not support external EM44/);
        assert.equal(await readFile(join(cwd, 'program.out'), 'utf8'), 'previous artifact');
        return;
    }
    assert.equal(build.status, 0, build.stderr);
    const linked = await readFile(join(cwd, 'program.out'));
    const run = call(cwd, 'em-run', 'program.out', '--package', directory);
    assert.equal(run.status, 42, run.stderr);

    const {createCompiler} = await loadAckCompiler();
    const compiler = createCompiler({baseURL: ackWasmBundle, timeoutMs: 90000});
    t.after(() => compiler.dispose());
    const echo = await compileC(compiler, 'em44',
        '#include <stdio.h>\nint main(void) { int c; while ((c = getchar()) != EOF) putchar(c); return 0; }\n');
    await writeFile(join(cwd, 'echo.out'), echo);
    await writeFile(join(cwd, 'input.txt'), 'hello\n');
    const echoed = call(cwd, 'em-run', 'echo.out', '--package', directory, '--stdin', 'input.txt');
    assert.equal(echoed.status, 0, echoed.stderr);
    assert.equal(echoed.stdout, 'hello\n');

    const linux = call(cwd, 'em-build', 'main.e', 'answer.e', '-o', 'program.elf', '--target', 'linux386', '--package', directory);
    assert.equal(linux.status, 0, linux.stderr);
    const elf = await readFile(join(cwd, 'program.elf'));
    assert.deepEqual([...elf.subarray(0, 7)], [0x7f, 0x45, 0x4c, 0x46, 1, 1, 1]);
    assert.equal(elf.readUInt16LE(18), 3);
    await writeFile(join(cwd, 'main.e'), source.replace('cal $answer', 'bogus 42'));
    const failed = call(cwd, 'em-build', 'main.e', 'answer.e', '-o', 'program.out', '--package', directory);
    assert.equal(failed.status, 2);
    assert.match(failed.stderr, /bad mnemonic/i);
    assert.deepEqual(await readFile(join(cwd, 'program.out')), linked);
    assert.ok(!(await readdir(cwd)).some(name => name.startsWith('.bwlite-ack-em-')));
});
