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

for (const [machine, slot] of [
    ['i8086', 'hdd'], ['i8088', 'bios'], ['i80186', 'flash'], ['i80286', 'kernel'],
    ['i80386', 'exe'], ['z80', 'disk'], ['zx48', 'rom0'], ['zx128', 'rom1'],
    ['eater6502', 'com'], ['gpascal', 'floppy'], ['cp1', 'flash'],
    ['rp2040js', 'rom'], ['riscv32', 'rom']
]) {
    test(`${machine} refuses ${slot} when its runner cannot boot that slot`, async () => {
        const config = newMachineConfig({machine,
            ...(machine === 'i80386' && {bios: {kind: 'bochs-lgpl'}}),
            slots: {[slot]: 'wrong.img'}
        });
        await assert.rejects(activateConfig(config, noFetch), /bootable slot/);
        await assert.rejects(createMemoryMachineStore().put(config), /bootable slot/);
    });
}

test('invalid or duplicate preferences do not change the default order of bootable disks', async () => {
    const config = newMachineConfig({machine: 'i80386', bios: {kind: 'bochs-lgpl'},
        slots: {hdd: 'work.img', floppy: 'boot.img', filesystem: 'unused.img'},
        bootOrder: ['missing', 'filesystem', 'filesystem']});
    assert.deepEqual(config.bootOrder, ['filesystem', 'floppy', 'hdd']);
    const fetched = [];
    const {bootMedia} = await activateConfig(config, {fetcher: ({url}) => {
        fetched.push(url);
        return {bytes: Uint8Array.of(1)};
    }});
    assert.equal(bootMedia.slot, 'floppy');
    assert.deepEqual(fetched, ['boot.img', 'work.img']);
});

test('direct 386 POST using a ROM slot does not require the same BIOS twice', async () => {
    const rom = new Uint8Array(0x10000);
    const {debugRunnerOptions} = await activateConfig({machine: 'i80386', slots: {rom: 'at.bin'}}, {
        fetcher: ({url}) => { assert.equal(url, 'at.bin'); return {bytes: rom}; }
    });
    assert.equal(debugRunnerOptions.bootMedia.slot, 'rom');
    assert.equal(debugRunnerOptions.bootMedia.bytes, rom);
});

test('direct AT runner options include the preset, supplied ROMs, and companion HDD', async () => {
    const config = {machine: 'i80386', machineConfig: 'freedos-vga',
        slots: {floppy: 'boot.img', hdd: 'work.img', bios: 'at.bin', 'vga-rom': 'vga.bin', initrd: 'stale-linux.img'}};
    const refs = {'boot.img': 1, 'at.bin': 2, 'vga.bin': 3, 'work.img': 4};
    const {debugRunnerOptions} = await activateConfig(config, {fetcher: ({url}) => {
        assert.ok(Object.hasOwn(refs, url), url);
        return {bytes: Uint8Array.of(refs[url])};
    }});
    assert.equal(debugRunnerOptions.bootMedia.machinePreset, 'freedos-vga');
    assert.deepEqual(debugRunnerOptions.bootMedia.i80386Media, {
        bios: Uint8Array.of(2), 'vga-rom': Uint8Array.of(3), hdd: Uint8Array.of(4)
    });
});

test('direct XT runner options preserve a named profile and its verified BIOS', async () => {
    const bios = new Uint8Array(8192);
    const config = {machine: 'i8086', machineConfig: 'PCXT8086_FIRMWARE',
        slots: {floppy: 'boot.img', bios: {url: 'xt.bin', sha256: 'a'.repeat(64)}}};
    const {debugRunnerOptions} = await activateConfig(config, {fetcher: ({url, sha256}) => ({
        bytes: url === 'xt.bin' ? bios : Uint8Array.of(1), sha256
    })});
    assert.equal(debugRunnerOptions.bootMedia.machinePreset, 'PCXT8086_FIRMWARE');
    assert.equal(debugRunnerOptions.bootMedia.i8086Bios, bios);
});

test('Linux runner options carry the initramfs and snapshot and ignore stale PC firmware', async () => {
    const files = {kernel: Uint8Array.of(1), initrd: Uint8Array.of(2), snapshot: Uint8Array.of(3)};
    const {debugRunnerOptions} = await activateConfig({machine: 'riscv32',
        slots: {bios: 'unused', kernel: 'kernel', initrd: 'initrd', snapshot: 'snapshot'}}, {
        fetcher: ({url}) => { assert.ok(Object.hasOwn(files, url)); return {bytes: files[url]}; }
    });
    assert.equal(debugRunnerOptions.bootMedia.linuxInitrd, files.initrd);
    assert.equal(debugRunnerOptions.bootMedia.linuxSnapshot, files.snapshot);
});

test('a normal XT boot ignores unused AT and Linux sidecars', async () => {
    const config = {machine: 'i8086', slots: {floppy: 'disk.img', bios: 'unused', 'vga-rom': 'unused',
        initrd: 'unused', snapshot: 'unused'}};
    const {media} = await activateConfig(config, {fetcher: ({url}) => {
        assert.equal(url, 'disk.img');
        return {bytes: Uint8Array.of(1)};
    }});
    assert.deepEqual(media, {});
});

test('a z80 ROM address outside its bus or an XT ROM address above real-mode memory fails before fetching', async () => {
    for (const [machine, romAt] of [['z80', 0x10000], ['eater6502', 0x10000], ['gpascal', 0x10000], ['i8086', 0x100000]]) {
        await assert.rejects(activateConfig({machine, slots: {rom: {url: 'rom.bin', romAt}}}, noFetch), /outside.*address space/);
    }
});

test('named AT profiles skip a BIOS POST slot they cannot boot independently', async () => {
    const config = {machine: 'i80386', machineConfig: 'freedos-vga',
        slots: {bios: 'at.bin', hdd: 'work.img'}, bootOrder: ['bios', 'hdd']};
    const {bootMedia} = await activateConfig(config, {fetcher: ({url}) => ({
        bytes: Uint8Array.of(url === 'work.img' ? 1 : 2)
    })});
    assert.equal(bootMedia.slot, 'hdd');
    assert.deepEqual(bootMedia.i80386Media, {bios: Uint8Array.of(2)});
});
