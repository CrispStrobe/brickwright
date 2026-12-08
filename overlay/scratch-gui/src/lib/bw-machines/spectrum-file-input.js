// SPDX-License-Identifier: BSD-3-Clause
import {parseTzx} from 'bw-board/zx-tzx.js';

export const SPECTRUM_ROM_BYTES = 16 * 1024;

export function spectrumFileSize (file, slot) {
    const size = file?.size;
    if (slot.startsWith('rom')) {
        if (size !== SPECTRUM_ROM_BYTES) throw new Error(`${slot.toUpperCase()} needs a 16 KiB Spectrum ROM file.`);
    } else if (!Number.isSafeInteger(size) || size < 1) {
        throw new Error(`Choose a non-empty Spectrum ${slot} file.`);
    }
    if (typeof file?.arrayBuffer !== 'function') throw new Error(`Choose a readable Spectrum ${slot} file.`);
    return size;
}

export async function readSpectrumFile (file, slot, signal, size) {
    signal?.throwIfAborted();
    const expectedSize = size ?? spectrumFileSize(file, slot);
    let buffer;
    try {
        buffer = await file.arrayBuffer();
    } catch (error) {
        signal?.throwIfAborted();
        throw new Error(`Could not read the selected Spectrum ${slot} file.`, {cause: error});
    }
    signal?.throwIfAborted();
    if (Object.prototype.toString.call(buffer) !== '[object ArrayBuffer]') {
        throw new Error(`The selected Spectrum ${slot} file returned no binary data.`);
    }
    if (buffer.byteLength !== expectedSize) throw new Error(`The Spectrum ${slot} file size changed while reading it.`);
    return new Uint8Array(buffer);
}

export function spectrumFileFetcher (images) {
    return (ref, {signal} = {}) => {
        signal?.throwIfAborted();
        const bytes = images.get(ref?.url);
        if (!bytes) throw new Error(`Spectrum media is no longer selected: ${ref?.url || 'unknown file'}.`);
        return {bytes: bytes.slice()};
    };
}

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

export function spectrumMediaSuffix (slot, filename, reference = false) {
    if (typeof filename !== 'string') return '';
    const extension = slot === 'tape' ? /\.(tap|tzx)$/i : /\.(sna|z80)$/i;
    let name = reference ? filename.split(/[?#]/, 1)[0].split('/').at(-1) : filename;
    if (reference) {
        try { name = decodeURIComponent(name); } catch { /* use the literal path for a malformed escape */ }
    }
    return name.match(extension)?.[0].toLowerCase() || '';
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
