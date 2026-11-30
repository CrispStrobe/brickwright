import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtemp, mkdir, readFile, rm, symlink, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, posix, win32} from 'node:path';
import {Script} from 'node:vm';
import {bundleSDLWeb} from '../src/bundle-sdl-web.mjs';
import {isFileWithinDirectory} from '../src/bundle-paths.mjs';
import {renderSDLWebPage} from '../src/bundle-sdl-web-page.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');

test('runtime containment follows POSIX and Windows drive/UNC path boundaries', () => {
    const cases = [
        [posix, '/packs/runtime', '/packs/runtime/runtime.wasm', true],
        [posix, '/packs/runtime', '/packs/runtime/..cache/runtime.wasm', true],
        [posix, '/packs/runtime', '/packs/runtime-copy/runtime.wasm', false],
        [posix, '/packs/runtime', '/packs/runtime/../runtime.wasm', false],
        [posix, '/packs/runtime', '/packs/runtime', false],
        [win32, 'C:\\packs\\runtime', 'C:\\packs\\runtime\\runtime.wasm', true],
        [win32, 'C:\\packs\\runtime', 'c:\\PACKS\\RUNTIME\\..cache\\runtime.wasm', true],
        [win32, 'C:\\packs\\runtime', 'C:\\packs\\runtime-copy\\runtime.wasm', false],
        [win32, 'C:\\packs\\runtime', 'C:\\packs\\runtime\\..\\runtime.wasm', false],
        [win32, 'C:\\packs\\runtime', 'C:\\packs\\runtime', false],
        [win32, 'C:\\packs\\runtime', 'D:\\packs\\runtime\\runtime.wasm', false],
        [win32, '\\\\server\\share\\runtime', '\\\\server\\share\\runtime\\runtime.wasm', true],
        [win32, '\\\\server\\share\\runtime', '\\\\server\\other\\runtime\\runtime.wasm', false]
    ];
    for (const [paths, directory, filename, expected] of cases)
        assert.equal(isFileWithinDirectory(directory, filename, paths), expected, filename);
});
async function setup(t) {
    const dir = await mkdtemp(join(tmpdir(), 'crisp-sdl-web-test-'));
    t.after(() => rm(dir, {recursive: true, force: true}));
    const pack = join(dir, 'runtime');
    await mkdir(pack);
    const contents = new Map([
        ['runtime.js', Buffer.from('function createCrispBasicSDL(){};var mainScriptUrlOrBlob;')],
        ['runtime.wasm', Buffer.from([0, 97, 115, 109, 1, 0, 0, 0])],
        ['notice.txt', Buffer.from('BBCSDL test notice: <original> ©', 'latin1')]
    ]);
    for (const [path, bytes] of contents) await writeFile(join(pack, path), bytes);
    const receipt = {
        schemaVersion: 1, hostABI: 1, format: 'crispbasic-sdl-web-runtime', backend: 'bbcsdl-sdl-wasm',
        upstreamCommit: 'test-pin', module: 'runtime.js', wasm: 'runtime.wasm',
        files: [...contents].map(([path, bytes]) => ({path, bytes: bytes.length, sha256: sha(bytes)})),
        notices: [{name: 'BBCSDL', path: 'notice.txt'}], assets: [],
        capabilities: {graphics: true, sound: true}, limitations: ['Test runtime only']
    };
    const save = () => writeFile(join(pack, 'build.json'), JSON.stringify(receipt));
    await save();
    const filename = join(dir, 'program.bas'), output = join(dir, 'program.html');
    await writeFile(filename, 'PRINT "hello"\nEND\n');
    return {dir, pack, filename, output, contents, receipt, save};
}

test('full SDL page embeds bytes, escapes source and title, and preserves notices', async t => {
    const {dir, pack, filename, output} = await setup(t);
    const asset = join(dir, 'input.bin');
    await writeFile(asset, Buffer.from([0, 13, 10, 255]));
    const source = 'PRINT "</script><script>bad()</script>é"\nEND';
    const result = await bundleSDLWeb(source, {filename, output, runtimePack: pack,
        title: '<unsafe & "title">', assets: [{source: asset, path: 'data/input.bin'}]});
    assert.equal(result.profile, 'sdl');
    const html = await readFile(output, 'utf8');
    assert.match(html, /&lt;unsafe &amp; &quot;title&quot;&gt;/);
    assert.ok(!html.includes('<script>bad()'));
    const payload = JSON.parse(html.match(/id="crispbasic-sdl-payload">([\s\S]*?)<\/script>/)[1]);
    assert.equal(Buffer.from(payload.program, 'base64').toString('latin1'), '1 PRINT "</script><script>bad()</script>é"\n2 END\n');
    assert.deepEqual(Buffer.from(payload.resources[0].data, 'base64'), Buffer.from([0, 13, 10, 255]));
    assert.match(payload.metadata.notices[0].text, /©/);
    assert.equal(payload.metadata.execution.networkAssets, false);
    assert.equal(payload.metadata.execution.captureDefault, false);
    const script = html.match(/<script>\n([\s\S]*?)<\/script>/)[1];
    assert.doesNotThrow(() => new Script(script));
});

test('runtime integrity and required BBCSDL notice are enforced', async t => {
    const {pack, filename, output, contents, receipt, save} = await setup(t);
    await writeFile(join(pack, 'runtime.wasm'), Buffer.from('corrupt'));
    await assert.rejects(bundleSDLWeb('END', {filename, output, runtimePack: pack}), /SHA-256|size mismatch/);
    await writeFile(join(pack, 'runtime.wasm'), contents.get('runtime.wasm'));
    receipt.notices = [];
    await save();
    await assert.rejects(bundleSDLWeb('END', {filename, output, runtimePack: pack}), /BBCSDL notice/);
});

test('virtual resource paths reject traversal, reserved roots and collisions', async t => {
    const {dir, pack, filename, output} = await setup(t);
    const asset = join(dir, 'data.bin');
    await writeFile(asset, 'data');
    for (const path of ['../escape', '/absolute', 'a//b', 'a/./b', 'a\\b', 'program.bas', 'usr/hidden']) {
        await assert.rejects(bundleSDLWeb('END', {filename, output, runtimePack: pack,
            assets: [{source: asset, path}]}), undefined, path);
    }
    for (const paths of [['data', 'data'], ['data', 'data/nested'], ['data/nested', 'data']]) {
        await assert.rejects(bundleSDLWeb('END', {filename, output, runtimePack: pack,
            assets: paths.map(path => ({source: asset, path}))}), /Duplicate|conflicting/);
    }
});

test('atomic output never replaces an existing file or any aliased input accidentally', async t => {
    const {dir, pack, filename, output} = await setup(t);
    await writeFile(output, 'keep');
    await assert.rejects(bundleSDLWeb('END', {filename, output, runtimePack: pack}), /already exists/);
    assert.equal(await readFile(output, 'utf8'), 'keep');
    const alias = join(dir, 'alias.html');
    await symlink(filename, alias);
    await assert.rejects(bundleSDLWeb('END', {filename, output: alias, runtimePack: pack, overwrite: true}), /must not overwrite/);
    await assert.rejects(bundleSDLWeb('END', {filename, output: join(pack, 'runtime.js'), runtimePack: pack, overwrite: true}), /must not overwrite/);
    assert.equal(await readFile(filename, 'utf8'), 'PRINT "hello"\nEND\n');
});

test('runtime receipt paths cannot escape their pack through traversal or symlinks', async t => {
    const {dir, pack, filename, output, receipt, save} = await setup(t);
    const external = join(dir, 'outside.js');
    await writeFile(external, 'function createCrispBasicSDL(){};var mainScriptUrlOrBlob;');
    await rm(join(pack, 'runtime.js'));
    await symlink(external, join(pack, 'runtime.js'));
    await assert.rejects(bundleSDLWeb('END', {filename, output, runtimePack: pack}), /escapes/);
    receipt.files[0].path = '../outside.js';
    await save();
    await assert.rejects(bundleSDLWeb('END', {filename, output, runtimePack: pack}), /path/);
});

function audioPage({startupFailed = false, preRunFailure = false, legacy = false, finished = false, outputBytes = []} = {}) {
    const payload = {metadata: {limitations: [], notices: []}, module: '', wasm: '', program: '', resources: []};
    const events = [], contexts = [], elements = new Map(), pageEvents = new Map();
    let factoryAudio, factoryOptions, threadStops = 0, initialized = false, timer, captureBroken = false;
    const calls = [];
    const callC = (name, value) => {
        calls.push(name);
        assert.ok(initialized, 'C exports cannot be called before runtime initialization');
        return value;
    };
    const module = {_crisp_sdl_output_length: () => {
        callC('output_length');
        if (captureBroken) throw new Error('test capture export failure');
        return outputBytes.length;
    },
        _crisp_sdl_output: () => callC('output', 0), HEAPU8: new Uint8Array(outputBytes),
        _crisp_sdl_startup_failed: () => callC('startup_failed', Number(startupFailed)),
        _crisp_sdl_exit_code: () => callC('exit_code', startupFailed ? 7 : 0),
        _crisp_sdl_output_overflow: () => callC('output_overflow', 0),
        _crisp_sdl_finished: () => callC('finished', Number(finished)),
        _crisp_sdl_stop: () => { callC('stop'); events.push('stop'); },
        PThread: {terminateAllThreads: () => { threadStops++; events.push('threads'); }},
        FS: {mkdirTree() {}, writeFile() { if (preRunFailure) throw new Error('test asset failure'); }}, ENV: {}};
    if (!legacy) module._crisp_sdl_dispose = () => { callC('dispose'); events.push('dispose'); };
    const element = id => {
        if (!elements.has(id)) elements.set(id, {textContent: id === 'crispbasic-sdl-payload' ? JSON.stringify(payload) : '',
            addEventListener() {}, focus() {}});
        return elements.get(id);
    };
    class AudioContext {
        constructor() { events.push('create'); this.state = 'suspended'; contexts.push(this); }
        resume() { events.push('resume'); this.state = 'running'; return Promise.resolve(); }
        close() { events.push('close'); this.state = 'closed'; return Promise.resolve(); }
    }
    const window = {AudioContext};
    const document = {getElementById: element, createElement: () => ({}), addEventListener() {},
        head: {appendChild(script) { queueMicrotask(() => script.onload()); }}};
    const script = renderSDLWebPage(payload, 'Audio lifecycle').match(/<script>\n([\s\S]*?)<\/script>/)[1];
    new Script(script).runInNewContext({window, document, crossOriginIsolated: true, SharedArrayBuffer,
        Uint8Array, TextDecoder, Blob, atob, URL: {createObjectURL: () => 'blob:owned-runtime', revokeObjectURL() {}},
        setInterval: callback => { timer = callback; return 1; }, clearInterval() {}, setTimeout,
        addEventListener: (name, callback) => pageEvents.set(name, callback),
        createCrispBasicSDL: async options => {
            factoryOptions = options;
            events.push('factory'); factoryAudio = options.SDL2?.audioContext;
            for (const preRun of options.preRun) preRun(module);
            initialized = true;
            options.onRuntimeInitialized();
            return module;
        }});
    return {api: window.crispbasicSDL, contexts, events, calls, pageEvents, tick: () => timer(),
        failCapture: () => { captureBroken = true; }, abort: message => factoryOptions.onAbort(message),
        get factoryAudio() { return factoryAudio; }, get threadStops() { return threadStops; }};
}

test('Start creates and resumes audio before async loading and SDL reuses that owned context', async () => {
    const page = audioPage();
    const completion = page.api.run();
    assert.deepEqual(page.events, ['create', 'resume'], 'user activation is consumed synchronously before script loading');
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(page.api.status, 'running');
    assert.equal(page.contexts.length, 1, 'SDL receives the existing context instead of creating a second one');
    assert.equal(page.factoryAudio, page.contexts[0]);
    page.api.stop();
    assert.equal((await completion).status, 'cancelled');
    assert.equal(page.contexts[0].state, 'closed');
    assert.equal(page.threadStops, 1);
    assert.deepEqual(page.events.slice(-4), ['stop', 'dispose', 'threads', 'close'],
        'SDL joins its own threads before the remaining JS workers are terminated');
    page.api.stop();
    assert.equal(page.threadStops, 1, 'repeated cancellation releases a runtime once');
});

test('startup failure and page departure close the owned audio context and terminate SDL workers', async () => {
    const failed = audioPage({startupFailed: true});
    assert.equal((await failed.api.run()).status, 'failed');
    assert.equal(failed.contexts[0].state, 'closed');
    assert.equal(failed.threadStops, 1);
    assert.deepEqual(failed.events.slice(-4), ['stop', 'dispose', 'threads', 'close']);
    const departed = audioPage();
    const completion = departed.api.run();
    await new Promise(resolve => setImmediate(resolve));
    departed.pageEvents.get('pagehide')();
    assert.equal(departed.contexts[0].state, 'closed');
    assert.equal(departed.threadStops, 1);
    departed.api.stop();
    await completion;
    assert.equal(departed.events.filter(value => value === 'close').length, 1, 'cleanup closes each owned context once');
});

test('Stop during embedded script loading closes audio and prevents a later runtime from starting', async () => {
    const page = audioPage();
    const completion = page.api.run();
    page.api.stop();
    assert.equal((await completion).status, 'cancelled');
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(page.api.status, 'cancelled');
    assert.deepEqual(page.events, ['create', 'resume', 'close']);
    assert.equal(page.threadStops, 0, 'cancellation prevents the worker pool from being created');
    assert.equal(page.contexts[0].state, 'closed');
});

test('preRun failure releases preloaded workers without invoking uninitialized C exports', async () => {
    const page = audioPage({preRunFailure: true});
    const result = await page.api.run();
    assert.equal(result.status, 'failed');
    assert.match(result.error, /test asset failure/);
    assert.deepEqual(page.calls, []);
    assert.deepEqual(page.events, ['create', 'resume', 'factory', 'threads', 'close']);
    assert.equal(page.threadStops, 1);
});

test('normal completion retains the canvas runtime until page departure and legacy packs remain cancellable', async () => {
    const page = audioPage({finished: true});
    const completion = page.api.run();
    await new Promise(resolve => setImmediate(resolve));
    page.tick();
    assert.equal((await completion).status, 'completed');
    assert.equal(page.threadStops, 0, 'successful completion keeps the renderer active');
    assert.equal(page.contexts[0].state, 'running');
    page.pageEvents.get('pagehide')();
    assert.deepEqual(page.events.slice(-4), ['stop', 'dispose', 'threads', 'close']);
    assert.equal(page.api.status, 'completed', 'departure does not rewrite a successful result');

    const legacy = audioPage({legacy: true});
    const cancelled = legacy.api.run();
    await new Promise(resolve => setImmediate(resolve));
    legacy.api.stop();
    assert.equal((await cancelled).status, 'cancelled');
    assert.deepEqual(legacy.events.slice(-3), ['stop', 'threads', 'close']);
});

test('capture export failures preserve the output prefix and settle with cleanup after abort or polling', async () => {
    for (const kind of ['abort', 'polling']) {
        const page = audioPage({outputBytes: [0, 255, 65]});
        const completion = page.api.run({capture: true});
        await new Promise(resolve => setImmediate(resolve));
        assert.deepEqual([...page.api.output], [0, 255, 65]);
        page.failCapture();
        if (kind === 'abort') page.abort('original runtime abort');
        else page.tick();
        const result = await completion;
        assert.equal(result.status, 'failed');
        assert.equal(result.error, kind === 'abort' ? 'original runtime abort' : 'test capture export failure');
        assert.deepEqual([...result.output], [0, 255, 65]);
        assert.deepEqual([...page.api.output], [0, 255, 65], 'failed pages return their retained snapshot');
        assert.ok(page.api.errors.some(message => message.includes('test capture export failure')));
        assert.deepEqual(page.events.slice(-4), ['stop', 'dispose', 'threads', 'close']);
        assert.equal(page.threadStops, 1);
    }
});
