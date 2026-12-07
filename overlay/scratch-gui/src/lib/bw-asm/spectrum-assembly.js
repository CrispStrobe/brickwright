// SPDX-License-Identifier: BSD-3-Clause
import {newMachineConfig} from '../bw-machines/machine-config.js';

const spectrumModels = {
    zx48: {title: 'ZX Spectrum 48K', slots: ['rom']},
    zx128: {title: 'ZX Spectrum 128K', slots: ['rom0', 'rom1']}
};

const romSize = 0x4000;
const romUrl = 'local-media:spectrum-assembly';
export const SPECTRUM_C_PROFILE = 'sdcc-spectrum';
export const isSpectrumAssemblyTarget = machine => Object.hasOwn(spectrumModels, machine);

/** Mount a standalone reset ROM using the same launch path as the Machine Manager. */
export function spectrumAssemblyMedia (machine, {bytes, listing} = {}) {
    if (!isSpectrumAssemblyTarget(machine)) throw new Error('Choose a ZX Spectrum model for the ROM.');
    if (!(bytes instanceof Uint8Array) || !bytes.length) throw new Error('The assembler produced no Spectrum ROM.');
    // The hosted Z80 linker emits a 32 KiB ROM filled with FF outside the
    // assembled segments. Only the first 16 KiB is ROM on a Spectrum.
    if (bytes.subarray(romSize).some(byte => byte !== 0xff)) {
        throw new Error('Spectrum ROM code and data must fit at addresses 0x0000–0x3FFF.');
    }
    if (bytes[0] === 0xff && !/^\s*000000\s+FF\b/im.test(listing?.asm || '')) {
        throw new Error('Start the Spectrum ROM at 0x0000 so it can run from reset.');
    }
    const rom = new Uint8Array(romSize).fill(0xff);
    rom.set(bytes.subarray(0, romSize));
    const {title, slots} = spectrumModels[machine];
    const config = newMachineConfig({
        title,
        machine,
        executionMode: 'functional',
        slots: Object.fromEntries(slots.map(slot => [slot, {url: romUrl}])),
        bootOrder: [slots[0]]
    });
    // Both 128K ROM pages carry the program. It can switch ROM pages without
    // depending on a copy of the original editor or BASIC ROM.
    // `rom` is the exact 16 KiB page the machine boots, for a source map's image check.
    return {config, rom, fetcher: ref => ref.url === romUrl ? {bytes: rom} : null};
}
