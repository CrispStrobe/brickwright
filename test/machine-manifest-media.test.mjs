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

test('absolute media references stay absolute for both supported slot shapes', () => {
    for (const url of ['https://other.test/disk.img', '//other.test/disk.img', '/media/disk.img',
        'data:application/octet-stream;base64,AA==', 'blob:https://example.test/disk']) {
        for (const ref of [url, {url}, {href: url}]) {
            assert.equal(fromMediaManifest(manifest({hdd: ref}),
                {baseUrl: 'https://example.test/project'}).slots.hdd.url, url);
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
