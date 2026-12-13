// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {libraryLicenseUrl, libraryMedia, openLibraryMedia, openLibraryXv6} from '../overlay/scratch-gui/src/lib/bw-machines/library-media.js';
import {runMachineConfig} from '../overlay/scratch-gui/src/lib/bw-machines/run-machine.js';
import {saveDiskImage} from '../overlay/scratch-gui/src/lib/bw-machines/disk-image-download.js';
import {sendConsoleLine} from '../overlay/scratch-gui/src/lib/bw-debug/console-6502.js';

const item = libraryMedia.find(row => row.id === 'xv6-x86');
const manifestUrl = `https://raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/${item.revision}/projects/xv6-x86/brickwright-media.json`;
const published = {
    title: item.title, machine: item.machine, license: item.license, boot: true,
    machineConfig: 'xv6-4m', bios: {kind: 'bochs-lgpl'},
    slots: {
        hdd: {url: 'media/xv6.img', bytes: 5120000, sha256: 'a'.repeat(64)},
        filesystem: {url: 'media/fs.img', bytes: 512000, sha256: 'b'.repeat(64)}
    }
};

function mockManifest (context, manifest = published) {
    return context.mock.method(globalThis, 'fetch', async (url, options) => {
        assert.equal(url, manifestUrl);
        assert.equal(options.redirect, 'error');
        return Response.json(manifest);
    });
}

test('Machines resolves the reviewed xv6 disks together and opens Controller', async context => {
    const manifestFetch = mockManifest(context);
    const config = await openLibraryMedia(item);
    assert.equal(config.machineConfig, 'xv6-4m');
    assert.equal(config.executionMode, 'functional');
    assert.equal(config.provenance.source, manifestUrl);
    assert.equal(manifestFetch.mock.callCount(), 1);
    assert.match(libraryLicenseUrl(item), /\/projects\/xv6-x86\/media\/LICENSE$/);
    const bootDisk = new Uint8Array(published.slots.hdd.bytes);
    const filesystem = new Uint8Array(published.slots.filesystem.bytes);
    const fetched = [];
    let dispatched = 0;
    const result = await runMachineConfig(config, {awaitBoot: true,
        fetcher: async ref => {
            fetched.push(ref);
            return {bytes: ref.url.endsWith('/xv6.img') ? bootDisk : filesystem, sha256: ref.sha256};
        },
        dispatch(detail) {
            dispatched++;
            // The whole pinned path, not only the file name: the boot disk, then the file system, from xv6-x86/media.
            assert.equal(fetched.length, 2);
            assert.match(fetched[0].url, /^https:\/\/raw\.githubusercontent\.com\/CrispStrobe\/brickwright-media-lab\/[a-f0-9]{40}\/projects\/xv6-x86\/media\/xv6\.img$/);
            assert.match(fetched[1].url, /^https:\/\/raw\.githubusercontent\.com\/CrispStrobe\/brickwright-media-lab\/[a-f0-9]{40}\/projects\/xv6-x86\/media\/fs\.img$/);
            assert.equal(detail.kind, 'i80386');
            assert.equal(detail.slotId, 'hdd');
            assert.equal(detail.machinePreset, 'xv6-4m');
            assert.equal(detail.machineView, 'controller');
            assert.equal(detail.bytes, bootDisk);
            assert.equal(detail.i80386Media.filesystem, filesystem);
            detail.bootCompletion.resolve();
        }});
    assert.equal(result.mode, 'functional');
    assert.equal(dispatched, 1);
});

test('a missing or mismatched xv6 filesystem never dispatches a half-built machine', async context => {
    mockManifest(context);
    const config = await openLibraryMedia(item);
    const {hdd} = config.slots;
    const dispatch = () => assert.fail('an incomplete disk pair must not launch');
    await assert.rejects(runMachineConfig({...config, slots: {hdd}}, {
        dispatch, fetcher: () => assert.fail('validate the disk pair before fetching')
    }), /needs the functional 386 profile with a boot disk and a filesystem disk/);
    await assert.rejects(runMachineConfig(config, {dispatch, fetcher: async ref => ({
        bytes: new Uint8Array(ref.bytes), sha256: ref.url.endsWith('/xv6.img') ? hdd.sha256 : '0'.repeat(64)
    })}), /filesystem: sha256 mismatch/);
});

test('xv6 reopens an owned raw filesystem while keeping the reviewed boot reference', async context => {
    mockManifest(context, {...published, slots: {...published.slots,
        filesystem: {...published.slots.filesystem, bytes: 1024}}});
    const bytes = new Uint8Array(1024).fill(42);
    const {config, fetcher} = await openLibraryXv6(item, {
        size: bytes.length, arrayBuffer: async () => bytes.buffer
    });
    const expected = bytes.slice();
    bytes.fill(0);
    const stock = await openLibraryMedia(item);
    assert.deepEqual(config.slots.hdd, stock.slots.hdd);
    assert.equal(config.slots.filesystem.sha256, undefined);
    const result = await runMachineConfig(config, {
        fetcher: (ref, opts) => ref.url.startsWith('local-media:') ? fetcher(ref, opts) :
            {bytes: new Uint8Array(ref.bytes), sha256: ref.sha256},
        dispatch: detail => assert.deepEqual(detail.i80386Media.filesystem, expected)
    });
    assert.equal(result.mode, 'functional');
    assert.match(stock.slots.filesystem.url, /\/media\/fs\.img$/);
});

test('xv6 rejects an oversized, short or cancelled local override', async context => {
    mockManifest(context);
    await assert.rejects(openLibraryXv6(item, {
        size: 512001, arrayBuffer: async () => assert.fail('reject size before reading')
    }), /512000-byte/);
    await assert.rejects(openLibraryXv6(item, {
        size: 512000, arrayBuffer: async () => new ArrayBuffer(512)
    }), /size changed/);
    const abort = new AbortController();
    await assert.rejects(openLibraryXv6(item, {
        size: 512000, async arrayBuffer () {
            abort.abort();
            return new ArrayBuffer(512000);
        }
    }, abort.signal), {name: 'AbortError'});
    const stock = await openLibraryXv6(item, null);
    assert.equal(stock.fetcher, undefined);
    assert.match(stock.config.slots.filesystem.url, /\/media\/fs\.img$/);
});

test('xv6 rejects an incomplete manifest before reading local or hosted disks', async context => {
    const malformed = structuredClone(published);
    delete malformed.slots.filesystem.sha256;
    mockManifest(context, malformed);
    await assert.rejects(openLibraryXv6(item, {
        size: 512000, arrayBuffer: async () => assert.fail('manifest must qualify first')
    }), /checksums and sector-aligned sizes/);
});

test('xv6 honours cancellation while waiting for the published manifest', async context => {
    const controller = new AbortController();
    context.mock.method(globalThis, 'fetch', async (url, {signal}) => {
        assert.equal(url, manifestUrl);
        assert.equal(signal, controller.signal);
        controller.abort();
        return Response.json(published);
    });
    await assert.rejects(openLibraryXv6(item, null, controller.signal), {name: 'AbortError'});
});

function filesystemExport () {
    const source = readFileSync(new URL('../overlay/scratch-gui/src/lib/bw-debug/debug-runner.js', import.meta.url), 'utf8');
    const capture = source.match(/        if \(typeof result\.adapter\.captureXv6Filesystem[\s\S]*?\n        }/);
    assert.ok(capture, 'production filesystem callback exists');
    return new Function(`
        const bytes = Uint8Array.of(42);
        const runner = {}, input = {}, uart = {rxFifo: []};
        const serialLines = ['$ '];
        let calls = 0, owned = true, intent = 'running', shellReady = true;
        const session = {state: () => ({intent})};
        const result = {adapter: {captureXv6Filesystem() {calls++; return {bytes};}}};
        let i8086ExecutionResult = result;
        const circuitMutationRefusal = () => owned ? null : {code: 'cancelled'};
        ${capture[0]}
        return {
            exportImage: runner.captureXv6Filesystem,
            calls: () => calls,
            retire() {owned = false;},
            stop() {intent = 'stopped';},
            replace() {i8086ExecutionResult = {};},
            waitForPrompt() {shellReady = false;}
        };
    `)();
}

test('xv6 saves the active filesystem from a ready shell', () => {
    const f = filesystemExport();
    assert.deepEqual(f.exportImage(), Uint8Array.of(42));
    assert.equal(f.calls(), 1);
});

for (const [label, end] of [['Controller handoff', 'retire'], ['Stop', 'stop'], ['execution replacement', 'replace']]) {
    test(`xv6 refuses a retained filesystem export after ${label}`, () => {
        const f = filesystemExport();
        f[end]();
        assert.throws(f.exportImage, /machine session has ended/);
        assert.equal(f.calls(), 0);
    });
}

test('xv6 still waits for the active shell prompt before exporting', () => {
    const f = filesystemExport();
    f.waitForPrompt();
    assert.throws(f.exportImage, /Wait for the xv6 shell prompt/);
    assert.equal(f.calls(), 0);
});

class ImageFileReader {
    async readAsDataURL (blob) {
        this.result = 'data:application/octet-stream;base64,' + Buffer.from(await blob.arrayBuffer()).toString('base64');
        this.onload();
    }
}

function terminalPublisher () {
    const source = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/debug-panel.jsx',
        import.meta.url), 'utf8');
    const method = source.match(/^    _mountGuestTerminal \([^\n]*\) \{[\s\S]*?^    \}/m)?.[0];
    assert.ok(method, 'the production terminal publisher exists');
    return new Function('saveDiskImage', 'sendConsoleLine', 'downloadBlob',
        `return ({${method}})._mountGuestTerminal;`)(saveDiskImage, sendConsoleLine,
        () => assert.fail('filesystem export used the unchunked Blob handoff'));
}

test('Controller saves the xv6 filesystem in bounded chunks and cancels a replaced export', async t => {
    const mount = terminalPublisher();
    const bytes = Uint8Array.from({length: 512000}, (_, index) => index & 0xff);
    const originalWindow = globalThis.window;
    const originalReader = globalThis.FileReader;
    t.after(() => {
        if (originalWindow === undefined) delete globalThis.window;
        else globalThis.window = originalWindow;
        if (originalReader === undefined) delete globalThis.FileReader;
        else globalThis.FileReader = originalReader;
    });
    globalThis.FileReader = ImageFileReader;
    let session;
    let active = true;
    let cancelOnStage = false;
    let captures = 0;
    const calls = [];
    globalThis.window = {
        bwMirrorMachineTerminal: value => {
            session = value;
            return () => {};
        },
        __TAURI__: {core: {invoke: async (method, args) => {
            calls.push([method, args]);
            if (method === 'stage_fat_image_chunk' && cancelOnStage) active = false;
        }}}
    };
    const runner = {terminal: {kind: 'xv6'}, captureXv6Filesystem: () => { captures++; return bytes; }};
    const panel = {state: {kind: 'i80386'}, tx: key => key};
    mount.call(panel, runner, {phase: 'running'});

    await session.exportImage(() => active);
    const finish = calls.pop();
    assert.equal(finish[0], 'finish_fat_image_export');
    assert.deepEqual(finish[1], {id: calls[0][1].id, filename: 'xv6-filesystem.img', size: bytes.length});
    assert.deepEqual(calls.map(([method, args]) => [method, args.offset]), [
        ['stage_fat_image_chunk', 0],
        ['stage_fat_image_chunk', 192 * 1024],
        ['stage_fat_image_chunk', 384 * 1024]
    ]);
    assert.deepEqual(Buffer.concat(calls.map(([, {data}]) => Buffer.from(data, 'base64'))), Buffer.from(bytes));

    calls.length = 0;
    cancelOnStage = true;
    await session.exportImage(() => active);
    assert.deepEqual(calls.map(([method]) => method), ['stage_fat_image_chunk', 'discard_fat_image_export']);
    assert.equal(captures, 2);

    active = true;
    panel._guestTerminal.close();
    await session.exportImage(() => active);
    assert.equal(captures, 2, 'a retired terminal cannot capture another filesystem');
});

test('the published xv6 guest can reopen a filesystem saved by Controller', {
    skip: process.env.BW_TEST_XV6_ROUND_TRIP !== '1' && 'set BW_TEST_XV6_ROUND_TRIP=1 to fetch and boot the reviewed images',
    timeout: 220_000
}, async t => {
    const {createDebugRunner} = await import('../overlay/scratch-gui/src/lib/bw-debug/debug-runner.js');
    const app = new URL('../overlay/scratch-gui/', import.meta.url);
    const network = globalThis.fetch;
    t.mock.method(globalThis, 'fetch', (input, options) => {
        const url = new URL(input);
        return url.href.startsWith(app.href) ? Promise.resolve(new Response(readFileSync(url))) : network(input, options);
    });
    let frame;
    let activeRunner;
    const previousGlobals = new Map();
    for (const [name, value] of Object.entries({
        window: new EventTarget(),
        document: {baseURI: app.href},
        FileReader: ImageFileReader,
        requestAnimationFrame: callback => { frame = callback; return 1; },
        cancelAnimationFrame: () => { frame = null; }
    })) {
        previousGlobals.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
        Object.defineProperty(globalThis, name, {value, configurable: true});
    }
    t.after(() => {
        try { activeRunner?.destroy(); }
        finally {
            for (const [name, descriptor] of previousGlobals) {
                if (descriptor) Object.defineProperty(globalThis, name, descriptor);
                else delete globalThis[name];
            }
        }
    });

    async function boot (file) {
        const signal = AbortSignal.timeout(25000);
        const {config, fetcher} = await openLibraryXv6(item, file, signal);
        const {activated, detail} = await runMachineConfig(config, {fetcher, signal, dispatch () {}});
        const runner = createDebugRunner({targetKind: detail.kind, bootMedia: {
            ...activated.bootMedia, machinePreset: detail.machinePreset, i80386Media: detail.i80386Media
        }});
        activeRunner = runner;
        await runner.start();
        assert.equal(runner.state().phase, 'running', runner.state().message);
        return {runner, original: detail.i80386Media.filesystem};
    }

    async function waitForPrompt (runner, received = () => true) {
        const deadline = performance.now() + 70_000;
        while (performance.now() < deadline) {
            for (let step = 0; step < 30 && frame; step++) frame();
            const lines = runner.state().serialOutput || [];
            if (lines.at(-1) === '$ ' && lines.some(line => line.includes('init: starting sh')) &&
                received(lines)) return;
            await new Promise(resolve => setImmediate(resolve));
        }
        assert.fail(`xv6 prompt or output missing: ${(runner.state().serialOutput || []).slice(-8).join('\n')}`);
    }

    const {runner, original} = await boot();
    await waitForPrompt(runner);

    let terminal;
    window.bwMirrorMachineTerminal = session => { terminal = session; return () => {}; };
    const chunks = [];
    let savedName;
    window.__TAURI__ = {core: {invoke: async (method, args) => {
        if (method === 'stage_fat_image_chunk') chunks.push(Buffer.from(args.data, 'base64'));
        else {
            assert.equal(method, 'finish_fat_image_export');
            assert.equal(args.size, original.length);
            savedName = args.filename;
        }
    }}};
    terminalPublisher().call({state: {kind: 'i80386'}, tx: key => key}, runner, runner.state());
    const marker = 'saved-through-controller';
    const wrote = `echo ${marker} > export-proof`;
    assert.equal(terminal.send(wrote), true);
    await waitForPrompt(runner, lines => lines.some(line => line.endsWith(wrote)));
    assert.equal(terminal.send('cat export-proof'), true);
    const containsMarker = lines => lines.some(line => line === marker || line === `$ ${marker}`);
    await waitForPrompt(runner, containsMarker);
    await terminal.exportImage(() => true);
    assert.equal(savedName, 'xv6-filesystem.img');
    assert.equal(chunks.length, 3);
    const exported = Buffer.concat(chunks);
    assert.equal(exported.length, original.length);
    assert.notDeepEqual(exported, Buffer.from(original), 'the guest write changed the saved disk');
    runner.destroy();
    activeRunner = null;

    const reopened = await boot(new File([exported], savedName));
    await waitForPrompt(reopened.runner);
    assert.equal(sendConsoleLine(reopened.runner, 'cat export-proof'), true);
    await waitForPrompt(reopened.runner, containsMarker);
});
