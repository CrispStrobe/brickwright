// SPDX-License-Identifier: BSD-3-Clause
import {newMachineConfig} from './machine-config.js';
import {readSpectrumFile, spectrumFileFetcher, spectrumFileSize, spectrumMediaSuffix} from './spectrum-file-input.js';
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
export async function readLocalSpectrum(item, selectedFiles = [], signal) {
    signal?.throwIfAborted();
    const {title, machine, guestFiles} = item;
    const bootSlot = guestFiles[0].slot;
    const selection = [];
    for (const [index, {slot, required}] of guestFiles.entries()) {
        const file = selectedFiles[index];
        if (!file && !required) continue;
        const size = spectrumFileSize(file, slot);
        const suffix = required ? '' : spectrumMediaSuffix(slot, file.name);
        selection.push({slot, file, size, url: `local-media:spectrum.${slot}${suffix}`});
    }

    const slots = {};
    const images = new Map();
    for (const {slot, file, size, url} of selection) {
        const bytes = await readSpectrumFile(file, slot, signal, size);
        slots[slot] = {url, bytes: size};
        images.set(url, bytes);
    }
    const config = newMachineConfig({title, machine, executionMode: 'functional', slots, bootOrder: [bootSlot]});
    return {config, fetcher: spectrumFileFetcher(images)};
}
