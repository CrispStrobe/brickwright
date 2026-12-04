// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {link, mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {createI8086DosBench} from '../overlay/scratch-gui/src/lib/bw-debug/i8086-dos-bench.js';
import {createAck8052Bench} from '../overlay/scratch-gui/static/emu8052/bench.mjs';
import {ackWasmBundle} from './helpers/ack-wasm-package.mjs';

const cli = fileURLToPath(new URL('../bin/bwlite.mjs', import.meta.url));
const call = (cwd, ...args) => spawnSync(process.execPath, [cli, ...args], {
    cwd, encoding: 'utf8', env: {...process.env, NODE_NO_WARNINGS: '1'}, timeout: 120000
});

const packageArgs = ['--package', fileURLToPath(ackWasmBundle)];
const hello = '#include <stdio.h>\nint main(void) { puts("42"); return 0; }\n';

async function fixture (t, files) {
    const dir = await mkdtemp(join(tmpdir(), 'brickwright-ack-source-'));
    t.after(() => rm(dir, {recursive: true, force: true}));
    for (const [name, content] of Object.entries(files)) {
        const path = join(dir, name);
        await mkdir(dirname(path), {recursive: true});
        await writeFile(path, content);
    }
    return dir;
}

const programs = [
    {target: 'msdos86', name: 'hello.C', source: hello, extension: 'com'},
    {target: 'cpm', name: 'hello.p', source: "program Hello(output); begin writeln('42') end.\n", extension: 'com'},
    {target: 'em22', name: 'hello.bas', source: '10 PRINT "42"\n20 END', extension: 'out'},
    {target: 'em24', name: 'hello.8', source: '.PR POINT .PR\n.BEGIN PRINT(("42", NEWLINE)) .END\n',
        extension: 'out', expected: 'STARTING ...\n42\n\n ... AND YET ANOTHER ALGOL68 PROGRAM RUNS TO COMPLETION'},
    {target: 'em44', name: 'hello.mod',
        source: 'MODULE Hello; FROM InOut IMPORT WriteString, WriteLn; BEGIN WriteString("42"); WriteLn END Hello.\n',
        extension: 'out'},
    {target: 'pc86', name: 'hello.c', source: hello, extension: 'img'},
    {target: 'mcs51', name: 'hello.c', source: hello, extension: 'ihx'}
];

for (const {target, name, source, extension, expected = '42'} of programs) {
    test(`ACK CLI compiles ${name} into a runnable ${target} artifact`, async t => {
        const cwd = await fixture(t, {[name]: source});
        const output = `lesson.${extension}`;
        const explicitPackage = process.env.BW_ACK_WASM_PACKAGE || target === 'em44' ? packageArgs : [];
        const build = call(cwd, 'ack', 'build', name, '--target', target, '--out', output,
            ...(target === 'em44' ? ['--optimize'] : []), ...explicitPackage);
        assert.equal(build.status, 0, build.stderr || build.error?.message);
        assert.deepEqual((await readdir(cwd)).sort(), [name, output].sort());
        if (extension === 'com' || extension === 'out') {
            const run = extension === 'com' ? call(cwd, 'machine', 'run-program', output, '--target', target) :
                call(cwd, 'ack', 'em-run', output, ...explicitPackage);
            assert.equal(run.status, 0, run.stderr || run.error?.message);
            assert.equal(run.stdout.trim(), expected);
        } else if (target === 'pc86') {
            const bytes = await readFile(join(cwd, output));
            assert.equal(bytes.length, 360 * 1024);
            const guest = await createI8086DosBench({bytes, format: 'disk'});
            for (let step = 0; step < 300000; step++) {
                guest.step();
                if (step % 1024 === 0 && guest.screenText().some(line => line.trim() === '42')) break;
            }
            assert.ok(guest.screenText().some(line => line.trim() === '42'), guest.screenText().join('\n'));
        } else {
            const bench = await createAck8052Bench(await readFile(join(cwd, output)));
            const decoder = new TextDecoder();
            let text = '';
            for (let i = 0; i < 1200; i++) {
                const {bytes, status} = bench.runSlice();
                text += decoder.decode(bytes);
                if (status !== null) {
                    assert.equal(status, 0, text);
                    assert.equal(text.trim(), '42');
                    return;
                }
            }
            assert.fail(`8052 did not exit: ${JSON.stringify(text)}`);
        }
    });
}

test('ACK CLI rejects invalid source builds while preserving source and output files', async t => {
    const cwd = await fixture(t, {
        'hello.c': hello, 'bad.c': 'int main( {\n', 'readme.txt': hello, 'out.com': 'previous',
        'bbc.bas': '10 PROCDIGITALWRITE(1,1)\n', 'large.c': new Uint8Array(512 * 1024 + 1)
    });
    await link(join(cwd, 'hello.c'), join(cwd, 'hardlink.c'));
    await symlink('hello.c', join(cwd, 'symlink.c'));
    const help = call(cwd, 'ack', '--help');
    assert.equal(help.status, 0, help.stderr);
    assert.match(help.stdout, /brickwright ack build SOURCE .*--target TARGET/);
    const cases = [
        ['readme.txt', 'msdos86', 'out.com', [], /Choose an ACK source file/],
        ['hello.c', 'arm-none-eabi', 'out.com', [], /does not support c for arm-none-eabi/],
        ['hello.c', 'msdos86', 'hello.c', [], /output path must differ/],
        ['hello.c', 'msdos86', 'hardlink.c', [], /output path must differ/],
        ['hello.c', 'msdos86', 'symlink.c', [], /output path must differ/],
        ['bbc.bas', 'msdos86', 'out.com', [], /bbc\.bas:1:4.*CrispBASIC/s],
        ['large.c', 'msdos86', 'out.com', [], /at most 524288 bytes/],
        ['bad.c', 'msdos86', 'out.com', [], /main\.c.*line 1.*missing before/],
        ['hello.c', 'msdos86', 'out.com', ['--timeout-ms', '1'], /timed out|exceeded/i],
        ['hello.c', 'msdos86', 'out.com', ['--model', 'em22'], /Use brickwright ack build/]
    ];
    for (const [name, target, output, extra, message] of cases) {
        const result = call(cwd, 'ack', 'build', name, '--target', target, '-o', output,
            ...(process.env.BW_ACK_WASM_PACKAGE ? packageArgs : []), ...extra);
        assert.equal(result.status, 2, result.stderr);
        assert.match(result.stderr, message);
    }
    assert.equal(await readFile(join(cwd, 'out.com'), 'utf8'), 'previous');
    assert.equal(await readFile(join(cwd, 'hello.c'), 'utf8'), hello);
    assert.equal(await readFile(join(cwd, 'hardlink.c'), 'utf8'), hello);
    assert.equal(await readFile(join(cwd, 'symlink.c'), 'utf8'), hello);
    assert.ok(!(await readdir(cwd)).some(name => name.startsWith('.bwlite-ack-em-')));
});

const mainModule = '#include <stdio.h>\n#include "../include/math.h"\n' +
    'int main(void) { printf("%d\\n", answer()); return 0; }\n';
const mathModule = '#include "../include/math.h"\nint answer(void) { return FACTOR * 6; }\n';
const header = '#include "values.h"\nint answer(void);\n';
const values = '#define FACTOR 7\n';

for (const target of ['msdos86', 'cpm']) {
    test(`ACK CLI links ${target} C sources with explicit nested headers under --root`, async t => {
        const cwd = await fixture(t, {
            'project/src/main.c': mainModule, 'project/src/math.C': mathModule,
            'project/include/math.h': header, 'project/include/values.h': values
        });
        const build = call(cwd, 'ack', 'build', 'src/main.c', 'src/math.C', '--root', 'project', '--target', target,
            '--include', 'include/math.h', '--include', 'include/values.h', '--out', 'program.com',
            ...(process.env.BW_ACK_WASM_PACKAGE ? packageArgs : []));
        assert.equal(build.status, 0, build.stderr || build.error?.message);
        const run = call(cwd, 'machine', 'run-program', 'program.com', '--target', target);
        assert.equal(run.status, 0, run.stderr || run.error?.message);
        assert.equal(run.stdout, '42\r\n');
        assert.equal(await readFile(join(cwd, 'project/src/math.C'), 'utf8'), mathModule);
        assert.equal(await readFile(join(cwd, 'project/include/math.h'), 'utf8'), header);
        assert.deepEqual((await readdir(cwd)).sort(), ['program.com', 'project']);
    });
}

test('ACK CLI builds a single source with an explicit include from the current directory', async t => {
    const cwd = await fixture(t, {
        'app/main.c': '#include <stdio.h>\n#include "config.h"\n' +
            'int main(void) { puts(__FILE__); printf("%d\\n", RESULT); return 0; }\n',
        'app/config.h': '#define RESULT 42\n'
    });
    const packageOptions = process.env.BW_ACK_WASM_PACKAGE ? packageArgs : [];
    const build = call(cwd, 'ack', 'build', 'app/main.c', '--include', 'app/config.h',
        '--target', 'em22', '--out', 'program.out', ...packageOptions);
    assert.equal(build.status, 0, build.stderr || build.error?.message);
    const run = call(cwd, 'ack', 'em-run', 'program.out', ...packageOptions);
    assert.equal(run.status, 0, run.stderr || run.error?.message);
    assert.equal(run.stdout, 'app/main.c\n42\n');
});

test('ACK CLI links Modula-2 implementation and program modules with their definition file', async t => {
    const cwd = await fixture(t, {
        'Main.mod': 'MODULE Main; FROM Answer IMPORT Value; FROM InOut IMPORT WriteInt, WriteLn; ' +
            'BEGIN WriteInt(Value(), 1); WriteLn END Main.\n',
        'Answer.mod': 'IMPLEMENTATION MODULE Answer; PROCEDURE Value(): INTEGER; ' +
            'BEGIN RETURN 42 END Value; END Answer.\n',
        'Answer.def': 'DEFINITION MODULE Answer; PROCEDURE Value(): INTEGER; END Answer.\n'
    });
    const build = call(cwd, 'ack', 'build', 'Main.mod', 'Answer.mod', '--include', 'Answer.def',
        '--target', 'em44', '--out', 'program.out', ...(process.env.BW_ACK_WASM_PACKAGE ? packageArgs : []));
    assert.equal(build.status, 0, build.stderr || build.error?.message);
    const run = call(cwd, 'ack', 'em-run', 'program.out', ...(process.env.BW_ACK_WASM_PACKAGE ? packageArgs : []));
    assert.equal(run.status, 0, run.stderr || run.error?.message);
    assert.equal(run.stdout.trim(), '42');
});

test('ACK CLI protects all project inputs and the existing output when a project is rejected', async t => {
    const cwd = await fixture(t, {
        'src/main.c': mainModule, 'src/math.c': mathModule, 'other/math.c': mathModule,
        'src/port.c': '/* CrispBASIC C99 target: em44 */\nint answer(void) { return 42; }\n',
        'src/extra.p': 'program Extra(output); begin writeln(42) end.\n',
        'include/math.h': header, 'include/values.h': values, 'program.com': 'previous',
        'include/big1.h': new Uint8Array(512 * 1024), 'include/big2.h': new Uint8Array(512 * 1024)
    });
    await link(join(cwd, 'include/math.h'), join(cwd, 'alias.com'));
    const cases = [
        [['src/main.c', 'src/extra.p'], 'program.com', /same language/],
        [['src/main.c', './src/main.c'], 'program.com', /duplicate ACK project input/],
        [['src/main.c', 'src/math.c', 'other/math.c'], 'program.com', /unique basenames/],
        [['src/main.c', 'src/port.c'], 'program.com', /src\/port\.c:1:1.*CrispBASIC/s],
        [['main.c', '--root', 'src', '--include', '../include/math.h'], 'program.com', /inside --root/],
        [['src/main.c', 'src/math.c', '--include', 'include/math.h'], 'alias.com', /output path must differ/],
        [['src/main.c', 'src/math.c', '--include', 'include/math.h'], 'program.com', /values\.h/],
        [['src/main.c', '--include', 'include/big1.h', '--include', 'include/big2.h'], 'program.com', /expected a regular file of at most/]
    ];
    for (const [args, output, message] of cases) {
        const build = call(cwd, 'ack', 'build', ...args, '--target', 'msdos86', '--out', output,
            ...(process.env.BW_ACK_WASM_PACKAGE ? packageArgs : []));
        assert.equal(build.status, 2, build.stderr);
        assert.match(build.stderr, message);
    }
    assert.equal(await readFile(join(cwd, 'program.com'), 'utf8'), 'previous');
    assert.equal(await readFile(join(cwd, 'alias.com'), 'utf8'), header);
    assert.equal(await readFile(join(cwd, 'include/math.h'), 'utf8'), header);
    assert.deepEqual((await readdir(cwd)).sort(), ['alias.com', 'include', 'other', 'program.com', 'src']);
});
