// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {link, mkdtemp, readFile, readdir, rm, symlink, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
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
    for (const [name, content] of Object.entries(files)) await writeFile(join(dir, name), content);
    return dir;
}

const programs = [
    {target: 'msdos86', name: 'hello.C', source: hello, extension: 'com'},
    {target: 'cpm', name: 'hello.pas', source: "program Hello(output); begin writeln('42') end.\n", extension: 'com'},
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
    assert.match(help.stdout, /brickwright ack build SOURCE --target TARGET/);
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
