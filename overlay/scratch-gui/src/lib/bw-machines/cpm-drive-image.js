// SPDX-License-Identifier: BSD-3-Clause

// A Controller replacement is checked while the current drive is still live.
// The mounted image must match the geometry and CCP/BDOS that boot this bench.
export async function readCpmDriveImage (file, diskSize, systemBytes) {
    if (file.size !== diskSize) throw new RangeError(`CP/M disk image must contain ${diskSize} bytes`);
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (bytes.length !== diskSize) throw new RangeError(`CP/M disk image must contain ${diskSize} bytes`);
    if (!systemBytes.every((byte, offset) => bytes[offset] === byte)) {
        throw new Error('CP/M disk image has different CCP/BDOS system tracks');
    }
    return bytes;
}

export async function reopenCpmDrive (file, {read, isCurrent, boot, detail}) {
    const bytes = await read(file);
    if (!isCurrent()) return false;
    return boot({...detail, bytes, cpmDiskImage: true, cpmLaunch: null, cpmFiles: null,
        launchControl: null, codeRoute: null, bootCompletion: null});
}
