import assert from 'node:assert/strict';
import test from 'node:test';
import {activateConfig} from '../overlay/scratch-gui/src/lib/bw-machines/activate.js';
import {fromMediaManifest} from '../overlay/scratch-gui/src/lib/bw-machines/importers.js';
import {newMachineConfig, validateMachineConfig} from '../overlay/scratch-gui/src/lib/bw-machines/machine-config.js';
import {createMemoryMachineStore} from '../overlay/scratch-gui/src/lib/bw-machines/machine-store.js';

const noFetch = {fetcher: () => assert.fail('invalid media must not be fetched')};
const disk = {machine: 'i80386', slots: {hdd: 'disk.img'}};

test('an explicit unsupported execution mode is refused by the library and by Run', async () => {
    const config = newMachineConfig({machine: 'i8086', executionMode: 'wire', slots: {floppy: 'boot.img'}});
    const store = createMemoryMachineStore();
    await assert.rejects(store.put(config), /executionMode/);
    await assert.rejects(activateConfig(config, noFetch), /executionMode/);
});

test('a whitespace-only boot image URL fails validation before fetching', async () => {
    await assert.rejects(activateConfig({machine: 'i8086', slots: {floppy: '   '}}, noFetch), /slot "floppy" has no url/);
});

test('raw config validation recognizes the same href alias as the launcher', () => {
    const config = {machine: 'i8086', executionMode: 'functional', cpu: {variant: '8086'},
        slots: {floppy: {href: 'boot.img'}}};
    assert.deepEqual(validateMachineConfig(config), {ok: true, errors: []});
});

test('a Linux companion without a kernel is refused before downloading it', async () => {
    await assert.rejects(activateConfig({machine: 'riscv32', slots: {initrd: 'root.img'}}, noFetch), /no bootable media|requires a bootable slot/);
});

test('an initrd listed first cannot take the kernel boot slot', async () => {
    const config = {machine: 'riscv32', slots: {initrd: 'root.img', kernel: 'linux.elf'},
        bootOrder: ['initrd', 'kernel']};
    const fetched = [];
    const {bootMedia, media} = await activateConfig(config, {fetcher: ({url}) => {
        fetched.push(url);
        return {bytes: Uint8Array.of(1)};
    }});
    assert.equal(bootMedia.slot, 'kernel');
    assert.deepEqual(fetched, ['linux.elf', 'root.img']);
    assert.equal(media.initrd.bytes.length, 1);
});

test('a Media Lab slot preserves its expected byte count and refuses a truncated download', async () => {
    const config = fromMediaManifest({machine: 'i8086', slots: {floppy: {url: 'boot.img', bytes: 512}}});
    const saved = await createMemoryMachineStore().put(config);
    assert.equal(saved.slots.floppy.bytes, 512);
    await assert.rejects(activateConfig(saved, {fetcher: () => ({bytes: Uint8Array.of(1)})}),
        /floppy: expected 512 bytes, got 1/);
});

test('a nonnumeric expected image size fails validation before downloading it', async () => {
    await assert.rejects(activateConfig({machine: 'i8086', slots: {rom: {url: 'demo.rom', bytes: '512'}}}, noFetch),
        /slot "rom".*byte count/);
});

test('a truncated CP/M companion fails before attaching the CP/M guest', async () => {
    const config = fromMediaManifest({machine: 'z80', slots: {cpmsys: 'boot.sys'},
        mount: {'NOTES.TXT': {url: 'notes.txt', bytes: 10}}});
    await assert.rejects(activateConfig(config, {fetcher: () => ({bytes: Uint8Array.of(1)})}),
        /NOTES\.TXT: expected 10 bytes, got 1/);
});

test('misaligned data types and negative ROM load addresses fail validation', async () => {
    for (const romAt of [-1, 0.5, '32768', 0x100000000]) {
        await assert.rejects(activateConfig({machine: 'i8086', slots: {rom: {url: 'demo.rom', romAt}}}, noFetch),
            /slot "rom".*ROM load address/);
    }
});

test('an array is refused instead of being silently dropped as a machine memory map', async () => {
    await assert.rejects(activateConfig({machine: 'eater6502', machineConfig: [], slots: {rom: 'test.rom'}}, noFetch),
        /machineConfig.*object/);
});

test('a declared AT BIOS URL is fetched and carried as a firmware slot', async () => {
    const fetched = [];
    const {media} = await activateConfig({...disk, bios: {url: 'custom-bios.bin'}}, {fetcher: ({url}) => {
        fetched.push(url);
        return {bytes: Uint8Array.of(1)};
    }});
    assert.deepEqual(fetched, ['disk.img', 'custom-bios.bin']);
    assert.equal(media.bios.bytes.length, 1);
});

test('a declared VGA option-ROM URL is fetched and carried without replacing boot media', async () => {
    const {bootMedia, media} = await activateConfig({...disk, bios: {kind: 'bochs-lgpl'},
        video: {kind: 'vga', optionRom: 'supplied', url: 'custom-vga.bin'}}, {
        fetcher: ({url}) => ({bytes: Uint8Array.of(url === 'custom-vga.bin' ? 42 : 1)})
    });
    assert.equal(bootMedia.slot, 'hdd');
    assert.equal(media['vga-rom'].bytes[0], 42);
});

test('an explicitly supplied BIOS or VGA option ROM requires its image reference', async () => {
    await assert.rejects(activateConfig({...disk, bios: {kind: 'supplied'}}, noFetch), /supplied BIOS.*image reference/);
    await assert.rejects(activateConfig({...disk, bios: {kind: 'bochs-lgpl'},
        video: {kind: 'vga', optionRom: 'supplied'}}, noFetch), /supplied VGA option ROM.*image reference/);
});

test('hosted relative BIOS and option-ROM references resolve beside the manifest', () => {
    const config = fromMediaManifest({...disk, bios: {url: 'firmware/at.bin'},
        video: {href: '/images/vga.bin'}}, {baseUrl: 'https://media.example/guests/dos/'});
    assert.equal(config.slots.bios.url, 'https://media.example/guests/dos/firmware/at.bin');
    assert.equal(config.slots['vga-rom'].url, 'https://media.example/images/vga.bin');
});
