import test from 'node:test';
import assert from 'node:assert/strict';
import {fromDosboxConf} from '../overlay/scratch-gui/src/lib/bw-machines/importers.js';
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
