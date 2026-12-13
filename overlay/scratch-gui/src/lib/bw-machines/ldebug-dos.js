// SPDX-License-Identifier: BSD-3-Clause
import {guestWebMedia} from './guest-downloads.js';
import {createFreedosGuest, readFreedosGuestPackage} from './freedos-guest.js';

export const ldebugManual = 'https://pushbx.org/ecm/doc/ldebug.htm';
export const ldebugDownload = 'https://pushbx.org/ecm/download/ldebug/ldebug10.zip';
const release = {
    title: 'lDebug r10', name: 'lDebug', size: 4302680,
    sha256: '3a44acb4559fec4c65abe9b3971f487d3e18305543975af907e0894a31448821',
    variants: [guestWebMedia.ldebug],
    files: ['bin/ldebugu.com', 'license.txt']
};

// Original BRANCH.ASM assembled by TinyASM 2020-11-27a.
const branchHex = 'b82a003d2a007505ba1901eb03ba2701b409cd21b8004ccd21504154483a' +
    '20455155414c0d0a24504154483a20444946464552454e540d0a24';
export const ldebugBranchProgram = () => Uint8Array.from(branchHex.match(/../g), byte => parseInt(byte, 16));

export function createLdebugMachine (floppy, signal, archive) {
    return createFreedosGuest(floppy, {
        title: 'lDebug (DOS)', machine: 'i80386',
        readFiles: async () => [
            ...await readFreedosGuestPackage(archive, release, signal),
            {name: 'BRANCH.COM', bytes: ldebugBranchProgram()}
        ],
        startup: ['LDEBUGU BRANCH.COM']
    }, signal);
}
