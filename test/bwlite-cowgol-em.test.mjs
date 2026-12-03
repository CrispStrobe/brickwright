// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {link, mkdir, mkdtemp, readFile, readdir, rm, stat, symlink, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';

const cli = fileURLToPath(new URL('../bin/bwlite.mjs', import.meta.url));
const call = (cwd, ...args) => spawnSync(process.execPath, [cli, ...args], {
    cwd, encoding: 'utf8', env: {...process.env, NODE_NO_WARNINGS: '1'}, timeout: 120000
});
const fixture = async t => {
    const cwd = await mkdtemp(join(tmpdir(), 'bwlite-cowgol-em-test-'));
    t.after(() => rm(cwd, {recursive: true, force: true}));
    return cwd;
};

test('Cowgol EM describes its local toolchain and rejects mismatched options', async t => {
    const cwd = await fixture(t);
    const help = call(cwd, 'cowgol', '--help');
    assert.equal(help.status, 0, help.stderr);
    assert.match(help.stdout, /em-build.*--cowgol-dir/);
    const invoke = (...flags) => call(cwd, 'cowgol', 'em-build', 'a.cow', '--cowgol-dir', cwd, '-o', 'a.em', ...flags);
    for (const [options, error] of [
        [['--target', 'em22'], /em44 or linux386/],
        [['--endpoint', 'https://example.invalid'], /local checkout/],
        [['--timeout-ms', '0'], /integer from 1 to 300000/]
    ]) {
        const result = invoke(...options);
        assert.equal(result.status, 2, result.stderr);
        assert.match(result.stderr, error);
    }
    const native = call(cwd, 'cowgol', 'build', 'a.cow', '--target', 'z80-cpm', '-o', 'A.COM', '--optimize');
    assert.equal(native.status, 2, native.stderr);
    assert.match(native.stderr, /Native Cowgol builds use/);
    assert.deepEqual(await readdir(cwd), []);
});

const checkout = process.env.BW_COWGOL_EM_CHECKOUT;
test('Cowgol EM builds and runs with the native stages and bundled ACK', {
    skip: !checkout && 'requires BW_COWGOL_EM_CHECKOUT with the Cowgol EM host stages'
}, async t => {
    const cwd = await fixture(t);
    const source = 'with spaces.cowgol';
    const includes = 'include files';
    const out = 'program.em';
    await mkdir(join(cwd, includes));
    const header = join(includes, 'echo.coh');
    const headerSource = 'sub echo() is print_char(get_char()); end sub;\n';
    await writeFile(join(cwd, header), headerSource);
    const program = 'include "cowgol.coh";\ninclude "echo.coh";\necho();\n';
    await writeFile(join(cwd, source), program);
    await writeFile(join(cwd, 'stdin.txt'), 'Q\n');

    const build = (output, ...flags) => call(cwd, 'cowgol', 'em-build', source,
        '--cowgol-dir', resolve(checkout), '-I', includes, '-o', output, ...flags);
    const linked = build(out, '--bindir', join(resolve(checkout), 'bin'));
    assert.equal(linked.status, 0, linked.stderr);
    const image = await readFile(join(cwd, out));
    const run = call(cwd, 'ack', 'em-run', out, '--stdin', 'stdin.txt');
    assert.equal(run.status, 0, run.stderr);
    assert.equal(run.stdout, 'Q');

    const linux = build('program.elf', '--target', 'linux386', '--optimize');
    assert.equal(linux.status, 0, linux.stderr);
    const elf = await readFile(join(cwd, 'program.elf'));
    assert.deepEqual([...elf.subarray(0, 7)], [0x7f, 0x45, 0x4c, 0x46, 1, 1, 1]);
    assert.equal(elf.readUInt16LE(18), 3);
    assert.equal((await stat(join(cwd, 'program.elf'))).mode & 0o111, 0o111);
    if (process.env.BW_COWGOL_EM_I386_RUNNER) {
        const native = spawnSync(process.env.BW_COWGOL_EM_I386_RUNNER, ['program.elf'], {
            cwd, encoding: 'utf8', input: 'Q\n', timeout: 10000
        });
        assert.ifError(native.error);
        assert.equal(native.status, 0, native.stderr);
        assert.equal(native.stdout, 'Q');
    }

    await symlink(source, join(cwd, 'alias.em'));
    await link(join(cwd, source), join(cwd, 'hardlink.em'));
    for (const output of [source, 'alias.em', 'hardlink.em', header]) {
        const collision = build(output);
        assert.equal(collision.status, 2, collision.stderr);
        assert.match(collision.stderr, /output must/);
    }
    assert.equal(await readFile(join(cwd, source), 'utf8'), program);
    assert.equal(await readFile(join(cwd, header), 'utf8'), headerSource);

    const packageFailure = build(out, '--package', 'missing-ack-package');
    assert.equal(packageFailure.status, 2, packageFailure.stderr);
    assert.match(packageFailure.stderr, /ACK EM:/);
    assert.deepEqual(await readFile(join(cwd, out)), image);

    await writeFile(join(cwd, source), 'include "missing.coh";\n');
    const compileFailure = build(out);
    assert.equal(compileFailure.status, 2, compileFailure.stderr);
    assert.match(compileFailure.stderr, /cowfe-for-em-with-ncgen failed/);
    assert.deepEqual(await readFile(join(cwd, out)), image);
});
