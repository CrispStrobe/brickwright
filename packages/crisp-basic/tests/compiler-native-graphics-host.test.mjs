// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtemp, open, readFile, rm, writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {CompileError, compileSource} from '../src/compiler/index.mjs';
import {runCompiledNativeGraphics} from '../src/compiled-native-graphics-host.mjs';
import {GRAPHICS_EVENT_KINDS, GRAPHICS_OPERATIONS} from '../src/graphics-protocol.mjs';

const posix = {skip: process.platform === 'win32' && 'Fixture uses POSIX descriptors or process groups'};
const cc = process.env.CRISP_BASIC_C99_CC || process.env.CC || 'gcc';
async function directory(t) {
    const dir = await mkdtemp(path.join(os.tmpdir(), 'crispbasic-native-gfx-'));
    t.after(() => rm(dir, {recursive: true, force: true}));
    return dir;
}
async function compile(t, source, {flags = [], recordPid = false} = {}) {
    const dir = await directory(t), cPath = path.join(dir, 'program.c'), exe = path.join(dir, process.platform === 'win32' ? 'program.exe' : 'program');
    const {c} = compileSource(source, {filename: 'native-gfx.bas', target: 'native', allowNativeGraphics: true});
    // Record the PID before entering BASIC so teardown can be checked even
    // when the host closes the child's output pipes during cancellation.
    await writeFile(cPath, recordPid ? '#define main basic_main\n' + c + String.raw`
#undef main
#include <stdio.h>
#ifdef _WIN32
#include <process.h>
#else
#include <unistd.h>
#endif

int main(void) {
#ifdef _WIN32
    unsigned long pid = (unsigned long)_getpid();
#else
    unsigned long pid = (unsigned long)getpid();
#endif
    FILE *file = fopen("pid", "w");
    if (!file) return 2;
    int written = fprintf(file, "%lu\n", pid);
    if (fclose(file) != 0 || written < 0) return 2;
    return basic_main();
}
` : c);
    execFileSync(cc, ['-std=c99', '-O1', ...flags, cPath, '-lm', '-o', exe], {stdio: 'pipe', windowsHide: true});
    return {dir, exe};
}

// Deliberately independent packet producer: it can publish a request before
// stdout delivery, corrupt individual header fields, and exit mid-packet.
const fixturePrefix = `
const fs = require('node:fs');
if (process.env.GFX_TEST_PID) fs.writeFileSync(process.env.GFX_TEST_PID, String(process.pid));
function packet({magic=0x32474243, op=13, argc=0, results=1, payload=Buffer.alloc(0), length=payload.length, watermark=0n}={}) {
 const b=Buffer.alloc(28+payload.length); b.writeUInt32LE(magic,0); b.writeInt32LE(op,4); b.writeInt32LE(argc,8);
 b.writeInt32LE(results,12); b.writeInt32LE(length,16); b.writeBigUInt64LE(watermark,20); payload.copy(b,28); return b;
}
function reply() { const h=Buffer.alloc(12); let n=0; while(n<h.length) { const r=fs.readSync(4,h,n,h.length-n,null); if(!r) process.exit(8); n+=r; }
 if(h.readUInt32LE(0)!==0x32524243) process.exit(9); const p=Buffer.alloc(h.readInt32LE(8)*4); n=0;
 while(n<p.length) { const r=fs.readSync(4,p,n,p.length-n,null); if(!r) process.exit(10); n+=r; } return p;
}
`;
function fixture(script, options = {}) {
    return runCompiledNativeGraphics(process.execPath, {args: ['-e', fixturePrefix + script],
        provider: {request: () => [1]}, timeoutMs: 3000, ...options});
}
function wasReaped(pid) {
    assert.throws(() => process.kill(Number(pid), 0), error => error.code === 'ESRCH', 'host must reap its child before settling');
}

test('native graphics remains opt-in and reports its transport', () => {
    const sample = 'MOVE 10,20\nPRINT POINT(10,20)\nEND\n';
    assert.throws(() => compileSource(sample, {target: 'native'}),
        err => err instanceof CompileError && err.code === 'unsupported-graphics-target');
    const compiled = compileSource(sample, {target: 'native', allowNativeGraphics: true});
    assert.equal(compiled.metadata.graphicsHostABI, 1);
    assert.equal(compiled.metadata.graphicsTransport, 'native-pipe');
    assert.match(compiled.c, /#define CB_GRAPHICS_HOST 1/);
});

const surface = [
    'MOVE 10,20', 'DRAW 30,40', 'p%=POINT(10,20)', 't%=TINT(10,20)',
    'k%=INKEY(5)', 'g$=GET$', 'MOUSE mx%,my%,mb%', 'WAIT 1',
    'SOUND 1,-15,100,10', 'ENVELOPE 256,257,128,255,0,1,2,3,4,5,6,7,8,9',
    'SOUND OFF', 'MOUSE ON 2', 'MOUSE OFF', 'MOUSE TO -3,4',
    'c%=POS', 'r%=VPOS', 'ch%=GET(2,3)', 'w%=WIDTH("Hello"+CHR$0+CHR$255)',
    'PRINT ;p%;"|";t%;"|";k%;"|";ASC(g$);"|";mx%;",";my%;",";mb%;"|";c%;",";r%;"|";ch%;"|";w%', 'END'
].join('\n') + '\n';
const expectedArgs = [[10,20], [10,20], [5], [], [], [1], [1,-15,100,10],
    [0,1,-128,-1,0,1,2,3,4,5,6,7,8,9], [], [2], [], [-3,4], [], [], [2,3],
    Uint8Array.from([72,101,108,108,111,0,255])];
const answers = [[7], [0x112233], [65], [66], [120,240,4], [], [], [], [], [], [], [], [4], [9], [88], [42]];
async function exerciseSurface(t, flags = []) {
    const {exe} = await compile(t, surface, {flags}), output = [];
    let next = 1;
    // LSan requires ptrace facilities unavailable in some execution hosts.
    // These flags qualify ASan/UBSan, not leak detection.
    const result = await runCompiledNativeGraphics(exe, {env: flags.length ? {ASAN_OPTIONS:'detect_leaks=0'} : {}, provider: {
        async onOutput(bytes) { await new Promise(resolve => setImmediate(resolve)); output.push(Buffer.from(bytes)); bytes.fill(0); },
        async request(op, args, {stdoutSoFar, signal}) {
            assert.equal(signal.aborted, false);
            assert.equal(op, next++);
            assert.deepEqual(args, expectedArgs[op - 1]);
            assert.deepEqual(stdoutSoFar, Buffer.concat(output), 'all asynchronous VDU callbacks finish before every query');
            assert.equal(stdoutSoFar.length, 12);
            return new Int32Array(answers[op - 1]);
        }
    }});
    assert.equal(result.exitCode, 0, result.stderr.toString());
    assert.equal(result.signal, null);
    assert.equal(result.stderr.length, 0);
    assert.deepEqual(result.requests.map(r => r.operation), Array.from({length:16}, (_, i) => i + 1));
    assert.deepEqual(result.stdout, Buffer.concat(output), 'final asynchronous output drains and callback edits cannot alter evidence');
    assert.ok(result.stdout.toString('latin1').endsWith('7|1122867|65|66|120,240,4|4,9|88|42\r\n'));
}
test('generated native code executes every graphics operation with exact bytes and async output ordering', exerciseSurface);
test('generated graphics code executes all operations under ASan/UBSan', {
    skip: process.platform !== 'linux' && 'Sanitizer execution is qualified on Linux; ordinary native execution runs on desktop hosts'
}, t => exerciseSurface(t, ['-fsanitize=address,undefined', '-fno-omit-frame-pointer', '-fno-pie', '-no-pie']));

test('native notification skips idle polls and a busy timer yields after two renderer reads', {
    skip: !['darwin', 'linux'].includes(process.platform) && 'Fixture updates the mapped byte through POSIX file I/O'
}, async t => {
    const {dir, exe} = await compile(t, `ticks%=0
ON TIME ticks%+=1 : p%=POINT(0,0) : p%=POINT(0,0) : RETURN
FOR i%=1 TO 3
FOR j%=1 TO 1000 : NEXT
WAIT 77
PRINT ;i%;":";ticks%
NEXT
ON TIME OFF
END
`);
    const eventPendingPath = path.join(dir, 'event-pending.bin');
    await writeFile(eventPendingPath, Buffer.of(0));
    const notification = await open(eventPendingPath, 'r+');
    const {EVENT_TRAP, EVENT_POLL, WAIT, POINT} = GRAPHICS_OPERATIONS;
    let timerId = 0, pending = false;
    async function publish(state) {
        pending = state;
        // Update the same file byte the generated process has mapped.
        await notification.write(Buffer.of(Number(state)), 0, 1, 0);
    }
    try {
        const result = await runCompiledNativeGraphics(exe, {maxGraphicsRequests: 20, provider: {
            eventPendingPath,
            async request(operation, args) {
                if (operation === EVENT_TRAP) {
                    assert.equal(args[0], GRAPHICS_EVENT_KINDS.TIME);
                    timerId = args[1];
                    return [];
                }
                if (operation === EVENT_POLL) {
                    assert.ok(pending, 'the guest polled an empty queue');
                    await publish(false);
                    return [timerId, 0x113, 0, 0];
                }
                assert.ok(operation === WAIT || operation === POINT);
                assert.ok(timerId, 'the timer trap is armed');
                assert.equal(pending, false);
                await publish(true);
                return operation === POINT ? [0] : [];
            }
        }});
        assert.equal(result.exitCode, 0, result.stderr.toString());
        assert.equal(result.stdout.toString('latin1'), '1:1\r\n2:2\r\n3:3\r\n');
        const iteration = [WAIT, EVENT_POLL, POINT, EVENT_POLL, POINT, EVENT_POLL];
        assert.deepEqual(result.requests.map(({operation}) => operation),
            [EVENT_TRAP, ...iteration, ...iteration, ...iteration, EVENT_TRAP]);
    } finally {
        await notification.close();
    }
});

test('generated binary fails closed without a host and preserves explicit provider error status', async t => {
    const {exe} = await compile(t, '10 PRINT POINT(0,0)\n20 END\n');
    assert.throws(() => execFileSync(exe, {stdio:'pipe', windowsHide:true, env:{...process.env, CRISPBASIC_GFX_REQ_FD:'', CRISPBASIC_GFX_RES_FD:''}}),
        error => error.status === 1 && /native graphics host pipe is not connected/.test(error.stderr.toString()));
    const result = await runCompiledNativeGraphics(exe, {provider:{request:()=>({status:2,results:[]})}});
    assert.equal(result.exitCode, 1);
    assert.match(result.stderr.toString(), /BASIC line 1: graphics host request failed/);
});

test('native pipe status 17 is error 17 under ON ERROR and report mode follows the handler', async t => {
    const {exe} = await compile(t, `PRINT "start"
PROCtry
k%=GET
PRINT ;k%
END
DEF PROCtry
ON ERROR LOCAL PRINT "E";ERR;":";REPORT$:ENDPROC
k%=GET
PRINT "unreached"
ENDPROC
`);
    const requests = [];
    const result = await runCompiledNativeGraphics(exe, {provider: {request(operation, args) {
        requests.push([operation, Array.from(args)]);
        if (requests.length === 2) return {status: 17, results: []};
        return operation === 4 ? [65] : [];
    }}});
    assert.equal(result.exitCode, 0, result.stderr.toString());
    assert.equal(result.stdout.toString('latin1').replace(/\r\n/g, '\n'), 'start\nE17:Escape\n65\n');
    assert.deepEqual(requests, [[21, [1]], [4, []], [21, [0]], [4, []]]);
});

test('watermark waits for delayed stdout on a separate pipe and then for async delivery', posix, async () => {
    let delivered = false;
    const result = await fixture(`fs.writeSync(3,packet({watermark:3n}));
setTimeout(()=>process.stdout.write('abc',()=>{reply();}),30);`, {provider: {
        async onOutput(bytes) { assert.equal(bytes.toString(), 'abc'); await new Promise(resolve => setTimeout(resolve, 20)); delivered = true; },
        request(op,args,{stdoutSoFar}) { assert.equal(delivered,true); assert.equal(stdoutSoFar.toString(),'abc'); return [17]; }
    }});
    assert.equal(result.exitCode,0);
    assert.deepEqual(result.requests[0].results,[17]);
});

const badPackets = [
    ['unknown magic', 'packet({magic:0x43424758})', /magic|version/],
    ['unknown operation', 'packet({op:99})', /Unknown compiled graphics operation/],
    ['negative argument count', 'packet({argc:-1})', /argument count/],
    ['incorrect result count', 'packet({results:2})', /arity/],
    ['incorrect payload bytes', 'packet({length:4})', /arity/],
    ['oversized WIDTH', 'packet({op:16,argc:65537,length:65537})', /argument count/],
    ['negative payload length', 'packet({length:-1})', /arity/],
    ['impossible output watermark', 'packet({watermark:18446744073709551615n})', /watermark/],
    ['truncated header', 'packet().subarray(0,15)', /Truncated|unfinished/],
    ['truncated payload', 'packet({op:1,argc:2,length:8,payload:Buffer.alloc(4)})', /Truncated|unfinished/]
];
for(const [name,bytes,pattern] of badPackets) test(`native transport rejects ${name}`, posix, async () => {
    let calls=0;
    await assert.rejects(fixture(`fs.writeSync(3,${bytes}); fs.closeSync(3);`, {provider:{request(){calls++;return[1];}}}), pattern);
    assert.equal(calls,0);
});
test('request watermark cannot name bytes missing from a closed stdout stream', posix, async () => {
    await assert.rejects(fixture('fs.writeSync(3,packet({watermark:1n})); process.stdout.end(); setTimeout(()=>{},1000);'), /watermark|unfinished/);
});
test('request watermark cannot regress or hide already delivered bytes', posix, async () => {
    await assert.rejects(fixture("process.stdout.write('abc',()=>{fs.writeSync(3,packet({watermark:3n}));reply();fs.writeSync(3,packet({watermark:2n}));reply();});"), /regresses/);
    await assert.rejects(fixture("process.stdout.write('abc',()=>{fs.writeSync(3,packet({watermark:2n}));reply();});"), /watermark/);
});

test('native provider rejects invalid responses to compiled graphics', async t => {
    const {exe} = await compile(t, 'PRINT POINT(0,0)\nEND\n');
    for (const [name, reply] of [
        ['missing result', undefined], ['empty result', []], ['fraction', [0.5]], ['NaN', [NaN]],
        ['out-of-range result', [2147483648]], ['string result', ['1']], ['implicit zero object', {}],
        ['missing object results', {status:0}], ['coerced status', {status:'0',results:[1]}],
        ['nonzero status with result payload', {status:1,results:[1]}]
    ]) await t.test(name, async () => {
        let calls = 0;
        const run = runCompiledNativeGraphics(exe, {provider: {request() { calls++; return reply; }}});
        await assert.rejects(run, error => {
            assert.match(error.message, /graphics|results/);
            assert.deepEqual(error.requests, [], 'invalid replies are excluded from the completed request trace');
            return true;
        });
        assert.equal(calls, 1, 'the compiled program reached the provider');
    });
});

test('native graphics host reaps the compiled program when a request fails', async t => {
    const {dir, exe} = await compile(t, 'PRINT POINT(0,0)\nEND\n', {recordPid: true});
    const pidFile = path.join(dir, 'pid');
    await t.test('provider rejection aborts callbacks', async () => {
        let requestSignal;
        const problem = Object.freeze(new Error('renderer failed'));
        const run = runCompiledNativeGraphics(exe, {cwd: dir, provider: {
            async request(op, args, {signal}) {
                requestSignal = signal;
                throw problem;
            }
        }});
        await assert.rejects(run, error => error.cause === problem && error.message === 'renderer failed');
        assert.equal(requestSignal?.aborted, true);
        wasReaped(await readFile(pidFile, 'utf8'));
    });
    await t.test('cancellation interrupts an uncooperative provider', async () => {
        const controller = new AbortController();
        let notify, requestSignal;
        const entered = new Promise(resolve => { notify = resolve; });
        const run = runCompiledNativeGraphics(exe, {cwd: dir, signal: controller.signal, provider: {
            request(op, args, {signal}) {
                requestSignal = signal;
                notify();
                return new Promise(() => {});
            }
        }});
        await Promise.race([entered, run]);
        assert.ok(requestSignal, 'the program sent a graphics request');
        controller.abort();
        await assert.rejects(run, {name: 'AbortError'});
        assert.equal(requestSignal.aborted, true);
        wasReaped(await readFile(pidFile, 'utf8'));
    });
    await t.test('the deadline interrupts an uncooperative provider', async () => {
        let requestSignal;
        const run = runCompiledNativeGraphics(exe, {cwd: dir, timeoutMs: 1500, provider: {
            request(op, args, {signal}) {
                requestSignal = signal;
                return new Promise(() => {});
            }
        }});
        await assert.rejects(run, /timed out/);
        assert.equal(requestSignal?.aborted, true);
        wasReaped(await readFile(pidFile, 'utf8'));
    });
});
test('asynchronous output errors reject even after normal child exit', async () => {
    let calls=0;
    await assert.rejects(fixture("process.stdout.write('tail');", {provider:{request(){calls++;return[1];},
        async onOutput(){await new Promise(resolve=>setImmediate(resolve));throw new Error('output failed');}
    }}), /output failed/);
    assert.equal(calls,0);
});

// Every helper retains the transport pipes for five seconds and never closes
// them voluntarily. Completion within the shorter host deadline proves the
// group was terminated, including when its original leader has already exited.
const inheritedPipeHelper = `
const helper=require('node:child_process').spawn(process.execPath,
 ['-e','setTimeout(()=>{},5000)'],{stdio:['ignore',1,2,3,4]});
helper.once('spawn',()=>{
 fs.writeFileSync(process.env.GFX_TEST_HELPER_PID,String(helper.pid));
`;
async function helperFixture(t, ending, options) {
    const dir=await directory(t), pidFile=path.join(dir,'pid'), helperPidFile=path.join(dir,'helper-pid');
    // Keep an independently identified cleanup path for regression failures.
    // On success the inherited pipes have already closed because the helper
    // was killed; a transient orphan zombie may still await the system reaper.
    t.after(async()=>{
        try { process.kill(Number(await readFile(helperPidFile,'utf8')),'SIGKILL'); }
        catch(error) { if(!['ENOENT','ESRCH'].includes(error.code)) throw error; }
    });
    const run=fixture(inheritedPipeHelper+ending+'});',{
        ...options,env:{GFX_TEST_PID:pidFile,GFX_TEST_HELPER_PID:helperPidFile}
    });
    return {run,pidFile,helperPidFile};
}
test('deadline kills inherited-pipe helpers before settling', posix, async t => {
    const started=performance.now();
    const {run,pidFile,helperPidFile}=await helperFixture(t,'fs.writeSync(3,packet());reply();',{
        timeoutMs:750,provider:{request:()=>new Promise(()=>{})}
    });
    await assert.rejects(run,/timed out/);
    assert.ok(performance.now()-started<3500,'deadline must not wait for the five-second helper');
    assert.match(await readFile(helperPidFile,'utf8'),/^\d+$/,'the helper actually started');
    wasReaped(await readFile(pidFile,'utf8'));
});
test('deadline kills an inherited-pipe helper after the group leader exited', posix, async t => {
    const started=performance.now();
    const {run,pidFile,helperPidFile}=await helperFixture(t,'helper.unref();process.exit(0);',{
        timeoutMs:750
    });
    await assert.rejects(run,/timed out/);
    assert.ok(performance.now()-started<3500,'an exited leader must not disable group cleanup');
    assert.match(await readFile(helperPidFile,'utf8'),/^\d+$/,'the helper actually started');
    wasReaped(await readFile(pidFile,'utf8'));
});
test('cancellation kills inherited-pipe helpers while a provider ignores its signal', posix, async t => {
    const controller=new AbortController();let notify;
    const entered=new Promise(resolve=>{notify=resolve;});
    const {run,pidFile,helperPidFile}=await helperFixture(t,'fs.writeSync(3,packet());reply();',{
        signal:controller.signal,provider:{request(){notify();return new Promise(()=>{});}}
    });
    await entered;
    const started=performance.now();controller.abort();
    await assert.rejects(run,error=>error.name==='AbortError');
    assert.ok(performance.now()-started<2000,'cancellation must not wait for the five-second helper');
    assert.match(await readFile(helperPidFile,'utf8'),/^\d+$/,'the helper actually started');
    wasReaped(await readFile(pidFile,'utf8'));
});
test('stdout and stderr share a hard output budget', async () => {
    const script = 'fs.writeSync(1,Buffer.alloc(2));fs.writeSync(2,Buffer.alloc(3));';
    const exact = await fixture(script, {maxOutputBytes: 5});
    assert.equal(exact.exitCode, 0);
    assert.equal(exact.stdout.length, 2);
    assert.equal(exact.stderr.length, 3);
    await assert.rejects(fixture(script, {maxOutputBytes: 4}), /output exceeded 4 bytes/);
});
test('retained request bytes bound repeated WIDTH payloads before provider effects', async t => {
    const {exe} = await compile(t, 'FOR i%=1 TO 2\nw%=WIDTH(STRING$(65,"A"))\nNEXT\nEND\n');
    const exact = await runCompiledNativeGraphics(exe, {maxGraphicsBytes: 2 * (28 + 65), provider: {request: () => [1]}});
    assert.equal(exact.exitCode, 0);
    assert.equal(exact.requests.length, 2);
    let calls = 0;
    await assert.rejects(runCompiledNativeGraphics(exe, {maxGraphicsBytes: 2 * (28 + 65) - 1,
        provider: {request(op, args) { calls++; args.fill(0); return [1]; }}
    }), cause => {
        assert.match(cause.message, /exceeded 185 graphics request bytes/);
        assert.equal(cause.requests.length, 1, 'rejected payload must not become retained evidence');
        assert.deepEqual(cause.requests[0].args, new Uint8Array(65).fill(65));
        return true;
    });
    assert.equal(calls, 1, 'the second request is refused before renderer effects');
});
test('request count and retained bytes independently bound empty argument packets', async t => {
    const {exe} = await compile(t, 'FOR i%=1 TO 3\np%=POS\nNEXT\nEND\n');
    for (const [options, message] of [
        [{maxGraphicsBytes: 56}, /exceeded 56 graphics request bytes/],
        [{maxGraphicsRequests: 2}, /exceeded 2 requests/]
    ]) {
        let calls = 0;
        const run = runCompiledNativeGraphics(exe, {...options, provider: {request() { calls++; return [1]; }}});
        await assert.rejects(run, cause => {
            assert.match(cause.message, message);
            assert.equal(cause.requests.length, 2);
            assert.deepEqual(cause.requests.map(({args}) => args.length), [0, 0]);
            return true;
        });
        assert.equal(calls, 2);
    }
});
test('multiple requests cannot be pipelined before the first response', posix, async () => {
    await assert.rejects(fixture('fs.writeSync(3,Buffer.concat([packet(),packet()]));reply();'), /Overlapping/);
    await assert.rejects(fixture('fs.writeSync(3,packet());setTimeout(()=>{fs.writeSync(3,packet());reply();},30);', {
        provider:{request:()=>new Promise(()=>{})}
    }), /Overlapping/);
});
test('stdout cannot advance while an earlier graphics query awaits its reply', posix, async () => {
    let outputCalls=0;
    await assert.rejects(fixture("fs.writeSync(3,packet());setTimeout(()=>{process.stdout.write('future');reply();},30);", {
        provider:{request:()=>new Promise(()=>{}),onOutput(){outputCalls++;}}
    }), /pending request watermark/);
    assert.equal(outputCalls,0);
});
test('normal fast exit after a zero-result reply is not an unfinished query', posix, async () => {
    const result = await fixture('fs.writeSync(3,packet({op:9,results:0}));reply();process.exit(0);', {
        provider:{request:()=>[]}
    });
    assert.equal(result.exitCode,0);
    assert.equal(result.requests.length,1);
    assert.equal(result.requests[0].operation,9);
});
test('spawn failures settle cleanly', async t => {
    const executable = path.join(await directory(t), 'missing.exe');
    await assert.rejects(runCompiledNativeGraphics(executable, {provider: {request: () => [1]}}), /ENOENT/);
});
test('host options fail before spawning', async () => {
    for(const options of [{timeoutMs:0},{timeoutMs:Infinity},{maxOutputBytes:-1},{maxOutputBytes:67108865},
        {maxGraphicsBytes:0},{maxGraphicsBytes:Infinity},{maxGraphicsBytes:67108865},
        {maxGraphicsRequests:0},{input:'\u0100'},{input:{}},{signal:{}},{provider:{request:()=>[1],onOutput:3}}])
        await assert.rejects(fixture('process.exit(99);',options), /must|input|contains|exceeds/);
    const signal=AbortSignal.abort();await assert.rejects(fixture('process.exit(99);',{signal}),error=>error.name==='AbortError');
});
