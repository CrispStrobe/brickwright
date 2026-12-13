// SPDX-License-Identifier: BSD-3-Clause
const arrayBufferLength = Object.getOwnPropertyDescriptor(ArrayBuffer.prototype, 'byteLength').get;
const readBlob = globalThis.Blob?.prototype.arrayBuffer;

/** Read the selected extent and take ownership before checksumming or booting it. */
export async function readGuestFileBytes (file, size, label, signal) {
    signal?.throwIfAborted();
    const read = file?.arrayBuffer;
    if (typeof read !== 'function') throw new Error(`Choose a readable ${label} file.`);
    let buffer;
    try {
        buffer = await read.call(file);
    } catch (error) {
        signal?.throwIfAborted();
        throw new Error(`Could not read the ${label} file.`, {cause: error});
    }
    signal?.throwIfAborted();

    let length;
    try {
        length = arrayBufferLength.call(buffer);
    } catch {
        throw new Error(`The ${label} file did not return an ArrayBuffer.`);
    }
    if (length !== size) throw new RangeError(`The ${label} file size changed while reading it.`);
    const bytes = new Uint8Array(buffer);
    // The native Blob method already allocates an ArrayBuffer for this read.
    return read === readBlob ? bytes : bytes.slice();
}
