// SPDX-License-Identifier: BSD-3-Clause
import downloadBlob from '../download-blob.js';

// Match the native staging command's per-message and total limits.
const chunkSize = 192 * 1024;
const nativeImageLimit = 128 * 1024 * 1024;
const mime = 'application/octet-stream';

function encodeChunk (chunk) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
            const prefix = `data:${mime};base64,`;
            const result = reader.result;
            if (typeof result === 'string' && result.startsWith(prefix) && result.length > prefix.length) {
                resolve(result.slice(prefix.length));
            } else {
                reject(new Error('Could not encode the disk image for native export.'));
            }
        };
        reader.onerror = () => reject(new Error('Could not read the disk image for native export.', {cause: reader.error}));
        reader.onabort = () => reject(new Error('Disk image encoding was interrupted.'));
        reader.readAsDataURL(chunk);
    });
}

export async function saveDiskImage (filename, bytes, isOpen = () => true, {allowBrowserShare = false} = {}) {
    if (!isOpen()) return;
    const binary = ArrayBuffer.isView(bytes) || Object.prototype.toString.call(bytes) === '[object ArrayBuffer]';
    const size = binary ? bytes.byteLength : bytes instanceof Blob ? bytes.size : null;
    if (size === null) throw new TypeError('Disk image export requires binary data.');
    if (!size) throw new RangeError('The disk image is empty.');
    const invoke = window.__TAURI__?.core?.invoke;
    const native = typeof invoke === 'function';
    if (native && size > nativeImageLimit) throw new RangeError('Native disk image export supports up to 128 MiB.');
    const image = new Blob([bytes], {type: mime});
    if (!native) return downloadBlob(filename, image, {allowBrowserShare, isCurrent: isOpen});

    const id = Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');
    let staged = false;
    let finished = false;
    try {
        for (let offset = 0; offset < image.size; offset += chunkSize) {
            if (!isOpen()) return;
            const data = await encodeChunk(image.slice(offset, offset + chunkSize, mime));
            if (!isOpen()) return;
            // A rejected IPC command can still have created a partial file.
            staged = true;
            await invoke('stage_fat_image_chunk', {id, offset, data});
        }
        if (!isOpen()) return;
        const path = await invoke('finish_fat_image_export', {id, filename, size: image.size});
        if (path) {
            if (!isOpen()) return;
            await invoke('plugin:share|share_file', {path, mime});
        }
        finished = true;
    } finally {
        if (staged && !finished) {
            try {
                await invoke('discard_fat_image_export', {id});
            } catch { /* retain the original export failure */ }
        }
    }
}
