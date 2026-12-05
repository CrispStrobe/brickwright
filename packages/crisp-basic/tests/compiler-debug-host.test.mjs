// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {mkdtemp, access, rm, writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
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

test('pause coalesces requests per resume and preserves the existing step waiter', posix, async t => {
    const event = reason => JSON.stringify({event: 'stopped', reason, line: 2, basicLine: 20, depth: 0}) + '\n';
    const session = fake(t, `
        const fs = require('node:fs');
        const commands = require('node:readline').createInterface({input: fs.createReadStream(null, {fd: 4})});
        fs.writeSync(3, ${JSON.stringify(entry)});
        commands.on('line', line => {
            fs.writeSync(1, line + '\\n');
            const {cmd} = JSON.parse(line);
            if (cmd === 'pause') fs.writeSync(3, ${JSON.stringify(event('pause'))});
            if (cmd === 'terminate') process.exit(0);
        });`);
    assert.throws(() => session.pause(), /running/);
    await session.waitForStop();
    assert.throws(() => session.pause(), /running/);
    const step = session.next();
    await assert.rejects(session.waitForStop(), /waiter/);
    for (let i = 0; i < 100; i++) session.pause();
    assert.equal((await step).reason, 'pause');
    session.continue();
    session.pause();
    assert.equal((await session.waitForStop()).reason, 'pause');
    const done = await session.terminate();
    assert.deepEqual(done.stdout.toString().trim().split('\n').map(line => JSON.parse(line).cmd),
        ['next', 'pause', 'continue', 'pause', 'terminate']);
    assert.throws(() => session.pause(), /exited/);
});

test('a pause event requires a current request, including after a natural stop wins', posix, async t => {
    const session = fake(t, `
        const fs = require('node:fs');
        const commands = require('node:readline').createInterface({input: fs.createReadStream(null, {fd: 4})});
        fs.writeSync(3, ${JSON.stringify(entry)});
        commands.on('line', line => {
            const {cmd} = JSON.parse(line);
            const stop = reason => fs.writeSync(3, JSON.stringify({event: 'stopped', reason, line: 2, basicLine: 20, depth: 0})+'\\n');
            if (cmd === 'pause') stop('breakpoint');
            if (cmd === 'step') stop('pause');
        });`);
    await session.waitForStop();
    session.continue();
    session.pause();
    assert.equal((await session.waitForStop()).reason, 'breakpoint');
    await assert.rejects(session.step(), /Unsolicited debug pause/);
    await assert.rejects(session.waitForExit(), /Unsolicited debug pause/);
});

test('a pause racing a closed command pipe preserves the real program exit', posix, async t => {
    const dir = await mkdtemp(path.join(os.tmpdir(), 'crispbasic-debug-pause-exit-'));
    t.after(() => rm(dir, {recursive: true, force: true}));
    const closed = path.join(dir, 'closed'), finish = path.join(dir, 'finish');
    const session = fake(t, `
        const fs = require('node:fs');
        fs.writeSync(3, ${JSON.stringify(entry)});
        const byte = Buffer.alloc(1);
        do { if (fs.readSync(4, byte, 0, 1, null) !== 1) process.exit(2); } while (byte[0] !== 10);
        fs.closeSync(4);
        fs.writeFileSync(${JSON.stringify(closed)}, '');
        setInterval(() => {
            if (fs.existsSync(${JSON.stringify(finish)})) {
                fs.writeSync(2, 'program diagnostic');
                process.exit(23);
            }
        }, 5);`, {timeoutMs: 5000});
    await session.waitForStop();
    session.continue();
    // Wait for the peer to close fd 4, making the late write deterministic.
    for (let i = 0; ; i++) {
        try { await access(closed); break; }
        catch (error) {
            if (error.code !== 'ENOENT' || i >= 400) throw error;
        }
        await delay(5);
    }
    session.pause();
    const [done] = await Promise.all([session.waitForExit(),
        assert.rejects(session.waitForStop(), /exited \(code=23/), writeFile(finish, '')]);
    assert.equal(done.exitCode, 23);
    assert.equal(done.stderr.toString(), 'program diagnostic');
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
