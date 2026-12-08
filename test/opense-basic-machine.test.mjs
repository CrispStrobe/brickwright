// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {sha256Hex} from '../overlay/scratch-gui/src/lib/bw-machines/activate.js';
import {libraryMedia} from '../overlay/scratch-gui/src/lib/bw-machines/library-media.js';
import {newMachineConfig} from '../overlay/scratch-gui/src/lib/bw-machines/machine-config.js';
import {readOpenSeMedia} from '../overlay/scratch-gui/src/lib/bw-machines/opense-basic.js';
import {runMachineConfig} from '../overlay/scratch-gui/src/lib/bw-machines/run-machine.js';
import {createDebugRunner} from '../overlay/scratch-gui/src/lib/bw-debug/debug-runner.js';
import {Z80Machine} from 'bw-board/z80-machine.js';
import {saveSNA} from 'bw-board/zx-sna.js';
import {saveZ80} from 'bw-board/zx-z80file.js';
import {zxScreenText} from 'bw-board/zx-ula.js';


const item = libraryMedia.find(entry => entry.id === 'opense-basic');
const rom = new Uint8Array(0x4000);
const asFile = (bytes, name) => new File([bytes], name);
const tzxHeader = [0x5a, 0x58, 0x54, 0x61, 0x70, 0x65, 0x21, 0x1a, 1, 20];
const tzxData = [0x10, 0xe8, 3, 3, 0, 0xff, 0x42, 0xbd];

test('the OpenSE BASIC catalog pins the hosted ROM and offers optional tape and snapshot files', async () => {
    assert.equal(item.machine, 'zx48');
    assert.equal(item.localRom.sha256, '7038f98c22105a03d8416f213fab0b53a248405bbb7e351366f0a7158cae4815');
    assert.equal(item.guestFiles[0].required, true);
    assert.deepEqual(item.guestFiles.slice(1).map(({accept, required = false}) => ({accept, required})), [
        {accept: '.tap,.tzx', required: false},
        {accept: '.sna,.z80', required: false}
    ]);
    assert.equal(item.guestFiles[0].optionalWithDownloads, true);
    assert.match(item.localRom.url, /^https:\/\/raw\.githubusercontent\.com\/CrispStrobe\/brickwright-media-lab\/[a-f0-9]{40}\/opense-basic\/opense\.rom$/);
    await assert.rejects(readOpenSeMedia(item, [asFile(rom, 'wrong.rom')]), /checksum differs/);
});

test('the Machines launch delivers the local Spectrum ROM, optional tape and Controller video', async () => {
    const candidate = {...item, localRom: {sha256: await sha256Hex(rom)}};
    const tape = Uint8Array.of(3, 0, 0xff, 0, 0xff);
    const romFile = asFile(rom, 'opense.rom');
    const tapeFile = asFile(tape, 'lesson.tap');

    for (const files of [[romFile], [romFile, tapeFile]]) {
        const {config, fetcher} = await readOpenSeMedia(candidate, files);
        const launches = [];
        const {mode} = await runMachineConfig(config, {fetcher, dispatch: detail => launches.push(detail)});
        assert.equal(mode, 'functional');
        assert.equal(launches.length, 1);
        const [launch] = launches;
        assert.equal(launch.kind, 'z80');
        assert.equal(launch.spectrum.kind, 'zx48');
        assert.deepEqual(launch.spectrum.entries.rom, rom);
        assert.deepEqual(launch.spectrum.entries.tape, files.length === 2 ? tape : undefined);
        assert.deepEqual(launch.widgets.find(widget => widget.source === 'video').config, {width: 288, height: 224});
    }

    await assert.rejects(readOpenSeMedia(candidate, [romFile, asFile([], 'empty.tap')]), /non-empty/);
    const controller = new AbortController();
    controller.abort();
    await assert.rejects(readOpenSeMedia(candidate, [romFile], controller.signal), {name: 'AbortError'});
});

test('Run without a ROM downloads the verified image, while a local override never fetches', async t => {
    const candidate = {...item, localRom: {...item.localRom, sha256: await sha256Hex(rom)}};
    const tape = Uint8Array.of(3, 0, 0xff, 0, 0xff);
    const signal = new AbortController().signal;
    const fetch = t.mock.method(globalThis, 'fetch', async () => new Response(rom));

    const {config, fetcher} = await readOpenSeMedia(candidate, [undefined, asFile(tape, 'lesson.tap')], signal);
    const launches = [];
    await runMachineConfig(config, {fetcher, signal, dispatch: detail => launches.push(detail)});
    assert.equal(fetch.mock.callCount(), 1);
    assert.deepEqual(fetch.mock.calls[0].arguments, [item.localRom.url, {signal}]);
    assert.deepEqual(launches[0].spectrum.entries, {rom, tape});

    await readOpenSeMedia(candidate, [asFile(rom, 'local.rom')], signal);
    assert.equal(fetch.mock.callCount(), 1);
    await assert.rejects(readOpenSeMedia(item, [asFile(rom, 'wrong.rom')]), /checksum differs/);
    assert.equal(fetch.mock.callCount(), 1);
    await assert.rejects(readOpenSeMedia(item), /sha256 mismatch/);

    const cancelled = new AbortController();
    cancelled.abort();
    await assert.rejects(readOpenSeMedia(candidate, [], cancelled.signal), {name: 'AbortError'});
    assert.equal(fetch.mock.callCount(), 2);
});

test('Restricted builds require the local ROM and never fetch it', async t => {
    t.mock.method(globalThis, 'fetch', () => assert.fail('Unexpected remote ROM fetch'));
    const previous = process.env.BW_REMOTE_MACHINE_IMAGES_POLICY;
    process.env.BW_REMOTE_MACHINE_IMAGES_POLICY = 'deny';
    t.after(() => {
        if (previous === undefined) delete process.env.BW_REMOTE_MACHINE_IMAGES_POLICY;
        else process.env.BW_REMOTE_MACHINE_IMAGES_POLICY = previous;
    });

    await assert.rejects(readOpenSeMedia(item), /Choose the 16 KiB/);
    const candidate = {...item, localRom: {...item.localRom, sha256: await sha256Hex(rom)}};
    const prepared = await readOpenSeMedia(candidate, [asFile(rom, 'local.rom')]);
    assert.equal(prepared.config.machine, 'zx48');
});

test('the OpenSE launch preserves TZX and snapshot bytes independently and together', async () => {
    const candidate = {...item, localRom: {sha256: await sha256Hex(rom)}};
    const romFile = asFile(rom, 'opense.rom');
    const tape = Uint8Array.of(...tzxHeader, ...tzxData);
    const source = new Z80Machine({ula: true});
    source.cpu.pc = 0x8000;
    source.cpu.sp = 0xff00;
    const tapeFile = asFile(tape, 'lesson.tzx');
    for (const [extension, snapshot] of [['sna', saveSNA(source)], ['z80', saveZ80(source)]]) {
        const snapshotFile = asFile(snapshot, `lesson.${extension}`);
        for (const mountedTape of [undefined, tapeFile]) {
            const {config, fetcher} = await readOpenSeMedia(candidate, [romFile, mountedTape, snapshotFile]);
            const launched = await runMachineConfig(config, {fetcher, dispatch () {}});
            assert.equal(launched.activated.bootMedia.slot, 'rom');
            assert.deepEqual(launched.detail.spectrum.entries, {
                rom, ...(mountedTape && {tape}), snapshot
            });
        }
    }

    await assert.rejects(readOpenSeMedia(candidate, [romFile, undefined, asFile([], 'empty.sna')]),
        /non-empty Spectrum snapshot/);
    const invalid = await readOpenSeMedia(candidate, [
        romFile, tapeFile, asFile(Uint8Array.of(1, 2, 3), 'bad.z80')
    ]);
    await assert.rejects(runMachineConfig(invalid.config, {
        fetcher: invalid.fetcher, dispatch: () => assert.fail('invalid snapshot launched')
    }), /Spectrum snapshot:.*shorter than the v1 header/i);
    const abort = new AbortController();
    const snapshot = saveZ80(source);
    const cancelledSnapshot = {
        size: snapshot.length,
        async arrayBuffer () {
            abort.abort();
            return snapshot.buffer;
        }
    };
    await assert.rejects(readOpenSeMedia(candidate, [romFile, tapeFile, cancelledSnapshot], abort.signal),
        {name: 'AbortError'});
});

for (const [format, save] of [['sna', saveSNA], ['z80', saveZ80]]) {
    test(`the shipping Spectrum runner resumes a .${format} snapshot and publishes its video`, async () => {
        const candidate = {...item, localRom: {sha256: await sha256Hex(rom)}};
        const source = new Z80Machine({ula: true});
        source.cpu.pc = 0x8000;
        source.cpu.sp = 0xff00;
        // Set the ULA border to red and halt.
        source.mem.set([0xf3, 0x3e, 0x02, 0xd3, 0xfe, 0x76], 0x8000);
        const {config, fetcher} = await readOpenSeMedia(candidate, [
            asFile(rom, 'local.rom'), undefined, asFile(save(source), `saved.${format}`)
        ]);
        const {activated, detail} = await runMachineConfig(config, {fetcher, dispatch () {}});
        const oldWindow = globalThis.window;
        globalThis.window = new EventTarget();
        const runner = createDebugRunner({targetKind: detail.kind, bootMedia: activated.bootMedia});
        try {
            await runner.start({paused: true});
            const target = window.__benchTarget;
            assert.ok(target, 'the Spectrum runner attached');
            target.run();
            target.runFor(200_000_000);
            const frame = runner.video();
            assert.deepEqual([frame.width, frame.height], [288, 224]);
            assert.deepEqual([...frame.rgba.subarray(0, 4)], [205, 0, 0, 255]);
        } finally {
            runner.destroy();
            if (oldWindow === undefined) delete globalThis.window;
            else globalThis.window = oldWindow;
        }
    });
}

test('OpenSE BASIC rejects a malformed TAP before the Machines launch can mount it', async () => {
    const candidate = {...item, localRom: {sha256: await sha256Hex(rom)}};
    const romFile = asFile(rom, 'opense.rom');
    const validBlock = [3, 0, 0xff, 0x42, 0xbd];
    for (const [bytes, reason] of [
        [[3, 0, 0xff, 0x42], /block 1.*truncated/],
        [[...validBlock, 3], /block 2.*truncated/],
        [[...validBlock, 1, 0, 0xff], /block 2.*length/],
        [[...validBlock, 3, 0, 0xff, 0x42, 0], /block 2.*checksum/]
    ]) {
        const {config, fetcher} = await readOpenSeMedia(candidate, [
            romFile, asFile(Uint8Array.from(bytes), 'broken.tap')
        ]);
        await assert.rejects(runMachineConfig(config, {
            fetcher, dispatch: () => assert.fail('invalid tape launched')
        }), reason);
    }

    const tape = Uint8Array.from([...validBlock, ...validBlock]);
    const {config, fetcher} = await readOpenSeMedia(candidate, [romFile, asFile(tape, 'lesson.tap')]);
    assert.deepEqual(fetcher(config.slots.tape).bytes, tape);
});

test('OpenSE BASIC rejects broken or unsupported TZX data before mounting a tape', async () => {
    const candidate = {...item, localRom: {sha256: await sha256Hex(rom)}};
    const romFile = asFile(rom, 'opense.rom');
    for (const [file, bytes, reason] of [
        ['header-only.tzx', tzxHeader, /no standard-speed data/i],
        ['turbo.tzx', [...tzxHeader, ...tzxData, 0x11], /unsupported TZX block/i],
        ['truncated.tzx', [...tzxHeader, ...tzxData.slice(0, -1)], /truncated TZX block/i],
        ['bad-checksum.TZX', [...tzxHeader, ...tzxData.slice(0, -1), 0], /invalid TZX data block checksum/i],
        ['wrong-format.tzx', [3, 0, 0xff, 0x42, 0xbd], /not a TZX file/i]
    ]) {
        const {config, fetcher} = await readOpenSeMedia(candidate, [
            romFile, asFile(Uint8Array.from(bytes), file)
        ]);
        await assert.rejects(runMachineConfig(config, {
            fetcher, dispatch: () => assert.fail('invalid tape launched')
        }), reason);
    }

    const tape = Uint8Array.of(...tzxHeader, ...tzxData);
    const {config, fetcher} = await readOpenSeMedia(candidate, [romFile, asFile(tape, 'lesson.bin')]);
    const {detail} = await runMachineConfig(config, {fetcher, dispatch () {}});
    const machine = new Z80Machine({ula: true});
    machine.insertTape(detail.spectrum.entries.tape);
    assert.deepEqual(machine.tape.blocks, [{flag: 0xff, data: Uint8Array.of(0x42)}]);
});

test('a .Z80 file of SNA length restores and reads its mounted TZX in the real runner', async () => {
    const candidate = {...item, localRom: {sha256: await sha256Hex(rom)}};
    const source = new Z80Machine({ula: true});
    source.cpu.pc = 0x8000;
    source.cpu.sp = 0xc234;
    const ram = source.mem.subarray(0x4000);
    for (let i = 0; i < ram.length; i++) ram[i] = 1 + (i & 1);
    ram.fill(0x33, 0, 11);
    source.mem.set([
        0xf3,                    // DI
        0x3e, 0xff, 0x37,        // LD A,$FF and SCF for LD-BYTES
        0xdd, 0x21, 0x00, 0x90,  // LD IX,$9000
        0x11, 0x01, 0x00,        // LD DE,1
        0xcd, 0x56, 0x05,        // CALL $0556
        0x3a, 0x00, 0x90,        // LD A,($9000)
        0xd3, 0xfe, 0x76         // OUT ($FE),A and HALT
    ], 0x8000);
    const snapshot = saveZ80(source);
    assert.equal(snapshot.length, 49179);
    const {config, fetcher} = await readOpenSeMedia(candidate, [
        asFile(rom, 'local.rom'), asFile(Uint8Array.of(...tzxHeader, ...tzxData), 'lesson.TZX'),
        asFile(snapshot, 'saved.Z80')
    ]);
    const {activated, detail} = await runMachineConfig(config, {fetcher, dispatch () {}});
    const oldWindow = globalThis.window;
    globalThis.window = new EventTarget();
    const runner = createDebugRunner({targetKind: detail.kind, bootMedia: activated.bootMedia});
    try {
        await runner.start({paused: true});
        const target = window.__benchTarget;
        assert.ok(target, 'the Spectrum runner attached');
        assert.equal(target.regs().pc, 0x8000);
        assert.equal(target.regs().sp, 0xc234);
        assert.deepEqual(target.readMem('mem', 0x4000, 49152), ram);
        target.run();
        target.runFor(200_000_000);
        assert.deepEqual(target.readMem('mem', 0x9000, 1), Uint8Array.of(0x42));
        assert.deepEqual([...runner.video().rgba.subarray(0, 4)], [205, 0, 0, 255]);
    } finally {
        runner.destroy();
        if (oldWindow === undefined) delete globalThis.window;
        else globalThis.window = oldWindow;
    }
});

test('a named 128K SNA starts the selected bank and produces Controller video', async () => {
    // A 128K SNA with bank 5 at both $4000 and $C000 contains six extra
    // banks. Encode just the fixture bytes so it can also test older readers.
    const registers = 27;
    const bankSize = 0x4000;
    const extension = registers + 3 * bankSize;
    const snapshot = new Uint8Array(extension + 4 + 6 * bankSize);
    snapshot[registers] = snapshot[registers + 2 * bankSize] = 2;
    snapshot.set([0, 0x81, 5, 0], extension);
    snapshot.set([0xf3, 0x3a, 0, 0xc0, 0x32, 0, 0x60, 0xd3, 0xfe, 0x76], registers + bankSize + 0x100);
    const config = newMachineConfig({
        title: '128K snapshot',
        machine: 'zx128',
        executionMode: 'functional',
        bootOrder: ['rom0'],
        slots: {
            rom0: {url: 'local-media:rom0.bin'},
            rom1: {url: 'local-media:rom1.bin'},
            snapshot: {url: 'local-media:saved.SNA?source=test'}
        }
    });
    const fetcher = ({url}) => ({bytes: url === config.slots.snapshot.url ? snapshot : rom});
    const {activated, detail} = await runMachineConfig(config, {fetcher, dispatch () {}});
    assert.equal(detail.spectrum.snapshotFormat, 'sna');

    const oldWindow = globalThis.window;
    globalThis.window = new EventTarget();
    const runner = createDebugRunner({targetKind: detail.kind, bootMedia: activated.bootMedia});
    try {
        await runner.start({paused: true});
        assert.equal(runner.state().phase, 'paused', runner.state().message);
        const target = window.__benchTarget;
        assert.equal(target.regs().pc, 0x8100);
        target.run();
        target.runFor(200_000_000);
        assert.deepEqual(target.readMem('mem', 0x6000, 1), Uint8Array.of(2));
        const frame = runner.video();
        assert.equal(frame.signal, true);
        assert.deepEqual([...frame.rgba.subarray(0, 4)], [205, 0, 0, 255]);
    } finally {
        runner.destroy();
        if (oldWindow === undefined) delete globalThis.window;
        else globalThis.window = oldWindow;
    }
});

const openSeRomPath = process.env.BW_TEST_OPENSE_ROM;
test('OpenSE BASIC executes a standard-speed TZX selected through Machines', {
    skip: !openSeRomPath && 'set BW_TEST_OPENSE_ROM to the Media Lab OpenSE BASIC ROM'
}, async () => {
    const firmware = await readFile(openSeRomPath);
    // 10 PRINT "TAPE READY", encoded as a BASIC line and two standard-speed blocks.
    const line = [0xf5, 0x22, ...Buffer.from('TAPE READY'), 0x22, 0x0d];
    const program = [0, 10, line.length, 0, ...line];
    const header = [0, ...Buffer.from('BW LESSON '), program.length, 0, 10, 0, program.length, 0];
    const block = (flag, data) => {
        const payload = [flag, ...data];
        return [0x10, 0xe8, 3, payload.length + 1, 0, ...payload,
            payload.reduce((xor, byte) => xor ^ byte, 0)];
    };
    const tape = Uint8Array.of(...tzxHeader, ...block(0, header), ...block(0xff, program));
    const {config, fetcher} = await readOpenSeMedia(item, [
        asFile(firmware, 'opense.rom'), asFile(tape, 'lesson.tzx')
    ]);
    const {activated, detail} = await runMachineConfig(config, {fetcher, dispatch () {}});
    const oldWindow = globalThis.window;
    globalThis.window = new EventTarget();
    const runner = createDebugRunner({targetKind: detail.kind, bootMedia: activated.bootMedia});
    try {
        await runner.start({paused: true});
        assert.equal(runner.state().phase, 'paused');
        const target = window.__benchTarget;
        const screen = () => {
            const memory = new Uint8Array(0x10000);
            memory.set(firmware);
            memory.set(target.readMem('mem', 0x4000, 0x1b00), 0x4000);
            return zxScreenText(memory).join('\n');
        };

        target.run();
        target.runFor(4_200_000_000);
        assert.match(screen(), /Nine Tiles Networks Ltd/);
        for (const keys of [['l'], ['o'], ['a'], ['d'], ['space'], ['sym', 'p'], ['sym', 'p'], ['enter']]) {
            assert.equal(runner.setSpectrumKeys(keys), true);
            target.runFor(90_000_000);
            runner.setSpectrumKeys([]);
            target.runFor(90_000_000);
        }
        target.runFor(500_000_000);
        assert.match(screen(), /^TAPE READY$/m);
        const frame = runner.video();
        assert.equal(frame.signal, true);
        assert.deepEqual([frame.width, frame.height], [288, 224]);
    } finally {
        runner.destroy();
        if (oldWindow === undefined) delete globalThis.window;
        else globalThis.window = oldWindow;
    }
});

test('the shipping Spectrum runner resumes a snapshot and publishes its video', async () => {
    const candidate = {...item, localRom: {sha256: await sha256Hex(rom)}};
    const source = new Z80Machine({ula: true});
    source.cpu.pc = 0x8000;
    source.cpu.sp = 0xff00;
    // Set the ULA border to red and halt.
    source.mem.set([0xf3, 0x3e, 0x02, 0xd3, 0xfe, 0x76], 0x8000);
    const {config, fetcher} = await readOpenSeMedia(candidate, [
        asFile(rom, 'local.rom'), undefined, asFile(saveSNA(source), 'saved.sna')
    ]);
    const {activated, detail} = await runMachineConfig(config, {fetcher, dispatch () {}});
    const oldWindow = globalThis.window;
    globalThis.window = new EventTarget();
    const runner = createDebugRunner({targetKind: detail.kind, bootMedia: activated.bootMedia});
    try {
        await runner.start({paused: true});
        const target = window.__benchTarget;
        assert.ok(target, 'the Spectrum runner attached');
        target.run();
        target.runFor(200_000_000);
        const frame = runner.video();
        assert.deepEqual([frame.width, frame.height], [288, 224]);
        assert.deepEqual([...frame.rgba.subarray(0, 4)], [205, 0, 0, 255]);
    } finally {
        runner.destroy();
        if (oldWindow === undefined) delete globalThis.window;
        else globalThis.window = oldWindow;
    }
});

test('selecting a .Z80 file of SNA length reaches the correct decoder in the real runner', async () => {
    const candidate = {...item, localRom: {sha256: await sha256Hex(rom)}};
    const source = new Z80Machine({ula: true});
    source.cpu.pc = 0x8000;
    source.cpu.sp = 0xc234;
    const ram = source.mem.subarray(0x4000);
    for (let i = 0; i < ram.length; i++) ram[i] = 1 + (i & 1);
    ram.fill(0x33, 0, 11);
    source.mem.set([0xf3, 0x3e, 0x02, 0xd3, 0xfe, 0x76], 0x8000);
    const snapshot = saveZ80(source);
    assert.equal(snapshot.length, 49179);
    const {config, fetcher} = await readOpenSeMedia(candidate, [
        asFile(rom, 'local.rom'), undefined, asFile(snapshot, 'saved.Z80')
    ]);
    const {activated, detail} = await runMachineConfig(config, {fetcher, dispatch () {}});
    const oldWindow = globalThis.window;
    globalThis.window = new EventTarget();
    const runner = createDebugRunner({targetKind: detail.kind, bootMedia: activated.bootMedia});
    try {
        await runner.start({paused: true});
        const target = window.__benchTarget;
        assert.ok(target, 'the Spectrum runner attached');
        assert.equal(target.regs().pc, 0x8000);
        assert.equal(target.regs().sp, 0xc234);
        assert.deepEqual(target.readMem('mem', 0x4000, 49152), ram);
        target.run();
        target.runFor(200_000_000);
        assert.deepEqual([...runner.video().rgba.subarray(0, 4)], [205, 0, 0, 255]);
    } finally {
        runner.destroy();
        if (oldWindow === undefined) delete globalThis.window;
        else globalThis.window = oldWindow;
    }
});

test('Spectrum intake: OpenSE BASIC rejects an absent ROM pin before requesting any URL', async t => {
    const fetch = t.mock.method(globalThis, 'fetch', async () => new Response(rom));
    const unpinned = {...item, localRom: {url: item.localRom.url}};
    await assert.rejects(readOpenSeMedia(unpinned), /requires a checksum-pinned ROM/);
    assert.equal(fetch.mock.callCount(), 0);
});

test('Spectrum intake: a verified local OpenSE ROM recognizes uppercase SHA-256 pins', async () => {
    const sha256 = await sha256Hex(rom);
    const candidate = {...item, localRom: {sha256: sha256.toUpperCase()}};
    const {config, fetcher} = await readOpenSeMedia(candidate, [asFile(rom, 'local.rom')]);
    assert.equal(config.slots.rom.sha256, sha256);
    assert.deepEqual(fetcher(config.slots.rom).bytes, rom);
});

test('Spectrum intake: invalid OpenSE companions fail before downloading a ROM', async t => {
    const candidate = {...item, localRom: {...item.localRom, sha256: await sha256Hex(rom)}};
    const fetch = t.mock.method(globalThis, 'fetch', async () => new Response(rom));
    await assert.rejects(readOpenSeMedia(candidate, [undefined, asFile([], 'empty.tap')]), /non-empty Spectrum tape/);
    assert.equal(fetch.mock.callCount(), 0);
});

test('Spectrum intake: OpenSE checksum completion cannot overwrite a cancellation with a mismatch', async t => {
    const controller = new AbortController();
    const reason = new Error('user selected a different ROM');
    t.mock.method(globalThis.crypto.subtle, 'digest', async () => {
        controller.abort(reason);
        return new ArrayBuffer(32);
    });
    await assert.rejects(readOpenSeMedia(item, [asFile(rom, 'valid-size.rom')], controller.signal),
        error => error === reason);
});
