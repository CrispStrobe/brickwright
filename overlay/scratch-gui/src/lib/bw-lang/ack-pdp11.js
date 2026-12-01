// SPDX-License-Identifier: BSD-3-Clause
import {sha256Hex} from '../bw-machines/activate.js';

export const PDP11_DEVICE = 'pdp11-v7';
export const PDP11_LABEL = 'PDP-11 UNIX V7';
export const PDP11_KIT_URL = 'https://simh.trailing-edge.com/kits/uv7swre.zip';
export const PDP11_IMAGE_BYTES = 10 * 1024 * 1024;
export const PDP11_PROGRAM_MAX_BYTES = 50990;
export const PDP11_IMAGE_SHA256 = '235426852d2fdc2b7b3432f46bb2174d579a6e730f84d66f1464a2ae564a1c81';
const blockSize = 512;
const inodeOffset = number => 1024 + (number - 1) * 64;
const program = 'bwrun';

export async function readPdp11Disk (file) {
    if (file.size !== PDP11_IMAGE_BYTES) throw new Error('Choose the original UNIX V7 RL02 image, unix_v7_rl.dsk (10 MiB).');
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (await sha256Hex(bytes) !== PDP11_IMAGE_SHA256) {
        throw new Error('The disk differs from the original UNIX V7 RL02 image, unix_v7_rl.dsk.');
    }
    return bytes;
}

// The verified RL02 image boots rl2unix. The alternate RK kernel already has
// enough allocated blocks for a V7 executable, so use its slot on a disposable
// copy. The input image, boot files, and V7 free-block list stay intact.
export function validatePdp11Program (executable) {
    if (!(executable instanceof Uint8Array) || executable.length < 16 || executable[0] !== 7 || executable[1] !== 1) {
        throw new Error('Expected a UNIX V7 a.out executable.');
    }
    if (executable.length > PDP11_PROGRAM_MAX_BYTES) {
        throw new Error(`The V7 executable exceeds the RL02 staging slot (${PDP11_PROGRAM_MAX_BYTES} bytes).`);
    }
}

export function stagePdp11Program (disk, executable) {
    validatePdp11Program(executable);
    if (!(disk instanceof Uint8Array) || disk.length !== PDP11_IMAGE_BYTES) throw new Error('Expected a 10 MiB RL02 image.');
    const image = disk.slice();
    const view = new DataView(image.buffer, image.byteOffset, image.byteLength);
    const word = offset => view.getUint16(offset, true);
    const pdpLong = offset => word(offset) * 65536 + word(offset + 2);
    const address = (inode, index) => {
        const offset = inode + 12 + index * 3;
        return image[offset] * 65536 + word(offset + 1);
    };
    const root = inodeOffset(2);
    const rootSize = pdpLong(root + 8);
    if (rootSize > 10 * blockSize || rootSize % 16) throw new Error('The RL02 root directory has an invalid size.');
    const name = new TextEncoder().encode('rkunix\0');
    for (let entry = 0; entry < rootSize; entry += 16) {
        const offset = address(root, Math.floor(entry / blockSize)) * blockSize + entry % blockSize;
        const number = word(offset);
        if (!number || !name.every((byte, index) => image[offset + 2 + index] === byte)) continue;
        const inode = inodeOffset(number);
        const indirect = address(inode, 10) * blockSize;
        for (let index = 0, pos = 0; pos < executable.length; index++, pos += blockSize) {
            const block = index < 10 ? address(inode, index) : pdpLong(indirect + (index - 10) * 4);
            const start = block * blockSize;
            if (block < 2 || start + blockSize > image.length) throw new Error('The RL02 staging slot contains an invalid block.');
            image.fill(0, start, start + blockSize);
            image.set(executable.subarray(pos, pos + blockSize), start);
        }
        view.setUint16(inode + 8, 0, true);
        view.setUint16(inode + 10, executable.length, true);
        image.fill(0, offset + 2, offset + 16);
        image.set(new TextEncoder().encode(program), offset + 2);
        return image;
    }
    throw new Error('The verified V7 disk is missing its staging slot.');
}

export async function runAckPdp11 (disk, executable, {signal, timeoutMs = 120000} = {}) {
    const url = new URL('static/pdp11/v7-browser.mjs', document.baseURI);
    const {runV7InWorker} = await import(/* webpackIgnore: true */ url.href);
    signal?.throwIfAborted();
    return runV7InWorker(stagePdp11Program(disk, executable), program, {signal, timeoutMs});
}
