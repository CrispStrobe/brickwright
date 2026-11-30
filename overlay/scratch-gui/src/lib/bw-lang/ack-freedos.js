// SPDX-License-Identifier: BSD-3-Clause
import {createFreedosGuest, downloadFreedosFloppy, readFreedosGuestPackage} from '../bw-machines/freedos-guest.js';
import {downloadGuestWebArtifact, guestWebMedia} from '../bw-machines/guest-downloads.js';

export function createAckFreedosGuest (bytes, floppy, extender, signal) {
    return createFreedosGuest(floppy, {
        title: 'ACK · FreeDOS 386 (DPMI)',
        async readFiles () {
            const files = await readFreedosGuestPackage(extender, {
                ...guestWebMedia.cwsdpmi,
                name: 'CWSDPMI',
                title: 'FreeDOS CWSDPMI',
                files: ['BIN/CWSDPMI.EXE', 'DOC/CWSDPMI/COPYING.CWS']
            });
            return [...files, {name: 'ACK.EXE', bytes}];
        },
        startup: ['CWSDPMI -p -s-', 'ACK.EXE']
    }, signal);
}

export async function downloadAckFreedosGuest (bytes, signal) {
    const floppy = await downloadFreedosFloppy('120m', signal);
    const extender = await downloadGuestWebArtifact(guestWebMedia.cwsdpmi, signal);
    return createAckFreedosGuest(bytes, floppy, extender, signal);
}
