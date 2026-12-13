// SPDX-License-Identifier: BSD-3-Clause
import {guestWebMedia} from './guest-downloads.js';
import {readFreedosGuestPackage} from './freedos-guest.js';

export const djgppDownload = 'https://www.delorie.com/pub/djgpp/current/v2/djdev205.zip';

export const readDjgppCoprocessor = (archive, signal) => readFreedosGuestPackage(archive, {
    title: 'DJGPP 2.05 development kit', name: 'DJGPP', size: 2509574,
    sha256: '4557dfb6c161d326680ae5fa71f0098ac49425a1b11b90a020b83162eb705dda',
    variants: [guestWebMedia.djgpp205],
    files: ['bin/emu387.dxe', 'copying.dj', 'copying']
}, signal);

export const cwsdpmiDownload = 'https://www.ibiblio.org/pub/micro/pc-stuff/freedos/files/repositories/1.4/tools/cwsdpmi.zip';
export const readCwsdpmi = (archive, signal) => readFreedosGuestPackage(archive, {
    title: 'FreeDOS CWSDPMI 7a', name: 'CWSDPMI', size: 163241,
    sha256: '6ae65336f780e54dee889b5ac865992cf72738717aff5565ef84ccba3459e141',
    files: ['BIN/CWSDPR0.EXE', 'DOC/CWSDPMI/COPYING.CWS']
}, signal);
