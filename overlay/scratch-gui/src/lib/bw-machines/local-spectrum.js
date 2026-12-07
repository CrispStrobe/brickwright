// SPDX-License-Identifier: BSD-3-Clause
import {parseTap} from 'bw-board/zx-tape.js';
import {newMachineConfig} from './machine-config.js';

const romSize = 0x4000;
const romInput = (machine, slot, label) => ({
    slot, label, testId: `bw-mm-${machine}-${slot}`, accept: '.rom,.bin', required: true
});
const tapeInput = machine => ({
    slot: 'tape', label: 'localSpectrumTape', testId: `bw-mm-${machine}-tape`, accept: '.tap'
});

export const localSpectrumMedia = [
    {id: 'local-zx48', title: 'Local ZX Spectrum 48K', titleKey: 'localSpectrum48', machine: 'zx48',
        localSpectrum: true, guestFiles: [
            romInput('zx48', 'rom', 'localSpectrumRom'), tapeInput('zx48')
        ]},
    {id: 'local-zx128', title: 'Local ZX Spectrum 128K', titleKey: 'localSpectrum128', machine: 'zx128',
        localSpectrum: true, guestFiles: [
            romInput('zx128', 'rom0', 'localSpectrumEditorRom'),
            romInput('zx128', 'rom1', 'localSpectrumBasicRom'),
            tapeInput('zx128')
        ]}
];

/** Prepare a local-only, one-shot launch whose file references stay in memory. */
export async function readLocalSpectrum(item, selectedFiles, signal) {
    const slots = {};
    const images = new Map();
    for (const [index, input] of item.guestFiles.entries()) {
        signal?.throwIfAborted();
        const file = selectedFiles[index];
        if (!file && !input.required) continue;
        if (input.required && file?.size !== romSize) {
            throw new Error(`${input.slot.toUpperCase()} needs a 16 KiB Spectrum ROM file.`);
        }
        const bytes = new Uint8Array(await file.arrayBuffer());
        signal?.throwIfAborted();
        if (input.required && bytes.length !== romSize) {
            throw new Error(`${input.slot.toUpperCase()} needs a 16 KiB Spectrum ROM file.`);
        }
        if (input.slot === 'tape') {
            const blocks = parseTap(bytes);
            const payloadLength = blocks.reduce((total, block) => total + block.data.length + 4, 0);
            if (!blocks.length || payloadLength !== bytes.length) {
                throw new Error('Choose a complete Spectrum TAP tape image.');
            }
            let offset = 0;
            for (const [index, {flag, data}] of blocks.entries()) {
                // The raw block holds a two-byte length, the flag, payload and checksum.
                const checksum = bytes[offset + data.length + 3];
                if (data.reduce((xor, byte) => xor ^ byte, flag ^ checksum) !== 0) {
                    throw new Error(`Spectrum TAP block ${index + 1} has a bad checksum.`);
                }
                offset += data.length + 4;
            }
        }
        const url = `local-media:spectrum.${input.slot}`;
        slots[input.slot] = {url};
        images.set(url, bytes);
    }
    const config = newMachineConfig({
        title: item.title, machine: item.machine, executionMode: 'functional', slots,
        bootOrder: [item.guestFiles[0].slot]
    });
    return {config, fetcher: ref => ({bytes: images.get(ref.url)})};
}
