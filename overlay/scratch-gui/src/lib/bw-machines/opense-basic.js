// SPDX-License-Identifier: BSD-3-Clause
import {defaultImageFetcher, sha256Hex} from './activate.js';
import {remoteMachineImagesAllowed} from '../distribution-policy.js';
import {newMachineConfig} from './machine-config.js';
import {readSpectrumFile, SPECTRUM_ROM_BYTES, spectrumFileFetcher, spectrumFileSize,
    spectrumMediaSuffix} from './spectrum-file-input.js';

const romUrl = 'local-media:opense.rom';

export async function readOpenSeMedia ({title, localRom}, [romFile, tapeFile, snapshotFile] = [], signal) {
    signal?.throwIfAborted();
    const {url, sha256} = localRom || {};
    if (typeof sha256 !== 'string' || !/^[a-f0-9]{64}$/i.test(sha256)) {
        throw new Error('OpenSE BASIC requires a checksum-pinned ROM.');
    }
    const pin = sha256.toLowerCase();
    const companions = [['tape', tapeFile], ['snapshot', snapshotFile]].filter(([, file]) => file)
        .map(([slot, file]) => ({
            slot, file, size: spectrumFileSize(file, slot), suffix: spectrumMediaSuffix(slot, file.name)
        }));
    let rom;
    if (!romFile && url && remoteMachineImagesAllowed()) {
        ({bytes: rom} = await defaultImageFetcher({url, sha256: pin, bytes: SPECTRUM_ROM_BYTES}, {signal}));
    } else {
        if (romFile?.size !== SPECTRUM_ROM_BYTES) throw new Error('Choose the 16 KiB OpenSE BASIC 3.2.1 ROM.');
        rom = await readSpectrumFile(romFile, 'rom', signal);
        const checksum = await sha256Hex(rom).catch(error => {
            signal?.throwIfAborted();
            throw error;
        });
        signal?.throwIfAborted();
        if (checksum !== pin) throw new Error('OpenSE BASIC ROM checksum differs. Choose the verified 3.2.1 ROM.');
    }
    const files = new Map([[romUrl, rom]]);
    const slots = {rom: {url: romUrl, sha256: pin, bytes: rom.length}};
    for (const {slot, file, size, suffix} of companions) {
        const bytes = await readSpectrumFile(file, slot, signal, size);
        const reference = `local-media:opense.${slot}${suffix}`;
        files.set(reference, bytes);
        slots[slot] = {url: reference, bytes: size};
    }
    const config = newMachineConfig({
        title, machine: 'zx48', executionMode: 'functional', bootOrder: ['rom'], slots
    });
    return {config, fetcher: spectrumFileFetcher(files)};
}
