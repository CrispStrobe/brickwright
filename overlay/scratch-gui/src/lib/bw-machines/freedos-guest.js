// SPDX-License-Identifier: BSD-3-Clause
import {downloadGuestWebArtifact, guestWebMedia} from './guest-downloads.js';
import {sha256Hex} from './activate.js';
import {writeDosFloppyFiles} from './kim1-xkim-fat.js';
import {localFloppyMedia, pcXtFloppy} from './local-floppy.js';
import {localFreedosVgaMachine} from './local-freedos-vga.js';

export const freedosFloppyZipUrl = 'https://download.freedos.org/1.4/FD14-FloppyEdition.zip';
const archiveBytes = 23624258;
const archiveHash = '45b1fa7c52dd996c3bfa5e352ffcd410781b952a6ad629f15a4c9ec4bbaefc5a';
const bootMedia = {
    '120m': {hosted: guestWebMedia.freedos14, legacyHosted: '54b70edf382fff83110c624319e0994e96fa6c05dd22e17dd5299b75b776a410', size: 1200 * 1024, sectors: 15, member: '120m/x86BOOT.img',
        sha256: '03df6088be016e57a6c44275f5bb9ab0244db71de1360957fd76ba83243b6a77'},
    '720k': {hosted: guestWebMedia.freedos720, size: 720 * 1024, sectors: 9, member: '720k/x86BOOT.img',
        sha256: 'cbca90627b944319f02043bc41f1715ff5366b23e5e8e75aa3ca23bb564e0789'}
};

export const freedosGuestFormat = (machine, floppyFormat) => floppyFormat || (machine === 'i8086' ? '720k' : '120m');

export const downloadFreedosFloppy = (format, signal) => downloadGuestWebArtifact(bootMedia[format].hosted, signal);

export const dosText = lines => new TextEncoder().encode([...lines, ''].join('\r\n'));

async function readFreedosFloppy (file, {size, member, sha256, hosted, legacyHosted}) {
    if (file?.size !== size && file?.size !== archiveBytes) {
        throw new Error(`Choose ${member} or the official FreeDOS 1.4 Floppy Edition ZIP.`);
    }
    let source = new Uint8Array(await file.arrayBuffer());
    if (source.length === archiveBytes) {
        if (await sha256Hex(source) !== archiveHash) throw new Error('The FreeDOS 1.4 ZIP checksum differs.');
        const {default: JSZip} = await import('jszip');
        const archive = await JSZip.loadAsync(source);
        source = await archive.file(member).async('uint8array');
    }
    const checksum = await sha256Hex(source);
    const mediaLabDisk = checksum === hosted.sha256 || checksum === legacyHosted;
    if (source.length !== size || (checksum !== sha256 && !mediaLabDisk)) {
        throw new Error(`The FreeDOS floppy checksum differs. Choose ${member} from the official FreeDOS 1.4 archive.`);
    }
    return source;
}

export async function readFreedosGuestPackage (file, {title, name, size, sha256, directory, files, variants = []}) {
    const possible = [{size, sha256}, ...variants].filter(item => item.size === file?.size);
    if (!possible.length) throw new Error(`Choose the official ${title} ZIP.`);
    const bytes = new Uint8Array(await file.arrayBuffer());
    const checksum = await sha256Hex(bytes);
    if (!possible.some(item => item.size === bytes.length && item.sha256 === checksum)) {
        throw new Error(`The ${name} ZIP checksum differs. Choose the official release archive.`);
    }
    const {default: JSZip} = await import('jszip');
    const archive = await JSZip.loadAsync(bytes);
    return Promise.all(files.map(async fileName => {
        const entry = archive.file(directory ? `${directory}/${fileName}` : fileName);
        if (!entry) throw new Error(`The ${name} ZIP is missing ${fileName}.`);
        return {name: fileName.split('/').pop().toUpperCase(), bytes: await entry.async('uint8array')};
    }));
}

export async function createFreedosGuest (floppy, {title, machine = 'i80386',
    floppyFormat, readFiles, readHardDiskFiles, hardDiskLabel, startup}, signal) {
    signal?.throwIfAborted();
    const format = bootMedia[freedosGuestFormat(machine, floppyFormat)];
    const source = await readFreedosFloppy(floppy, format);
    signal?.throwIfAborted();
    const files = await readFiles();
    signal?.throwIfAborted();
    const bytes = writeDosFloppyFiles(source, [...files,
        {name: 'FDCONFIG.SYS', bytes: dosText([
            'DOS=LOW', 'BUFFERS=20', 'FILES=40',
            'SHELL=\\FREEDOS\\BIN\\COMMAND.COM \\FREEDOS\\BIN /E:2048 /P=\\FDAUTO.BAT'
        ])},
        {name: 'FDAUTO.BAT', bytes: dosText(['@ECHO OFF', ...startup])}
    ]);
    if (machine === 'i8086') {
        return pcXtFloppy({title, bytes, cylinders: 80, sectors: format.sectors, provenance: {source: 'local-freedos-guest'}});
    }
    const floppyMedia = {size: bytes.length, name: title};
    if (!readHardDiskFiles) return localFloppyMedia(localFreedosVgaMachine({floppy: floppyMedia}), bytes);

    const geometry = {cylinders: 306, heads: 4, sectors: 17};
    const [{buildFat16}, hardDiskFiles] = await Promise.all([
        import('bw-board/experimental/i80386-fat16.js'), readHardDiskFiles()
    ]);
    signal?.throwIfAborted();
    const files83 = hardDiskFiles.map(({name, bytes: fileBytes}) => {
        const segments = name.toUpperCase().split('/');
        const [base, extension = ''] = segments.pop().split('.');
        return {name: base.padEnd(8) + extension.padEnd(3), bytes: fileBytes,
            directory: segments.map(segment => segment.padEnd(11))};
    });
    const {image} = buildFat16({geometry, volLabel: hardDiskLabel, files: files83});
    const config = localFreedosVgaMachine({floppy: floppyMedia, hdd: {size: image.length}});
    const media = localFloppyMedia(config, bytes);
    return {...media, fetcher: ref => ref.url === 'local-media:hdd' ? {bytes: image} : media.fetcher(ref)};
}
