import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {libraryMedia, openLibraryMedia} from '../overlay/scratch-gui/src/lib/bw-machines/library-media.js';
import {runMachineConfig} from '../overlay/scratch-gui/src/lib/bw-machines/run-machine.js';

const item = libraryMedia.find(row => row.id === 'glabios-dos-xt');
const manifest = {
    machine: 'i8086', machineConfig: 'PCXT8086', license: 'MIT', boot: true,
    slots: {floppy: 'msdos40.img'},
    floppy: {sha256: '0321a6ee20cba5e9b1f590a855167c4f972d90a94ede6669c644fdd21a85572a',
        geometry: {cylinders: 40, heads: 2, sectors: 9, bytesPerSector: 512}}
};

test('GLaBIOS Machines pairs two pinned slots and a Controller screen', async context => {
    const calls = context.mock.method(globalThis, 'fetch', async () => Response.json(manifest));
    const config = await openLibraryMedia(item);
    assert.match(calls.mock.calls[0].arguments[0], new RegExp(item.revision));
    assert.equal(config.machineConfig, 'PCXT8086_FIRMWARE');
    assert.match(config.slots.bios.url, new RegExp(item.xtFirmware.revision));
    assert.equal(config.slots.bios.sha256, item.xtFirmware.sha256);
    assert.match(config.slots.floppy.url, new RegExp(item.revision));
    assert.equal(config.slots.floppy.sha256, manifest.floppy.sha256);
    assert.match(item.supportSource.url, /glabios-xt-source\.zip$/);
    const rom = new Uint8Array(8192);
    const disk = Uint8Array.of(0xeb);
    const launch = await runMachineConfig(config, {fetcher: ref => ({bytes:
        ref.url === config.slots.bios.url ? rom : disk}), dispatch (detail) {
        assert.equal(detail.machinePreset, 'PCXT8086_FIRMWARE');
        assert.equal(detail.slotId, 'floppy');
        assert.equal(detail.i8086Bios, rom);
        assert.equal(detail.bytes, disk);
        assert.ok(detail.widgets.some(widget => widget.source === 'video'));
    }});
    assert.equal(launch.mode, 'functional');
});

test('missing, corrupt or short BIOS bytes stop the external XT launch before dispatch', async context => {
    context.mock.method(globalThis, 'fetch', async () => Response.json(manifest));
    const config = await openLibraryMedia(item);
    const dispatch = () => assert.fail('invalid firmware was dispatched');
    await assert.rejects(runMachineConfig({...config, slots: {floppy: config.slots.floppy}}, {dispatch}), /checksum-pinned BIOS/);
    const image = Uint8Array.of(0xeb);
    const digest = createHash('sha256').update(image).digest('hex');
    await assert.rejects(runMachineConfig(config, {fetcher: ref => ({
        bytes: image, sha256: ref.url === config.slots.floppy.url ? config.slots.floppy.sha256 : digest
    }), dispatch}), /bios: sha256 mismatch/);
    await assert.rejects(runMachineConfig(config, {fetcher: () => ({bytes: image}), dispatch}), /8 KiB BIOS/);
});

test('the debug panel retains the external BIOS and opts into the requested XT profile', () => {
    const panel = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/debug-panel.jsx', import.meta.url), 'utf8');
    assert.match(panel, /const \{i8086Assembly, i8086Bios, i80386HddGeometry\}/);
    assert.match(panel, /\(kind === 'i8086' && machinePreset === 'PCXT8086_FIRMWARE'\)/);
    assert.match(panel, /i8086Bios: kind === 'i8086' && slotId === 'floppy' \? i8086Bios/);
});
