// SPDX-License-Identifier: BSD-3-Clause
import {defaultImageFetcher, sha256Hex} from './activate.js';
import {localFreedosVgaMachine} from './local-freedos-vga.js';
import {newMachineConfig} from './machine-config.js';

const xtFloppyGeometry = (cylinders, sectors = 9) => ({cylinders, heads: 2, sectors, bytesPerSector: 512});

export function localFloppyMedia (config, bytes) {
    return {config, fetcher: ref => ref.url === 'local-media:floppy' ? {bytes} : defaultImageFetcher(ref)};
}

export function pcXtFloppy ({title, bytes, cylinders, sectors, provenance}) {
    const geometry = xtFloppyGeometry(cylinders, sectors);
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
    const bytes = new Uint8Array(await file.arrayBuffer());
    signal?.throwIfAborted();
    if (bytes.length !== file.size) throw new Error('The floppy image size changed while reading it.');
    return pcXtFloppy({title: file.name, bytes, ...geometry, provenance: {source: 'local-floppy'}});
}

export async function readLibraryFloppy (file, {title, machine, localFloppy}, signal) {
    const {cylinders, sectors = 9, sha256, hostedSha256, bootSectorSha256, name, archive} = localFloppy;
    signal?.throwIfAborted();
    const geometry = xtFloppyGeometry(cylinders, sectors);
    const size = geometry.cylinders * geometry.heads * geometry.sectors * geometry.bytesPerSector;
    const zipped = archive && file?.size === archive.size;
    if (file?.size !== size && !zipped) {
        throw new Error(`Choose the original ${name} (${size / 1024} KiB)${archive ? ' or release ZIP' : ''}.`);
    }
    let bytes = new Uint8Array(await file.arrayBuffer());
    signal?.throwIfAborted();
    if (zipped) {
        if (bytes.length !== archive.size || await sha256Hex(bytes) !== archive.sha256) {
            throw new Error('Release ZIP checksum differs. Choose the original archive.');
        }
        const {default: JSZip} = await import('jszip');
        const zip = await JSZip.loadAsync(bytes);
        bytes = await zip.file(archive.member).async('uint8array');
    }
    const hash = await sha256Hex(bytes);
    const matchesOriginal = hash === sha256 || (!zipped && hash === hostedSha256);
    if (bytes.length !== size || (!matchesOriginal && (zipped || !(localFloppy.verifySaved || bootSectorSha256)))) {
        throw new Error(`${name} checksum differs. Choose the original disk image.`);
    }
    if (!matchesOriginal) {
        if (bootSectorSha256 && await sha256Hex(bytes.subarray(0, 512)) !== bootSectorSha256) {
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
