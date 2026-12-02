// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {mkdtemp, access, rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {createCompiledDebugSession} from '../src/compiled-debug-session.mjs';

const posix = {skip: process.platform === 'win32' ? 'POSIX descriptor transport; Windows explicitly unsupported' : false};
function fake(t, script, options = {}) {
    const session = createCompiledDebugSession(process.execPath, {args: ['-e', script], timeoutMs: 2000, ...options});
    t.after(() => session.dispose());
    return session;
}
const entry = JSON.stringify({event: 'stopped', reason: 'entry', line: 1, basicLine: 10, depth: 0})+'\n';

test('debug host validates options before spawning', posix, () => {
    for (const options of [{timeoutMs: 0}, {timeoutMs: Infinity}, {maxOutputBytes: -1}, {maxEventBytes: 0},
        {args: ['bad\0arg']}, {input: '\u0100'}, {env: null}])
        assert.throws(() => createCompiledDebugSession(process.execPath, options));
    assert.throws(() => createCompiledDebugSession(''));
});

test('debug host handles spawn failure without an unhandled completion rejection', posix, async t => {
    const session = createCompiledDebugSession('/nonexistent-crispbasic-debug-program');
    t.after(() => session.dispose());
    await assert.rejects(session.waitForStop(), /ENOENT/);
    await assert.rejects(session.waitForExit(), /ENOENT/);
});

test('debug host rejects malformed, unsolicited and truncated events without crashing', posix, async t => {
    for (const event of ['{broken}\n', '{"event":"variables","variables":[]}\n', '{"event":"stopped"', entry+entry]) {
        const session = fake(t, `require('node:fs').writeSync(3, ${JSON.stringify(event)});`);
        await assert.rejects(session.waitForExit(), /JSON|debug|Debug|Unexpected/);
    }
});

test('debug host bounds output and individual event packets', posix, async t => {
    const output = fake(t, 'process.stdout.write("x".repeat(4096));', {maxOutputBytes: 64});
    await assert.rejects(output.waitForExit(), error => /output exceeded 64/.test(error.message) && error.stdout.length <= 64);
    const event = fake(t, 'require("node:fs").writeSync(3,"x".repeat(4096));', {maxEventBytes: 64});
    await assert.rejects(event.waitForExit(), /event exceeded 64/);
});

test('debug host handles fragmented events and rejects concurrent control requests', posix, async t => {
    const session = fake(t, `const fs=require('node:fs');const text=${JSON.stringify(entry)};
        fs.writeSync(3,text.slice(0,7));setTimeout(()=>fs.writeSync(3,text.slice(7)),10);setInterval(()=>{},1000);`);
    assert.throws(() => session.continue(), /stopped/);
    const stopped = await session.waitForStop();
    assert.equal(stopped.basicLine, 10);
    const inspection = session.inspect();
    const rejected = assert.rejects(inspection, error => error.name === 'AbortError');
    assert.throws(() => session.inspect(), /already pending/);
    assert.throws(() => session.continue(), /already pending/);
    const done = await session.terminate();
    await rejected;
    assert.equal(done.terminated, true);
    assert.equal(done.signal, 'SIGKILL');
});

test('debug host validates breakpoint coordinates and preserves canonical physical wire bytes', posix, async t => {
    const session = fake(t, `const fs=require('node:fs');fs.writeSync(3,${JSON.stringify(entry)});
        let pending='';fs.createReadStream(null,{fd:4}).on('data',chunk=>{
            pending+=chunk.toString();let end;
            while((end=pending.indexOf('\\n'))>=0){
                const line=pending.slice(0,end+1);pending=pending.slice(end+1);
                fs.writeSync(1,line);
                if(JSON.parse(line).cmd==='continue')process.exit(0);
            }
        });`);
    await session.waitForStop();
    for (const options of [null, [], 'basic', {lineKind: 'BASIC'}, {lineKind: null}, {kind: 'basic'}])
        assert.throws(() => session.setBreakpoints([], options), TypeError);
    assert.throws(() => session.setBreakpoints([65280], {lineKind: 'basic'}), TypeError);
    assert.throws(() => session.setBreakpoints([0], {lineKind: 'basic'}), TypeError);
    session.setBreakpoints([5, 2, 5]);
    session.setBreakpoints([30, 65279], {lineKind: 'basic'});
    session.setBreakpoints([], {lineKind: 'basic'});
    session.setBreakpoints([0x7fffffff], {lineKind: 'physical'});
    session.continue();
    const done = await session.waitForExit();
    assert.equal(done.exitCode, 0);
    assert.equal(done.stdout.toString(),
        '{"cmd":"setBreakpoints","lines":[5,2]}\n'+
        '{"cmd":"setBasicBreakpoints","lines":[30,65279]}\n'+
        '{"cmd":"setBasicBreakpoints","lines":[]}\n'+
        '{"cmd":"setBreakpoints","lines":[2147483647]}\n'+
        '{"cmd":"continue"}\n');
});

test('debug host timeout kills inherited-pipe descendants and reaps completion', {...posix, timeout: 5000}, async t => {
    const session = fake(t, `const {spawn}=require('node:child_process');
        spawn(process.execPath,['-e','setInterval(()=>{},1000)'],{stdio:['ignore',1,2,3,4]}).unref();
        setInterval(()=>{},1000);`, {timeoutMs: 150});
    await assert.rejects(session.waitForExit(), /timed out/);
    await session.dispose();
});

test('normal debug completion also cleans up descendants with independent stdio', {...posix, timeout: 5000}, async t => {
    const dir = await mkdtemp(path.join(os.tmpdir(), 'crispbasic-debug-orphan-'));
    t.after(() => rm(dir, {recursive: true, force: true}));
    const marker = path.join(dir, 'orphan.txt');
    const helper = `process.stdout.write('ready');setTimeout(()=>require('node:fs').writeFileSync(${JSON.stringify(marker)},'orphan'),250);`;
    const session = fake(t, `const {spawn}=require('node:child_process');
        const helper=spawn(process.execPath,['-e',${JSON.stringify(helper)}],{stdio:['ignore','pipe','ignore']});
        helper.stdout.once('data',()=>process.exit(0));`);
    assert.equal((await session.waitForExit()).exitCode, 0);
    await session.dispose();
    await new Promise(resolve => setTimeout(resolve, 400));
    await assert.rejects(access(marker), error => error.code === 'ENOENT');
});
