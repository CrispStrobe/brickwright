// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {mkdtemp, access, rm, writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {createCompiledDebugSession} from '../src/compiled-debug-session.mjs';
import {encodeDebugCommand, parseDebugEvent} from '../src/debug-protocol.mjs';

const posix = {skip: process.platform === 'win32' ? 'POSIX descriptor transport; Windows explicitly unsupported' : false};
function fake(t, script, options = {}) {
    const session = createCompiledDebugSession(process.execPath, {args: ['-e', script], timeoutMs: 2000, ...options});
    t.after(() => session.dispose());
    return session;
}
const entry = JSON.stringify({event: 'stopped', reason: 'entry', line: 1, basicLine: 10, depth: 0})+'\n';

test('array element protocol preserves canonical requests and rejects invalid value packets', () => {
    assert.equal(encodeDebugCommand('inspectElement', {indices: [0, 2147483647], name: 'grid%%'}),
        '{"cmd":"inspectElement","name":"grid%%","indices":[0,2147483647]}\n');
    const indices = [3];
    indices[Symbol.iterator] = function* () {};
    assert.equal(encodeDebugCommand('inspectElement', {name: 'a', indices}),
        '{"cmd":"inspectElement","name":"a","indices":[3]}\n');
    for (const payload of [{name: 'a', indices: [0], extra: 1}, {name: 'a', indices: Array(2)},
        {name: 'a'.repeat(2030), indices: [0]}, {name: 'x\ny', indices: [0]}])
        assert.throws(() => encodeDebugCommand('inspectElement', payload));
    for (const value of [{kind: 'integer', value: '9223372036854775808'}, {kind: 'real', value: 'NaN'},
        {kind: 'string', value: '\u0100'}, {kind: 'integer', value: 3}, {kind: 'string', value: 'x', extra: 1}])
        assert.throws(() => parseDebugEvent(JSON.stringify({event: 'arrayElement', value})), /Malformed/);
    for (const value of [null, {kind: 'real', value: '-inf'}, {kind: 'integer', value: '-9223372036854775808'}])
        assert.deepEqual(parseDebugEvent(JSON.stringify({event: 'arrayElement', value})).value, value);
});

test('structure protocol accepts a single direct field and enforces the wire byte limit', () => {
    const command = (name, field) => encodeDebugCommand('inspectField', {name, field});
    assert.equal(command('rec', '0$'), '{"cmd":"inspectField","name":"rec","field":"0$"}\n');
    const overhead = command('r', 'x').length - 1;
    assert.equal(command('r', 'x'.repeat(2047 - overhead)).length, 2047);
    assert.throws(() => command('r', 'x'.repeat(2048 - overhead)));
    for (const [name, field] of [['', 'x%'], ['rec{}', 'x%'], ['0rec', 'x%'], ['rec', ''],
        ['rec', 's.x'], ['rec', 'a%(0)'], ['rec', 'x\ny'], ['rec', null]])
        assert.throws(() => command(name, field));
    assert.throws(() => encodeDebugCommand('inspectField', {name: 'rec', field: 'x%', indices: [0]}));
    const parse = value => parseDebugEvent(JSON.stringify({event: 'structField', value})).value;
    for (const value of [null, {kind: 'integer', value: '9007199254740993'}, {kind: 'string', value: '\x00\xff'}])
        assert.deepEqual(parse(value), value);
    for (const value of [undefined, {kind: 'integer', value: 42}, {kind: 'string', value: '\u0100'}])
        assert.throws(() => parse(value), /Malformed/);
});

test('array dimension requests and events validate names, rank and inclusive bounds', () => {
    const command = name => encodeDebugCommand('inspectArray', {name});
    assert.equal(command('grid%%'), '{"cmd":"inspectArray","name":"grid%%"}\n');
    const overhead = command('a').length - 1;
    assert.equal(command('a'.repeat(2047 - overhead)).length, 2047);
    assert.throws(() => command('a'.repeat(2048 - overhead)), /command limit/);
    for (const name of ['', '1grid', 'a()', 'a.b', 'x\ny', 'bæ', null])
        assert.throws(() => command(name), /array name/);
    assert.throws(() => encodeDebugCommand('inspectArray', {name: 'a', indices: [0]}));
    const parse = bounds => parseDebugEvent(JSON.stringify({event: 'array', upperBounds: bounds}));
    for (const bounds of [null, [0], Array(32).fill(0), [2147483646]])
        assert.deepEqual(parse(bounds).upperBounds, bounds);
    for (const bounds of [undefined, 0, [], Array(33).fill(0), [-1], [2147483647], [0.5], ['1'], [null]])
        assert.throws(() => parse(bounds), /Malformed/);
    assert.throws(() => parseDebugEvent('{"event":"array","upperBounds":[0],"extra":true}'), /Malformed/);
});

test('array discovery requires unique ordinary names in ASCII order', () => {
    assert.equal(encodeDebugCommand('listArrays'), '{"cmd":"listArrays"}\n');
    assert.throws(() => encodeDebugCommand('listArrays', {name: 'a'}));
    const parse = names => parseDebugEvent(JSON.stringify({event: 'arrays', names})).names;
    const longName = 'z'.repeat(2050);
    for (const names of [[], ['A', '_a', '`ticks', 'a#', 'a$', 'a%', 'a%%', 'a&', longName]])
        assert.deepEqual(parse(names), names);
    for (const names of [null, 'x', {}, [null], [''], ['1x'], ['a()'], ['a.b'], ['a\n'], ['ä'],
        ['a', 'a'], ['a', 'A']])
        assert.throws(() => parse(names), /Malformed/);
    assert.throws(() => parseDebugEvent('{"event":"arrays","names":[],"extra":1}'), /Malformed/);
});

test('each inspection requires its own response type, even while paused', posix, async t => {
    const inspections = [
        [session => session.inspect(), {event: 'variables', variables: []}],
        [session => session.listArrays(), {event: 'arrays', names: []}],
        [session => session.inspectElement('a', [0]), {event: 'arrayElement', value: null}],
        [session => session.inspectArray('a'), {event: 'array', upperBounds: null}],
        [session => session.inspectField('rec', 'x%'), {event: 'structField', value: null}]
    ];
    for (const [inspect, expectedEvent] of inspections) for (const [, wrongEvent] of inspections) {
        if (wrongEvent === expectedEvent) continue;
        const session = fake(t, `const fs = require('node:fs');
            fs.writeSync(3, ${JSON.stringify(entry)});
            require('node:readline').createInterface({input: fs.createReadStream(null, {fd: 4})})
                .once('line', () => fs.writeSync(3, ${JSON.stringify(JSON.stringify(wrongEvent) + '\n')}));`);
        await session.waitForStop();
        const pending = inspect(session);
        await assert.rejects(pending, /Unexpected debug inspection response/);
        await assert.rejects(session.waitForExit(), /Unexpected debug inspection response/);
    }
});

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
    assert.throws(() => session.listArrays(), /stopped/);
    const stopped = await session.waitForStop();
    assert.equal(stopped.basicLine, 10);
    const inspection = session.inspectArray('a');
    const rejected = assert.rejects(inspection, error => error.name === 'AbortError');
    assert.throws(() => session.inspect(), /already pending/);
    assert.throws(() => session.listArrays(), /already pending/);
    assert.throws(() => session.inspectElement('a', [0]), /already pending/);
    assert.throws(() => session.inspectArrayPage('a'), /already pending/);
    assert.throws(() => session.continue(), /already pending/);
    const done = await session.terminate();
    await rejected;
    assert.equal(done.terminated, true);
    assert.equal(done.signal, 'SIGKILL');
});

test('array page arguments are checked before any command and its cursor is copied', posix, async t => {
    const session = fake(t, `const fs = require('node:fs');
        fs.writeSync(3, ${JSON.stringify(entry)});
        require('node:readline').createInterface({input: fs.createReadStream(null, {fd: 4})}).on('line', line => {
            fs.writeSync(1, line + '\\n');
            const {cmd} = JSON.parse(line);
            if (cmd === 'continue') process.exit(0);
            const event = cmd === 'inspectArray' ? {event: 'array', upperBounds: [2]} :
                {event: 'arrayElement', value: null};
            fs.writeSync(3, JSON.stringify(event) + '\\n');
        });`);
    assert.throws(() => session.inspectArrayPage('a'), /stopped/);
    await session.waitForStop();
    for (const limit of [0, -1, 65, 1.5, '2', null, Infinity])
        assert.throws(() => session.inspectArrayPage('a', null, limit));
    for (const start of [[], [-1], [1.5], ['1'], [2147483648], Array(2), Array(33).fill(0), '0'])
        assert.throws(() => session.inspectArrayPage('a', start));
    for (const name of ['', 'x.y', 'a'.repeat(2050)])
        assert.throws(() => session.inspectArrayPage(name));
    const reentrant = [0];
    let innerInspection;
    Object.defineProperty(reentrant, 0, {get() {
        innerInspection = session.inspectArray('inner');
        return 0;
    }});
    assert.throws(() => session.inspectArrayPage('a', reentrant), /already pending/);
    assert.deepEqual(await innerInspection, [2]);
    // A page started while another command reads its arguments also owns the stop.
    for (const outer of [args => session.inspectElement('other', args), args => session.setBreakpoints(args)]) {
        let nestedPage;
        const args = [1];
        Object.defineProperty(args, 0, {get() {
            nestedPage ??= session.inspectArrayPage('nested', [2], 1);
            return 1;
        }});
        assert.throws(() => outer(args), /already pending/);
        assert.deepEqual(await nestedPage, {
            upperBounds: [2], cells: [{indices: [2], value: null}], nextIndices: null
        });
    }
    const cursor = [1];
    const result = session.inspectArrayPage('a', cursor, 1);
    cursor[0] = 2;
    assert.deepEqual(await result, {
        upperBounds: [2], cells: [{indices: [1], value: null}], nextIndices: [2]
    });
    session.continue();
    assert.throws(() => session.inspectArrayPage('a'), /stopped/);
    const done = await session.waitForExit();
    assert.deepEqual(done.stdout.toString().trim().split('\n').map(line => JSON.parse(line)), [
        {cmd: 'inspectArray', name: 'inner'},
        {cmd: 'inspectArray', name: 'nested'}, {cmd: 'inspectElement', name: 'nested', indices: [2]},
        {cmd: 'inspectArray', name: 'nested'}, {cmd: 'inspectElement', name: 'nested', indices: [2]},
        {cmd: 'inspectArray', name: 'a'}, {cmd: 'inspectElement', name: 'a', indices: [1]}, {cmd: 'continue'}
    ]);
});

test('a partially read page holds the stopped session until completion or cancellation', posix, async t => {
    const dir = await mkdtemp(path.join(os.tmpdir(), 'crispbasic-debug-page-cancel-'));
    t.after(() => rm(dir, {recursive: true, force: true}));
    for (const cancel of ['terminate', 'dispose']) {
        const marker = path.join(dir, cancel);
        const session = fake(t, `const fs = require('node:fs');
            fs.writeSync(3, ${JSON.stringify(entry)});
            require('node:readline').createInterface({input: fs.createReadStream(null, {fd: 4})}).on('line', line => {
                const {cmd, indices} = JSON.parse(line);
                if (cmd === 'terminate') process.exit(0);
                if (cmd === 'inspectElement' && indices[0] === 1) {
                    fs.writeFileSync(${JSON.stringify(marker)}, '');
                    return;
                }
                const event = cmd === 'inspectArray' ? {event: 'array', upperBounds: [2]} :
                    {event: 'arrayElement', value: null};
                fs.writeSync(3, JSON.stringify(event) + '\\n');
            });`, {timeoutMs: 5000});
        await session.waitForStop();
        const page = session.inspectArrayPage('a');
        const aborted = assert.rejects(page, error => error.name === 'AbortError');
        assert.throws(() => session.inspectArrayPage('a'), /already pending/);
        // Wait for the peer to receive the *second* element request, then leave it unanswered.
        for (let attempt = 0; ; attempt++) {
            try { await access(marker); break; }
            catch (error) {
                if (error.code !== 'ENOENT' || attempt >= 400) throw error;
            }
            await delay(5);
        }
        for (const command of [() => session.inspect(), () => session.listArrays(), () => session.inspectArray('a'),
            () => session.inspectElement('a', [0]), () => session.inspectArrayPage('a'),
            () => session.setBreakpoints([1]), () => session.continue(), () => session.step(),
            () => session.next(), () => session.stepOut()])
            assert.throws(command, /already pending/);
        await session[cancel]();
        await aborted;
        assert.equal((await session.waitForExit()).terminated, true);
    }
});

test('page byte budget counts UTF-8 value JSON and resumes at the withheld cell', posix, async t => {
    const value = {kind: 'string', value: 'x'.repeat(35) + '\u0000é'};
    const maxEventBytes = 2 * Buffer.byteLength(JSON.stringify(value)) - 1;
    const packet = JSON.stringify({event: 'arrayElement', value}).replaceAll('é', '\\u00e9') + '\n';
    assert.ok(Buffer.byteLength(packet) <= maxEventBytes);
    assert.ok(JSON.stringify(value).length * 2 <= maxEventBytes);
    const session = fake(t, `const fs = require('node:fs');
        fs.writeSync(3, ${JSON.stringify(entry)});
        require('node:readline').createInterface({input: fs.createReadStream(null, {fd: 4})}).on('line', line => {
            const {cmd} = JSON.parse(line);
            if (cmd === 'continue') process.exit(0);
            if (cmd === 'inspectArray') fs.writeSync(3, '{"event":"array","upperBounds":[2]}\\n');
            else fs.writeSync(3, ${JSON.stringify(packet)});
        });`, {maxEventBytes});
    await session.waitForStop();
    let cursor = null;
    for (let index = 0; index < 3; index++) {
        const page = await session.inspectArrayPage('a$', cursor, 64);
        assert.deepEqual(page, {upperBounds: [2], cells: [{indices: [index], value}],
            nextIndices: index < 2 ? [index + 1] : null});
        cursor = page.nextIndices;
    }
    session.continue();
    assert.equal((await session.waitForExit()).exitCode, 0);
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
