// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {link, mkdtemp, readFile, readdir, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {runDosProgram} from '../overlay/scratch-gui/src/lib/bw-debug/dos-compile.js';
import {createI8086DosBench} from '../overlay/scratch-gui/src/lib/bw-debug/i8086-dos-bench.js';
import {runAckExternalEm} from '../overlay/scratch-gui/src/lib/bw-lang/ack-em-console.js';
import {ackWasmBundle} from './helpers/ack-wasm-package.mjs';

const cli = fileURLToPath(new URL('../bin/bwlite.mjs', import.meta.url));
const call = (cwd, ...args) => spawnSync(process.execPath, [cli, ...args], {
    cwd, encoding: 'utf8', env: {...process.env, NODE_NO_WARNINGS: '1'}, timeout: 90000
});
const source = '10 DIM A%(2)\n20 A%(0)=17:A%(1)=25\n30 PRINT ;A%(0)+A%(1)\n40 END\n';

async function fixture (t) {
    const dir = await mkdtemp(join(tmpdir(), 'brickwright-crispbasic-cli-'));
    t.after(() => rm(dir, {recursive: true, force: true}));
    await writeFile(join(dir, 'lesson.bas'), source);
    return dir;
}

for (const [target, extension] of [
    ['em22', 'em'], ['em44', 'em'], ['cpm', 'com'], ['msdos86', 'com'], ['pc86', 'img']
]) {
    test(`CrispBASIC CLI builds and executes a portable integer program for ${target}`, async t => {
        const cwd = await fixture(t);
        const name = `lesson.${extension}`;
        const result = call(cwd, 'crispbasic', 'build', 'lesson.bas', '--target', target, '--out', name);
        assert.equal(result.status, 0, result.stderr);
        assert.deepEqual((await readdir(cwd)).sort(), ['lesson.bas', name].sort());
        const bytes = await readFile(join(cwd, name));
        if (extension === 'com') {
            const guest = call(cwd, 'machine', 'run-program', name, '--target', target);
            assert.equal(guest.status, 0, guest.stderr);
            assert.equal(guest.stdout, '42\r\n');
            assert.equal(guest.stderr, '');
        }
        if (extension === 'em') {
            const run = await runAckExternalEm(bytes, {loadRunner: () => import(new URL('em.mjs', ackWasmBundle))});
            assert.equal(run.model, target);
            assert.equal(run.exitCode, 0);
            assert.equal(Buffer.from(run.stdout).toString(), '42\r\n');
        } else if (target === 'cpm') {
            const {createCpmRunner} = await import(new URL('cpm.mjs', ackWasmBundle));
            const guest = createCpmRunner({baseURL: ackWasmBundle});
            t.after(() => guest.dispose());
            const run = await guest.run({artifact: bytes});
            assert.equal(Buffer.from(run.stdout).toString(), '42\r\n');
        } else if (target === 'msdos86') {
            const run = await runDosProgram({bytes, maxSteps: 300000});
            assert.deepEqual([run.terminated, run.exitCode, run.screen], [true, 0, '42\r\n']);
        } else {
            assert.equal(bytes.length, 360 * 1024);
            assert.deepEqual([...bytes.subarray(510, 512)], [0x55, 0xaa]);
            const guest = await createI8086DosBench({bytes, format: 'disk'});
            for (let step = 0; step < 300000; step++) {
                guest.step();
                if (step % 1024 === 0 && guest.screenText().some(line => line.trim() === '42')) break;
            }
            assert.ok(guest.screenText().some(line => line.trim() === '42'), guest.screenText().join('\n'));
        }
    });
}

test('CrispBASIC CLI help lists the offline targets and refused builds preserve existing files', async t => {
    const cwd = await fixture(t);
    const help = call(cwd, 'crispbasic', '--help');
    assert.equal(help.status, 0, help.stderr);
    assert.match(help.stdout, /brickwright crispbasic build .*em22.*msdos86.*cpm/);
    await link(join(cwd, 'lesson.bas'), join(cwd, 'alias.com'));
    await writeFile(join(cwd, 'previous.com'), 'previous artifact');
    const builds = [
        ['lesson.bas', 'msdos86', 'lesson.bas', /output path must differ/],
        ['lesson.bas', 'msdos86', 'alias.com', /output path must differ/],
        ['lesson.bas', 'wasm32', 'previous.com', /supported --target/]
    ];
    await writeFile(join(cwd, 'invalid.bas'), '10 A%=1.5\n20 END\n');
    builds.push(['invalid.bas', 'msdos86', 'previous.com', /portable.integer|integer variable/i]);
    for (const [file, target, out, message] of builds) {
        const result = call(cwd, 'crispbasic', 'build', file, '--target', target, '--out', out);
        assert.equal(result.status, 2, result.stderr);
        assert.match(result.stderr, message);
    }
    assert.equal(await readFile(join(cwd, 'lesson.bas'), 'utf8'), source);
    assert.equal(await readFile(join(cwd, 'alias.com'), 'utf8'), source);
    assert.equal(await readFile(join(cwd, 'previous.com'), 'utf8'), 'previous artifact');
    assert.deepEqual((await readdir(cwd)).sort(), ['alias.com', 'invalid.bas', 'lesson.bas', 'previous.com']);
});
