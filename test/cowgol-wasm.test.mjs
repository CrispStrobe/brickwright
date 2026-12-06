// SPDX-License-Identifier: BSD-3-Clause
/**
 * Offline (WebAssembly) Cowgol: the service-equivalent pipeline, the worker
 * client, and compileCowgol's routing between offline and hosted compilation.
 * The packaged stages also compile and run a program in the CP/M guest.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath, pathToFileURL} from 'node:url';
import path from 'node:path';
import {buildCowgolNative, rejectSource, cpmMemory, eaterMemory, toolsForTarget}
    from '../overlay/scratch-gui/src/lib/cowgol-wasm/pipeline.js';
import {createCowgolWorkerCompiler, CowgolLocalUnavailable}
    from '../overlay/scratch-gui/src/lib/cowgol-wasm/client.js';
import {runDosProgram} from '../overlay/scratch-gui/src/lib/bw-debug/dos-compile.js';
import {compileCowgol, COWGOL_CPM_EM22_PROFILE, COWGOL_DOS_PROFILE, COWGOL_PCXT_PROFILE, cowgolEm22BootRoutes, linkCowgolEm}
    from '../overlay/scratch-gui/src/lib/bw-lang/cowgol-compile.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const enc = new TextEncoder();

test('source refusal matches the service scanner, including Python whitespace and line numbers', () => {
    assert.equal(rejectSource('include "cowgol.coh";\nprint("include x");\n# include "evil"\n', 'cpmz'), null);
    assert.deepEqual(rejectSource('include "cowgol.coh";\n\n@asm "nop";\n', 'cpmz'), {success: false, stage: 'source', line: 3,
        error: 'inline assembly and external symbol directives are unavailable in hosted Cowgol; use the local compiler'});
    assert.equal(rejectSource('include "file.coh";', 'msdos'), null);
    const eater = rejectSource('include "file.coh";', 'eater6502');
    assert.equal(eater.line, 1);
    assert.equal(eater.error, 'Cowgol includes must name one trusted bundled header: argv.coh, brickwright.coh, cowgol.coh, malloc.coh, strings.coh');
    // \x1c is whitespace to Python's scanner (str.isspace) but not to JS \s.
    assert.equal(rejectSource('include\x1c"cowgol.coh"\x1c;', 'cpm'), null);
    assert.equal(rejectSource('include "cowgol.coh"', 'cpm').stage, 'source', 'a missing terminator is refused');
    assert.deepEqual(rejectSource('x\0', 'cpm'), {success: false, stage: 'source', error: 'Cowgol source cannot contain NUL'});
    assert.equal(rejectSource('é'.repeat(500_001), 'cpm').error, 'Cowgol source too large', 'the limit counts UTF-8 bytes');
});

const com = Uint8Array.of(0x31, 0x83, 0x01);
const layout = {schemaVersion: 1, architecture: 'z80', origin: 0x100, imageEnd: 0x103, imageSize: 3,
    initialSP: 0x183, symbols: {TOP: 0x103, WS: 0x183, LOMEM: 0x190}, stackBytes: 128, workspaceBytes: 13};

test('memory contracts validate the owned assembler metadata and startup bytes', () => {
    assert.deepEqual(cpmMemory(layout, com, 'z80'), {top: 0x103, ws: 0x183, lomem: 0x190});
    assert.throws(() => cpmMemory({...layout, symbols: null}, com, 'z80'), /missing its memory layout/);
    assert.throws(() => cpmMemory({...layout, imageEnd: 0x105}, com, 'z80'), /inconsistent/);
    assert.throws(() => cpmMemory(layout, com, 'i8080'), /inconsistent/);
    assert.throws(() => cpmMemory(layout, Uint8Array.of(0x31, 0x82, 0x01), 'z80'), /inconsistent/);
    assert.throws(() => cpmMemory({...layout, symbols: {...layout.symbols, LOMEM: 0xd001},
        workspaceBytes: 0xd001 - 0x183}, com, 'z80'), /exceed/);
    const rom = new Uint8Array(32768);
    const at = (addr, ...bytes) => rom.set(bytes, addr - 0x8000);
    at(0x8010, 0xdb); at(0x8020, 0x40); at(0xfffa, 0x20, 0x80, 0x00, 0x80, 0x20, 0x80);
    const labels = 'LOMEM = $0300\neater_workspace_end = $0280\neater_zp_end = 16\neater_code_end = $9080\n' +
        'eater_data_load = $9000\neater_data_size = 128\neater_reset = $8000\neater_irq = $8020\neater_halt = $8010\n';
    assert.equal(eaterMemory(labels, rom).lomem, 0x300);
    assert.throws(() => eaterMemory(labels.replace('$8020', '$8021'), rom), /vectors|RTI/);
});

/** A scripted toolchain: records each command and returns canned outputs. */
const fakeTools = (overrides = {}) => {
    const calls = [];
    const runTool = async (tool, argv, files, outputs) => {
        calls.push({tool, argv, inputs: Object.keys(files)});
        // gate-shapes-allow (SEGMENT-MATCH): a fake tool's dispatch by program name, not a verdict; the calls are asserted whole below.
        const name = argv[0].split('/').pop();
        if (overrides[name]) return overrides[name](argv, outputs);
        const produced = new Map(outputs.map(path => [path, enc.encode('x')]));
        if (name === 'cowasm-z80') {
            produced.set('/work/main.com', com);
            produced.set('/work/layout.json', enc.encode(JSON.stringify(layout)));
        }
        return {status: 0, stdout: enc.encode(`${name} ok /work/main.cow /bundle/rt/x\n`), stderr: new Uint8Array(), files: produced};
    };
    return {calls, runTool, commit: 'a'.repeat(40)};
};

test('the CP/M request uses the owned assembler and returns the service reply shape', async () => {
    const tools = fakeTools();
    const out = await buildCowgolNative({code: 'include "cowgol.coh";', target: 'z80-cpm', format: 'bin'}, tools);
    assert.deepEqual(tools.calls.map(c => c.argv), [
        ['/bundle/bin/cowfe-cpmz', '-I/bundle/rt/', '-I/bundle/rt/cpmz/', '/work/main.cow', '/work/main.cob'],
        ['/bundle/bin/cowbe-cpmz', '/work/main.cob', '/work/main.coo'],
        ['/bundle/bin/cowlink-cpmz', '-o', '/work/main.z80', '/work/main.coo', '/bundle/rt/cpmz/cowgol.coo'],
        ['/bundle/bin/cowasm-z80', '/work/main.z80', '-o', '/work/main.com', '-m', '/work/layout.json', '-l', '/work/main.lst']
    ]);
    assert.deepEqual(tools.calls.map(c => c.tool), ['cowfe-16bit', 'cowbe-z80', 'cowlink-ncpmz', 'cowasm-z80']);
    assert.deepEqual(out, {success: true, base64: 'MYMB', filename: 'main.com', bytes: 3,
        log: 'cowfe-cpmz ok main.cow rt/x\ncowbe-cpmz ok main.cow rt/x\ncowlink-cpmz ok main.cow rt/x\ncowasm-z80 ok main.cow rt/x\n',
        language: 'cowgol', target: 'z80-cpm', format: 'bin', toolchain: 'cowgol-cpmz', compiler_commit: 'a'.repeat(40),
        artifact_kind: 'executable', origin: 0x100, memory_end: 0x190,
        memory: 'CP/M image 3 bytes, stack 128 bytes, static workspace 13 bytes; end $0190 (limit $D000)'});
});

test('a failing stage is a compile refusal carrying the logs so far, never an artifact', async () => {
    const tools = fakeTools({'cowbe-msdos': () => ({status: 1, stdout: enc.encode('main.cob: bad\n'),
        stderr: enc.encode('fatal\n'), files: new Map()})});
    const out = await buildCowgolNative({code: 'include "cowgol.coh";', target: 'dos', format: 'bin'}, tools);
    assert.deepEqual(out, {success: false, stage: 'compile', error: 'cowbe-msdos exited with status 1',
        log: 'cowfe-msdos ok main.cow rt/x\nfatal\nmain.cob: bad\n'});
    assert.equal((await buildCowgolNative({code: 'x', target: 'dos', format: 'hex'}, tools)).stage, 'target');
    assert.equal((await buildCowgolNative({code: 'x', target: 'riscv32', format: 'elf'}, tools)).unsupported, true);
    assert.deepEqual(toolsForTarget('dos'), ['cowfe-16bit', 'cowbe-8086', 'cowlink-msdos', 'nasm', 'djlink']);
    assert.deepEqual(toolsForTarget('eater6502'), ['cowfe-6502', 'cowbe-65c02-rom', 'cowlink-eater6502', '64tass']);
    assert.deepEqual(toolsForTarget('atmega328p'), []);
});

test('a successful stage that omits its output cannot start the next tool', async () => {
    const tools = fakeTools({'cowfe-cpmz': () => ({status: 0, stdout: new Uint8Array(),
        stderr: new Uint8Array(), files: new Map()})});
    const result = await buildCowgolNative({code: 'include "cowgol.coh";', target: 'z80-cpm', format: 'bin'}, tools);
    assert.equal(result.success, false);
    assert.match(result.error, /cowfe-cpmz produced no main.cob/);
    assert.equal(tools.calls.length, 1);
});

test('EM line information passes cowfe -g, and a cowfe without it is an unsupported option', async () => {
    const em = {'cowlink-em22': (argv, outputs) => ({status: 0, stdout: new Uint8Array(), stderr: new Uint8Array(),
        files: new Map(outputs.map(path => [path, enc.encode(' mes 2,2,2\n lin 3\n')]))})};
    const tools = fakeTools(em);
    const out = await buildCowgolNative({code: 'include "cowgol.coh";', target: 'em22', format: 'em', lines: true}, tools);
    assert.equal(out.success, true);
    assert.deepEqual(tools.calls[0].argv, ['/bundle/bin/cowfe-em22', '-g', '-I/bundle/rt/em22/common/',
        '-I/bundle/rt/em22/', '/work/main.cow', '/work/main.cob']);
    const plain = fakeTools(em);
    await buildCowgolNative({code: 'include "cowgol.coh";', target: 'em22', format: 'em'}, plain);
    assert.equal(plain.calls[0].argv.includes('-g'), false);

    const old = fakeTools({...em, 'cowfe-em22': () => ({status: 1, stderr: new Uint8Array(),
        stdout: enc.encode('COWFE: 64kB free\nsyntax error: cowfe [-Ipath] <infile> <outfile>\n'), files: new Map()})});
    const refused = await buildCowgolNative({code: 'x', target: 'em22', format: 'em', lines: true}, old);
    assert.equal(refused.success, false);
    assert.equal(refused.stage, 'options');
    assert.equal(refused.unsupported, true);
    // The same usage line without -g requested is an ordinary compile failure.
    assert.equal((await buildCowgolNative({code: 'x', target: 'em22', format: 'em'}, old)).stage, 'compile');
    assert.equal((await buildCowgolNative({code: 'x', target: 'z80-cpm', format: 'bin', lines: true}, fakeTools())).stage,
        'options');
    assert.equal((await buildCowgolNative({code: 'x', target: 'em22', format: 'em', lines: 1}, fakeTools(em))).stage,
        'options');

    const requests = [];
    const emReply = {success: true, language: 'cowgol', target: 'em22', format: 'em', toolchain: 'cowgol-em22',
        artifact_kind: 'source', base64: btoa(' mes 2,2,2\n'), bytes: 11};
    const offline = local(async req => { requests.push(req); return emReply; }, ['em22']);
    await compileCowgol('include "cowgol.coh";', 'em22', {fetcher: network, local: offline, lines: true});
    await compileCowgol('include "cowgol.coh";', 'em22', {fetcher: network, local: offline});
    assert.deepEqual(requests.map(req => req.lines), [true, undefined]);
    await assert.rejects(compileCowgol('x', 'em22', {fetcher: network, lines: true,
        local: local(async () => refused, ['em22'])}), error => error.code === 'UNSUPPORTED_OPTION');
});

const reply = (fields = {}) => ({success: true, language: 'cowgol', target: 'z80-cpm', format: 'bin',
    toolchain: 'cowgol-cpmz', artifact_kind: 'executable', base64: 'yQ==', bytes: 1, origin: 0x100, ...fields});
const local = (behaviour, supported = ['z80-cpm']) => ({supports: target => supported.includes(target), compile: behaviour});
const withPolicy = async (value, body) => {
    const previous = process.env.BW_REMOTE_TOOLCHAINS_POLICY;
    process.env.BW_REMOTE_TOOLCHAINS_POLICY = value;
    try { return await body(); } finally {
        if (previous === undefined) delete process.env.BW_REMOTE_TOOLCHAINS_POLICY;
        else process.env.BW_REMOTE_TOOLCHAINS_POLICY = previous;
    }
};
const network = () => assert.fail('network touched');

test('an offline-capable target compiles without the network, even in a restricted build', async () => {
    let request;
    const out = await withPolicy('deny', () => compileCowgol('include "cowgol.coh";', 'z80-cpm', {fetcher: network,
        local: local(async req => { request = req; return reply(); })}));
    assert.deepEqual(request, {language: 'cowgol', code: 'include "cowgol.coh";', target: 'z80-cpm', format: 'bin'});
    assert.equal(out.route, 'wasm');
    assert.deepEqual(out.bytes, new Uint8Array([0xc9]));
});

test('offline replies get the hosted validation, and compile failures never fall back', async () => {
    await assert.rejects(compileCowgol('x', 'z80-cpm', {fetcher: network, local: local(async () => reply({toolchain: 'cowgol-cpm'}))}),
        /invalid artifact/);
    await assert.rejects(compileCowgol('x', 'z80-cpm', {fetcher: network,
        local: local(async () => ({success: false, stage: 'compile', error: 'cowfe-cpmz exited with status 1', log: 'main.cow:1: bad'}))}),
    error => error.message === 'cowfe-cpmz exited with status 1' && error.log === 'main.cow:1: bad');
    await assert.rejects(compileCowgol('x', 'z80-cpm', {fetcher: network,
        local: local(async () => { throw new Error('Offline Cowgol compile timed out after 60s'); })}), /timed out/);
});

test('only an unavailable offline toolchain falls back, and only where hosted compilation is allowed', async () => {
    const unavailable = local(async () => { throw new CowgolLocalUnavailable('asset missing'); });
    let fetched = 0;
    const out = await compileCowgol('x', 'z80-cpm', {local: unavailable, endpoint: 'https://compiler.example/compile',
        fetcher: async () => { fetched++; return {ok: true, status: 200, json: async () => reply()}; }});
    assert.equal(out.route, 'hosted');
    assert.equal(fetched, 1);
    await withPolicy('deny', () => assert.rejects(compileCowgol('x', 'z80-cpm', {local: unavailable, fetcher: network}), /asset missing/));
    // A target the offline compiler does not serve keeps the hosted route and its policy.
    await withPolicy('deny', () => assert.rejects(compileCowgol('x', 'dos', {local: unavailable, fetcher: network}),
        /unavailable in this build/));
});

test('Cowgol drops late local results and skips hosted fallback after cancellation', async () => {
    const endpoint = 'https://compiler.example/compile';
    const reason = new Error('Cowgol run cancelled');
    const stopped = new AbortController();
    stopped.abort(reason);
    await assert.rejects(compileCowgol('x', 'z80-cpm', {endpoint, signal: stopped.signal,
        local: local(() => assert.fail('an already cancelled compile reached the worker')), fetcher: network}),
    error => error === reason);

    for (const offlineFailed of [false, true]) {
        const controller = new AbortController();
        await assert.rejects(compileCowgol('x', 'z80-cpm', {endpoint, signal: controller.signal, fetcher: network,
            local: local(async () => {
                controller.abort(reason);
                if (offlineFailed) throw new CowgolLocalUnavailable('asset missing');
                return reply();
            })}), error => error === reason);
    }
});

test('Cowgol keeps the cancellation reason while reading a hosted response', async () => {
    const endpoint = 'https://compiler.example/compile';
    for (const bodyFails of [false, true]) {
        const controller = new AbortController();
        const reason = new Error('Cowgol response cancelled');
        await assert.rejects(compileCowgol('x', 'z80-cpm', {endpoint, local: null, signal: controller.signal,
            fetcher: async () => ({ok: true, status: 200, json: async () => {
                controller.abort(reason);
                if (bodyFails) throw new DOMException('Aborted', 'AbortError');
                return reply();
            }})}), error => error === reason);
    }
});

/** A minimal Worker stand-in driven by the test. */
class FakeWorker extends EventTarget {
    constructor (handler) { super(); this.handler = handler; this.terminated = false; this.posted = []; }
    postMessage (message) { this.posted.push(message); this.handler?.(this, message); }
    terminate () { this.terminated = true; }
    reply (data) { const event = new Event('message'); event.data = data; this.dispatchEvent(event); }
}
const pins = {bundled: {tools: Object.fromEntries(['cowfe-16bit', 'cowbe-z80', 'cowlink-ncpmz', 'cowasm-z80', 'cowasm-8080', 'cowbe-8080',
    'cowlink-ncpm', 'cowbe-8086', 'cowlink-msdos', 'nasm'].map(t => [t, {}]))}, gpl: {tools: {djlink: {}, '64tass': {}}}};

test('the worker client serves exactly the installed payloads', () => {
    const bundledOnly = createCowgolWorkerCompiler({pins, bundledBase: 'https://app/static/cowgol-wasm/', spawn: () => null});
    assert.deepEqual(['z80-cpm', 'i8080-cpm', 'dos', 'eater6502', 'riscv32', 'atmega328p'].map(bundledOnly.supports),
        [true, true, false, false, false, false]);
    const withGpl = createCowgolWorkerCompiler({pins, bundledBase: 'b/', gplBase: 'https://gpl.example/', spawn: () => null});
    assert.equal(withGpl.supports('dos'), true);
    assert.equal(withGpl.supports('eater6502'), false, 'the 6502 stages are not in this pin set');
    assert.equal(createCowgolWorkerCompiler({pins: {bundled: null}, bundledBase: 'b/', spawn: () => null}), null);
});

test('the worker client relays replies, and cancellation or timeout terminates the running stage', async () => {
    const workers = [];
    const spawn = () => {
        const worker = new FakeWorker((w, message) => {
            if (message.req.code === 'ok') queueMicrotask(() => w.reply({id: message.id, response: reply()}));
            if (message.req.code === 'missing') queueMicrotask(() => w.reply({id: message.id, error: 'gone', unavailable: true}));
        });
        workers.push(worker);
        return worker;
    };
    const client = createCowgolWorkerCompiler({pins, bundledBase: 'b/', spawn, timeoutMs: 50});
    assert.deepEqual(await client.compile({code: 'ok'}), reply());
    assert.equal(workers[0].posted[0].bundledBase, 'b/');
    await assert.rejects(client.compile({code: 'missing'}), error => error instanceof CowgolLocalUnavailable);
    const controller = new AbortController();
    const pending = client.compile({code: 'hang'}, {signal: controller.signal});
    await new Promise(resolve => setTimeout(resolve, 5));
    controller.abort();
    await assert.rejects(pending, /abort/i);
    assert.equal(workers[0].terminated, true, 'abort terminates the busy worker');
    await assert.rejects(client.compile({code: 'hang'}), /timed out/);
    assert.equal(workers[1].terminated, true);
    assert.deepEqual(await client.compile({code: 'ok'}), reply(), 'a fresh worker serves the next compile');
    assert.equal(workers.length, 3);
});

test('Worker startup failures allow an approved hosted Cowgol compiler', async () => {
    const client = createCowgolWorkerCompiler({pins, bundledBase: 'b/', spawn: () => {
        throw new DOMException('Worker blocked', 'SecurityError');
    }});
    const endpoint = 'https://compiler.example/compile';
    const out = await compileCowgol('x', 'z80-cpm', {local: client, endpoint,
        fetcher: async url => {
            assert.equal(url, endpoint);
            return {ok: true, json: async () => reply()};
        }});
    assert.equal(out.route, 'hosted');
    await withPolicy('deny', () => assert.rejects(compileCowgol('x', 'z80-cpm', {
        local: client, endpoint, fetcher: network
    }), CowgolLocalUnavailable));
});

test('the Cowgol worker client resets a failed transport before the next request', async () => {
    const workers = [];
    const client = createCowgolWorkerCompiler({pins, bundledBase: 'b/', timeoutMs: 200, spawn: () => {
        const worker = new FakeWorker((active, {id, req}) => {
            if (req.code === 'write') throw new DOMException('Could not send request', 'DataCloneError');
            queueMicrotask(() => {
                if (req.code === 'read') active.dispatchEvent(new Event('messageerror'));
                else active.reply({id, response: reply()});
            });
        });
        workers.push(worker);
        return worker;
    }});
    await assert.rejects(client.compile({code: 'write'}), CowgolLocalUnavailable);
    await assert.rejects(client.compile({code: 'read'}), CowgolLocalUnavailable);
    assert.ok(workers.every(worker => worker.terminated));
    assert.deepEqual(await client.compile({code: 'ok'}), reply());
    assert.deepEqual(workers.map(worker => worker.posted.length), [1, 1, 1]);
});

test('cancelling a queued Cowgol compile leaves the running request active', async () => {
    const worker = new FakeWorker();
    const client = createCowgolWorkerCompiler({pins, bundledBase: 'b/', timeoutMs: 1000, spawn: () => worker});
    const running = client.compile({code: 'first'});
    const controller = new AbortController();
    const reason = new Error('Second compile cancelled');
    const queued = client.compile({code: 'second'}, {signal: controller.signal});
    const outcome = queued.then(() => null, error => error);
    controller.abort(reason);
    try {
        assert.equal(await Promise.race([outcome, new Promise(resolve => setImmediate(resolve))]), reason);
        assert.equal(worker.terminated, false);
        assert.deepEqual(worker.posted.map(({req}) => req.code), ['first']);
    } finally {
        worker.reply({id: worker.posted[0].id, response: reply()});
        await running;
        await outcome;
    }
});

test('unreadable offline Cowgol assets report toolchain availability failures', async () => {
    const {createCowgolWasmToolchain, CowgolWasmUnavailable} =
        await import('../overlay/scratch-gui/src/lib/cowgol-wasm/runtime.js');
    const request = {code: 'include "cowgol.coh";', target: 'z80-cpm', format: 'bin'};
    const offline = async () => { throw new TypeError('Connection interrupted'); };
    for (const fetchImpl of [offline, async () => ({ok: true, arrayBuffer: offline})]) {
        const toolchain = createCowgolWasmToolchain({bundledBase: 'https://app.example/cowgol/', fetchImpl});
        await assert.rejects(toolchain.compile(request), error => error instanceof CowgolWasmUnavailable &&
            /Cowgol asset.*Connection interrupted/.test(error.message));
    }
});

const dist = path.join(ROOT, 'overlay/scratch-gui/src/lib/cowgol-wasm/dist');
test('the vendored assemblers build the checked Stage Cowgol lessons for both CP/M targets', async t => {
    const [{createCowgolWasmToolchain}, {Z80Machine, CPM64K}, {createCpm80}] = await Promise.all([
        import('../overlay/scratch-gui/src/lib/cowgol-wasm/runtime.js'),
        import('bw-board/z80-machine.js'),
        import('../overlay/scratch-gui/src/lib/bw-debug/cpm-z80.js')
    ]);
    const toolchain = createCowgolWasmToolchain({bundledBase: pathToFileURL(dist + '/').href});
    const {default: examples} = await import('../overlay/scratch-gui/src/lib/code-example-retro.js');
    const expected = {message: 'Hello from Cowgol', sum: '42', counter: '8', difference: '18',
        multiply: '16', negative: '-15', branch: 'below limit', loop: '3\n2\n1', accumulate: '15',
        'use-two-values': '9\n6'};
    const stage = examples.filter(example => example.language === 'cowgol' && example.machine === null &&
        Object.hasOwn(expected, example.id.slice('cowgol-'.length)));
    assert.equal(stage.length, Object.keys(expected).length);
    for (const target of ['z80-cpm', 'i8080-cpm']) {
        for (const {id, source} of stage) {
            await t.test(`${target} ${id}`, async () => {
                const out = await compileCowgol(source, target, {fetcher: network, local: toolchain});
                assert.equal(out.route, 'wasm');
                assert.equal(out.toolchain, target === 'z80-cpm' ? 'cowgol-cpmz' : 'cowgol-cpm');
                const guest = createCpm80(new Z80Machine(CPM64K), {blockOnKey: true});
                guest.install();
                guest.loadCom(out.bytes);
                const end = guest.run(8_000_000);
                const report = guest.report();
                assert.equal(end.terminated, true);
                assert.equal(end.exitCode, 0);
                assert.equal(report.stdout.replace(/\r/g, '').trim(), expected[id.slice('cowgol-'.length)]);
                assert.deepEqual(report.unsupported, []);
            });
        }
    }
    assert.equal(toolchain.supports('dos'), false, 'DOS needs the separately distributed GPL linker');
    const refused = await toolchain.compile({code: 'include "cowgol.coh";\nvar x: uint8 := ;\n', target: 'z80-cpm', format: 'bin'});
    assert.equal(refused.success, false);
    assert.equal(refused.stage, 'compile');
});

// EM22 needs Cowgol #75 (8879575e): without it 16-bit MIN / 1 traps on the 8086.
const COWGOL_EM_REVISIONS = {em22: 'db9e57d7bc63f854984c665a0c4f1853e5c4b6a0',
    em44: 'db9e57d7bc63f854984c665a0c4f1853e5c4b6a0'};

for (const model of ['em22', 'em44']) {
    test(`every Cowgol ${model} gallery lesson builds offline and runs in the full interpreter`, async t => {
        const [{createCowgolWasmToolchain}, {default: examples}, {ackWasmBundle, loadAckCompiler}, {ackRouteFor, compileAck}] = await Promise.all([
            import('../overlay/scratch-gui/src/lib/cowgol-wasm/runtime.js'),
            import('../overlay/scratch-gui/src/lib/code-example-retro.js'),
            import('./helpers/ack-wasm-package.mjs'),
            import('../overlay/scratch-gui/src/lib/bw-lang/ack.js')
        ]);
        const {createEmRunner} = await import(new URL('em.mjs', ackWasmBundle));
        const local = createCowgolWasmToolchain({bundledBase: pathToFileURL(dist + '/').href});
        const runner = createEmRunner({baseURL: ackWasmBundle});
        t.after(() => runner.dispose());
        const route = ackRouteFor(`ack-${model}`, null, model);
        const expected = {
            message: 'Hello from Cowgol', sum: '42', counter: '8', difference: '18',
            multiply: '16', negative: '-15', branch: 'below limit', loop: '3\n2\n1', accumulate: '15',
            'use-two-values': '9\n6', temperature: '14', 'elapsed-time': '2\n3\n4', calibration: '40\n-10',
            histogram: '2\n2\n4', range: '-4\n27\n31', primes: '2\n3\n5\n7\n11\n13\n17\n19',
            'insertion-sort': '-2\n3\n3\n5\n12', 'weighted-sum': '40', 'reverse-digits': '4026',
            'status-flags': '4\nindicator enabled\npower disabled', 'ring-buffer': '24\n19\n30', inventory: '13'
        };
        const lessons = examples.filter(example => example.runProfile === `bw-cowgol-in-app-${model}`);
        assert.equal(lessons.length, Object.keys(expected).length);
        assert.deepEqual(new Set(lessons.map(lesson => lesson.id)), new Set(
            Object.keys(expected).map(id => `cowgol-${id}-${model}`)));
        const pcLessons = examples.filter(example => example.runProfile === `bw-cowgol-in-app-${COWGOL_PCXT_PROFILE}`);
        const dosAvailable = cowgolEm22BootRoutes().some(route => route.profile === COWGOL_DOS_PROFILE);
        const dosLessons = examples.filter(example => example.runProfile === `bw-cowgol-in-app-${COWGOL_DOS_PROFILE}`);
        assert.equal(dosLessons.length, dosAvailable ? Object.keys(expected).length : 0);
        if (model === 'em22') assert.equal(pcLessons.length, lessons.length);
        const cpmLessons = examples.filter(example => example.runProfile === `bw-cowgol-in-app-${COWGOL_CPM_EM22_PROFILE}`);
        if (model === 'em22') assert.equal(cpmLessons.length, lessons.length);
        for (const {id, source} of lessons) {
            await t.test(id, async () => {
                const module = await compileCowgol(source, model, {local, fetcher: network});
                assert.equal(module.route, 'wasm');
                assert.equal(module.compiler_commit, COWGOL_EM_REVISIONS[model]);
                const artifact = await compileAck(new TextDecoder().decode(module.bytes), route, {loadCompiler: loadAckCompiler});
                const result = await runner.run({artifact});
                assert.equal(result.exitCode, 0, new TextDecoder().decode(result.stderr));
                assert.equal(new TextDecoder().decode(result.stdout).trim(), expected[id.slice(7, -5)]);
            });
            if (model === 'em22') await t.test(`${id} boots on PC/XT`, async () => {
                const pcLesson = pcLessons.find(example => example.id === `${id}-pc86`);
                assert.equal(pcLesson?.source, source);
                const {createI8086DosBench} = await import('../overlay/scratch-gui/src/lib/bw-debug/i8086-dos-bench.js');
                const module = await compileCowgol(pcLesson.source, model, {local, fetcher: network});
                const {bytes} = await linkCowgolEm(module, {exportPlatform: 'pc86', loadCompiler: loadAckCompiler});
                const guest = await createI8086DosBench({bytes, variant: '8086', format: 'disk'});
                const output = expected[id.slice(7, -5)].split('\n');
                const printed = () => {
                    const screen = guest.screenText().map(line => line.trim());
                    return screen.some((line, start) => line === output[0] &&
                        output.every((text, offset) => screen[start + offset] === text));
                };
                for (let step = 0; step < 300000; step++) {
                    guest.step();
                    if (step % 1024 === 0 && printed()) break;
                }
                assert.ok(printed(), guest.screenText().join('\n'));
            });
            if (model === 'em22') await t.test(`${id} runs on CP/M through ACK's 8080 backend`, async () => {
                const cpmLesson = cpmLessons.find(example => example.id === `${id}-cpm`);
                assert.equal(cpmLesson?.source, source);
                const [{Z80Machine, CPM64K}, {createCpm80}] = await Promise.all([
                    import('bw-board/z80-machine.js'), import('../overlay/scratch-gui/src/lib/bw-debug/cpm-z80.js')]);
                const module = await compileCowgol(cpmLesson.source, model, {local, fetcher: network});
                const {bytes, filename} = await linkCowgolEm(module, {exportPlatform: 'cpm', loadCompiler: loadAckCompiler});
                assert.equal(filename, 'program.com');
                const guest = createCpm80(new Z80Machine(CPM64K), {blockOnKey: true});
                guest.install();
                guest.loadCom(bytes);
                const end = guest.run(8_000_000);
                assert.equal(end.terminated, true);
                assert.equal(guest.report().stdout.replace(/\r/g, '').trim(), expected[id.slice(7, -5)]);
                assert.deepEqual(guest.report().unsupported, []);
            });
            if (model === 'em22' && dosAvailable) await t.test(`${id} runs in DOS`, async () => {
                const dosLesson = dosLessons.find(example => example.id === `${id}-msdos86`);
                assert.equal(dosLesson?.source, source);
                const module = await compileCowgol(dosLesson.source, model, {local, fetcher: network});
                const {bytes, filename} = await linkCowgolEm(module, {exportPlatform: 'msdos86', loadCompiler: loadAckCompiler});
                assert.equal(filename, 'program.com');
                const dos = await runDosProgram({bytes, maxSteps: 300000});
                assert.equal(dos.terminated, true);
                assert.equal(dos.exitCode, 0);
                assert.equal(dos.screen.replaceAll('\r\n', '\n').trim(), expected[id.slice(7, -5)]);
            });
        }
        await assert.rejects(compileCowgol('include "cowgol.coh"; var x: uint8 := ;', model, {local, fetcher: network}),
            error => error.message.includes(`cowfe-${model} exited`) && Boolean(error.log));
    });
}

// The vendored stages are built from a Cowgol revision with cowfe -g
// (Cowgol #112): each statement line of the main file starts with an EM lin,
// which em_int line stops and the Code IDE's breakpoint binding use.
for (const model of ['em22', 'em44']) {
    test(`the vendored Cowgol ${model} stages emit statement lines with lines requested`, async () => {
        const [{createCowgolWasmToolchain}, {emModuleCodeLines}] = await Promise.all([
            import('../overlay/scratch-gui/src/lib/cowgol-wasm/runtime.js'),
            import('../overlay/scratch-gui/src/lib/bw-lang/em-ide-adapter.js')
        ]);
        const local = createCowgolWasmToolchain({bundledBase: pathToFileURL(dist + '/').href});
        const source = 'include "cowgol.coh";\n\nvar i: uint8 := 0;\nwhile i < 3 loop\n' +
            '    i := i + 1;\nend loop;\nprint_i8(i);\nprint_nl();\n';
        const lined = await compileCowgol(source, model, {local, fetcher: network, lines: true});
        assert.equal(lined.compiler_commit, COWGOL_EM_REVISIONS[model]);
        assert.deepEqual([...emModuleCodeLines(new TextDecoder().decode(lined.bytes))].sort((a, b) => a - b),
            [3, 4, 5, 7, 8]);
        const plain = await compileCowgol(source, model, {local, fetcher: network});
        assert.deepEqual([...emModuleCodeLines(new TextDecoder().decode(plain.bytes))], []);
    });
}

// End to end on the bundled packages: the offline stages compile with lines,
// the bundled ACK links the module, and its em_int stops on each line the
// way Code's debugger steps it (the session Code uses for Cowgol).
for (const model of ['em22', 'em44']) {
    test(`Cowgol ${model} line stops run through the bundled ACK linker and em_int`, async () => {
        const [{createCowgolWasmToolchain}, {loadAckCompiler, ackWasmBundle}, {createEmSourceSession}] =
            await Promise.all([
                import('../overlay/scratch-gui/src/lib/cowgol-wasm/runtime.js'),
                import('./helpers/ack-wasm-package.mjs'),
                import('../overlay/scratch-gui/src/lib/bw-lang/em-source-session.js')
            ]);
        const local = createCowgolWasmToolchain({bundledBase: pathToFileURL(dist + '/').href});
        const source = 'include "cowgol.coh";\n\nvar i: uint8 := 0;\nwhile i < 3 loop\n' +
            '    i := i + 1;\nend loop;\nprint_i8(i);\nprint_nl();\n';
        const module = await compileCowgol(source, model, {local, fetcher: network, lines: true});
        const linked = await linkCowgolEm(module, {loadCompiler: loadAckCompiler});
        const {createEmRunner} = await import(new URL('em.mjs', ackWasmBundle));
        const runner = createEmRunner({baseURL: ackWasmBundle, timeoutMs: 60000});
        const session = createEmSourceSession({run: request => runner.run(request), artifact: linked.bytes,
            file: 'main.cow', isAuthored: () => true});
        try {
            const lines = [];
            for (let stop = await session.step('statement'); stop?.location; stop = await session.step('statement')) {
                lines.push(stop.location.line);
            }
            assert.deepEqual(lines, [3, 4, 5, 4, 5, 4, 5, 4, 7, 8]);
            assert.equal(session.finished.exitCode, 0);
            assert.equal(new TextDecoder().decode(session.output.stdout), '3\n');
            // A breakpoint in the loop body stops once per iteration.
            session.setBreakpoints([5]);
            const hits = [];
            for (let stop = await session.start(); stop?.location; stop = await session.continue()) {
                hits.push(stop.location.line);
            }
            assert.deepEqual(hits, [5, 5, 5]);
            assert.equal(session.finished.exitCode, 0);
        } finally {
            session.dispose();
            runner.dispose();
        }
    });
}

test('offline Cowgol EM22 divides the 16-bit minimum by one on the 8086 PC/XT and in DOS', async t => {
    const [{createCowgolWasmToolchain}, {loadAckCompiler}, {createI8086DosBench}] = await Promise.all([
        import('../overlay/scratch-gui/src/lib/cowgol-wasm/runtime.js'),
        import('./helpers/ack-wasm-package.mjs'),
        import('../overlay/scratch-gui/src/lib/bw-debug/i8086-dos-bench.js')
    ]);
    const local = createCowgolWasmToolchain({bundledBase: pathToFileURL(dist + '/').href});
    // An 8086 idiv whose quotient is -32768 raises a divide error, even for
    // -32768 / 1; Cowgol's EM22 helpers must not reach it. Parameters keep
    // the operands out of constant folding.
    const source = `include "cowgol.coh";
sub divide(a: int16, b: int16) is
\tprint_hex_i16((a / b) as uint16); print_char(' ');
\tprint_hex_i16((a % b) as uint16); print_nl();
end sub;
divide(-32767 - 1, 1);
divide(-32767 - 1, 2);
print("done"); print_nl();
`;
    const expected = ['8000 0000', 'c000 0000', 'done'];
    const module = await compileCowgol(source, 'em22', {local, fetcher: network});
    assert.equal(module.compiler_commit, COWGOL_EM_REVISIONS.em22);
    await t.test('PC/XT', async () => {
        const {bytes} = await linkCowgolEm(module, {exportPlatform: 'pc86', loadCompiler: loadAckCompiler});
        const guest = await createI8086DosBench({bytes, variant: '8086', format: 'disk'});
        const printed = () => {
            const screen = guest.screenText().map(line => line.trim());
            return screen.some((line, start) => line === expected[0] &&
                expected.every((text, offset) => screen[start + offset] === text));
        };
        for (let step = 0; step < 300000; step++) {
            guest.step();
            if (step % 1024 === 0 && printed()) break;
        }
        assert.ok(printed(), guest.screenText().join('\n'));
    });
    if (cowgolEm22BootRoutes().some(route => route.profile === COWGOL_DOS_PROFILE)) await t.test('DOS', async () => {
        const {bytes} = await linkCowgolEm(module, {exportPlatform: 'msdos86', loadCompiler: loadAckCompiler});
        const dos = await runDosProgram({bytes, maxSteps: 300000});
        assert.equal(dos.terminated, true);
        assert.equal(dos.exitCode, 0);
        assert.equal(dos.screen.replaceAll('\r\n', '\n').trim(), expected.join('\n'));
    });
});

test('Cowgol EM22 signed division and remainder handle the 8086 minimum word', async () => {
    const [{createCowgolWasmToolchain}, {loadAckCompiler}, {createI8086DosBench}] = await Promise.all([
        import('../overlay/scratch-gui/src/lib/cowgol-wasm/runtime.js'),
        import('./helpers/ack-wasm-package.mjs'),
        import('../overlay/scratch-gui/src/lib/bw-debug/i8086-dos-bench.js')
    ]);
    const local = createCowgolWasmToolchain({bundledBase: pathToFileURL(dist + '/').href});
    const source = `include "cowgol.coh";
sub check(value: int16, divisor: int16) is
    print_hex_i16((value / divisor) as uint16); print_nl();
    print_hex_i16((value % divisor) as uint16); print_nl();
end sub;
check(0x8000 as int16, 1);
`;
    const module = await compileCowgol(source, 'em22', {local, fetcher: network});
    // Like a real 8086, Brickwright's bench raises the divide error for the
    // minimum signed quotient and resumes after IDIV. Require the guards in
    // the emitted EM so the artifact never reaches IDIV for a divisor of one.
    const em = new TextDecoder().decode(module.bytes);
    const procedure = name => em.split(` pro $${name},0\n`)[1]?.split(' end 0')[0] || '';
    assert.match(procedure('cow_dvs2'), /loc 1\s+bne \*2\s+lol 2\s+ret 2\s+2\s+lol 2\s+lol 0\s+dvi 2/);
    assert.match(procedure('cow_rms2'), /loc 1\s+bne \*2\s+1\s+loc 0\s+ret 2\s+2\s+lol 2\s+lol 0\s+rmi 2/);
    const {bytes: floppy} = await linkCowgolEm(module, {exportPlatform: 'pc86', loadCompiler: loadAckCompiler});
    const guest = await createI8086DosBench({bytes: floppy, variant: '8086', format: 'disk'});
    const output = /(?:^|\n)8000 *\n0000(?: |\n|$)/;
    for (let step = 0; step < 300000; step++) {
        guest.step();
        if (step % 1024 === 0 && output.test(guest.screenText().join('\n'))) break;
    }
    assert.match(guest.screenText().join('\n'), output);

    const {bytes: com} = await linkCowgolEm(module, {exportPlatform: 'msdos86', loadCompiler: loadAckCompiler});
    const dos = await runDosProgram({bytes: com, maxSteps: 300000});
    assert.deepEqual([dos.terminated, dos.exitCode, dos.screen], [true, 0, '8000\r\n0000\r\n']);
});
