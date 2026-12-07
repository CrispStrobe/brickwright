// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

const cli = fileURLToPath(new URL('../bin/bwlite.mjs', import.meta.url));

async function fixture (t) {
    const dir = await mkdtemp(join(tmpdir(), 'bwlite-cowgol-stc89-'));
    t.after(() => rm(dir, {recursive: true, force: true}));
    const scripts = join(dir, 'scripts');
    await mkdir(scripts);
    // Record the arguments at the real native-driver process boundary.
    await writeFile(join(scripts, 'build-em.py'), `import json, sys\nprint(json.dumps(sys.argv[1:]))\n`);
    const source = join(dir, 'main program.cow');
    const output = join(dir, 'firmware.ihx');
    await writeFile(source, '');
    await writeFile(output, 'previous image');
    const run = (...args) => spawnSync(process.execPath, [cli, 'cowgol', 'em-build', source,
        '--cowgol-dir', dir, '--out', output, ...args], {encoding: 'utf8'});
    return {dir, scripts, source, output, run};
}

test('STC89C52RC forwards the native EM22 route without a packaged linker', async t => {
    const {dir, source, output, run} = await fixture(t);
    const ack = join(dir, 'ACK SDK', 'bin', 'ack');
    const readable = join(dir, 'program.e');
    const headers = join(dir, 'my headers');
    const result = run('--target', 'stc89c52rc', '--native-ack', ack,
        '--emit-em', readable, '-I', headers, '--optimize');
    assert.equal(result.status, 0, result.stderr);
    const [request, status] = result.stdout.trim().split('\n');
    assert.deepEqual(JSON.parse(request), ['--model', 'em22', '--target', 'stc89',
        '--ack', ack, '--bindir', join(dir, 'bin'), '-o', output,
        '--emit-em', readable, '-I', headers, '-O', source]);
    assert.equal(status, `Wrote ${output} (stc89c52rc)`);
});

test('STC89C52RC refuses missing SDKs, mismatched models, and mixed providers', async t => {
    const {dir, output, run} = await fixture(t);
    const ack = join(dir, 'ack');
    for (const [options, error] of [
        [[], /Pass --native-ack/],
        [['--native-ack', ack, '--model', 'em44'], /uses EM22/],
        [['--native-ack', ack, '--package', dir], /Omit --package/]
    ]) {
        const result = run('--target', 'stc89c52rc', ...options);
        assert.equal(result.status, 2);
        assert.equal(result.stdout, '');
        assert.match(result.stderr, error);
        assert.equal(await readFile(output, 'utf8'), 'previous image');
    }
});

test('a failed native STC89C52RC driver never reports successful publication', async t => {
    const {dir, scripts, output, run} = await fixture(t);
    await writeFile(join(scripts, 'build-em.py'), `import sys\nsys.exit('build-em: flash limit exceeded')\n`);
    const result = run('--target', 'stc89c52rc', '--native-ack', join(dir, 'ack'));
    assert.equal(result.status, 1);
    assert.equal(result.stdout, '');
    assert.match(result.stderr, /flash limit exceeded/);
    assert.equal(await readFile(output, 'utf8'), 'previous image');
});
