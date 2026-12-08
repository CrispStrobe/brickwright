// SPDX-License-Identifier: BSD-3-Clause
import {defaultImageFetcher, sha256Hex} from './activate.js';
import {localFreedosVgaMachine} from './local-freedos-vga.js';
import {newMachineConfig} from './machine-config.js';

const xtFloppyGeometry = (cylinders, sectors = 9) => ({cylinders, heads: 2, sectors, bytesPerSector: 512});

async function readFloppyBytes(file, signal) {
    signal?.throwIfAborted();
    const expectedSize = file.size;
    let bytes;
    try {
        bytes = new Uint8Array(await file.arrayBuffer());
    } catch (error) {
        signal?.throwIfAborted();
        throw new Error('Could not read the selected floppy file.', {cause: error});
    }
    signal?.throwIfAborted();
    if (bytes.length !== expectedSize) throw new Error('The floppy file size changed while reading it.');
    return bytes;
}

async function floppyHash(bytes, signal) {
    const hash = await sha256Hex(bytes);
    signal?.throwIfAborted();
    return hash;
}

export function localFloppyMedia (config, bytes) {
    return {config, fetcher: (ref, options) => {
        options?.signal?.throwIfAborted();
        return ref.url === 'local-media:floppy' ? {bytes} : defaultImageFetcher(ref, options);
    }};
}

export function pcXtFloppy ({title, bytes, cylinders, sectors, provenance}) {
    const geometry = xtFloppyGeometry(cylinders, sectors);
    if (!Number.isSafeInteger(cylinders) || cylinders < 1 ||
        !Number.isSafeInteger(geometry.sectors) || geometry.sectors < 1 ||
        bytes?.byteLength !== cylinders * geometry.heads * geometry.sectors * geometry.bytesPerSector) {
        throw new Error('PC/XT floppy geometry does not match the disk image size.');
    }
    const config = newMachineConfig({
        title, machine: 'i8086', executionMode: 'functional', machineConfig: 'PCXT8086',
        slots: {floppy: {url: 'local-media:floppy', geometry}},
        bootOrder: ['floppy'], provenance,
        widgets: [{name: 'PC CGA', type: 'simplevga', source: 'video', config: {width: 720, height: 400}}]
    });
    return localFloppyMedia(config, bytes);
}

export async function readLocalXtFloppy (file, signal) {
    signal?.throwIfAborted();
    const geometry = {
        [360 * 1024]: {cylinders: 40, sectors: 9},
        [720 * 1024]: {cylinders: 80, sectors: 9},
        [1200 * 1024]: {cylinders: 80, sectors: 15},
        [1440 * 1024]: {cylinders: 80, sectors: 18}
    }[file?.size];
    if (!geometry) throw new Error('Choose a raw 360 KiB, 720 KiB, 1.2 MB or 1.44 MB floppy image.');
    const bytes = await readFloppyBytes(file, signal);
    return pcXtFloppy({title: file.name, bytes, ...geometry, provenance: {source: 'local-floppy'}});
}

export async function readLibraryFloppy (file, {title, machine, localFloppy}, signal) {
    const {cylinders, sectors = 9, sha256, hostedSha256, bootSectorSha256, name, archive} = localFloppy;
    signal?.throwIfAborted();
    const geometry = xtFloppyGeometry(cylinders, sectors);
    const size = geometry.cylinders * geometry.heads * geometry.sectors * geometry.bytesPerSector;
    const rawSize = file?.size === size;
    const zipSize = archive && file?.size === archive.size;
    if (!rawSize && !zipSize) {
        throw new Error(`Choose the original ${name} (${size / 1024} KiB)${archive ? ' or release ZIP' : ''}.`);
    }
    let bytes = await readFloppyBytes(file, signal);
    let hash = await floppyHash(bytes, signal);
    // A publisher ZIP can have exactly the same extent as the raw image.
    // In that case check the archive identity, filename and ZIP signatures.
    const zipSignature = bytes[0] === 0x50 && bytes[1] === 0x4b &&
        ((bytes[2] === 3 && bytes[3] === 4) || (bytes[2] === 5 && bytes[3] === 6) ||
            (bytes[2] === 7 && bytes[3] === 8));
    const zipped = zipSize && (!rawSize || hash === archive.sha256 || /\.zip$/i.test(file.name || '') || zipSignature);
    if (zipped) {
        if (hash !== archive.sha256) throw new Error('Release ZIP checksum differs. Choose the original archive.');
        const {default: JSZip} = await import('jszip');
        signal?.throwIfAborted();
        const zip = await JSZip.loadAsync(bytes);
        signal?.throwIfAborted();
        const member = zip.file(archive.member);
        if (!member) throw new Error(`Release ZIP is missing ${archive.member}.`);
        bytes = await member.async('uint8array');
        signal?.throwIfAborted();
        hash = await floppyHash(bytes, signal);
    }
    const matchesOriginal = hash === sha256 || (!zipped && hash === hostedSha256);
    if (bytes.length !== size || (!matchesOriginal && (zipped || !(localFloppy.verifySaved || bootSectorSha256)))) {
        throw new Error(`${name} checksum differs. Choose the original disk image.`);
    }
    if (!matchesOriginal) {
        if (bootSectorSha256 && await floppyHash(bytes.subarray(0, 512), signal) !== bootSectorSha256) {
            throw new Error(`${name} checksum differs. The saved floppy boot sector differs.`);
        }
        await localFloppy.verifySaved?.(bytes, signal);
    }
    signal?.throwIfAborted();
    if (machine === 'i80386') {
        return localFloppyMedia(localFreedosVgaMachine({floppy: {size: bytes.length, name: title}}), bytes);
    }
    return pcXtFloppy({title, bytes, cylinders, sectors, provenance: {source: 'local-verified-floppy'}});
}
