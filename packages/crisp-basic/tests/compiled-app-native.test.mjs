// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtemp, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {prepareCompiledApp} from '../src/compiled-app.mjs';
import {runCompiledNativeGraphics} from '../src/compiled-native-graphics-host.mjs';
import {verifyNativeCompiledExecutable} from '../src/compiler-targets.mjs';
import {readFile} from 'node:fs/promises';

const descriptor = {
    schemaVersion: 1, id: 'org.crispbasic.nativeprobe', name: 'Native app admission probe',
    entry: 'probe.bas', profile: 'bbc-aot-v1', target: 'linux-x64', numericProfile: 'binary64', encoding: 'latin1',
    capabilities: ['bbc.vdu', 'bbc.keyboard', 'bbc.mouse', 'bbc.sound', 'clock']
};

// This executes generated machine code against a deterministic protocol test
// provider. It does not qualify pixels, SDL, packaging or a standalone host.
test('admitted app C executes and its host requirements cover actual requests', async t => {
    const directory = await mkdtemp(join(tmpdir(), 'crispbasic-app-native-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    const source = `10 DIM values%(2)
20 FOR i%=0 TO 2:values%(i%)=i%*7:NEXT
30 PRINT ;values%(2);":";POINT(12,34);":";GET
40 MOUSE x%,y%,buttons%
50 PRINT ;x%;":";y%;":";buttons%
60 SOUND 1,-15,100,1
70 WAIT 1
80 END
`;
    const plan = prepareCompiledApp({descriptor, source});
    const cPath = join(directory, 'program.c');
    const executable = join(directory, process.platform === 'win32' ? 'program.exe' : 'program');
    await writeFile(cPath, plan.c);
    execFileSync(process.env.CRISP_BASIC_C99_CC || process.env.CC || 'gcc',
        ['-std=c99', '-O1', cPath, '-lm', '-o', executable], {stdio: 'pipe', windowsHide: true});
    verifyNativeCompiledExecutable(await readFile(executable));
    const actual = [];
    const result = await runCompiledNativeGraphics(executable, {provider: {request(operation, args) {
        actual.push(operation);
        switch (operation) {
        case 1: assert.deepEqual(args, [12, 34]); return [3];
        case 4: return [65];
        case 5: return [120, 80, 1];
        case 7: assert.deepEqual(args, [1, -15, 100, 1]); return [];
        case 6: assert.deepEqual(args, [1]); return [];
        default: throw new Error('Unexpected app graphics operation: ' + operation);
        }
    }}});
    assert.equal(result.exitCode, 0, result.stderr.toString());
    assert.equal(result.stdout.toString('latin1'), '14:3:65\r\n120:80:1\r\n');
    assert.deepEqual(actual, [1, 4, 5, 7, 6]);
    for (const operation of actual) assert.ok(plan.requirements.graphics.operations.includes(operation));
    assert.equal(plan.readiness.nativePackage, false);
    assert.equal(plan.compiler.interpreterEmbedded, false);
});
