// SPDX-License-Identifier: BSD-3-Clause
import {downloadGuestWebArtifact, guestWebMedia} from './guest-downloads.js';
import {readGuestFileBytes} from './guest-file-bytes.js';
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

function floppyFormatSpec(format) {
    if (!Object.hasOwn(bootMedia, format)) throw new Error(`Unsupported FreeDOS floppy format: ${format}.`);
    return bootMedia[format];
}

export async function downloadFreedosFloppy (format, signal) {
    signal?.throwIfAborted();
    return downloadGuestWebArtifact(floppyFormatSpec(format).hosted, signal);
}

export const dosText = lines => new TextEncoder().encode([...lines, ''].join('\r\n'));

async function hashMedia(bytes, signal) {
    const hash = await sha256Hex(bytes).catch(error => {
        signal?.throwIfAborted();
        throw error;
    });
    signal?.throwIfAborted();
    return hash;
}

async function openZip(bytes, signal) {
    const {default: JSZip} = await import('jszip');
    signal?.throwIfAborted();
    const archive = await JSZip.loadAsync(bytes);
    signal?.throwIfAborted();
    return archive;
}

async function readFreedosFloppy (file, {size, member, sha256, hosted, legacyHosted}, signal) {
    signal?.throwIfAborted();
    const selectedSize = file?.size;
    if (selectedSize !== size && selectedSize !== archiveBytes) {
        throw new Error(`Choose ${member} or the official FreeDOS 1.4 Floppy Edition ZIP.`);
    }
    let source = await readGuestFileBytes(file, selectedSize, 'selected FreeDOS media', signal);
    let checksum = await hashMedia(source, signal);
    if (source.length === archiveBytes) {
        if (checksum !== archiveHash) throw new Error('The FreeDOS 1.4 ZIP checksum differs.');
        const archive = await openZip(source, signal);
        const image = archive.file(member);
        if (!image) throw new Error(`The FreeDOS 1.4 ZIP is missing ${member}.`);
        source = await image.async('uint8array');
        signal?.throwIfAborted();
        checksum = await hashMedia(source, signal);
    }
    const mediaLabDisk = checksum === hosted.sha256 || checksum === legacyHosted;
    if (source.length !== size || (checksum !== sha256 && !mediaLabDisk)) {
        throw new Error(`The FreeDOS floppy checksum differs. Choose ${member} from the official FreeDOS 1.4 archive.`);
    }
    return source;
}

export async function readFreedosGuestPackage (file, {title, name, size, sha256, directory, files, variants = []}, signal) {
    signal?.throwIfAborted();
    const selectedSize = file?.size;
    const checksums = [{size, sha256}, ...variants].filter(item => item.size === selectedSize)
        .map(item => item.sha256?.toLowerCase()).filter(Boolean);
    if (!checksums.length) throw new Error(`Choose the official ${title} ZIP.`);
    const bytes = await readGuestFileBytes(file, selectedSize, `selected ${name} ZIP`, signal);
    const checksum = await hashMedia(bytes, signal);
    if (!checksums.includes(checksum)) {
        throw new Error(`The ${name} ZIP checksum differs. Choose the official release archive.`);
    }
    const archive = await openZip(bytes, signal);
    const names = new Set();
    const entries = files.map(fileName => {
        const entry = archive.file(directory ? `${directory}/${fileName}` : fileName);
        if (!entry) throw new Error(`The ${name} ZIP is missing ${fileName}.`);
        const dosName = fileName.split('/').pop().toUpperCase();
        if (names.has(dosName)) throw new Error(`The ${name} ZIP would overwrite ${dosName} on the guest disk.`);
        names.add(dosName);
        return {name: dosName, entry};
    });
    const output = await Promise.all(entries.map(async ({name: dosName, entry}) =>
        ({name: dosName, bytes: await entry.async('uint8array')})));
    signal?.throwIfAborted();
    return output;
}

export async function createFreedosGuest (floppy, {title, machine = 'i80386',
    floppyFormat, readFiles, readHardDiskFiles, hardDiskLabel, startup}, signal) {
    signal?.throwIfAborted();
    const format = floppyFormatSpec(freedosGuestFormat(machine, floppyFormat));
    const source = await readFreedosFloppy(floppy, format, signal);
    signal?.throwIfAborted();
    const files = await readFiles(signal);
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
        import('bw-board/experimental/i80386-fat16.js'), readHardDiskFiles(signal)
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
    return {...media, fetcher: (ref, options) => {
        options?.signal?.throwIfAborted();
        return ref.url === 'local-media:hdd' ? {bytes: image} : media.fetcher(ref, options);
    }};
}
