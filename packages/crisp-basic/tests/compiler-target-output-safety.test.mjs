// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {link, mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
import {buildCompiledC} from '../src/compiler-targets.mjs';

const cli = fileURLToPath(new URL('../bin/crispbasic.mjs', import.meta.url));
const basic = 'PRINT "preserved"\nEND\n';
const c = 'int main(void) { return 0; }\n';
async function workspace(t) {
    const dir = await mkdtemp(join(tmpdir(), 'crispbasic-output-safety-'));
    t.after(() => rm(dir, {recursive: true, force: true}));
    return dir;
}
function compile(dir, filename, ...args) {
    const result = spawnSync(process.execPath, [cli, 'compile', filename, ...args, '--json'],
        {cwd: dir, encoding: 'utf8', timeout: 30000});
    assert.ifError(result.error);
    assert.equal(result.status, 1, result.stdout || result.stderr);
    const receipt = JSON.parse(result.stdout);
    assert.equal(receipt.status, 'error');
    assert.match(receipt.error.message, /must not replace.*source file/);
}

test('CLI preserves BASIC sources that collide with native build-directory files', async t => {
    for (const filename of ['program.c', 'program']) {
        const dir = await workspace(t);
        await writeFile(join(dir, filename), basic);
        compile(dir, filename, '--output', 'out', '--build-dir', dir);
        assert.equal(await readFile(join(dir, filename), 'utf8'), basic);
        assert.deepEqual(await readdir(dir), [filename]);
    }
});

test('CLI protects BASIC sources from all firmware companion outputs before writing C', async t => {
    for (const [target, filename, output] of [
        ['uno', 'program.elf', 'program.hex'],
        ['pico', 'program.elf', 'program.uf2'],
        ['pico', 'program.bin', 'program.uf2'],
        ['bk10dx', 'program.ack', 'program.bin'],
        ['amigacpm', 'program.elf', 'program.68k'],
        ['ataritos', 'program.elf', 'program.tos'],
        ['rp2040-sram', 'program.image.json', 'program.elf'],
        ['riscv32', 'program.bin', 'program.elf']
    ]) {
        const dir = await workspace(t);
        await writeFile(join(dir, filename), basic);
        compile(dir, filename, '--target', target, '--output', output, '--cc', join(dir, 'missing-compiler'));
        assert.equal(await readFile(join(dir, filename), 'utf8'), basic);
        assert.deepEqual(await readdir(dir), [filename]);
    }
});

test('CLI protects sources from firmware build scratch files and the CMake build tree', async t => {
    for (const [target, filename, output] of [
        ['uno', 'program.elf', 'out.hex'],
        ['uno', 'program.hex', 'out.hex'],
        ['pico', 'CMakeLists.txt', 'out.uf2'],
        ['pico', 'build/original.bas', 'out.uf2'],
        ['rp2040-sram', 'program.elf', 'out.elf'],
        ['lx386', 'program.elf', 'out.elf']
    ]) {
        const dir = await workspace(t);
        if (filename.includes('/')) await mkdir(join(dir, 'build'));
        await writeFile(join(dir, filename), basic);
        compile(dir, filename, '--target', target, '--output', output, '--build-dir', dir);
        assert.equal(await readFile(join(dir, filename), 'utf8'), basic);
        assert.deepEqual((await readdir(dir)).sort(), [filename.split('/')[0]]);
    }
});

test('C builder refuses firmware companions that would replace its C source', async t => {
    for (const [target, filename, output] of [
        ['uno', 'program.elf', 'program.hex'],
        ['pico', 'program.elf', 'program.uf2'],
        ['pico', 'program.bin', 'program.uf2']
    ]) {
        const dir = await workspace(t), sourcePath = join(dir, filename);
        await writeFile(sourcePath, c);
        await assert.rejects(buildCompiledC({sourcePath, target, output: join(dir, output)}),
            /must not replace.*source file/);
        assert.equal(await readFile(sourcePath, 'utf8'), c);
        assert.deepEqual(await readdir(dir), [filename]);
    }
});

test('source protection resolves directory aliases and hard-linked file aliases', async t => {
    const dir = await workspace(t), sourceDir = join(dir, 'sources'), alias = join(dir, 'alias');
    await mkdir(sourceDir);
    await writeFile(join(sourceDir, 'program.bas'), basic);
    await symlink(sourceDir, alias, 'junction');
    compile(dir, 'sources/program.bas', '--emit-c', '--output', 'alias/program.bas');
    await link(join(sourceDir, 'program.bas'), join(dir, 'linked.c'));
    compile(dir, 'sources/program.bas', '--emit-c', '--output', 'linked.c');
    assert.equal(await readFile(join(sourceDir, 'program.bas'), 'utf8'), basic);
    assert.equal(await readFile(join(dir, 'linked.c'), 'utf8'), basic);
});

test('C builder still builds an existing build-directory program.c without replacing it', async t => {
    const dir = await workspace(t), sourcePath = join(dir, 'program.c'), output = join(dir, 'out');
    await writeFile(sourcePath, c);
    const receipt = await buildCompiledC({sourcePath, output, buildDirectory: dir});
    assert.equal(receipt.validation.status, 'build-only');
    assert.equal(await readFile(sourcePath, 'utf8'), c);
    const run = spawnSync(output, [], {timeout: 5000});
    assert.ifError(run.error);
    assert.equal(run.status, 0);
});
