// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {spawnSync} from 'node:child_process';
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {compileSource} from '../src/compiler/index.mjs';
import {verifyNativeCompiledExecutable} from '../src/compiler-targets.mjs';
import {resolveToolCommand} from '../src/toolchain-command.mjs';
import {workspace} from './compiler-regression-helpers.mjs';

const clockSource = [
    's$=TIME$', 'TIME=123', 'PRINT ;LEN(s$);"|";s$', 'PRINT TIME$',
    'PRINT FNclock', 'END', 'DEF FNclock=TIME$'
].join('\n') + '\n';
// These exact bytes are independently cross-checked against the pinned
// native BBCSDL oracle in compiler-time-string.test.mjs. They stay within
// the supported Windows CRT date range and require no sanitizer runtime.
const clockAnchors = [
    ['946684799', 'Fri.31 Dec 1999,23:59:59'],
    ['946684800', 'Sat.01 Jan 2000,00:00:00'],
    ['951827696', 'Tue.29 Feb 2000,12:34:56'],
    ['2147483648', 'Tue.19 Jan 2038,03:14:08']
];
const clockProvider = `
static time_t fixture_time(time_t *output) {
    const char *text = getenv("CRISPBASIC_TEST_EPOCH");
    time_t value;
    if (!text) abort();
    value = (time_t)strtoll(text, NULL, 10);
    if (output) *output = value;
    return value;
}
#undef time
#define time fixture_time
`;

const bareSource = [
    '10 calls%=0', '20 IF FNcount', '30 IF 0', '40 PRINT "continued"',
    '50 ON ERROR PRINT ;calls%;":";ERR;":";ERL;":";REPORT$:END',
    '60 IF FNtext', '70 PRINT "wrong"', '80 END',
    '90 DEF FNcount', '100 calls%+=1', '110 =0',
    '120 DEF FNtext', '130 calls%+=1', '140 ="bad"'
].join('\n') + '\n';
const bareOutput = 'continued\r\n2:6:60:Type mismatch\r\n';

async function buildNative(t, source, numericProfile, instrument = '') {
    const directory = await workspace(t), cPath = join(directory, 'program.c'),
        binary = join(directory, process.platform === 'win32' ? 'program.exe' : 'program');
    let c = compileSource(source, {numericProfile, filename: 'hosted-extensions.bas'}).c;
    if (instrument) {
        // Keep the emitted MinGW stdio configuration before every libc
        // header. Replace only time(); localtime() remains the actual CRT.
        const runtimeStart = 'static unsigned long cb_line;';
        assert.equal(c.split(runtimeStart).length, 2);
        c = c.replace(runtimeStart, () => instrument + runtimeStart);
    }
    await writeFile(cPath, c);
    const command = resolveToolCommand(process.env.CRISP_BASIC_C99_CC || process.env.CC || 'gcc',
        ['-std=c99', '-pedantic-errors', '-Werror=implicit-function-declaration',
            '-O1', cPath, '-lm', '-o', binary]);
    const built = spawnSync(command.executable, command.args, {encoding: 'utf8', timeout: 30000});
    assert.ifError(built.error);
    assert.equal(built.status, 0, built.stderr);
    const identity = verifyNativeCompiledExecutable(await readFile(binary));
    assert.equal(identity.architecture, process.arch);
    return binary;
}

function execute(binary, env = {}) {
    const run = spawnSync(binary, [], {encoding: 'buffer', timeout: 5000,
        env: {...process.env, ...env}});
    assert.ifError(run.error);
    assert.equal(run.signal, null);
    assert.equal(run.status, 0, run.stderr.toString());
    assert.equal(run.stderr.length, 0, run.stderr.toString());
    return run.stdout;
}

for (const numericProfile of ['native-bbcsdl', 'binary64', 'extended']) {
    test(`hosted TIME$ fixed clock anchors execute on ${process.platform}/${process.arch} in ${numericProfile}`, async t => {
        const binary = await buildNative(t, clockSource, numericProfile, clockProvider);
        for (const [epoch, expected] of clockAnchors) {
            const output = execute(binary, {TZ: 'UTC0', CRISPBASIC_TEST_EPOCH: epoch});
            assert.deepEqual(output, Buffer.from(`24|${expected}\r\n${expected}\r\n${expected}\r\n`), epoch);
        }
    });
    test(`bare IF side effects and trapped type errors execute on ${process.platform}/${process.arch} in ${numericProfile}`, async t => {
        const binary = await buildNative(t, bareSource, numericProfile);
        assert.deepEqual(execute(binary), Buffer.from(bareOutput));
    });
}
