// SPDX-License-Identifier: BSD-3-Clause
// --debug-lines asks the SDK build for a DWARF line table (-g) and changes
// nothing else in the generated PlatformIO project.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import test from 'node:test';

const root = resolve(import.meta.dirname, '..');

function emittedConfig (extra) {
    const dir = mkdtempSync(join(tmpdir(), 'crispbasic-sdk-lines-'));
    try {
        writeFileSync(join(dir, 'program.c'), 'int main(void) { return 0; }\n');
        const run = spawnSync('python3', ['scripts/build-sdk-target.py', join(dir, 'program.c'), '--target', 'microbit-v2',
            '-o', join(dir, 'out.zip'), '--emit-project', ...extra], {cwd: root, encoding: 'utf8', timeout: 20000});
        assert.equal(run.status, 0, run.stdout + run.stderr);
        const read = spawnSync('python3', ['-c', 'import sys,zipfile;print(zipfile.ZipFile(sys.argv[1]).read("platformio.ini").decode())',
            join(dir, 'out.zip')], {encoding: 'utf8'});
        assert.equal(read.status, 0, read.stderr);
        return read.stdout;
    } finally {
        rmSync(dir, {recursive: true, force: true});
    }
}

test('--debug-lines adds -g to the build flags and nothing else', () => {
    const plain = emittedConfig([]);
    const lined = emittedConfig(['--debug-lines']);
    assert.doesNotMatch(plain, /^\s+-g$/m);
    assert.match(lined, /^\s+-g$/m);
    assert.equal(lined.replace(/\n\s+-g(?=\n|$)/, ''), plain);
});
