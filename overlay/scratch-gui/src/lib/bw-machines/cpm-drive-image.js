// SPDX-License-Identifier: BSD-3-Clause

// A Controller replacement is checked while the current drive is still live.
// The mounted image must match the geometry and CCP/BDOS that boot this bench.
export async function readCpmDriveImage (file, diskSize, systemBytes) {
    if (!Number.isSafeInteger(diskSize) || diskSize < 1 ||
        !(systemBytes instanceof Uint8Array) || !systemBytes.length || systemBytes.length > diskSize) {
        throw new Error('The active CP/M drive has no valid system tracks to check.');
    }
    if (typeof file?.arrayBuffer !== 'function') throw new Error('Choose a readable CP/M disk image.');
    if (file.size !== diskSize) throw new RangeError(`CP/M disk image must contain ${diskSize} bytes`);
    let buffer;
    try {
        buffer = await file.arrayBuffer();
    } catch (error) {
        throw new Error('Could not read the selected CP/M disk image.', {cause: error});
    }
    if (Object.prototype.toString.call(buffer) !== '[object ArrayBuffer]') {
        throw new Error('The selected CP/M disk image returned no binary data.');
    }
    if (buffer.byteLength !== diskSize) throw new RangeError(`CP/M disk image must contain ${diskSize} bytes`);
    const bytes = new Uint8Array(buffer);
    if (!systemBytes.every((byte, offset) => bytes[offset] === byte)) {
        throw new Error('CP/M disk image has different CCP/BDOS system tracks');
    }
    return bytes;
}

export async function reopenCpmDrive (file, {read, isCurrent, boot, detail}) {
    if (!isCurrent()) return false;
    let bytes;
    try {
        bytes = await read(file);
    } catch (error) {
        if (!isCurrent()) return false;
        throw error;
    }
    if (!isCurrent()) return false;
    return boot({...detail, bytes, cpmDiskImage: true, cpmLaunch: null, cpmFiles: null,
        launchControl: null, codeRoute: null, bootCompletion: null, url: null, startPaused: false,
        romDebugInfo: null, sourceBreakpoints: null});
}
