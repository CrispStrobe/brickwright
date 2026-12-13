import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {localDosboxMachine} from '../overlay/scratch-gui/src/lib/bw-machines/local-dosbox.js';
import {localAtBiosMachine, localFreedosVgaMachine} from '../overlay/scratch-gui/src/lib/bw-machines/local-freedos-vga.js';
import {readGuestFileBytes} from '../overlay/scratch-gui/src/lib/bw-machines/guest-file-bytes.js';
import {prepareElksBasic} from '../overlay/scratch-gui/src/lib/bw-machines/elks-basic.js';
import {minixCompilerArchive, openMinixCompilerDisk} from '../overlay/scratch-gui/src/lib/bw-machines/minix-native-cc.js';
import {M68K_ROM_MAX_BYTES} from '../overlay/scratch-gui/src/lib/bw-machines/m68k-terminal.js';

const source = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/machine-manager.jsx',
    import.meta.url), 'utf8');
const between = (start, end) => {
    const first = source.indexOf(start);
    const last = source.indexOf(end, first);
    assert.ok(first >= 0 && last > first, start);
    return source.slice(first, last);
};
const selected = (size, bytes, name = 'disk.img') => ({name, size, arrayBuffer: async () => bytes});
const hddSize = 4 * 17 * 512;
const floppySize = 1200 * 1024;
const biosSize = 64 * 1024;

function machineManager (options) {
    const errors = [];
    const {freeMedia = {}, localDisk = null, onRun = assert.fail} = options;
    const launch = (_id, action) => action();
    const factory = new Function(
        'localDisk', 'freeMedia', 'onRun', 'run', 'launch', 'launchWithMedia', 'setStatus', 'readGuestFileBytes',
        'defaultImageFetcher', 'localDosboxMachine', 'localAtBiosMachine', 'localFreedosVgaMachine',
        'createM68kTerminal', 'M68K_ROM_MAX_BYTES', `
        const text = '';
        const DOSBOX_PROFILE_HEADER = {test: () => false};
        const localConfStatus = null;
        const localNativeBlocks = false;
        const freeNativeBlocks = false;
        const mediaAllowed = false;
        const mediaLaunch = {current: null};
        const locale = 'en';
        const M68K_SERIAL_MACHINE = 'm68k-serial';
        ${between('    const runLocal =', '    const selectDosPackage =')}
        ${between('    const runBios =', '    const runVirtual8086 =')}
        ${between('    const runFree386 =', '    // A LESSON')}
        ${between('    const runM68k =', '    const runPdp11 =')}
        return {runLocal, runBios, runFree386, runM68k};
    `);
    const run = (config, {fetcher}) => onRun(config, {fetcher, signal: new AbortController().signal});
    return {...factory(localDisk, freeMedia, onRun, run, launch,
        (_id, action) => action(new AbortController().signal), message => errors.push(message),
        readGuestFileBytes, assert.fail, localDosboxMachine, localAtBiosMachine, localFreedosVgaMachine,
        assert.fail, M68K_ROM_MAX_BYTES), errors};
}

test('raw HDD boot reports a file whose actual extent differs from the selected geometry', async () => {
    const manager = machineManager({localDisk: selected(hddSize, new ArrayBuffer(512)),
        onRun: (config, {fetcher, signal}) => fetcher(config.slots.hdd, {signal})});
    await manager.runLocal();
    assert.match(manager.errors.at(-1), /hard disk.*size changed/i);
});

test('a cancelled raw HDD launch never starts reading the selected file', async () => {
    const reason = new Error('disk selection changed');
    const manager = machineManager({localDisk: {size: hddSize, name: 'disk.img', arrayBuffer: assert.fail},
        onRun: (config, {fetcher}) => fetcher(config.slots.hdd, {signal: AbortSignal.abort(reason)})});
    await manager.runLocal();
    assert.deepEqual(manager.errors, [reason.message]);
});

for (const [field, slot, label, size] of [
    ['bios', 'bios', 'AT BIOS', biosSize],
    ['vgaRom', 'vga-rom', 'VGA option ROM', 4096]
]) {
    test(`standalone AT launch refuses a short selected ${label}`, async () => {
        const manager = machineManager({freeMedia: {[field]: selected(size, new ArrayBuffer(8))},
            onRun: (config, {fetcher, signal}) => fetcher(config.slots[slot], {signal})});
        await manager.runBios();
        assert.match(manager.errors.at(-1), new RegExp(`${label}.*size changed`, 'i'));
    });
}

test('FreeDOS VGA never sends a short floppy to the boot runner', async () => {
    const manager = machineManager({freeMedia: {floppy: selected(floppySize, new ArrayBuffer(512))}});
    await assert.rejects(manager.runFree386(), /floppy.*size changed/i);
});

test('FreeDOS VGA boots the verified selected bytes even when a file adapter reuses its buffer', async () => {
    const supplied = new Uint8Array(floppySize);
    supplied[0] = 0xeb;
    const manager = machineManager({freeMedia: {floppy: selected(floppySize, supplied.buffer)},
        async onRun (config, {fetcher}) {
            supplied[0] = 0;
            const {bytes} = await fetcher(config.slots.floppy);
            assert.equal(bytes[0], 0xeb);
            return true;
        }});
    assert.equal(await manager.runFree386(), true);
});

test('a short local 68000 ROM is refused before constructing the guest worker', async () => {
    const manager = machineManager({});
    await assert.rejects(manager.runM68k(selected(16, new ArrayBuffer(8), 'rom.bin')), /68000 ROM.*size changed/i);
});

test('ELKS BASIC reports a shortened saved floppy before parsing the filesystem', async () => {
    const config = {slots: {floppy: {geometry: {cylinders: 80, heads: 2, sectors: 18, bytesPerSector: 512}}}};
    await assert.rejects(prepareElksBasic(config, selected(1440 * 1024, new ArrayBuffer(512))),
        /ELKS BASIC.*size changed/i);
});

test('MINIX installer refuses a non-ArrayBuffer file read before hashing or decompression', async () => {
    await assert.rejects(openMinixCompilerDisk(selected(minixCompilerArchive.size, Uint8Array.of(1))),
        /MINIX.*did not return an ArrayBuffer/i);
});
