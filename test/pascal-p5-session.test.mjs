// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {createP5CodeSession} from '../overlay/scratch-gui/src/lib/bw-lang/pascal-p5.js';

test('Code dispatches the current P5 source and receives the exact guest text', async () => {
    const received = [];
    const session = createP5CodeSession({code: 'literal\r\n', onOutput: value => received.push(value),
        loadRunner: async signal => async (source, options) => {
            assert.equal(source, 'literal\r\n');
            assert.equal(options.signal, signal);
            assert.equal(options.maxOutputChars, 65536);
            return {status: 'ok', stdout: '\x80\xe9\r\n'};
        }});
    assert.equal((await session.promise).status, 'completed');
    assert.deepEqual(received, ['\x80\xe9\r\n']);
});

test('Stop during P5 loading aborts and discards a late runner', async () => {
    let ready, release;
    const loading = new Promise(resolve => { ready = resolve; });
    let invoked = false;
    const session = createP5CodeSession({code: 'old', loadRunner: signal => {
        ready(signal);
        return new Promise(resolve => { release = resolve; });
    }});
    const signal = await loading;
    session.stop();
    assert.ok(signal.aborted);
    release(() => { invoked = true; });
    assert.equal((await session.promise).status, 'stopped');
    await Promise.resolve();
    assert.equal(invoked, false);
});

test('Stop interrupts an active P5 phase and prevents stale output', async () => {
    let started, finish;
    const running = new Promise(resolve => { started = resolve; });
    const seen = [];
    const session = createP5CodeSession({code: 'old', onOutput: text => seen.push(text),
        loadRunner: async () => async (_source, {signal}) => {
            started(signal);
            return new Promise(resolve => { finish = resolve; });
        }});
    const signal = await running;
    session.dispose();
    assert.ok(signal.aborted);
    finish({status: 'ok', stdout: 'old result'});
    assert.equal((await session.promise).status, 'stopped');
    await Promise.resolve();
    assert.deepEqual(seen, []);
});

test('P5 failures identify the source line and expose the shared output limit', async () => {
    for (const [result, expected] of [
        [{status: 'compile-error', filename: 'main.pas', line: 3,
            diagnostics: '    3 **** ^104\n104  Identifier not declared\nErrors in program: 1'},
        'main.pas:3: 104  Identifier not declared'],
        [{status: 'runtime-error', filename: 'main.pas', line: 6,
            diagnostics: 'P5\n*** Runtime error [6]: Value out of range\n'},
        'main.pas:6: *** Runtime error [6]: Value out of range'],
        [{status: 'runtime-error', filename: 'main.pas', line: null,
            diagnostics: '    3 **** ^104\n104  User text\n*** Runtime error [33]: User text\n*** Runtime error: Fault\n'},
        'main.pas: *** Runtime error: Fault'],
        [{status: 'compile-error', filename: 'main.pas', line: 1,
            diagnostics: 'main.pas:1: P5 text input requires ASCII (U+00E9)'},
        'main.pas:1: P5 text input requires ASCII (U+00E9)']
    ]) {
        const session = createP5CodeSession({code: '', loadRunner: async () => async () => result});
        const failure = await session.promise;
        assert.equal(failure.status, 'error');
        assert.equal(failure.error, expected);
    }
    const overflow = createP5CodeSession({code: '', loadRunner: async () => async () => {
        throw Object.assign(new Error('EM console output exceeded limit'), {code: 'OUTPUT_LIMIT'});
    }});
    const result = await overflow.promise;
    assert.equal(result.status, 'output-limit');
    assert.ok(result.truncated);
});

test('Controller receives P5 output while the worker runs, then stops without late output', async () => {
    let read, finish;
    const observed = new Promise(resolve => { read = resolve; });
    const seen = [];
    const session = createP5CodeSession({code: 'loop', onOutput: text => {
        seen.push(text);
        read(text);
    }, loadRunner: async () => async (_source, {onStdout}) => {
        onStdout('ready');
        await new Promise(resolve => { finish = resolve; });
        onStdout(' stale');
        return {status: 'ok', stdout: 'ready stale'};
    }});
    assert.equal(await observed, 'ready');
    session.stop();
    finish();
    assert.equal((await session.promise).output, 'ready');
    await Promise.resolve();
    assert.deepEqual(seen, ['ready']);
});

test('the final result delivers each P5 character once across transports', async () => {
    for (const prefix of ['', 'a', 'abc']) {
        const session = createP5CodeSession({code: 'write', loadRunner: async () => async (_source, {onStdout}) => {
            if (prefix) onStdout(prefix);
            return {status: 'ok', stdout: 'abc'};
        }});
        const result = await session.promise;
        assert.equal(result.status, 'completed');
        assert.equal(result.output, 'abc');
    }
});
