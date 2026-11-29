// SPDX-License-Identifier: BSD-3-Clause
import {readFreedosGuestPackage} from './freedos-guest.js';

export const djgppDownload = 'https://www.delorie.com/pub/djgpp/current/v2/djdev205.zip';

export const readDjgppCoprocessor = archive => readFreedosGuestPackage(archive, {
    title: 'DJGPP 2.05 development kit', name: 'DJGPP', size: 2509574,
    sha256: '4557dfb6c161d326680ae5fa71f0098ac49425a1b11b90a020b83162eb705dda',
    files: ['bin/emu387.dxe', 'copying.dj', 'copying']
});
