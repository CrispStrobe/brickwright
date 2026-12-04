// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {link, mkdir, mkdtemp, readFile, readdir, rm, stat, symlink, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {createI8086DosBench} from '../overlay/scratch-gui/src/lib/bw-debug/i8086-dos-bench.js';
import {runDosProgram} from '../overlay/scratch-gui/src/lib/bw-debug/dos-compile.js';
import {readAckEmImagePlatform} from '../overlay/scratch-gui/static/ack-em22/runtime.mjs';

const cli = fileURLToPath(new URL('../bin/bwlite.mjs', import.meta.url));
const checkout = process.env.BW_COWGOL_EM_CHECKOUT;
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
        [['--target', 'em24'], /em22, cpm, pc86 or msdos86 for EM22/],
        [['--model', 'em22', '--target', 'linux386'], /em22, cpm, pc86 or msdos86 for EM22/],
        [['--model', 'em44', '--target', 'msdos86'], /em22, cpm, pc86 or msdos86 for EM22/],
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

test('Cowgol EM22 can build a PC/XT boot floppy', {
    skip: !checkout && 'requires BW_COWGOL_EM_CHECKOUT with the Cowgol EM22 host stages'
}, async t => {
    const cwd = await fixture(t);
    await writeFile(join(cwd, 'main.cow'), 'include "cowgol.coh";\nprint("Cowgol PC/XT\\n");\n');
    const result = call(cwd, 'cowgol', 'em-build', 'main.cow', '--cowgol-dir', resolve(checkout),
        '--target', 'pc86', '--out', 'pc.img', '--emit-em', 'pc.e');
    const bundled = new URL('../overlay/scratch-gui/static/ack-wasm-cpm/manifest.json', import.meta.url);
    const manifest = JSON.parse(await readFile(bundled, 'utf8'));
    if (!manifest.capabilities.externalEm?.models?.em22?.targets.includes('pc86')) {
        assert.equal(result.status, 2, result.stderr);
        assert.match(result.stderr, /does not support external EM22 for pc86/);
        assert.deepEqual(await readdir(cwd), ['main.cow']);
        return;
    }
    assert.equal(result.status, 0, result.stderr);
    const image = await readFile(join(cwd, 'pc.img'));
    assert.equal(image.length, 360 * 1024);
    assert.deepEqual([...image.subarray(510, 512)], [0x55, 0xaa]);
    assert.match(await readFile(join(cwd, 'pc.e'), 'utf8'), /^ mes 2,2,2\n/);
});

test('Cowgol EM22 compiles five workloads to DOS .COM and runs them in the 8086 bench', {
    skip: !checkout && 'requires BW_COWGOL_EM_CHECKOUT with the Cowgol EM22 host stages'
}, async t => {
    const upstream = resolve(checkout);
    const cases = [
        {name: 'greeting', source: 'print("Hello, Cowgol!\\n");', output: 'Hello, Cowgol!\n'},
        {name: 'wide integer', source: 'var n: uint32 := 65535; print_i32(n + 2); print_nl();', output: '65537\n'},
        {name: 'keyboard', source: 'print_char(get_char());', keys: 'Q', output: 'Q'},
        {name: 'edges', upstream: true},
        {name: 'files', upstream: true}
    ];
    for (const item of cases) {
        await t.test(item.name, async subtest => {
            const cwd = await fixture(subtest);
            const source = item.upstream ? join(upstream, 'tests', 'em', `${item.name}.test.cow`) : 'main.cow';
            if (!item.upstream) await writeFile(join(cwd, source), `include "cowgol.coh";\n${item.source}\n`);
            const expected = item.output ?? await readFile(join(upstream, 'tests', 'em', `${item.name}.good`), 'utf8');
            const build = (...options) => call(cwd, 'cowgol', 'em-build', source, '--cowgol-dir', upstream,
                '-I', upstream, '--target', 'msdos86', '--out', 'program.com', '--emit-em', 'program.e', ...options);
            const optimized = item.upstream ? ['--optimize'] : [];
            const linked = build(...optimized);
            assert.equal(linked.status, 0, linked.stderr);
            const module = await readFile(join(cwd, 'program.e'), 'utf8');
            assert.match(module, /^ mes 2,2,2\n/);
            const bytes = await readFile(join(cwd, 'program.com'));
            const result = await runDosProgram({bytes, keys: item.keys, maxSteps: 1_000_000});
            assert.equal(result.terminated, true);
            assert.equal(result.exitCode, 0);
            assert.equal(result.screen.replaceAll('\r\n', '\n'), expected);

            if (item.name === 'files') {
                const files = Array.from(result.files, ([name, data]) => [name.toUpperCase(), Buffer.from(data).toString()]);
                assert.deepEqual(files, [['EM-EDGES.TMP', 'hello, file']]);
                const failed = build('--package', 'missing-ack-package');
                assert.equal(failed.status, 2, failed.stderr);
                assert.match(failed.stderr, /ACK EM:/);
                assert.deepEqual(await readFile(join(cwd, 'program.com')), bytes);
                assert.equal(await readFile(join(cwd, 'program.e'), 'utf8'), module);
            }
        });
    }
});

test('Cowgol EM22 reports when the selected checkout only has the older EM44 driver', async t => {
    const cwd = await fixture(t);
    await mkdir(join(cwd, 'scripts'));
    await writeFile(join(cwd, 'scripts', 'build-em.py'), [
        'class BuildError(RuntimeError): pass', 'def protected_files(bindir): return []',
        'def check_destination(output, inputs): return output', 'def compile_em(*args, **kwargs): pass',
        'def publish(*args, **kwargs): pass', ''
    ].join('\n'));
    await writeFile(join(cwd, 'main.cow'), '');
    await writeFile(join(cwd, 'main.em'), 'previous artifact');
    const result = call(cwd, 'cowgol', 'em-build', 'main.cow', '--cowgol-dir', cwd, '--model', 'em22', '-o', 'main.em');
    assert.equal(result.status, 2, result.stderr);
    assert.match(result.stderr, /requires the Cowgol EM22 backend/);
    assert.equal(await readFile(join(cwd, 'main.em'), 'utf8'), 'previous artifact');
});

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

for (const name of ['edges', 'files']) {
    const source = checkout && join(resolve(checkout), `tests/em/${name}.test.cow`);
    test(`Cowgol EM22 runs the ${name} workload in the full interpreter and on CP/M`, {
        skip: (!source || !existsSync(source)) && `requires the Cowgol EM22 ${name} fixture and host stages`
    }, async t => {
        const cwd = await fixture(t);
        const upstream = resolve(checkout);
        const build = (out, ...options) => call(cwd, 'cowgol', 'em-build', source,
            '--cowgol-dir', upstream, '-I', upstream, '--out', out, ...options);
        const linked = build('program.em', '--model', 'em22', '--emit-em', 'program.e');
        assert.equal(linked.status, 0, linked.stderr);
        const module = await readFile(join(cwd, 'program.e'), 'utf8');
        const image = await readFile(join(cwd, 'program.em'));
        assert.match(module, /^ mes 2,2,2\n/);
        assert.equal(readAckEmImagePlatform(image), 'em22');
        const expected = await readFile(join(upstream, `tests/em/${name}.good`), 'utf8');
        const run = call(cwd, 'ack', 'em-run', 'program.em');
        assert.equal(run.status, 0, run.stderr);
        assert.equal(run.stdout, expected);

        const cpm = build('program.com', '--target', 'cpm', '--optimize');
        assert.equal(cpm.status, 0, cpm.stderr);
        const baseURL = new URL('../overlay/scratch-gui/static/ack-wasm-cpm/', import.meta.url);
        const {createCpmRunner} = await import(new URL('cpm.mjs', baseURL));
        const runner = createCpmRunner({baseURL});
        t.after(() => runner.dispose());
        const result = await runner.run({artifact: await readFile(join(cwd, 'program.com'))});
        const expectedCpm = await readFile(join(upstream, `tests/em/${name}.cpm.good`), 'utf8').catch(error => {
            if (error.code !== 'ENOENT') throw error;
            return expected;
        });
        assert.equal(Buffer.from(result.stdout).toString('utf8'), expectedCpm.replaceAll('\n', '\r\n'));

        const collision = build('program.em', '--model', 'em22', '--emit-em', 'program.em');
        assert.equal(collision.status, 2, collision.stderr);
        assert.match(collision.stderr, /another output/);
        const linkFailure = build('program.em', '--target', 'em22', '--emit-em', 'program.e', '--package', 'missing');
        assert.equal(linkFailure.status, 2, linkFailure.stderr);
        assert.match(linkFailure.stderr, /ACK EM:/);
        assert.deepEqual(await readFile(join(cwd, 'program.em')), image);
        assert.equal(await readFile(join(cwd, 'program.e'), 'utf8'), module);
    });
}


test('Cowgol EM22 integer operators match the upstream transcript on all four targets at O0 and O1', {
    skip: !checkout && 'requires the Cowgol checkout and its generated integer operator suite'
}, async t => {
    const upstream = resolve(checkout);
    const source = join(upstream, 'tests/em/ops.test.cow');
    const expected = await readFile(join(upstream, 'tests/em/ops.good'), 'utf8');
    assert.equal(expected.trimEnd().split('\n').length, 1074);
    const baseURL = new URL('../overlay/scratch-gui/static/ack-wasm-cpm/', import.meta.url);
    const {createCpmRunner} = await import(new URL('cpm.mjs', baseURL));
    const cpm = createCpmRunner({baseURL});
    t.after(() => cpm.dispose());

    for (const [target, suffix] of [['em22', 'em'], ['cpm', 'com'], ['msdos86', 'com'], ['pc86', 'img']]) {
        for (const optimize of [false, true]) {
            await t.test(`${target} O${Number(optimize)}`, async subtest => {
                const cwd = await fixture(subtest);
                const image = `operators.${suffix}`;
                const linked = call(cwd, 'cowgol', 'em-build', source, '--cowgol-dir', upstream, '-I', upstream,
                    '--target', target, '--out', image, ...(optimize ? ['--optimize'] : []));
                assert.equal(linked.status, 0, linked.stderr);
                if (target === 'em22') {
                    const result = call(cwd, 'ack', 'em-run', image);
                    assert.equal(result.status, 0, result.stderr);
                    assert.equal(result.stdout, expected);
                    return;
                }
                const bytes = await readFile(join(cwd, image));
                if (target === 'cpm') {
                    const result = await cpm.run({artifact: bytes});
                    assert.equal(Buffer.from(result.stdout).toString().replaceAll('\r\n', '\n'), expected);
                } else if (target === 'msdos86') {
                    const result = await runDosProgram({bytes, maxSteps: 10_000_000});
                    assert.equal(result.terminated, true);
                    assert.equal(result.exitCode, 0);
                    assert.equal(result.screen.replaceAll('\r\n', '\n'), expected);
                } else {
                    let output = '';
                    let halted = false;
                    const halt = '\n\rHalted.\n\r';
                    const guest = await createI8086DosBench({bytes, format: 'disk', onChar: char => {
                        output += char;
                        halted = output.endsWith(halt);
                    }});
                    for (let step = 0; step < 10_000_000 && !halted; step++) guest.step();
                    assert.ok(halted, 'the PC/XT program must report a clean halt');
                    const transcript = output.slice(0, -halt.length).replaceAll('\n\r', '\n');
                    const banner = /^ACKBOOT\n\.+\nRunning\.\n/;
                    assert.match(transcript, banner);
                    assert.equal(transcript.replace(banner, ''), expected);
                }
            });
        }
    }
});
