// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync} from 'node:fs';
import {cp, mkdtemp, mkdir, readFile, readdir, rename, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import test, {after} from 'node:test';
import {createNativeSDLGraphics} from '../src/native-sdl-graphics.mjs';
import {compileSource} from '../src/compiler/index.mjs';
import {runCompiledNativeGraphics} from '../src/compiled-native-graphics-host.mjs';
import {prepareSource} from '../src/source.mjs';
import {hostSDLTarget} from '../scripts/sdl-native-targets.mjs';
import {textQueryCases, textQuerySource} from './fixtures/sdl-text-queries.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const target = hostSDLTarget();
const runtimePack = resolve(process.env.CRISP_BASIC_SDL_RUNTIME_PACK || join(root, '.build/sdl/native', target, 'runtime'));
const available = ['linux', 'darwin'].includes(process.platform) && existsSync(join(runtimePack, 'runtime.json'));
if (process.env.CRISPBASIC_REQUIRE_NATIVE_SDL === '1')
    assert.ok(available, `A matching full native SDL runtime is required at ${runtimePack}`);
const env = {SDL_RENDER_DRIVER: process.env.SDL_RENDER_DRIVER || 'software',
    SDL_AUDIODRIVER: process.env.SDL_AUDIODRIVER || 'dummy',
    ...(process.platform === 'linux' ? {SDL_VIDEODRIVER: process.env.SDL_VIDEODRIVER || 'offscreen'} : {})};
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const records = [];
let providerReceipt;
function verify(name, body) {
    test(name, {skip: !available && 'Build the full native SDL pack or set CRISP_BASIC_SDL_RUNTIME_PACK', timeout: 60000}, async t => {
        const record = {name, status: 'running'}; records.push(record);
        try { await body(t, record); record.status = 'passed'; }
        catch (cause) { record.status = 'failed'; record.error = cause.stack || String(cause); throw cause; }
    });
}
async function provider(t, options = {}) {
    const result = await createNativeSDLGraphics({runtimePack, env, ...options});
    providerReceipt = result.receipt;
    t.after(() => result.dispose());
    return result;
}
async function temporary(t) {
    const directory = await mkdtemp(join(tmpdir(), 'native-sdl-test-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    return directory;
}
async function direct(t, source, directory) {
    directory ||= await temporary(t);
    const filename = join(directory, 'reference.bas');
    await writeFile(filename, prepareSource(source, {filename}).numberedSource, 'latin1');
    const result = spawnSync(join(runtimePack, 'bbcsdl'), [filename], {cwd: directory, timeout: 20000, maxBuffer: 4 * 1024 * 1024,
        env: {...process.env, ...env, CRISP_BASIC_SOURCE: filename, CRISP_BASIC_PROGRAM_PATH: filename,
            CRISP_BASIC_CWD: directory, CRISP_BASIC_BATCH: '1', CRISP_BASIC_VDU_STDOUT: '1', LD_LIBRARY_PATH: runtimePack}});
    assert.ifError(result.error);
    assert.equal(result.signal, null, result.stderr?.toString());
    assert.equal(result.status, 0, result.stderr?.toString());
    return result.stdout;
}
function requireReaped(pid) {
    assert.throws(() => process.kill(pid, 0), cause => cause.code === 'ESRCH', 'owned launcher must be reaped');
    assert.throws(() => process.kill(-pid, 0), cause => cause.code === 'ESRCH', 'owned renderer process group must be gone');
}
async function privateDirectories() {
    return (await readdir(tmpdir())).filter(name => name.startsWith('crispbasic-native-graphics-')).sort();
}

verify('full native SDL matches all fixed text/cursor/binary WIDTH fixtures and independent BASIC', async (t, record) => {
    const expected = (await direct(t, textQuerySource())).toString('latin1');
    const display = await provider(t);
    record.groups = [];
    for (let group = 0; group < textQueryCases.length; group++) {
        const fixture = textQueryCases[group];
        const oracle = expected.match(new RegExp(`\\|TEXTQ${group}\\|([^\\r]*)`));
        assert.ok(oracle, 'direct full SDL emitted query group ' + group);
        const reference = oracle[1].split(',').map(Number);
        const actual = [];
        // Splitting in the middle of MODE, TAB and UTF-8 commands must retain
        // the pinned renderer's byte decoder state across acknowledged chunks.
        for (let offset = 0; offset < fixture.bytes.length; offset += 3)
            await display.onOutput(Uint8Array.from(fixture.bytes.slice(offset, offset + 3)));
        for (const [index, query] of fixture.queries.entries()) {
            const args = query.repeat ? Uint8Array.from({length: query.args.length * query.repeat}, (_, i) => query.args[i % query.args.length]) : query.args;
            const [packed] = await display.request(query.operation, args);
            let value = packed;
            if (query.select) {
                const bytes = [];
                for (let n = 0; packed >= 0 && n < 4 && ((packed >>> (n * 8)) & 255); n++) bytes.push((packed >>> (n * 8)) & 255);
                value = query.select === 'length' ? bytes.length : (bytes[query.select - 1] ?? -1);
            }
            assert.equal(value, reference[index], `${fixture.name}: ${query.name} versus native BASIC`);
            if (query.expected !== undefined) assert.equal(value, query.expected, `${fixture.name}: ${query.name} fixed anchor`);
            actual.push(value);
        }
        record.groups.push({name: fixture.name, bytes: fixture.bytes, reference, actual});
    }
    await display.close(); requireReaped(display.pid);
    record.cleanup = {closed: display.closed, reaped: true};
});

verify('real native compiled graphics matches independent full SDL bytes with readback/input/timing/audio', async (t, record) => {
    const source = `MODE 8
COLOUR 1,255,0,0
GCOL 0,1:PLOT 69,100,100
pixel%=POINT(100,100):rgb%=TINT(100,100)
VDU 31,7,3
PRINT "AB";
column%=POS:row%=VPOS:character%=GET(7,3)
width%=WIDTH("A"+CHR$0+"B")
key%=INKEY(0)
MOUSE ON
MOUSE TO 100,200
MOUSE x%,y%,buttons%
MOUSE OFF
ENVELOPE 1,1,0,0,0,0,0,0,126,0,0,-126,126,126
SOUND 1,1,100,1
WAIT 10
SOUND OFF
PRINT "|";pixel%;"|";rgb%;"|";column%;"|";row%;"|";character%;"|";width%;"|";key%;"|";buttons%
VDU 0,255
END
`;
    const directory = await temporary(t), filename = join(directory, 'compiled.c'), executable = join(directory, 'compiled');
    const compiled = compileSource(source, {target: 'native', allowNativeGraphics: true, filename: 'native-sdl-parity.bas'});
    await writeFile(filename, compiled.c);
    execFileSync(process.env.CRISP_BASIC_C99_CC || 'gcc', ['-std=c99', '-O2', filename, '-lm', '-o', executable], {stdio: 'pipe'});
    const reference = await direct(t, source, directory);
    const display = await provider(t);
    const timings = [];
    const result = await runCompiledNativeGraphics(executable, {provider: {
        onOutput: display.onOutput,
        async request(op, args, context) {
            const start = performance.now(), values = await display.request(op, args, context);
            timings.push({operation: op, elapsedMs: performance.now() - start}); return values;
        }
    }, timeoutMs: 20000});
    assert.equal(result.exitCode, 0, result.stderr.toString());
    assert.equal(result.signal, null);
    assert.deepEqual(result.stdout, reference, 'all native executable output bytes match full SDL BASIC');
    assert.ok(result.stdout.toString('latin1').endsWith('|1|255|9|3|65|32|-1|0\r\n\0\xff'), JSON.stringify(result.stdout.toString('latin1')));
    assert.deepEqual([...new Set(result.requests.map(item => item.operation))].sort((a, b) => a - b),
        [1, 2, 3, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]);
    assert.ok(timings.find(item => item.operation === 6).elapsedMs >= 90, 'WAIT 10 must elapse on the real host');
    record.referenceHex = reference.toString('hex'); record.compiledHex = result.stdout.toString('hex');
    record.requests = result.requests; record.timings = timings;
    record.sourceSha256 = createHash('sha256').update(source).digest('hex');
    record.generatedCSha256 = createHash('sha256').update(compiled.c).digest('hex');
    record.executableSha256 = createHash('sha256').update(await readFile(executable)).digest('hex');
    await display.close(); requireReaped(display.pid);
    record.cleanup = {closed: true, reaped: true};
});

verify('pending bottom-right cursor wrap survives separate VDU chunks and graphics queries', async (t, record) => {
    const bytes = [22, 8, 12, 31, 79, 31, 65];
    const queries = [[1, [0, 0], 'POINT(0,0)'], [2, [0, 0], 'TINT(0,0)'],
        [15, [79, 31], 'GET(79,31)'], [13, [], 'POS'], [14, [], 'VPOS'], [15, [79, 31], 'GET(79,31)']];
    const source = `DIM q%(5)\nVDU ${bytes.join(',')}\n` + queries.map((query, i) => `q%(${i})=${query[2]}\n`).join('') +
        'PRINT "|EDGE|";q%(0);",";q%(1);",";q%(2);",";q%(3);",";q%(4);",";q%(5)\nEND\n';
    const reference = (await direct(t, source)).toString('latin1').match(/\|EDGE\|([^\r]*)/)[1].split(',').map(Number);
    const display = await provider(t), actual = [];
    for (const byte of bytes) await display.onOutput(Uint8Array.of(byte));
    for (const [op, args] of queries) actual.push((await display.request(op, args))[0]);
    assert.deepEqual(actual, reference);
    assert.equal(reference[2], 65, 'the bottom-right character is present before cursor queries');
    record.reference = reference; record.actual = actual;
    await display.close(); requireReaped(display.pid);
});

verify('WIDTH owns its typed subview and invalid requests leave the display usable', async t => {
    const names = ['CRISP_BASIC_MACOS_SIGN_IDENTITY', 'CRISP_BASIC_MACOS_NOTARIZE_PROFILE'];
    const previous = names.map(name => process.env[name]);
    let display;
    try {
        process.env[names[0]] = 'Developer ID Application: NOT A DISTRIBUTION';
        process.env[names[1]] = 'must-never-submit-a-private-renderer';
        display = await provider(t);
    } finally { names.forEach((name, i) => { if (previous[i] === undefined) delete process.env[name]; else process.env[name] = previous[i]; }); }
    await display.onOutput(Uint8Array.of(22, 8));
    const bytes = Uint8Array.of(99, 65, 0, 66, 88);
    const pending = display.request(16, bytes.subarray(1, 4)); bytes.fill(255);
    assert.deepEqual(await pending, [32]);
    for (const [op, args] of [[17, []], [1, [0]], [3, [NaN]], [16, [-1]], [16, new Uint8Array(65537)]])
        await assert.rejects(display.request(op, args));
    assert.deepEqual(await display.request(16, []), [0]);
    await display.close(); requireReaped(display.pid);
});

verify('output reservations, pending queue bytes and request limits remain bounded', async t => {
    const display = await provider(t, {maxOutputBytes: 4, maxQueuedBytes: 64, maxRequests: 2});
    const first = display.onOutput(Uint8Array.of(0, 0, 0));
    await assert.rejects(display.onOutput(Uint8Array.of(0, 0)), cause => cause.code === 'output-limit');
    await first;
    const wait = display.request(6, [15]), empty1 = display.onOutput(new Uint8Array(0)), empty2 = display.onOutput(new Uint8Array(0));
    await assert.rejects(display.onOutput(new Uint8Array(0)), cause => cause.code === 'queue-limit');
    await Promise.all([wait, empty1, empty2]);
    await display.request(13, []);
    await assert.rejects(display.request(13, []), cause => cause.code === 'request-limit');
    assert.equal(display.stats.outputBytes, 3); assert.equal(display.stats.queuedBytes, 0);
    await display.close(); requireReaped(display.pid);
});

verify('blocked real GET times out and disposal reaps the renderer and removes its files', async (t, record) => {
    const before = await privateDirectories();
    const display = await provider(t, {requestTimeoutMs: 100});
    await assert.rejects(display.request(4, []), cause => cause.code === 'timeout');
    await Promise.all([display.dispose(), display.dispose()]);
    requireReaped(display.pid);
    assert.deepEqual(await privateDirectories(), before);
    record.operation = 4; record.cleanup = {reaped: true, privateFilesRemoved: true};
});

verify('cancelling queued work releases an earlier blocked GET immediately', async t => {
    const before = await privateDirectories();
    const display = await provider(t, {requestTimeoutMs: 10000});
    const controller = new AbortController();
    const blocked = display.request(4, []), queued = display.request(13, [], {signal: controller.signal});
    const finished = Promise.allSettled([blocked, queued]);
    const start = performance.now(); controller.abort();
    const results = await finished;
    assert.ok(performance.now() - start < 2000, 'queued cancellation must not await the GET deadline');
    assert.ok(results.every(item => item.status === 'rejected' && item.reason.code === 'aborted'));
    await Promise.all([display.dispose(), display.dispose()]); requireReaped(display.pid);
    assert.deepEqual(await privateDirectories(), before);
});

verify('caller lifetime cancellation and failed display startup clean up every child', async t => {
    const before = await privateDirectories(), controller = new AbortController();
    const display = await provider(t, {signal: controller.signal});
    const finished = Promise.allSettled([display.request(4, [])]);
    controller.abort();
    assert.equal((await finished)[0].reason.code, 'aborted');
    await display.dispose(); requireReaped(display.pid);
    await assert.rejects(createNativeSDLGraphics({runtimePack, env: {...env, SDL_VIDEODRIVER: 'no-such-driver'}, startupTimeoutMs: 500}),
        cause => ['renderer-exit', 'timeout'].includes(cause.code));
    assert.deepEqual(await privateDirectories(), before);
});

verify('an unsolicited successful renderer exit cannot masquerade as graceful provider shutdown', async t => {
    const before = await privateDirectories(), display = await provider(t);
    const added = (await privateDirectories()).filter(name => !before.includes(name));
    assert.equal(added.length, 1);
    const directory = join(tmpdir(), added[0]);
    // Independent wire packet terminates the renderer without asking the
    // provider to close. This reproduces a zero-status exit while the host
    // still expects a live renderer (for example a window lifetime change).
    const packet = Buffer.alloc(16);
    packet.writeUInt32LE(0x31474243); packet.writeInt32LE(1, 4); packet.writeInt32LE(-1, 8);
    await writeFile(join(directory, 'request.next'), packet);
    await rename(join(directory, 'request.next'), join(directory, 'request.bin'));
    const deadline = performance.now() + 2000;
    for (;;) {
        try { process.kill(display.pid, 0); }
        catch (cause) { assert.equal(cause.code, 'ESRCH'); break; }
        assert.ok(performance.now() < deadline, 'unsolicited QUIT must finish');
        await sleep(5);
    }
    await assert.rejects(display.close(), cause => cause.code === 'renderer-exit' && cause.message.includes('before graceful shutdown (0)'));
    await display.dispose(); requireReaped(display.pid);
    assert.deepEqual(await privateDirectories(), before);
});

verify('wrong upstream pins and corrupt pack bytes are refused before renderer admission', async t => {
    const directory = await temporary(t), copy = join(directory, 'runtime');
    await cp(runtimePack, copy, {recursive: true});
    const receiptPath = join(copy, 'runtime.json'), original = JSON.parse(await readFile(receiptPath, 'utf8'));
    await writeFile(receiptPath, JSON.stringify({...original, upstreamCommit: '0'.repeat(40)}));
    await assert.rejects(createNativeSDLGraphics({runtimePack: copy, env}), cause => cause.code === 'runtime-identity');
    const file = original.files.find(file => file.path === 'bbcsdl'); file.sha256 = '0'.repeat(64);
    await writeFile(receiptPath, JSON.stringify(original));
    const before = await privateDirectories();
    await assert.rejects(createNativeSDLGraphics({runtimePack: copy, env}), /runtime SHA-256\/size mismatch/);
    assert.deepEqual(await privateDirectories(), before);
});

after(async () => {
    const files = ['src/native-sdl-graphics.mjs', 'src/compiled-native-graphics-host.mjs', 'src/compiler/index.mjs',
        'src/compiler/runtime.mjs', 'src/compiler/platform.mjs', 'src/graphics-protocol.mjs', 'src/bundle-sdl.mjs',
        'sdl/upstream.lock.json', 'tests/native-sdl-graphics.test.mjs', 'tests/fixtures/sdl-text-queries.mjs'];
    const sourceInputs = await Promise.all(files.map(async path => ({path, sha256: createHash('sha256').update(await readFile(join(root, path))).digest('hex')})));
    const directory = join(root, '.build/native-sdl-qualification'); await mkdir(directory, {recursive: true});
    await writeFile(join(directory, 'results.json'), JSON.stringify({schemaVersion: 1, target,
        passed: available && records.length === 10 && records.every(record => record.status === 'passed'),
        expectedTests: 10, sourceInputs, runtime: providerReceipt, tests: records,
        environment: env, scope: {realNativeSDL: available, directBASICOracle: true, independentC99Application: true,
            audibleOutput: false, physicalInput: false, windowsDescriptorTransport: false,
            get: 'Real blocking GET dispatch, timeout and cancellation; injected-key completion is not qualified'}}, null, 2) + '\n');
});
