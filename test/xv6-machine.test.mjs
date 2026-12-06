// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {libraryLicenseUrl, libraryMedia, openLibraryMedia, openLibraryXv6} from '../overlay/scratch-gui/src/lib/bw-machines/library-media.js';
import {runMachineConfig} from '../overlay/scratch-gui/src/lib/bw-machines/run-machine.js';
import {saveDiskImage} from '../overlay/scratch-gui/src/lib/bw-machines/disk-image-download.js';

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
    const bootDisk = Uint8Array.of(1);
    const filesystem = Uint8Array.of(2);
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
        bytes: Uint8Array.of(1), sha256: ref.url.endsWith('/xv6.img') ? hdd.sha256 : '0'.repeat(64)
    })}), /filesystem: sha256 mismatch/);
});

test('xv6 reopens an owned raw filesystem while keeping the reviewed boot reference', async context => {
    mockManifest(context, {...published, slots: {...published.slots,
        filesystem: {...published.slots.filesystem, bytes: 1024}}});
    const bytes = new Uint8Array(1024).fill(42);
    const {config, fetcher} = await openLibraryXv6(item, {
        size: bytes.length, arrayBuffer: async () => bytes.slice().buffer
    });
    const stock = await openLibraryMedia(item);
    assert.deepEqual(config.slots.hdd, stock.slots.hdd);
    assert.equal(config.slots.filesystem.sha256, undefined);
    const result = await runMachineConfig(config, {
        fetcher: (ref, opts) => ref.url.startsWith('local-media:') ? fetcher(ref, opts) :
            {bytes: Uint8Array.of(1), sha256: ref.sha256},
        dispatch: detail => assert.deepEqual(detail.i80386Media.filesystem, bytes)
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

test('Controller saves the xv6 filesystem in bounded chunks and cancels a replaced export', async t => {
    const source = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/debug-panel.jsx',
        import.meta.url), 'utf8');
    const method = source.match(/^    _mountGuestTerminal \([^\n]*\) \{[\s\S]*?^    \}/m)?.[0];
    assert.ok(method, 'the production terminal publisher exists');
    const mount = new Function('saveDiskImage', 'downloadBlob',
        `return ({${method}})._mountGuestTerminal;`)(saveDiskImage,
        () => assert.fail('filesystem export used the unchunked Blob handoff'));
    const bytes = Uint8Array.from({length: 512000}, (_, index) => index & 0xff);
    const originalWindow = globalThis.window;
    const originalReader = globalThis.FileReader;
    t.after(() => {
        if (originalWindow === undefined) delete globalThis.window;
        else globalThis.window = originalWindow;
        if (originalReader === undefined) delete globalThis.FileReader;
        else globalThis.FileReader = originalReader;
    });
    globalThis.FileReader = class {
        async readAsDataURL (blob) {
            this.result = 'data:application/octet-stream;base64,' + Buffer.from(await blob.arrayBuffer()).toString('base64');
            this.onload();
        }
    };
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
