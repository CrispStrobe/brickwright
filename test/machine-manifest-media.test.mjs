import test from 'node:test';
import assert from 'node:assert/strict';
import {fromMediaManifest, fromManifestRepo} from '../overlay/scratch-gui/src/lib/bw-machines/importers.js';
import {runMachineConfig} from '../overlay/scratch-gui/src/lib/bw-machines/run-machine.js';
import {Z80Machine} from 'bw-board/z80-machine.js';
import {saveZ80} from 'bw-board/zx-z80file.js';

const geometry = {cylinders: 1, heads: 4, sectors: 17};
const manifest = slots => ({
    title: 'Authored AT disk', machine: 'i80386',
    bios: {kind: 'bochs-lgpl'}, slots
});

test('object HDD references resolve beside their repo manifest through activation', async () => {
    const source = manifest({hdd: {url: 'disk.img', geometry}});
    const {configs, errors} = fromManifestRepo([
        {path: 'projects/authored/brickwright-media.json', manifest: source}
    ], {baseUrl: 'https://example.test/media'});
    assert.deepEqual(errors, []);
    const bytes = new Uint8Array(4 * 17 * 512);
    const events = [];
    await runMachineConfig(configs[0], {
        fetcher: async ref => {
            assert.equal(ref.url, 'https://example.test/media/projects/authored/disk.img');
            assert.deepEqual(ref.geometry, geometry);
            return {bytes};
        },
        dispatch: detail => events.push(detail)
    });
    assert.equal(events.length, 1);
    assert.equal(events[0].slotId, 'hdd');
    assert.strictEqual(events[0].bytes, bytes);
    assert.deepEqual(events[0].geometry, geometry);
    assert.equal(source.slots.hdd.url, 'disk.img');
});

test('object href aliases resolve and retain hashes and geometry', () => {
    const sha256 = 'ab'.repeat(32);
    const cfg = fromMediaManifest(manifest({hdd: {href: 'disk.img', sha256, geometry}}),
        {baseUrl: 'https://example.test/project/'});
    assert.deepEqual(cfg.slots.hdd, {
        url: 'https://example.test/project/disk.img', sha256, geometry
    });
});

test('hosted media resolves root and network paths and preserves fully qualified references', () => {
    for (const [url, expected] of [
        ['https://other.test/disk.img', 'https://other.test/disk.img'],
        ['//other.test/disk.img', 'https://other.test/disk.img'],
        ['/media/disk.img', 'https://example.test/media/disk.img'],
        ['data:application/octet-stream;base64,AA==', 'data:application/octet-stream;base64,AA=='],
        ['blob:https://example.test/disk', 'blob:https://example.test/disk']
    ]) {
        for (const ref of [url, {url}, {href: url}]) {
            assert.equal(fromMediaManifest(manifest({hdd: ref}),
                {baseUrl: 'https://example.test/project'}).slots.hdd.url, expected);
        }
    }
});

test('without a base, relative object references remain relative', () => {
    const cfg = fromMediaManifest(manifest({hdd: {url: 'disk.img', geometry}}));
    assert.equal(cfg.slots.hdd.url, 'disk.img');
});

test('sibling floppy geometry does not mutate or require a writable source slot', () => {
    const slot = Object.freeze({url: 'boot.img', geometry: Object.freeze({cylinders: 40})});
    const source = manifest({floppy: slot});
    source.floppy = {geometry: {cylinders: 80, heads: 2, sectors: 18}};
    const cfg = fromMediaManifest(source, {baseUrl: 'https://example.test/project'});
    assert.equal(cfg.slots.floppy.url, 'https://example.test/project/boot.img');
    assert.deepEqual(cfg.slots.floppy.geometry, source.floppy.geometry);
    assert.deepEqual(source.slots.floppy.geometry, {cylinders: 40});
});


test('manifest boot order survives activation and selects the declared image', async () => {
    const cfg = fromMediaManifest({...manifest({floppy: 'boot.img', hdd: {url: 'disk.img', geometry}}),
        bootOrder: ['hdd', 'floppy']});
    const result = await runMachineConfig(cfg, {fetcher: () => ({bytes: new Uint8Array(34816)}), dispatch() {}});
    assert.equal(result.detail.slotId, 'hdd');
});

test('CP/M program promotion keeps the executable position in explicit boot order', () => {
    const cfg = fromMediaManifest({
        machine: 'z80', program: {kind: 'cpm', name: 'DEMO.COM'},
        slots: {com: 'demo.com', disk: 'disk.img'}, bootOrder: ['com', 'disk'],
        mount: {'NOTES.TXT': 'notes.txt'}
    });
    assert.deepEqual(cfg.bootOrder, ['cpmsys', 'disk']);
    assert.equal(cfg.provenance.cpmLaunch, 'DEMO.COM');
});

test('a bundled Media Lab CPU variant reaches the XT boot payload', async () => {
    const cfg = fromMediaManifest({machine: 'i8086', cpu: {variant: '8088'}, slots: {com: 'demo.com'}});
    const result = await runMachineConfig(cfg, {fetcher: () => ({bytes: Uint8Array.of(0xc3)}), dispatch() {}});
    assert.equal(result.detail.dosVariant, '8088');
});

test('manifest-level quirks and floppy quirks reach the same configuration', () => {
    const cfg = fromMediaManifest({machine: 'i8086', quirks: ['one', 'shared'],
        floppy: {quirks: ['shared', 'two']}, slots: {floppy: 'disk.img'}});
    assert.deepEqual(cfg.quirks, ['one', 'shared', 'two']);
});

test('manifest mounts resolve href aliases through the boot payload', async () => {
    const cfg = fromMediaManifest({machine: 'i8086', slots: {com: 'demo.com'}, program: {kind: 'dos'},
        mount: {'NOTES.TXT': {href: 'notes.txt'}}}, {baseUrl: 'https://example.test/work'});
    const references = [];
    const result = await runMachineConfig(cfg, {
        fetcher: ref => { references.push(ref.url); return {bytes: Uint8Array.of(65)}; },
        dispatch() {}
    });
    assert.ok(references.includes('https://example.test/work/notes.txt'));
    assert.equal(result.detail.dosFiles.get('NOTES.TXT')[0], 65);
});

test('DOS guests on 8088, 80186, 80286 and 80386 can read a mounted manifest companion file', async () => {
    const {assembleRaw} = await import('bw-board/i8086-asm.js');
    const {createDebugRunner} = await import('../overlay/scratch-gui/src/lib/bw-debug/debug-runner.js');
    const com = assembleRaw(`
        mov dx, offset filename
        mov ax, 3d00h
        int 21h
        jc failed
        mov bx, ax
        mov dx, offset buffer
        mov cx, 1
        mov ah, 3fh
        int 21h
        jc failed
        cmp ax, 1
        jne failed
        mov dl, [buffer]
        mov ah, 2
        int 21h
        mov ax, 4c00h
        int 21h
    failed:
        mov ax, 4c01h
        int 21h
    filename db 'NOTES.TXT', 0
    buffer db 0
    `, 0x100);
    const notes = Uint8Array.of(90);
    for (const machine of ['i8088', 'i80186', 'i80286', 'i80386']) {
        const cfg = fromMediaManifest({
            machine, slots: {com: 'demo.com'}, mount: {'NOTES.TXT': 'notes.txt'},
            ...(machine === 'i80386' && {machineConfig: 'dos-service'})
        });
        const {activated, detail} = await runMachineConfig(cfg, {
            fetcher: ref => ({bytes: ref.url === 'demo.com' ? com : notes}), dispatch() {}
        });
        assert.equal(detail.dosVariant, machine.slice(1));
        const previousWindow = globalThis.window;
        globalThis.window = new EventTarget();
        const runner = createDebugRunner(activated.debugRunnerOptions);
        try {
            await runner.start({paused: true});
            assert.equal(runner.state().phase, 'paused', runner.state().message);
            window.__benchTarget.run();
            window.__benchTarget.runFor(200_000);
            const state = runner.state();
            assert.match(state.message, /program exited with code 0/, machine);
            assert.deepEqual(state.serialOutput, ['Z'], machine);
        } finally {
            runner.destroy();
            if (previousWindow === undefined) delete globalThis.window;
            else globalThis.window = previousWindow;
        }
    }
});

test('relative media paths are resolved and encoded against the manifest directory', () => {
    const cfg = fromMediaManifest(manifest({hdd: '../disk images/boot.img'}),
        {baseUrl: 'https://example.test/lab/project/'});
    assert.equal(cfg.slots.hdd.url, 'https://example.test/lab/disk%20images/boot.img');
});

test('empty or non-string manifest slots are not converted into phantom URLs', () => {
    for (const slot of [null, 123, false, '   ']) {
        const cfg = fromMediaManifest(manifest({hdd: slot}));
        assert.equal(cfg.slots.hdd.url, null);
    }
});

test('repo import validates configurations and reports invalid manifest paths', () => {
    const {configs, errors} = fromManifestRepo({
        'ok.json': {machine: 'i8086', slots: {com: 'hello.com'}},
        'unknown-cpu.json': {machine: 'unknown', slots: {com: 'hello.com'}},
        'missing-slot.json': {machine: 'i8086', slots: {com: null}}
    });
    assert.equal(configs.length, 1);
    assert.deepEqual(errors.map(problem => problem.path), ['unknown-cpu.json', 'missing-slot.json']);
    assert.match(errors[1].error, /has no url/);
});

test('bulk import never treats a slash in a display title as a manifest directory', () => {
    const {configs, errors} = fromManifestRepo([{title: 'CP/M Demo', machine: 'z80', slots: {rom: 'monitor.rom'}}],
        {baseUrl: 'https://example.test/lab'});
    assert.deepEqual(errors, []);
    assert.equal(configs[0].slots.rom.url, 'https://example.test/lab/monitor.rom');
});

test('imported Spectrum snapshots are checked before dispatching a boot', async () => {
    const rom = new Uint8Array(0x4000);
    const source = new Z80Machine({ula: true});
    source.cpu.pc = 0x8100;
    source.cpu.sp = 0xf000;
    const saved = saveZ80(source);
    const dispatches = [];
    const launch = (filename, bytes) => {
        const config = fromMediaManifest({
            title: 'Captured Spectrum session',
            machine: 'zx48',
            slots: {rom: 'system.rom', snapshot: filename}
        }, {baseUrl: 'https://example.test/spectrum/'});
        return runMachineConfig(config, {
            fetcher: ref => ({bytes: ref.url.endsWith('/system.rom') ? rom : bytes}),
            dispatch: detail => dispatches.push(detail)
        });
    };
    await assert.rejects(launch('saved.Z80?download=1', Uint8Array.of(1, 2, 3)),
        /Spectrum snapshot:.*shorter than the v1 header/i);
    assert.deepEqual(dispatches, []);
    await assert.rejects(launch('wrong.SNA', saved), /unsupported \.SNA snapshot size/i);
    assert.deepEqual(dispatches, []);

    const {detail} = await launch('saved.Z80?download=1', saved);
    assert.equal(detail.spectrum.snapshotFormat, 'z80');
    assert.deepEqual(detail.spectrum.entries.snapshot, saved);
    await launch('download', saved);
    assert.equal(dispatches.length, 2);
    assert.equal(dispatches[1].spectrum.snapshotFormat, undefined);
});

test('imported Spectrum tapes are checked before dispatching a boot', async () => {
    const rom = new Uint8Array(0x4000);
    const tap = Uint8Array.of(3, 0, 0xff, 0x42, 0xbd);
    const header = Uint8Array.of(...Buffer.from('ZXTape!'), 0x1a, 1, 20);
    const tzx = Uint8Array.of(...header, 0x10, 0xe8, 3, ...tap);
    const dispatches = [];
    const launch = (filename, bytes) => {
        const config = fromMediaManifest({
            title: 'Spectrum tape lesson',
            machine: 'zx48',
            slots: {rom: 'system.rom', tape: filename}
        }, {baseUrl: 'https://example.test/spectrum/'});
        return runMachineConfig(config, {
            fetcher: ref => ({bytes: ref.url.endsWith('/system.rom') ? rom : bytes}),
            dispatch: detail => dispatches.push(detail)
        });
    };
    for (const [filename, bytes, error] of [
        ['bad.tap', Uint8Array.of(3, 0, 0xff, 0x42, 0), /TAP block 1.*bad checksum/],
        ['bad.tzx', header, /no standard-speed data/i],
        ['lesson.TZX?download=1', tap, /not a TZX file/i],
        ['empty.tap', new Uint8Array(), /non-empty Spectrum tape/i]
    ]) {
        await assert.rejects(launch(filename, bytes), error);
    }
    assert.deepEqual(dispatches, []);

    await launch('lesson.tap', tap);
    await launch('lesson.TZX?download=1', tzx);
    await launch('download', tzx);
    assert.deepEqual(dispatches.map(detail => detail.spectrum.entries.tape), [tap, tzx, tzx]);
});

test('Spectrum intake: imported media boots the reset ROM before attachments and the second bank', async () => {
    const rom = new Uint8Array(0x4000);
    const alternate = rom.slice();
    alternate[0] = 42;
    const tape = Uint8Array.of(3, 0, 0xff, 0x42, 0xbd);

    for (const [machine, slots, primary] of [
        ['zx48', {rom: 'reset.rom', tape: 'program.tap'}, 'rom'],
        ['zx128', {rom0: 'reset.rom', rom1: 'basic.rom', tape: 'program.tap'}, 'rom0']
    ]) {
        const fetched = [];
        const {detail} = await runMachineConfig({machine, slots, bootOrder: ['tape', 'rom1']}, {
            fetcher: ref => {
                fetched.push(ref.url);
                return {bytes: ref.url.endsWith('.tap') ? tape : ref.url === 'basic.rom' ? alternate : rom};
            },
            dispatch () {}
        });
        assert.equal(detail.slotId, primary);
        assert.equal(fetched[0], 'reset.rom');
        assert.equal(detail.bytes, rom);
        if (machine === 'zx128') assert.equal(detail.spectrum.entries.rom1, alternate);
    }
});

test('Spectrum intake: stale PC and Linux companion references are never fetched on a Spectrum', async () => {
    const rom = new Uint8Array(0x4000);
    const requested = [];
    await runMachineConfig({machine: 'zx48', slots: {rom: 'boot.rom', bios: 'pc-bios.bin',
        'vga-rom': 'pc-vga.bin', initrd: 'old-initrd'}}, {
        fetcher: ref => {
            requested.push(ref.url);
            return {bytes: rom};
        },
        dispatch () {}
    });
    assert.deepEqual(requested, ['boot.rom']);
});

test('Spectrum intake: escaped snapshot extensions choose the corresponding snapshot decoder', async () => {
    const {Z80Machine} = await import('bw-board/z80-machine.js');
    const {saveZ80} = await import('bw-board/zx-z80file.js');
    const guest = new Z80Machine({ula: true});
    guest.cpu.pc = 0x8000;
    const rom = new Uint8Array(0x4000);
    const saved = saveZ80(guest);
    const launch = filename => runMachineConfig({machine: 'zx48', slots: {
        rom: 'boot.rom', snapshot: `https://example.test/${filename}?download=1#note`
    }}, {
        fetcher: ref => ({bytes: ref.url === 'boot.rom' ? rom : saved}),
        dispatch () {}
    });
    await assert.rejects(launch('wrong%2ESNA'), /unsupported \.SNA snapshot size/i);
    assert.equal((await launch('saved%2EZ80')).detail.spectrum.snapshotFormat, 'z80');
});

test('Spectrum intake: an escaped .TZX URL validates the requested format even if the body is a TAP', async () => {
    const rom = new Uint8Array(0x4000);
    const tape = Uint8Array.of(3, 0, 0xff, 0x42, 0xbd);
    await assert.rejects(runMachineConfig({machine: 'zx48', slots: {rom: 'boot.rom', tape: 'tape%2Etzx?download=1'}}, {
        fetcher: ref => ({bytes: ref.url === 'boot.rom' ? rom : tape}),
        dispatch: assert.fail
    }), /not a TZX file/);
});

test('Spectrum intake: a restored Z80 snapshot is handed off only to the Spectrum runner', async () => {
    const {Z80Machine} = await import('bw-board/z80-machine.js');
    const {saveZ80} = await import('bw-board/zx-z80file.js');
    const guest = new Z80Machine({ula: true});
    guest.cpu.pc = 0x8000;
    const saved = saveZ80(guest);
    const rom = new Uint8Array(0x4000);
    const {detail} = await runMachineConfig({machine: 'zx48', slots: {rom: 'boot.rom', snapshot: 'saved.z80'}}, {
        fetcher: ref => ({bytes: ref.url === 'boot.rom' ? rom : saved}),
        dispatch () {}
    });
    assert.deepEqual(detail.spectrum.entries.snapshot, saved);
    assert.equal(Object.hasOwn(detail, 'linuxSnapshot'), false);
});

test('imported XT and real-mode AT programs can read mounted files without extra program metadata', async () => {
    const notes = Uint8Array.of(65);
    for (const [machine, machineConfig, slot] of [
        ['i8086', null, 'com'],
        ['i80386', 'dos-service', 'exe'],
        ['i80386', 'dos-boot', 'disk']
    ]) {
        const config = fromMediaManifest({machine, machineConfig, slots: {[slot]: 'program.bin'},
            mount: {'NOTES.TXT': 'notes.txt'}});
        const {detail} = await runMachineConfig(config, {
            fetcher: ({url}) => ({bytes: url === 'notes.txt' ? notes : Uint8Array.of(1)}),
            dispatch() {}
        });
        assert.equal(detail.dosFiles.get('NOTES.TXT'), notes, `${machine} ${machineConfig}`);
    }
});

test('legacy floppy byte counts survive manifest import and explicit slot lengths take precedence', async () => {
    const old = {machine: 'i8086', floppy: {bytes: 512}};
    const short = async () => ({bytes: Uint8Array.of(1)});
    const imported = fromMediaManifest({...old, slots: {floppy: 'disk.img'}});
    await assert.rejects(runMachineConfig(imported, {fetcher: short, dispatch: assert.fail}),
        /floppy: expected 512 bytes, got 1/);
    const override = fromMediaManifest({...old, slots: {floppy: {url: 'disk.img', bytes: 1}}});
    const {detail} = await runMachineConfig(override, {fetcher: short, dispatch() {}});
    assert.equal(detail.bytes.length, 1);
});
