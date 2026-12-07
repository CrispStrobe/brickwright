// SPDX-License-Identifier: BSD-3-Clause
import {parseTzx} from 'bw-board/zx-tzx.js';

export function validateSpectrumTape (tape, filename) {
    if (!tape.length) throw new Error('Choose a non-empty Spectrum tape file.');
    if (/\.tzx$/i.test(filename) || String.fromCharCode(...tape.subarray(0, 7)) === 'ZXTape!') {
        parseTzx(tape, {standardOnly: true});
        return;
    }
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

export function spectrumMediaSuffix (slot, filename) {
    const extension = slot === 'tape' ? /\.(tap|tzx)$/i : /\.(sna|z80)$/i;
    return filename?.match(extension)?.[0].toLowerCase() || '';
}

export async function validateSpectrumSnapshot (bytes, format, machine, signal) {
    const [{Z80Machine}, {loadSpectrumSnapshot}] = await Promise.all([
        import('bw-board/z80-machine.js'), import('bw-board/zx-z80file.js')
    ]);
    signal?.throwIfAborted();

    // Exercise the same decoder as boot on a temporary machine. Machines
    // can report errors before it replaces the currently running guest.
    const preview = new Z80Machine(machine === 'zx128' ? {zx128: true} : {ula: true}, {});
    try {
        loadSpectrumSnapshot(preview, bytes, format);
    } catch (error) {
        throw new Error(`Spectrum snapshot: ${error.message}`, {cause: error});
    }
}
