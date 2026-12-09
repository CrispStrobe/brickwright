// SPDX-License-Identifier: BSD-3-Clause
import {defaultImageFetcher, sha256Hex} from '../bw-machines/activate.js';
import {readGuestFileBytes} from '../bw-machines/guest-file-bytes.js';

export const PDP11_DEVICE = 'pdp11-v7';
export const PDP11_LABEL = 'PDP-11 UNIX V7';
export const PDP11_KIT_URL = 'https://raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/d8b9d8c97f9bb69ef52cdde4b29f76cd256a4dbb/projects/pdp11-unix-v7/uv7swre.zip';
export const PDP11_KIT_SHA256 = '849138fba585723dff7c346d4f5ab3eb3b19dfafcd073ce877cbc099349eb8b6';
export const PDP11_LICENSE = `240 West Center Street
Orem, Utah 84057
801-765-4999 Fax 801-765-4481

January 23, 2002

Dear UNIX® enthusiasts,
Caldera International, Inc. hereby grants a fee free license that includes the rights use, modify and distribute this named
source code, including creating derived binary products created from the source code. The source code for which Caldera
International, Inc. grants rights are limited to the following UNIX Operating Systems that operate on the 16-Bit PDP-11
CPU and early versions of the 32-Bit UNIX Operating System, with specific exclusion of UNIX System III and UNIX
System V and successor operating systems:

     32-bit 32V UNIX
     16 bit UNIX Versions 1, 2, 3, 4, 5, 6, 7
Caldera International, Inc. makes no guarantees or commitments that any source code is available from Caldera
International, Inc.
The following copyright notice applies to the source code files for which this license is granted.
Copyright(C) Caldera International Inc. 2001-2002. All rights reserved.
Redistribution and use in source and binary forms, with or without modification, are permitted provided that the
following conditions are met:
Redistributions of source code and documentation must retain the above copyright notice, this list of conditions and the
following disclaimer. Redistributions in binary form must reproduce the above copyright notice, this list of conditions
and the following disclaimer in the documentation and/or other materials provided with the distribution.
All advertising materials mentioning features or use of this software must display the following acknowledgement:
This product includes software developed or owned by Caldera International, Inc.
Neither the name of Caldera International, Inc. nor the names of other contributors may be used to endorse or promote
products derived from this software without specific prior written permission.
USE OF THE SOFTWARE PROVIDED FOR UNDER THIS LICENSE BY CALDERA INTERNATIONAL, INC.
AND CONTRIBUTORS \`\`AS IS'' AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT
LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR
PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL CALDERA INTERNATIONAL, INC. BE LIABLE FOR
ANY DIRECT, INDIRECT INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES
(INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF
USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF
LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR
OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE
POSSIBILITY OF SUCH DAMAGE.


Very truly yours,
/signed/ Bill Broderick
Bill Broderick
Director, Licensing Services

* UNIX is a registered trademark of The Open Group in the US and other countries.`;
export const PDP11_IMAGE_BYTES = 10 * 1024 * 1024;
export const PDP11_PROGRAM_MAX_BYTES = 50990;
export const PDP11_IMAGE_SHA256 = '235426852d2fdc2b7b3432f46bb2174d579a6e730f84d66f1464a2ae564a1c81';
const blockSize = 512;
const inodeOffset = number => 1024 + (number - 1) * 64;
const program = 'bwrun';

export async function readPdp11Disk (file, signal, {allowSaved = false} = {}) {
    signal?.throwIfAborted();
    if (file?.size !== PDP11_IMAGE_BYTES) {
        throw new Error(allowSaved ? 'Choose a 10 MiB UNIX V7 RL02 disk.' :
            'Choose the original UNIX V7 RL02 image, unix_v7_rl.dsk (10 MiB).');
    }
    const bytes = await readGuestFileBytes(file, PDP11_IMAGE_BYTES, 'UNIX V7 RL02 disk', signal);
    const digest = await sha256Hex(allowSaved ? bytes.subarray(0, blockSize) : bytes);
    signal?.throwIfAborted();
    const expected = allowSaved ? 'e4eae2d0ac57c98d7181e253418ff18a082dafbdc9d240232f095b222fbb1d75' : PDP11_IMAGE_SHA256;
    if (digest !== expected) {
        throw new Error(allowSaved ? 'This disk does not have the UNIX V7 RL02 boot sector.' :
            'The disk differs from the original UNIX V7 RL02 image, unix_v7_rl.dsk.');
    }
    return bytes;
}

export async function downloadPdp11Disk (signal) {
    const {bytes} = await defaultImageFetcher({url: PDP11_KIT_URL, sha256: PDP11_KIT_SHA256}, {signal});
    const {default: JSZip} = await import('jszip');
    signal?.throwIfAborted();
    const zip = await JSZip.loadAsync(bytes);
    signal?.throwIfAborted();
    const entry = zip.file('unix_v7_rl.dsk');
    if (!entry) throw new Error('The Media Lab kit is missing unix_v7_rl.dsk.');
    const disk = await entry.async('uint8array');
    signal?.throwIfAborted();
    return readPdp11Disk(new Blob([disk]), signal);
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
