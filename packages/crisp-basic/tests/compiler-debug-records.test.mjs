// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {compileSource} from '../src/compiler/index.mjs';
import {createCompiledDebugSession} from '../src/compiled-debug-session.mjs';
import {fileRecordCases} from './compiler-file-record-corpus.mjs';

// Reuse the unchanged independent native BBCSDL bytes/output, never a compiled
// writer or record decoder as the expected-value source for the reader.
const anchor = fileRecordCases.find(fixture =>
    fixture.name === 'mixed records have fixed default file bytes and cross-read values');
const posix = {skip: process.platform === 'win32' ? 'POSIX debugger transport; Windows explicitly unsupported' : false};

async function build(directory, name, source, numericProfile) {
    const cPath = path.join(directory, `${name}.c`), executable = path.join(directory, name);
    const compiled = compileSource(source, {filename: `${name}.bas`, target: 'native',
        numericProfile, allowFileIO: true, debug: true});
    await writeFile(cPath, compiled.c);
    execFileSync('gcc', ['-std=c99', '-O1', cPath, '-lm', '-o', executable], {stdio: 'pipe'});
    return executable;
}
function session(t, executable) {
    const result = createCompiledDebugSession(executable);
    t.after(() => result.dispose());
    return result;
}

for (const numericProfile of ['native-bbcsdl', 'binary64']) {
    test(`debug + file records / fixed BBCSDL anchor and cooperative cancellation: ${numericProfile}`, posix, async t => {
        const directory = await mkdtemp(path.join(os.tmpdir(), 'crispbasic-debug-records-'));
        t.after(() => rm(directory, {recursive: true, force: true}));
        assert.equal(anchor.bytes.length, 22);
        const outputPath = path.join(directory, 'written.bin');
        const referencePath = path.join(directory, 'reference.bin');

        const writerSource = [
            `f%=OPENOUT("${outputPath}")`,
            'PRINT#f%,"hello",123,1/3,-1,""',
            'CLOSE#f%',
            'END'
        ].join('\n') + '\n';
        const writer = session(t, await build(directory, 'writer', writerSource, numericProfile));
        assert.equal((await writer.waitForStop()).reason, 'entry');
        assert.equal((await writer.step()).line, 2);
        const beforeClose = await writer.step();
        assert.equal(beforeClose.line, 3);
        assert.equal(beforeClose.depth, 0);
        // The entire record remains inside the managed 256-byte window; this
        // ensures terminate itself must flush it, rather than a preceding CLOSE.
        assert.equal((await readFile(outputPath)).length, 0);
        const terminated = await writer.terminate();
        assert.equal(terminated.exitCode, 0, terminated.stderr.toString());
        assert.equal(terminated.signal, null);
        assert.equal(terminated.terminated, true);
        assert.equal(terminated.stdout.length, 0);
        assert.equal(terminated.stderr.length, 0);
        assert.deepEqual(await readFile(outputPath), anchor.bytes);

        // The reader receives the independent pinned observation, not the
        // preceding compiled writer's output, even though its bytes also match.
        await writeFile(referencePath, anchor.bytes);
        const readerSource = [
            'seen%=0',
            `f%=OPENIN("${referencePath}")`,
            'INPUT#f%,s$,n%,q,r,empty$',
            'IF FNseen',
            'PRINT s$;":";n%;":";q;":";r;":";LEN(empty$);":";PTR#f%;":";EOF#f%',
            'CLOSE#f%',
            'END',
            'DEF FNseen',
            'seen%+=1',
            '=0'
        ].join('\n') + '\n';
        const reader = session(t, await build(directory, 'reader', readerSource, numericProfile));
        await reader.waitForStop();
        assert.equal((await reader.step()).line, 2);
        assert.equal((await reader.step()).line, 3);
        assert.equal((await reader.step()).line, 4);
        const variables = Object.fromEntries((await reader.inspect()).map(variable => [variable.name, variable]));
        assert.deepEqual(variables['s$'], {name: 's$', kind: 'string', value: 'hello'});
        assert.deepEqual(variables['n%'], {name: 'n%', kind: 'integer', value: '123'});
        assert.deepEqual(variables['empty$'], {name: 'empty$', kind: 'string', value: ''});
        assert.equal(variables.r.value, '-1');
        assert.equal(variables.q.kind, 'real');
        assert.equal(typeof variables.q.value, 'string');
        // Compare at the unchanged native observation's nine significant digits;
        // the complete decimal snapshot retains each profile's own precision.
        assert.equal(Number(variables.q.value).toPrecision(9), anchor.output.split(':')[2]);

        const inside = await reader.step();
        assert.equal(inside.line, 9);
        assert.equal(inside.depth, 1);
        const afterCall = await reader.stepOut();
        assert.equal(afterCall.line, 5);
        assert.equal(afterCall.depth, 0);
        const afterVariables = Object.fromEntries((await reader.inspect()).map(variable => [variable.name, variable.value]));
        assert.equal(afterVariables['seen%'], '1');
        assert.equal(afterVariables['s$'], 'hello');
        reader.continue();
        const completed = await reader.waitForExit();
        assert.equal(completed.exitCode, 0, completed.stderr.toString());
        assert.equal(completed.stderr.length, 0);
        assert.equal(completed.stdout.toString('latin1'), anchor.output);
        assert.deepEqual(await readFile(referencePath), anchor.bytes);
    });
}
