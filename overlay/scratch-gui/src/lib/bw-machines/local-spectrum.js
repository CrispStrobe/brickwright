// SPDX-License-Identifier: BSD-3-Clause
import {newMachineConfig} from './machine-config.js';
import {validateSpectrumSnapshot, validateSpectrumTape} from './spectrum-file-input.js';

const romSize = 0x4000;
const romInput = (machine, slot, label) => ({
    slot, label, testId: `bw-mm-${machine}-${slot}`, accept: '.rom,.bin', required: true
});
const tapeInput = machine => ({
    slot: 'tape', label: 'spectrumTape', testId: `bw-mm-${machine}-tape`, accept: '.tap,.tzx'
});

const snapshotInput = machine => ({
    slot: 'snapshot', label: 'spectrumSnapshot', testId: `bw-mm-${machine}-snapshot`, accept: '.sna,.z80'
});

export const localSpectrumMedia = [
    {id: 'local-zx48', title: 'Local ZX Spectrum 48K', titleKey: 'localSpectrum48', machine: 'zx48',
        localSpectrum: true, guestFiles: [
            romInput('zx48', 'rom', 'localSpectrumRom'), tapeInput('zx48'), snapshotInput('zx48')
        ]},
    {id: 'local-zx128', title: 'Local ZX Spectrum 128K', titleKey: 'localSpectrum128', machine: 'zx128',
        localSpectrum: true, guestFiles: [
            romInput('zx128', 'rom0', 'localSpectrumEditorRom'),
            romInput('zx128', 'rom1', 'localSpectrumBasicRom'),
            tapeInput('zx128'), snapshotInput('zx128')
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
        if (!input.required && (!bytes.length || bytes.length !== file.size)) {
            throw new Error(`Choose a non-empty Spectrum ${input.slot} file.`);
        }
        if (input.slot === 'tape') validateSpectrumTape(bytes, file.name);
        const suffix = input.slot === 'snapshot' ?
            await validateSpectrumSnapshot(bytes, file.name, item.machine, signal) : '';
        const url = `local-media:spectrum.${input.slot}${suffix}`;
        slots[input.slot] = {url};
        images.set(url, bytes);
    }
    const config = newMachineConfig({
        title: item.title, machine: item.machine, executionMode: 'functional', slots,
        bootOrder: [item.guestFiles[0].slot]
    });
    return {config, fetcher: ref => ({bytes: images.get(ref.url)})};
}
