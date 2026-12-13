// SPDX-License-Identifier: BSD-3-Clause

import {readGuestFileBytes} from './guest-file-bytes.js';

// A Controller replacement is checked while the current drive is still live.
// The mounted image must match the geometry and CCP/BDOS that boot this bench.
export async function readCpmDriveImage (file, diskSize, systemBytes, signal) {
    signal?.throwIfAborted();
    if (!Number.isSafeInteger(diskSize) || diskSize < 1 ||
        !(systemBytes instanceof Uint8Array) || !systemBytes.length || systemBytes.length > diskSize) {
        throw new Error('The active CP/M drive has no valid system tracks to check.');
    }
    if (typeof file?.arrayBuffer !== 'function') throw new Error('Choose a readable CP/M disk image.');
    if (file.size !== diskSize) throw new RangeError(`CP/M disk image must contain ${diskSize} bytes`);
    const expectedSystem = systemBytes.slice();
    const bytes = await readGuestFileBytes(file, diskSize, 'CP/M disk image', signal);
    if (!expectedSystem.every((byte, offset) => bytes[offset] === byte)) {
        throw new Error('CP/M disk image has different CCP/BDOS system tracks');
    }
    return bytes;
}

export async function reopenCpmDrive (file, {read, isCurrent, boot, detail, signal}) {
    const current = () => !signal?.aborted && isCurrent();
    if (!current()) return false;
    let bytes;
    try {
        bytes = await read(file, signal);
    } catch (error) {
        if (!current()) return false;
        throw error;
    }
    if (!current()) return false;
    return boot({...detail, bytes, cpmDiskImage: true, cpmLaunch: null, cpmFiles: null,
        launchControl: null, codeRoute: null, bootCompletion: null, url: null, startPaused: false,
        romDebugInfo: null, sourceBreakpoints: null});
}
