// SPDX-License-Identifier: BSD-3-Clause
import {newMachineConfig} from './machine-config.js';

const profiles = Object.freeze({
    msdos86: {suffix: '.com', slot: 'com', machine: 'i8086', variant: '8086', limit: 0xff00},
    cpm: {suffix: '.com', slot: 'cpmsys', machine: 'z80', variant: 'z80', limit: 0xe400 - 0x0100},
    pc86: {suffix: '.img', slot: 'disk', machine: 'i8086', variant: '8086', limit: 360 * 1024}
});

export async function readLocalCodeProgramBytes (file, target, signal) {
    signal?.throwIfAborted();
    const profile = Object.hasOwn(profiles, target) && profiles[target];
    if (!profile) throw new Error('Choose a supported program target.');
    const {suffix, limit} = profile;
    if (!file?.name?.toLowerCase().endsWith(suffix)) throw new Error(`Choose a ${suffix.toUpperCase()} file.`);
    const size = file.size;
    if (!Number.isSafeInteger(size) || size < 1 || size > limit || (target === 'pc86' && size !== limit)) {
        throw new Error(target === 'pc86' ? 'Choose a 360 KiB PC/XT boot image.' :
            `The .COM program must be between 1 and ${limit} bytes.`);
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    signal?.throwIfAborted();
    if (bytes.length !== size) throw new Error('The program file size changed while reading it.');
    if (target === 'pc86') {
        if (bytes[510] !== 0x55 || bytes[511] !== 0xaa) throw new Error('The floppy has no valid boot sector.');
    } else {
        const header = String.fromCharCode(...bytes.subarray(0, 4));
        if (header.startsWith('MZ') || header.startsWith('ZM') || header === '\x7fELF') {
            throw new Error('Choose a raw .COM program for this target.');
        }
    }
    return bytes;
}

export async function readLocalCodeProgram (file, target, signal) {
    const bytes = await readLocalCodeProgramBytes(file, target, signal);
    const {suffix, slot, machine, variant} = profiles[target];
    const url = `local-media:program${suffix}`;
    const config = newMachineConfig({
        title: file.name, machine, executionMode: 'functional', cpu: {variant},
        slots: {[slot]: {url}}, bootOrder: [slot], widgets: [],
        provenance: {source: 'local-program', ...(target === 'cpm' && {cpmLaunch: 'PROGRAM.COM'})}
    });
    return {config, fetcher: ref => {
        if (ref.url !== url) throw new Error('Unexpected local program media.');
        return {bytes};
    }};
}
