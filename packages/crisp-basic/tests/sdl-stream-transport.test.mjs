import test from 'node:test';
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {promisify} from 'node:util';
const exec = promisify(execFile);

test('production VDU ring preserves all bytes across concurrent writes and counter rollover', async t => {
    const directory = await mkdtemp(join(tmpdir(), 'crisp-sdl-ring-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    const source = fileURLToPath(new URL('./fixtures/sdl-stream-ring.c', import.meta.url));
    const binary = join(directory, 'ring');
    await exec(process.env.CC || 'cc', ['-std=c99', '-O2', '-Wall', '-Wextra', '-Werror', '-pthread', source, '-o', binary]);
    const result = await exec(binary, [], {timeout: 15000});
    assert.equal(result.stdout, '2000003 exact bytes; ring wrap; uint32 rollover; drain; EOF; cancellation\n');
    assert.equal(result.stderr, '');
});
