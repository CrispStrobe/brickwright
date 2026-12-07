// SPDX-License-Identifier: BSD-3-Clause
import {defaultImageFetcher, sha256Hex} from './activate.js';
import {remoteMachineImagesAllowed} from '../distribution-policy.js';
import {newMachineConfig} from './machine-config.js';
import {validateSpectrumSnapshot, validateSpectrumTape} from './spectrum-file-input.js';

const romSize = 0x4000;
const romUrl = 'local-media:opense.rom';

export async function readOpenSeMedia ({title, localRom}, [romFile, tapeFile, snapshotFile] = [], signal) {
    signal?.throwIfAborted();
    let rom;
    if (!romFile && localRom.url && remoteMachineImagesAllowed()) {
        ({bytes: rom} = await defaultImageFetcher(localRom, {signal}));
        if (rom.length !== romSize) throw new Error('Downloaded OpenSE BASIC ROM must be 16 KiB.');
    } else {
        if (romFile?.size !== romSize) throw new Error('Choose the 16 KiB OpenSE BASIC 3.2.1 ROM.');
        rom = new Uint8Array(await romFile.arrayBuffer());
        if (rom.length !== romSize || await sha256Hex(rom) !== localRom.sha256) {
            throw new Error('OpenSE BASIC ROM checksum differs. Choose the verified 3.2.1 ROM.');
        }
    }
    const files = new Map([[romUrl, rom]]);
    const slots = {rom: {url: romUrl, sha256: localRom.sha256}};
    for (const [slot, file] of [['tape', tapeFile], ['snapshot', snapshotFile]]) {
        signal?.throwIfAborted();
        if (!file) continue;
        const bytes = new Uint8Array(await file.arrayBuffer());
        signal?.throwIfAborted();
        if (!bytes.length || bytes.length !== file.size) {
            throw new Error(`Choose a non-empty Spectrum ${slot} file.`);
        }
        if (slot === 'tape') validateSpectrumTape(bytes, file.name);
        const suffix = slot === 'snapshot' ?
            await validateSpectrumSnapshot(bytes, file.name, 'zx48', signal) : '';
        const url = `local-media:opense.${slot}${suffix}`;
        files.set(url, bytes);
        slots[slot] = {url};
    }
    const config = newMachineConfig({
        title, machine: 'zx48', executionMode: 'functional', bootOrder: ['rom'], slots
    });
    return {config, fetcher: ref => ({bytes: files.get(ref.url)})};
}
