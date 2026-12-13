import test from 'node:test';
import assert from 'node:assert/strict';
import {fromDosboxConf, fromMediaManifest} from '../overlay/scratch-gui/src/lib/bw-machines/importers.js';
import {activateConfig} from '../overlay/scratch-gui/src/lib/bw-machines/activate.js';
import {localDosboxMachine} from '../overlay/scratch-gui/src/lib/bw-machines/local-dosbox.js';

for (const quote of ['"', "'"]) {
    for (const marker of ['#', ';']) {
        test(`quoted ${marker} in an imgmount path survives ${quote} quoting`, () => {
            const path = `images/owned${marker}disk.img`;
            const confText = `[autoexec]\nimgmount c ${quote}${path}${quote} -size 512,9,2,1 # trailing comment`;
            const imported = fromDosboxConf(confText);
            assert.equal(imported.slots.hdd.url, path);
            assert.deepEqual(imported.slots.hdd.geometry, {sectors: 9, heads: 2, cylinders: 1});
            const local = localDosboxMachine({confText, fileName: `owned${marker}disk.img`, byteLength: 9216});
            assert.deepEqual(local.slots.hdd.geometry, {sectors: 9, heads: 2, cylinders: 1});
        });
    }
}

test('comments outside quotes still hide commands and trailing options', () => {
    const imported = fromDosboxConf(`[cpu]\ncputype=386 ; use the AT\n[autoexec]\n# imgmount c ignored.img\n; imgmount c ignored-again.img\nimgmount c disk.img -size 512,9,2,1 ; -size broken`);
    assert.equal(imported.machine, 'i80386');
    assert.equal(imported.slots.hdd.url, 'disk.img');
    assert.deepEqual(imported.slots.hdd.geometry, {sectors: 9, heads: 2, cylinders: 1});
});

test('opposite quotes inside quoted paths do not expose comment markers', () => {
    const imported = fromDosboxConf(`[autoexec]\nimgmount c "images/owner's#disk.img" -size 512,9,2,1`);
    assert.equal(imported.slots.hdd.url, "images/owner's#disk.img");
    assert.deepEqual(imported.slots.hdd.geometry, {sectors: 9, heads: 2, cylinders: 1});
});

test('apostrophes within bare paths do not swallow trailing comments', () => {
    const imported = fromDosboxConf(`[autoexec]\nimgmount c owner's.img -size 512,9,2,1 # -size broken`);
    assert.equal(imported.slots.hdd.url, "owner's.img");
    assert.deepEqual(imported.slots.hdd.geometry, {sectors: 9, heads: 2, cylinders: 1});
});

test('DOSBox disk geometry survives CR-only configuration files', () => {
    const confText = '[cpu]\rcputype=386\r[autoexec]\rimgmount c boot.img -size 512,9,2,1\r';
    const cfg = localDosboxMachine({confText, fileName: 'boot.img', byteLength: 9216});
    assert.deepEqual(cfg.slots.hdd.geometry, {sectors: 9, heads: 2, cylinders: 1});
});

test('DOSBox accepts quiet autoexec imgmount and executable commands', () => {
    const cfg = fromDosboxConf('[autoexec]\n@imgmount c boot.img -size 512,9,2,1\n@TOOL.COM');
    assert.equal(cfg.slots.hdd.url, 'boot.img');
    assert.equal(cfg.slots.com.url, 'TOOL.COM');
});

test('DOSBox accepts a quoted executable path with spaces and comment characters', () => {
    for (const prefix of ['', '@', '@call ']) {
        const cfg = fromDosboxConf(`[autoexec]\n${prefix}"D:\\My Tools\\Print#1.EXE" /q ; comment`);
        assert.equal(cfg.slots.exe.url, 'My Tools/Print#1.EXE');
        assert.equal(cfg.provenance.dosbox.programDrive, 'd');
    }
});

test('DOSBox does not mistake an executable extension inside a longer filename for a program', () => {
    const cfg = fromDosboxConf('[autoexec]\nPRINT.EXE.BAK\nTOOL.COM');
    assert.equal(cfg.slots.exe, undefined);
    assert.equal(cfg.slots.com.url, 'TOOL.COM');
});

test('DOSBox assigns relative executable paths to the drive selected in autoexec', () => {
    const cfg = fromDosboxConf('[autoexec]\nD:\nAPPS\\HELLO.COM');
    assert.equal(cfg.slots.com.url, 'APPS/HELLO.COM');
    assert.equal(cfg.provenance.dosbox.programDrive, 'd');
});

test('DOSBox keeps explicit XT-family CPU variants', () => {
    for (const [type, variant] of [['8088', '8088'], ['80186', '80186'], ['286', '80286']]) {
        const cfg = fromDosboxConf(`[cpu]\ncputype=${type}\n[autoexec]\nTOOL.COM`);
        assert.equal(cfg.machine, 'i8086');
        assert.equal(cfg.cpu.variant, variant);
    }
});

test('DOSBox accepts the full 80386 and 80486 CPU names', () => {
    for (const variant of ['80386', '80486']) {
        const cfg = fromDosboxConf(`[cpu]\ncputype=${variant}\n[autoexec]\nTOOL.COM`);
        assert.equal(cfg.machine, 'i80386');
        assert.equal(cfg.cpu.variant, '80386');
    }
});

test('DOSBox records only the mounted directory and preserves embedded apostrophes', () => {
    const cfg = fromDosboxConf(`[autoexec]\nmount c "C:\\Owner's DOS" -t dir\nmount d games -t cdrom\nTOOL.COM`);
    assert.deepEqual(cfg.provenance.dosbox.mounts, {c: "C:\\Owner's DOS", d: 'games'});
});

test('a DOSBox HDD with automatic CPU selection opens on the 386 AT', async () => {
    const config = fromDosboxConf('[cpu]\ncputype=auto\n[autoexec]\nimgmount c disk.img -t hdd -size 512,17,4,1');
    assert.equal(config.machine, 'i80386');
    const {bootMedia} = await activateConfig(config, {fetcher: async () => ({bytes: new Uint8Array(512)})});
    assert.equal(bootMedia.slot, 'hdd');
    assert.deepEqual(bootMedia.geometry, {sectors: 17, heads: 4, cylinders: 1});
});

test('a DOSBox A drive image imports as a floppy with its CHS', async () => {
    const config = fromDosboxConf('[autoexec]\nimgmount a "Disk One.img" -t floppy -size 512,9,2,40');
    assert.equal(config.machine, 'i8086');
    assert.equal(config.slots.floppy?.url, 'Disk One.img');
    const {bootMedia} = await activateConfig(config, {fetcher: async () => ({bytes: Uint8Array.of(1)})});
    assert.equal(bootMedia.slot, 'floppy');
    assert.deepEqual(bootMedia.geometry, {sectors: 9, heads: 2, cylinders: 40});
});

test('an explicit DOSBox boot drive wins over default floppy-first order', () => {
    const profile = '[autoexec]\nimgmount a floppy.img -t floppy\nimgmount c disk.img -t hdd\n';
    const config = fromDosboxConf(profile + 'boot -l c\n');
    assert.deepEqual(config.bootOrder, ['hdd', 'floppy']);
    assert.equal(fromDosboxConf(profile + 'boot -l a\n').bootOrder[0], 'floppy');
});

test('a DOSBox ISO mount cannot become the guest hard disk', () => {
    const config = fromDosboxConf('[autoexec]\nimgmount c install.iso -t iso\nTOOLS.COM');
    assert.equal(config.slots.hdd, undefined);
    assert.deepEqual(config.bootOrder, ['com']);
});

test('DOSBox unmount directives remove old disk and directory references', () => {
    const config = fromDosboxConf('[autoexec]\nmount d games\nmount -u d\nimgmount c old.img\nimgmount -u c\nTOOL.COM');
    assert.deepEqual(config.provenance.dosbox.mounts, {});
    assert.deepEqual(config.bootOrder, ['com']);
});

test('DOSBox follows per-drive CD commands for relative executable paths', () => {
    const config = fromDosboxConf('[autoexec]\ncd D:\\TOOLS\\OLD\nD:\ncd ..\nHELLO.COM');
    assert.equal(config.slots.com.url, 'TOOLS/HELLO.COM');
    assert.equal(config.provenance.dosbox.programDrive, 'd');
    const absolute = fromDosboxConf('[autoexec]\ncd TOOLS\nC:\\HELLO.COM');
    assert.equal(absolute.slots.com.url, 'HELLO.COM');
});

test('DOSBox executable arguments reach the DOS guest command tail', async () => {
    const config = fromDosboxConf('[autoexec]\n@call "PRINT.EXE" /q "two words#here" ; comment');
    const {bootMedia} = await activateConfig(config, {fetcher: async () => ({bytes: Uint8Array.of(1)})});
    assert.equal(bootMedia.dosArgs, '/q "two words#here"');
});

test('an executable-only DOSBox 386 profile selects the DOS services boot path', async () => {
    const config = fromDosboxConf('[cpu]\ncputype=386\n[autoexec]\nRUN.COM');
    assert.equal(config.machineConfig, 'dos-service');
    assert.equal(config.bios, null);
    const {bootMedia} = await activateConfig(config, {fetcher: async () => ({bytes: Uint8Array.of(1)})});
    assert.equal(bootMedia.machinePreset, 'dos-service');
    assert.equal(bootMedia.slot, 'com');
});

test('hosted Media Lab references resolve against the manifest origin', async () => {
    const config = fromMediaManifest({machine: 'z80', slots: {cpmsys: '/boot/basic.com'},
        mount: {'NOTES.TXT': '//assets.example/notes.txt'}}, {baseUrl: 'https://media.example/projects/basic/'});
    const loaded = [];
    await activateConfig(config, {fetcher: async ({url}) => { loaded.push(url); return {bytes: Uint8Array.of(1)}; }});
    assert.deepEqual(loaded, ['https://media.example/boot/basic.com', 'https://assets.example/notes.txt']);
    const local = fromMediaManifest({machine: 'z80', slots: {cpmsys: '/boot/basic.com'}});
    assert.equal(local.slots.cpmsys.url, '/boot/basic.com');
});

test('Media Lab floppy checksums in legacy manifest metadata are verified at boot', async t => {
    const config = fromMediaManifest({machine: 'i8086', slots: {floppy: 'boot.img'},
        floppy: {sha256: 'a'.repeat(64)}}, {baseUrl: 'https://media.example/pc/'});
    t.mock.method(globalThis, 'fetch', async () => new Response(Uint8Array.of(1)));
    await assert.rejects(activateConfig(config), /floppy: sha256 mismatch/);
});

test('DOSBox boot opens a quoted floppy image without requiring an imgmount', async () => {
    const config = fromDosboxConf('[autoexec]\n@boot "Disk One #1.img"\nIGNORE.COM');
    const seen = [];
    const {bootMedia} = await activateConfig(config, {fetcher: async ref => {
        seen.push(ref.url);
        return {bytes: Uint8Array.of(1)};
    }});
    assert.deepEqual(seen, ['Disk One #1.img']);
    assert.equal(bootMedia.slot, 'floppy');
    assert.equal(config.slots.com, undefined);
});

test('DOSBox boots the numeric raw floppy slot and preserves its declared geometry', () => {
    const config = fromDosboxConf('[autoexec]\nimgmount 0 "boot disk.img" -fs none -size 512,9,2,40\nboot -l A "boot disk.img"');
    assert.deepEqual(config.slots.floppy, {url: 'boot disk.img', sha256: null,
        geometry: {sectors: 9, heads: 2, cylinders: 40}});
    assert.deepEqual(config.bootOrder, ['floppy']);
});

test('DOSBox numeric drive 0 ejects the A-drive image without affecting the HDD', () => {
    const config = fromDosboxConf('[autoexec]\nimgmount 0 boot.img\nimgmount 2 work.img -t hdd\nimgmount -u 0\nboot -l c');
    assert.equal(config.slots.floppy, undefined);
    assert.equal(config.slots.hdd.url, 'work.img');
    assert.deepEqual(config.bootOrder, ['hdd']);
});

test('DOSBox direct BOOT can retain its floppy while selecting drive C', () => {
    const config = fromDosboxConf('[autoexec]\nimgmount c disk.img\nboot "boot disk.img" -l C');
    assert.equal(config.slots.floppy.url, 'boot disk.img');
    assert.deepEqual(config.bootOrder, ['hdd', 'floppy']);
});

test('DOSBox optical images cannot become bootable HDD slots with either implicit or explicit ISO options', () => {
    for (const mount of [
        'imgmount c install.iso',
        'imgmount c INSTALL.CUE',
        'imgmount c install.img -fs iso',
        'imgmount c install.img -t hdd -fs iso'
    ]) {
        const config = fromDosboxConf(`[autoexec]\n${mount}\nTOOLS.COM`);
        assert.equal(config.slots.hdd, undefined, mount);
        assert.deepEqual(config.bootOrder, ['com'], mount);
    }
});

test('DOSBox DOS boot profiles report missing drives, unsupported flags and multiple disk swaps at import', () => {
    for (const [command, error] of [
        ['boot -l C', /drive C has no supported image/],
        ['boot -l B', /supports drive A or C/],
        ['boot -e cartridge', /boot option -e is unsupported/],
        ['boot first.img second.img', /supports one floppy image/]
    ]) {
        assert.throws(() => fromDosboxConf(`[autoexec]\n${command}`), error);
    }
});

test('raw floppy imports infer the BIOS geometry from the actual byte count', async () => {
    for (const [kib, cylinders, sectors] of [[360, 40, 9], [720, 80, 9], [1200, 80, 15], [1440, 80, 18]]) {
        const bytes = new Uint8Array(kib * 1024);
        const config = fromDosboxConf('[autoexec]\nboot disk.img');
        const {bootMedia} = await activateConfig(config, {fetcher: async () => ({bytes})});
        assert.deepEqual(bootMedia.geometry, {cylinders, heads: 2, sectors, bytesPerSector: 512}, `${kib} KiB`);
    }
});

test('explicit floppy geometry wins when the byte count also matches a common shape', async () => {
    const config = fromDosboxConf('[autoexec]\nimgmount a disk.img -size 512,9,1,80');
    const {bootMedia} = await activateConfig(config, {
        fetcher: async () => ({bytes: new Uint8Array(360 * 1024)})
    });
    assert.deepEqual(bootMedia.geometry, {cylinders: 80, heads: 1, sectors: 9});
});
