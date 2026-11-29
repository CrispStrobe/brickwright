// SPDX-License-Identifier: BSD-3-Clause
import {sha256Hex} from './activate.js';

const guestDownloads = {
    'sqlite-dos': ['freedos14', 'sqlite', 'cwsdpmi', 'djgpp205'],
    'dojs-dos': ['freedos14', 'dojs', 'djgpp205'],
    'tpasm-dos': ['freedos14', 'tpasm', 'djgpp205'],
    'grafx2-dos': ['freedos14', 'grafx2', 'cwsdpmi', 'djgpp205', 'cutemouse']
};

export const canDownloadGuest = id => Object.hasOwn(guestDownloads, id);

export async function resolveGuestDownloads (id, localFiles, {invoke, signal, artifacts} = {}) {
    if (!canDownloadGuest(id) || !invoke) return localFiles;
    const files = [...localFiles];
    // Sequential downloads bound the amount of binary data in transit and
    // let closing Machines prevent further requests and guest activation.
    for (const [index, artifactId] of guestDownloads[id].entries()) {
        signal?.throwIfAborted();
        if (files[index]) continue;
        const {size, sha256} = artifacts[artifactId];
        const result = await invoke('download_machine_media', {artifactId});
        signal?.throwIfAborted();
        const bytes = new Uint8Array(result);
        if (bytes.length !== size || await sha256Hex(bytes) !== sha256) {
            throw new Error(`Download checksum differs for ${artifactId}.`);
        }
        files[index] = new Blob([bytes]);
    }
    return files;
}
