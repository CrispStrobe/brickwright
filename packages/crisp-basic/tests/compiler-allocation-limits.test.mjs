// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtemp, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {compileSource} from '../src/compiler/index.mjs';

test('string concatenation refuses allocation-header overflow before allocating or copying', async t => {
    const directory = await mkdtemp(join(tmpdir(), 'crispbasic-allocation-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    const source = join(directory, 'allocation.c'), executable = join(directory, 'allocation');
    // Exercise the actual size_t boundary without requesting enormous host
    // allocations. A guarded allocator stops an unguarded wrap before any
    // out-of-bounds write; on the Uno the same arithmetic has a 16-bit range.
    const harness = `
#undef main
#undef malloc
static int reject_small_allocation;
static void *checked_malloc(size_t size) {
    if (reject_small_allocation && size < sizeof(cb_string) + 1) {
        fputs("wrapped string allocation\\n", stderr);
        exit(86);
    }
    return malloc(size);
}
int main(void) {
    cb_value left = cb_string_value((const unsigned char *)"a", 1);
    cb_value right = cb_string_value((const unsigned char *)"", 0);
    left.text->length = SIZE_MAX - sizeof(cb_string);
    reject_small_allocation = 1;
    cb_line = 7;
    cb_release(cb_binary("+", left, right));
    return 0;
}
`;
    await writeFile(source, '#include <stdlib.h>\nstatic void *checked_malloc(size_t);\n' +
        '#define malloc checked_malloc\n#define main cb_example_main\n' +
        compileSource('END', {numericProfile: 'binary64'}).c + harness);
    const build = spawnSync(process.env.CRISP_BASIC_C99_CC || 'gcc',
        ['-std=c99', '-O2', source, '-lm', '-o', executable], {encoding: 'utf8', timeout: 30000});
    assert.ifError(build.error);
    assert.equal(build.status, 0, build.stderr);
    const run = spawnSync(executable, [], {encoding: 'utf8', timeout: 5000});
    assert.ifError(run.error);
    assert.equal(run.signal, null);
    assert.equal(run.status, 1, run.stderr);
    assert.equal(run.stderr, 'BASIC line 7: string too long\n');
});
