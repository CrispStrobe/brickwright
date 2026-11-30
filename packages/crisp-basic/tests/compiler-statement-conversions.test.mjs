// SPDX-License-Identifier: BSD-3-Clause
// Anchored with the pinned BBCSDL WASM interpreter, whose binary64 arithmetic
// also defines the Pico/Uno profile. The native profile retains these results.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtemp, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {CompileError, compileSource} from '../src/compiler/index.mjs';

async function run(t, source, numericProfile) {
    const directory = await mkdtemp(join(tmpdir(), 'crispbasic-statement-conversion-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    const program = join(directory, 'program.c'), executable = join(directory, 'program');
    const clock = join(directory, 'clock.c');
    await writeFile(program, compileSource(source, {numericProfile}).c);
    // Freeze the platform clock, so TIME assertions cannot depend on scheduler
    // delays or the host's centisecond boundary.
    const nativeClock = process.platform === 'darwin';
    const clockName = nativeClock ? 'cb_test_gettimeofday' : '__wrap_gettimeofday';
    await writeFile(clock, `#include <sys/time.h>\nint ${clockName}(struct timeval *t, void *z) {(void)z;t->tv_sec=100000;t->tv_usec=0;return 0;}\n`);
    const clockFlags = nativeClock ? ['-Dgettimeofday=' + clockName] : ['-Wl,--wrap=gettimeofday'];
    const build = spawnSync(process.env.CRISP_BASIC_C99_CC || 'gcc',
        ['-std=c99', '-O2', program, clock, ...clockFlags, '-lm', '-o', executable],
        {encoding: 'utf8', timeout: 30000});
    assert.ifError(build.error);
    assert.equal(build.status, 0, build.stderr);
    const result = spawnSync(executable, [], {encoding: 'utf8', timeout: 5000});
    assert.ifError(result.error);
    assert.equal(result.signal, null);
    return result;
}

test('interpreter-internal positive ERROR codes are diagnosed on every compiler target', () => {
    for (const target of ['native', 'pico', 'arduino-uno']) {
        for (const code of ['257', '4294967553', '-4294967039']) {
            assert.throws(() => compileSource(`10 REM header\n120 ERROR ${code},"detail"\n`,
                {filename: 'error-code.bas', target}), error => {
                assert.ok(error instanceof CompileError);
                assert.equal(error.code, 'unsupported-error-code');
                assert.equal(error.line, 2);
                assert.equal(error.basicLine, 120);
                return true;
            });
        }
    }
});

test('interpreter-internal QUIT controls are diagnosed on every compiler target', () => {
    for (const target of ['native', 'pico', 'arduino-uno']) {
        for (const status of ['-258', '4294967038', '-4294967554']) {
            assert.throws(() => compileSource(`10 REM header\n120 QUIT ${status}\n`,
                {filename: 'quit-code.bas', target}), error => {
                assert.ok(error instanceof CompileError);
                assert.equal(error.code, 'unsupported-quit-code');
                assert.equal(error.line, 2);
                assert.equal(error.basicLine, 120);
                return true;
            });
        }
    }
});

for (const numericProfile of ['extended', 'binary64']) {
    test(`${numericProfile}: QUIT keeps exact integer low bits`, async t => {
        const result = await run(t, 'QUIT 9007199254740993\n', numericProfile);
        assert.equal(result.status, 1);
        assert.equal(result.stdout, '');
        assert.equal(result.stderr, '');
    });

    test(`${numericProfile}: TIME keeps exact integer low bits`, async t => {
        const result = await run(t, 'TIME=9007199254740993\nPRINT ;TIME\nTIME=-9007199254740993\nPRINT ;TIME\nEND\n', numericProfile);
        assert.equal(result.status, 0, result.stderr);
        assert.equal(result.stdout, '1\r\n-1\r\n');
    });

    test(`${numericProfile}: ERROR converts its exact integer code before its message`, async t => {
        const result = await run(t, 'ERROR 9007199254740993,"detail"\n', numericProfile);
        assert.equal(result.status, 1);
        assert.equal(result.stderr, 'BASIC line 1: error 1: detail\n');
        const overflow = await run(t, 'ERROR 1E300,FNmessage\nEND\nDEF FNmessage\nPRINT "unreachable"\n="detail"\n', numericProfile);
        assert.equal(overflow.status, 1);
        assert.equal(overflow.stdout, '');
        assert.match(overflow.stderr, /BASIC line 1:.*integer conversion/);
    });

    for (const statement of ['QUIT 1E300', 'TIME=1E300']) {
        test(`${numericProfile}: ${statement} refuses integer overflow`, async t => {
            const result = await run(t, `${statement}\nPRINT "unreachable"\nEND\n`, numericProfile);
            assert.equal(result.status, 1);
            assert.equal(result.stdout, '');
            assert.match(result.stderr, /BASIC line 1:.*integer conversion/);
        });
    }

    test(`${numericProfile}: FOR validates TO before evaluating STEP`, async t => {
        const result = await run(t, 'FOR i%=1 TO "invalid" STEP FNstep\nNEXT\nEND\nDEF FNstep\nPRINT "unreachable"\n=1\n', numericProfile);
        assert.equal(result.status, 1);
        assert.equal(result.stdout, '');
        assert.match(result.stderr, /BASIC line 1:.*number required/);
    });

    test(`${numericProfile}: dynamic interpreter-internal ERROR codes fail before the message`, async t => {
        const result = await run(t, 'code%=257\nERROR code%,FNmessage\nEND\nDEF FNmessage\nPRINT "unreachable"\n="detail"\n', numericProfile);
        assert.equal(result.status, 1);
        assert.equal(result.stdout, '');
        assert.match(result.stderr, /BASIC line 2: positive ERROR codes above 256 are outside the compiled subset/);
    });

    test(`${numericProfile}: dynamic interpreter-internal QUIT controls fail at their source line`, async t => {
        const result = await run(t, 'status%=-258\nQUIT status%\nPRINT "unreachable"\n', numericProfile);
        assert.equal(result.status, 1);
        assert.equal(result.stdout, '');
        assert.match(result.stderr, /BASIC line 2: QUIT statuses below -257 after signed-32 conversion are outside the compiled subset/);
    });
}
