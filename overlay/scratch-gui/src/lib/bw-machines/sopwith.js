// SPDX-License-Identifier: BSD-3-Clause
import {createFreedosGuest, readFreedosGuestPackage} from './freedos-guest.js';
import {guestWebMedia} from './guest-downloads.js';

export const sopwithDosUrl = guestWebMedia.sopwith.url;
export const sopwithSourceUrl = new URL('gplsrc.zip', sopwithDosUrl).href;
const release = {
    title: 'Sopwith Author’s Edition (DOS)', name: 'Sopwith', size: guestWebMedia.sopwith.size,
    sha256: guestWebMedia.sopwith.sha256,
    directory: 'swauth',
    files: ['swauth.exe', 'GNU General Public License - GNU Project - Free Software Foundation (FSF).html']
};

export function createSopwithMachine (floppy, signal, gameArchive) {
    return createFreedosGuest(floppy, {
        title: release.title,
        machine: 'i8086',
        floppyFormat: '120m',
        readFiles: async () => {
            const [program, notice] = await readFreedosGuestPackage(gameArchive, release, signal);
            return [program, {name: 'COPYING.HTM', bytes: notice.bytes}];
        },
        startup: ['SWAUTH -n -k']
    }, signal);
}
