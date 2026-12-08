// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {sha256Hex} from '../overlay/scratch-gui/src/lib/bw-machines/activate.js';
import {prepareElksBasic} from '../overlay/scratch-gui/src/lib/bw-machines/elks-basic.js';
import {elksDesmetCode} from '../overlay/scratch-gui/src/lib/bw-machines/elks-desmet-c.js';
import {mikeosBasicCode, mikeosBasicSample} from '../overlay/scratch-gui/src/lib/bw-machines/mikeos-basic.js';
import {gwBasicCode} from '../overlay/scratch-gui/src/lib/bw-machines/gwbasic-dos.js';
import {pcXtFloppy, readLibraryFloppy} from '../overlay/scratch-gui/src/lib/bw-machines/local-floppy.js';
import {preserveDosFloppyFileCase, readDosFloppyFiles, writeDosFloppyFiles, readXkimFatImage, writeXkimFatImage, XKIM_FAT_IMAGE_LIMIT} from '../overlay/scratch-gui/src/lib/bw-machines/kim1-xkim-fat.js';
import {readXkimMedia} from '../overlay/scratch-gui/src/lib/bw-machines/kim1-xkim.js';

const encoder = new TextEncoder();
function makeFat (bits, partition = false) {
    const sectorSize = 512;
    const dataClusters = {12: 64, 16: 4100, 32: 65530}[bits];
    const fatSectors = Math.ceil((dataClusters + 2) * bits / 8 / sectorSize);
    const isFat32 = bits === 32;
    const reserved = isFat32 ? 32 : 1;
    const rootEntries = isFat32 ? 0 : 80;
    const rootSectors = rootEntries / 16;
    const fatCopies = isFat32 ? 2 : 1;
    const rootSector = reserved + fatSectors * fatCopies;
    const volumeSectors = rootSector + rootSectors + dataClusters;
    const start = partition ? 4 * sectorSize : 0;
    const bytes = new Uint8Array(start + volumeSectors * sectorSize);
    const view = new DataView(bytes.buffer);
    const word = (offset, value) => view.setUint16(start + offset, value, true);
    const long = (offset, value) => view.setUint32(start + offset, value, true);
    if (partition) {
        const entry = 446;
        bytes[entry + 4] = 6;
        view.setUint32(entry + 8, start / sectorSize, true);
        view.setUint32(entry + 12, volumeSectors, true);
        view.setUint16(510, 0xaa55, true);
    }
    bytes.set([0xeb, 0x3c, 0x90], start);
    word(11, sectorSize);
    bytes[start + 13] = 1;
    word(14, reserved);
    bytes[start + 16] = fatCopies;
    word(17, rootEntries);
    word(19, isFat32 ? 0 : volumeSectors);
    word(22, isFat32 ? 0 : fatSectors);
    word(510, 0xaa55);
    if (isFat32) {
        long(32, volumeSectors);
        long(36, fatSectors);
        word(40, 0x81);
        long(44, 2);
    }
    const clusterOffset = cluster => (rootSector + rootSectors + cluster - 2) * sectorSize;
    const fat = (cluster, value) => {
        const offset = (reserved + (isFat32 ? fatSectors : 0)) * sectorSize;
        if (isFat32) long(offset + cluster * 4, value);
        else if (bits === 16) word(offset + cluster * 2, value);
        else {
            const pair = offset + cluster + (cluster >> 1);
            const prior = view.getUint16(start + pair, true);
            word(pair, cluster & 1 ? (prior & 15) | value << 4 : (prior & 0xf000) | value);
        }
    };
    const eoc = {12: 0xfff, 16: 0xffff, 32: 0x0fffffff}[bits];
    let directory = rootSector * sectorSize;
    if (isFat32) {
        fat(2, 6);
        fat(6, eoc);
        bytes.fill(0xe5, start + directory, start + directory + sectorSize);
        directory = clusterOffset(6);
    }
    const entry = (index, name, attributes, cluster, size) => {
        const offset = directory + 32 * index;
        bytes.set(encoder.encode(name), start + offset);
        bytes[start + offset + 11] = attributes;
        word(offset + 26, cluster);
        long(offset + 28, size);
    };
    const payload = Uint8Array.from({length: 600}, (_, index) => index & 255);
    fat(3, 7);
    fat(7, eoc);
    bytes.set(payload.subarray(0, sectorSize), start + clusterOffset(3));
    bytes.set(payload.subarray(sectorSize), start + clusterOffset(7));
    entry(0, 'VOLUME     ', 0x08, 0, 0);
    fat(8, eoc);
    entry(1, 'SUBDIR     ', 0x10, 8, 0);
    entry(2, 'LONGNAME   ', 0x0f, 0, 0);
    fat(9, eoc);
    entry(3, 'HELLO~1 TXT', 0x20, 9, 1);
    entry(4, 'PROGRAM BIN', 0x20, 3, 600);
    fat(10, eoc);
    entry(5, 'EMPTY      ', 0x20, 10, 0);
    return {bytes, payload, fat, entry, eoc, start, clusterOffset};
}

for (const [bits, partition] of [[12, false], [16, true], [32, false]]) {
    test(`xKIM reads fragmented FAT${bits} root files ${partition ? 'inside an MBR partition' : 'from a volume image'}`, () => {
        const {bytes, payload} = makeFat(bits, partition);
        const files = readXkimFatImage(bytes);
        assert.deepEqual(files, [{name: 'PROGRAM.BIN', bytes: payload}, {name: 'EMPTY', bytes: new Uint8Array()}]);
        files[0].bytes[1] = 0;
        assert.equal(readXkimFatImage(bytes)[0].bytes[1], 1);
    });
}

test('xKIM rejects broken FAT chains, truncated disks, duplicate names and files over the guest limit', () => {
    const {bytes, fat, entry, eoc} = makeFat(12);
    fat(7, 3);
    assert.throws(() => readXkimFatImage(bytes), /invalid cluster chain for PROGRAM/);
    fat(3, eoc);
    assert.throws(() => readXkimFatImage(bytes), /truncated cluster chain for PROGRAM/);
    fat(3, 7);
    fat(7, eoc);
    entry(5, 'PROGRAM BIN', 0x20, 3, 600);
    assert.throws(() => readXkimFatImage(bytes), /duplicate filename PROGRAM/);
    entry(5, 'BIG     BIN', 0x20, 3, 65537);
    assert.throws(() => readXkimFatImage(bytes), /64 KiB file limit/);
    assert.throws(() => readXkimFatImage(bytes.subarray(0, 2048)), /valid FAT12/);
});

test('xKIM media validates image limits before reading and loads the extracted files', async () => {
    const rom = new Blob([new Uint8Array(8192)]);
    const {bytes, payload} = makeFat(12);
    const media = await readXkimMedia(rom, [], new Blob([bytes]));
    assert.deepEqual(media.files[0].bytes, payload);
    await assert.rejects(readXkimMedia(rom, [new File([], 'HELLO.TXT')], new Blob([bytes])), /either a single FAT image/);
    await assert.rejects(readXkimMedia(rom, [], {size: XKIM_FAT_IMAGE_LIMIT + 1}), /128 MiB/);
    await assert.rejects(readXkimMedia(rom, [], new Blob([new Uint8Array(512)])), /valid FAT12/);
});

test('xKIM requires an unambiguous primary FAT partition and enforces the file-count quota', () => {
    const {bytes: partitioned} = makeFat(16, true);
    partitioned.set(partitioned.subarray(446, 462), 462);
    assert.throws(() => readXkimFatImage(partitioned), /single primary FAT partition/);

    const {bytes, entry} = makeFat(12);
    for (let index = 0; index < 65; index++) {
        entry(index, `FILE${String(index).padStart(4, '0')}TXT`, 0x20, 0, 0);
    }
    assert.throws(() => readXkimFatImage(bytes), /exceed 64 files/);
});

for (const [bits, partition] of [[12, false], [16, true], [32, false]]) {
    test(`xKIM saves changed and new files into a copy of FAT${bits}`, () => {
        const {bytes, start, clusterOffset, entry} = makeFat(bits, partition);
        entry(6, 'OTHER   TXT', 0x20, 0, 0);
        const before = bytes.slice();
        const files = [
            {name: 'PROGRAM.BIN', bytes: Uint8Array.of(42)},
            {name: 'EMPTY', bytes: Uint8Array.of(43)},
            {name: 'ADDED.HEX', bytes: new Uint8Array(900).fill(0xf3)}
        ];
        const updated = writeXkimFatImage(bytes, files);
        const result = new Map(readXkimFatImage(updated).map(file => [file.name, file.bytes]));
        const expected = new Map(files.map(file => [file.name, file.bytes]));
        expected.set('OTHER.TXT', new Uint8Array());
        assert.deepEqual(result, expected);
        assert.deepEqual(bytes, before);
        assert.deepEqual(updated.subarray(0, start + 512), before.subarray(0, start + 512));
        const directory = start + clusterOffset(8);
        assert.deepEqual(updated.subarray(directory, directory + 1024), before.subarray(directory, directory + 1024));
        assert.deepEqual(writeXkimFatImage(updated, readXkimFatImage(updated)), updated);
    });
}

test('xKIM grows a full FAT32 root across clusters and updates valid FSInfo hints', () => {
    const {bytes, entry} = makeFat(32);
    const disk = new DataView(bytes.buffer);
    disk.setUint16(48, 1, true);
    disk.setUint16(50, 6, true);
    for (const offset of [512, 7 * 512]) {
        disk.setUint32(offset, 0x41615252, true);
        disk.setUint32(offset + 484, 0x61417272, true);
        disk.setUint32(offset + 488, 65500, true);
        disk.setUint32(offset + 492, 2, true);
        disk.setUint32(offset + 508, 0xaa550000, true);
    }
    for (let index = 6; index < 16; index++) entry(index, `FILE000${index % 10}TXT`, 0x20, 0, 0);
    // Fill deleted slots in the previous root cluster with a volume entry, so there are no free slots.
    const firstRootOffset = (32 + 2 * Math.ceil(65532 * 4 / 512)) * 512;
    for (let offset = firstRootOffset; offset < firstRootOffset + 512; offset += 32) {
        bytes[offset] = 65;
        bytes[offset + 11] = 8;
    }
    const added = {name: 'NEW.TXT', bytes: Uint8Array.of(1)};
    const updated = writeXkimFatImage(bytes, [added]);
    const result = new DataView(updated.buffer);
    for (const offset of [512, 7 * 512]) {
        assert.equal(result.getUint32(offset + 488, true), 65521);
        assert.equal(result.getUint32(offset + 492, true), 11);
    }
    assert.deepEqual(readXkimFatImage(updated).at(-1), added);
});

test('xKIM leaves the original untouched if the directory is full or the replacement shares a cluster', () => {
    const {bytes, entry, fat} = makeFat(12);
    const changed = {name: 'PROGRAM.BIN', bytes: new Uint8Array()};
    entry(6, 'CROSSLNKBIN', 0x20, 7, 88);
    const crossed = bytes.slice();
    assert.throws(() => writeXkimFatImage(bytes, [changed]), /share allocated clusters/);
    assert.deepEqual(bytes, crossed);
    entry(6, 'ALLOCATED  ', 0x08, 0, 0);
    for (let index = 7; index < 80; index++) entry(index, 'ALLOCATED  ', 0x08, 0, 0);
    assert.throws(() => writeXkimFatImage(bytes, [{name: 'SAVE.HEX', bytes: Uint8Array.of(1)}]), /root directory is full/);
    for (let cluster = 2; cluster <= 65; cluster++) {
        if (![3, 7, 8, 9].includes(cluster)) fat(cluster, 0xff7);
    }
    assert.throws(() => writeXkimFatImage(bytes, [{...changed, bytes: new Uint8Array(1100)}]), /not enough free space/);
});

function mountXtFixture (title, fatBytes) {
    // Match the declared drive capacity while keeping the small FAT volume.
    const bytes = new Uint8Array(1440 * 1024);
    bytes.set(fatBytes);
    return pcXtFloppy({title, bytes, cylinders: 80, sectors: 18});
}

test('GW-BASIC opens its original listing, then replaces only PROG.BAS in a fresh FAT12 disk', () => {
    const {bytes} = makeFat(12);
    const floppy = writeDosFloppyFiles(bytes, [{name: 'PROG.BAS', bytes: encoder.encode('10 PRINT 91\r\n')}]);
    const media = mountXtFixture('GW-BASIC', floppy);
    const program = gwBasicCode(media);
    assert.equal(program.text, '10 PRINT 91\n');
    assert.equal(program.basicProfile.id, 'gwbasic-dos');
    const edited = program.rebuild('10 PRINT 140\r\n20 END\n');
    assert.equal(edited.config, media.config);
    const readDisk = media => readDosFloppyFiles(media.fetcher(media.config.slots.floppy).bytes);
    const readSource = files => new TextDecoder().decode(files.find(file => file.name === 'PROG.BAS').bytes);
    const originalFiles = readDisk(media);
    const editedFiles = readDisk(edited);
    assert.equal(readSource(originalFiles), '10 PRINT 91\r\n');
    assert.equal(readSource(editedFiles), '10 PRINT 140\r\n20 END\r\n');
    assert.deepEqual(editedFiles.filter(file => file.name !== 'PROG.BAS'), originalFiles.filter(file => file.name !== 'PROG.BAS'));
    assert.throws(() => gwBasicCode(mountXtFixture('Missing sample', bytes)), /missing PROG[.]BAS/);
    assert.throws(() => program.rebuild(' '), /nonempty/);
    assert.throws(() => program.rebuild('END '.repeat(4097)), /16 KiB/);
    assert.throws(() => program.rebuild('10 PRINT "Grüße"'), /plain ASCII/);
    assert.throws(() => program.rebuild(program.text, AbortSignal.abort()), {name: 'AbortError'});
});

test('ELKS BASIC prepares and reopens a lesson floppy while preserving guest files', async () => {
    const {bytes} = makeFat(12);
    bytes.set(encoder.encode('ELKSFAT1'), 3);
    const stock = writeDosFloppyFiles(bytes, [{name: 'BOOTOPTS', bytes: encoder.encode('dmesg=1\n')}]);
    const config = {title: 'ELKS BASIC', quirks: ['at-floppy-drive-type'], slots: {floppy: {
        url: 'https://example.test/elks.img', sha256: 'a'.repeat(64),
        geometry: {cylinders: 1, heads: 1, sectors: stock.length / 512, bytesPerSector: 512}
    }}};
    const fetchDisk = async ref => {
        assert.equal(ref, config.slots.floppy);
        return {bytes: stock};
    };
    const disk = media => media.fetcher(media.config.slots.floppy).bytes;
    const root = media => new Map(readDosFloppyFiles(disk(media)).map(file => [file.name, new TextDecoder().decode(file.bytes)]));
    const lesson = await prepareElksBasic(config, null, null, fetchDisk);
    assert.equal(lesson.code.basicProfile.id, 'elks-basic');
    assert.equal(lesson.config.quirks, config.quirks);
    assert.equal(lesson.config.slots.floppy.url, 'local-media:floppy');
    assert.equal(root(lesson).get('BOOTOPTS'), 'dmesg=1\ninit=/bin/sh /bwstart\n');
    assert.equal(root(lesson).get('BWRUN.BAS'), 'LOAD "/lesson.bas"\nRUN\n');
    assert.equal(root(lesson).get('LESSON.BAS'), lesson.code.text);
    assert.ok(!readDosFloppyFiles(stock).some(file => file.name === 'LESSON.BAS'));
    const edited = lesson.code.rebuild('10 PRINT 42\r\n');
    const saved = writeDosFloppyFiles(disk(edited), [{name: 'NOTES.TXT', bytes: encoder.encode('saved in ELKS')}]);
    const reopened = await prepareElksBasic(config, new Blob([saved]), null, () => assert.fail('Reopen must use the chosen file'));
    assert.equal(reopened.code.text, '10 PRINT 42\n');
    assert.equal(root(reopened.code.rebuild('10 PRINT 49')).get('NOTES.TXT'), 'saved in ELKS');
    assert.throws(() => lesson.code.rebuild('RUN'), /numbered ASCII/);
    assert.throws(() => lesson.code.rebuild('10 ' + 'x'.repeat(253)), /255 characters/);
    assert.throws(() => lesson.code.rebuild('10 PRINT "Grüße"'), /ASCII/);
    assert.throws(() => lesson.code.rebuild(lesson.code.text, AbortSignal.abort()), {name: 'AbortError'});
    await assert.rejects(prepareElksBasic(config, new Blob([stock])), /saved from the ELKS BASIC lesson/);
    await assert.rejects(prepareElksBasic(config, new Blob(['wrong size'])), /ELKS BASIC lesson floppy/);
});

test('DeSmet C stages current Code source on a new XT floppy and preserves guest files', () => {
    const {bytes} = makeFat(12);
    const files = [
        {name: 'DEMO.C', bytes: encoder.encode('int demo;\n')},
        {name: 'C88', bytes: Uint8Array.of(1, 2, 3)},
        {name: 'BWBUILD', bytes: encoder.encode('c88 demo.c PW\n')}
    ];
    const disk = writeDosFloppyFiles(bytes, files);
    const media = mountXtFixture('DeSmet C on ELKS', disk);
    const code = elksDesmetCode(media);
    assert.equal(code.language, 'c');
    assert.equal(code.machine, 'i8086');
    assert.equal(code.text, 'int demo;\n');
    const changed = code.rebuild('int edited;\r\nint second;');
    assert.equal(changed.config, media.config);
    const read = image => new Map(readDosFloppyFiles(image).map(file => [file.name, file.bytes]));
    const edited = read(changed.fetcher(changed.config.slots.floppy).bytes);
    assert.deepEqual(edited.get('DEMO.C'), encoder.encode('int edited;\nint second;\n'));
    for (const {name, bytes: original} of files.slice(1)) assert.deepEqual(edited.get(name), original);
    assert.deepEqual(read(disk).get('DEMO.C'), files[0].bytes);
    const again = code.rebuild('int another;\n');
    assert.deepEqual(read(again.fetcher(again.config.slots.floppy).bytes).get('DEMO.C'), encoder.encode('int another;\n'));
    assert.throws(() => code.rebuild('   '), /nonempty plain ASCII/);
    assert.throws(() => code.rebuild('char café;'), /plain ASCII/);
    const cancelled = new AbortController();
    cancelled.abort();
    assert.throws(() => code.rebuild('int never;', cancelled.signal), {name: 'AbortError'});
    const missing = mountXtFixture('DeSmet C on ELKS', bytes);
    assert.throws(() => elksDesmetCode(missing), /missing DEMO.C/);
});

test('DeSmet retains the mounted work floppy across later changes to its source buffer', () => {
    const disk = writeDosFloppyFiles(makeFat(12).bytes, [
        {name: 'DEMO.C', bytes: encoder.encode('int demo;\n')},
        {name: 'C88', bytes: Uint8Array.of(42)}
    ]);
    const mounted = mountXtFixture('DeSmet C on ELKS', disk);
    const code = elksDesmetCode(mounted);
    mounted.fetcher(mounted.config.slots.floppy).bytes.fill(0);
    const rebuilt = code.rebuild('int edited;');
    const files = new Map(readDosFloppyFiles(rebuilt.fetcher(rebuilt.config.slots.floppy).bytes)
        .map(file => [file.name, file.bytes]));
    assert.deepEqual(files.get('DEMO.C'), encoder.encode('int edited;\n'));
    assert.deepEqual(files.get('C88'), Uint8Array.of(42));
});

test('DeSmet gives a source diagnostic for an invalid editor value', () => {
    const disk = writeDosFloppyFiles(makeFat(12).bytes, [{name: 'DEMO.C', bytes: encoder.encode('int demo;\n')}]);
    const mounted = mountXtFixture('DeSmet C on ELKS', disk);
    assert.throws(() => elksDesmetCode(mounted).rebuild(null), /Use nonempty plain ASCII C source/);
});

test('saved-media validation only applies to an opted-in raw floppy and uses the caller signal', async () => {
    const original = new Uint8Array(1440 * 1024);
    const changed = original.slice();
    changed[0] = 7;
    const controller = new AbortController();
    const seen = [];
    const item = {title: 'Work disk', machine: 'i8086', localFloppy: {
        name: 'work floppy', cylinders: 80, sectors: 18, sha256: await sha256Hex(original)
    }};
    const program = {...item, localFloppy: {...item.localFloppy, verifySaved (bytes, signal) {
        seen.push([bytes[0], signal]);
        if (bytes[0] !== 7) throw new Error('Rejected saved disk');
    }}};
    await readLibraryFloppy(new Blob([original]), program, controller.signal);
    await assert.rejects(readLibraryFloppy(new Blob([changed]), item), /checksum differs/);
    await assert.rejects(readLibraryFloppy(new Blob([changed.slice(1)]), program), /1440 KiB/);
    const accepted = await readLibraryFloppy(new Blob([changed]), program, controller.signal);
    assert.deepEqual(seen, [[7, controller.signal]]);
    assert.deepEqual(accepted.fetcher(accepted.config.slots.floppy).bytes, changed);

    const {default: JSZip} = await import('jszip');
    const zip = new JSZip();
    zip.file('boot.img', changed);
    const archive = await zip.generateAsync({type: 'uint8array', compression: 'DEFLATE'});
    const archived = {...program, localFloppy: {...program.localFloppy,
        archive: {size: archive.length, sha256: await sha256Hex(archive), member: 'boot.img'}}};
    await assert.rejects(readLibraryFloppy(new Blob([archive]), archived), /checksum differs/);
    assert.equal(seen.length, 1);

    changed[0] = 9;
    await assert.rejects(readLibraryFloppy(new Blob([changed]), program), /Rejected saved disk/);
    controller.abort();
    await assert.rejects(readLibraryFloppy(new Blob([changed]), program, controller.signal), {name: 'AbortError'});
    assert.equal(seen.length, 2);
});

test('DOS file extraction can follow a FAT16 directory to a fragmented file', () => {
    const {bytes, payload, clusterOffset} = makeFat(16);
    const offset = clusterOffset(8);
    bytes.set(encoder.encode('NATIVE  EXE'), offset);
    bytes[offset + 11] = 0x20;
    const disk = new DataView(bytes.buffer);
    disk.setUint16(offset + 26, 3, true);
    disk.setUint32(offset + 28, payload.length, true);
    assert.deepEqual(readDosFloppyFiles(bytes, ['SUBDIR']), [{name: 'NATIVE.EXE', bytes: payload}]);
    assert.throws(() => readDosFloppyFiles(bytes, ['SUBDIR', 'MISSING']), /missing directory MISSING/);
});

test('VFAT entries preserve both compiler temporary names through subsequent writes', () => {
    const {bytes} = makeFat(12);
    const initial = writeDosFloppyFiles(bytes, ['CTEMP1', 'CTEMP2'].map(name => ({name, bytes: Uint8Array.of(0x20)})));
    const amended = preserveDosFloppyFileCase(initial, ['CTEMP1', 'CTEMP2']);
    const readAlias = (image, name) => {
        const short = image.findIndex((byte, offset) => offset % 32 === 0 && byte === 0x43 &&
            image.subarray(offset, offset + 11).every((value, index) => value === name.padEnd(11).charCodeAt(index)));
        assert.ok(short >= 32);
        const alias = image.subarray(short - 32, short);
        assert.equal(alias[11], 0x0f);
        return new TextDecoder('utf-16le').decode(alias.subarray(1, 11)) + String.fromCharCode(alias[14]);
    };
    const next = writeDosFloppyFiles(amended, [{name: 'CTEMP1', bytes: Uint8Array.of(72, 73)}]);
    for (const name of ['CTEMP1', 'CTEMP2']) assert.equal(readAlias(next, name), name);
    assert.deepEqual(readDosFloppyFiles(next).find(file => file.name === 'CTEMP1').bytes, Uint8Array.of(72, 73));
});

test('MikeOS BASIC reopens saved source and keeps the other floppy files', () => {
    const {bytes} = makeFat(12);
    const config = {slots: {floppy: {url: 'local-media:floppy'}}};
    const open = floppy => mikeosBasicCode({config, fetcher: () => ({bytes: floppy})});
    const original = open(bytes);
    assert.equal(original.text, mikeosBasicSample);

    const otherFiles = readDosFloppyFiles(bytes);
    const saved = writeDosFloppyFiles(bytes, [{name: 'AUTORUN.BAS', bytes: encoder.encode('PRINT 54\r\nEND\r\n')}]);
    const reopened = open(saved);
    assert.equal(reopened.text, 'PRINT 54\nEND\n');
    const rerun = reopened.rebuild('PRINT 61\nEND');
    const files = readDosFloppyFiles(rerun.fetcher(config.slots.floppy).bytes);
    assert.deepEqual(files.filter(file => file.name !== 'AUTORUN.BAS'), otherFiles);
    assert.equal(new TextDecoder().decode(files.find(file => file.name === 'AUTORUN.BAS').bytes), 'PRINT 61\nEND\n');
    assert.equal(open(saved).text, reopened.text, 'rebuilding must leave the saved image untouched');

    const abort = new AbortController();
    abort.abort();
    assert.throws(() => reopened.rebuild(reopened.text, abort.signal), {name: 'AbortError'});
    const badSource = writeDosFloppyFiles(bytes, [{name: 'AUTORUN.BAS', bytes: encoder.encode('\uFEFFEND')}]);
    assert.throws(() => open(badSource), /plain ASCII/);
});

test('xKIM restores the inspected FAT image name and image bytes across the ROM read', async () => {
    const {bytes} = makeFat(12);
    const image = {name: 'original.img', size: bytes.length, arrayBuffer: () => bytes.buffer};
    const rom = {size: 8192, arrayBuffer () {
        image.name = 'changed.img';
        return new ArrayBuffer(8192);
    }};
    const mounted = await readXkimMedia(rom, [], image);
    assert.equal(mounted.diskImage.name, 'original.img');
    bytes.fill(0);
    assert.equal(readXkimFatImage(mounted.diskImage.source)[0].name, 'PROGRAM.BIN');
});

test('xKIM rejects a valid FAT volume returned at a different extent than the selected file', async () => {
    const {bytes} = makeFat(12);
    const image = {name: 'source.img', size: 512, arrayBuffer: () => bytes.buffer};
    await assert.rejects(readXkimMedia(new Blob([new Uint8Array(8192)]), [], image), error =>
        /size changed/.test(error.cause?.message));
});

test('DOS FAT subdirectory lookup uses the guest’s case-insensitive names', () => {
    const {bytes, clusterOffset} = makeFat(16);
    const offset = clusterOffset(8);
    bytes.set(encoder.encode('README  TXT'), offset);
    bytes[offset + 11] = 0x20;
    assert.deepEqual(readDosFloppyFiles(bytes, ['subDir']), [{name: 'README.TXT', bytes: new Uint8Array()}]);
});

test('DOS FAT subdirectory lookup rejects a malformed path before reporting a missing file', () => {
    const {bytes} = makeFat(16);
    assert.throws(() => readDosFloppyFiles(bytes, ['SUBDIR/OTHER']), /invalid directory name/);
});

test('xKIM FAT read rejects two file entries sharing the same allocated clusters', () => {
    const {bytes, entry} = makeFat(12);
    entry(6, 'SHARED  BIN', 0x20, 3, 600);
    assert.throws(() => readXkimFatImage(bytes), /allocated clusters are shared by SHARED.BIN/);
});

test('DOS FAT reads refuse a file entry that points into its own directory chain', () => {
    const {bytes, fat, eoc, clusterOffset} = makeFat(16);
    const offset = clusterOffset(8);
    bytes.set(encoder.encode('SHARED  BIN'), offset);
    bytes[offset + 11] = 0x20;
    const disk = new DataView(bytes.buffer);
    disk.setUint16(offset + 26, 8, true);
    disk.setUint32(offset + 28, 1, true);
    fat(8, eoc);
    assert.throws(() => readDosFloppyFiles(bytes, ['SUBDIR']), /allocated clusters are shared by SHARED.BIN/);
});

test('xKIM refuses a file that overlaps an allocated FAT32 root cluster after the directory terminator', () => {
    const {bytes, fat, eoc, clusterOffset} = makeFat(32);
    // Keep an unused directory cluster after the first end-of-directory marker.
    fat(6, 12);
    fat(12, eoc);
    bytes[clusterOffset(12)] = 0;
    const offset = clusterOffset(6) + 32 * 6;
    bytes.set(encoder.encode('OVERLAP BIN'), offset);
    bytes[offset + 11] = 0x20;
    const disk = new DataView(bytes.buffer);
    disk.setUint16(offset + 26, 12, true);
    disk.setUint32(offset + 28, 1, true);
    assert.throws(() => readXkimFatImage(bytes), /allocated clusters are shared by OVERLAP.BIN/);
});

test('xKIM refuses a directory and file with the same short name', () => {
    const {bytes, entry} = makeFat(12);
    entry(6, 'SUBDIR     ', 0x20, 0, 0);
    assert.throws(() => readXkimFatImage(bytes), /duplicate filename SUBDIR/);
});

test('xKIM FAT export diagnoses an invalid payload before writing any file', () => {
    const {bytes} = makeFat(12);
    const before = bytes.slice();
    assert.throws(() => writeXkimFatImage(bytes, [{name: 'RESULT.BIN', bytes: [42]}]), /missing binary file data/);
    assert.deepEqual(bytes, before);
});

test('xKIM FAT export validates existing empty files before accepting a no-op', () => {
    const {bytes, entry} = makeFat(12);
    entry(5, 'EMPTY      ', 0x20, 0xff7, 0);
    assert.throws(() => writeXkimFatImage(bytes, [{name: 'EMPTY', bytes: new Uint8Array()}]), /invalid cluster chain/);
});
