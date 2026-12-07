// SPDX-License-Identifier: BSD-3-Clause
import {defaultImageFetcher, sha256Hex} from './activate.js';
import {remoteMachineImagesAllowed} from '../distribution-policy.js';
import {newMachineConfig} from './machine-config.js';

const romSize = 0x4000;
const romUrl = 'local-media:opense.rom';

const TZX_SIGNATURE = [0x5a, 0x58, 0x54, 0x61, 0x70, 0x65, 0x21, 0x1a];
const isTzx = bytes => TZX_SIGNATURE.every((byte, index) => bytes[index] === byte);

function validateTap (tape) {
    let offset = 0;
    for (let block = 1; offset < tape.length; block++) {
        const label = `Spectrum TAP block ${block}`;
        if (offset + 2 > tape.length) throw new Error(`${label} is truncated.`);
        const length = tape[offset] | (tape[offset + 1] << 8);
        offset += 2;
        if (length < 2) throw new Error(`${label} has an invalid length.`);
        const end = offset + length;
        if (end > tape.length) throw new Error(`${label} is truncated.`);
        let checksum = 0;
        while (offset < end) checksum ^= tape[offset++];
        if (checksum !== 0) throw new Error(`${label} has a bad checksum.`);
    }
}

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
        // A TAP tape is checked block by block; a TZX file carries its own signature.
        if (slot === 'tape' && !isTzx(bytes)) validateTap(bytes);
        const snapshotSuffix = slot === 'snapshot' ? file.name?.match(/\.(sna|z80)$/i)?.[0].toLowerCase() : undefined;
        const url = `local-media:opense.${slot}${snapshotSuffix || ''}`;
        files.set(url, bytes);
        slots[slot] = {url};
    }
    const config = newMachineConfig({
        title, machine: 'zx48', executionMode: 'functional', bootOrder: ['rom'], slots
    });
    return {config, fetcher: ref => ({bytes: files.get(ref.url)})};
}
