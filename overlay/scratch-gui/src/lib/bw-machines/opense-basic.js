// SPDX-License-Identifier: BSD-3-Clause
import {sha256Hex} from './activate.js';
import {newMachineConfig} from './machine-config.js';

const romSize = 0x4000;
const romUrl = 'local-media:opense.rom';
const tapeUrl = 'local-media:opense.tap';

export async function readOpenSeMedia ({title, localRom}, [romFile, tapeFile] = [], signal) {
    signal?.throwIfAborted();
    if (romFile?.size !== romSize) throw new Error('Choose the 16 KiB OpenSE BASIC 3.2.1 ROM.');
    const rom = new Uint8Array(await romFile.arrayBuffer());
    if (rom.length !== romSize || await sha256Hex(rom) !== localRom.sha256) {
        throw new Error('OpenSE BASIC ROM checksum differs. Choose the verified 3.2.1 ROM.');
    }
    signal?.throwIfAborted();
    const tape = tapeFile ? new Uint8Array(await tapeFile.arrayBuffer()) : null;
    signal?.throwIfAborted();
    if (tape && (!tape.length || tape.length !== tapeFile.size)) {
        throw new Error('Choose a non-empty Spectrum TAP file.');
    }
    const config = newMachineConfig({
        title, machine: 'zx48', executionMode: 'functional', bootOrder: ['rom'],
        slots: {rom: {url: romUrl, sha256: localRom.sha256}, ...(tape && {tape: {url: tapeUrl}})}
    });
    const files = new Map([[romUrl, rom]]);
    if (tape) files.set(tapeUrl, tape);
    return {config, fetcher: ref => ({bytes: files.get(ref.url)})};
}
