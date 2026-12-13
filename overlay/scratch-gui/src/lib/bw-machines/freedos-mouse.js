// SPDX-License-Identifier: BSD-3-Clause
import {downloadGuestWebArtifact, guestWebMedia} from './guest-downloads.js';
import {readFreedosGuestPackage} from './freedos-guest.js';

export const cuteMouseDownload = 'https://cutemouse.sourceforge.net/download/cutemouse21b4.zip';
export const readCuteMouse = (archive, signal) => readFreedosGuestPackage(archive, {
    title: 'CuteMouse 2.1 beta 4', name: 'CuteMouse', size: 277435,
    sha256: '1d7f04687bafe20d9313db56d15c9df870c055dc63548aa91488e13dd741d50e',
    files: ['bin/ctmouse.exe', 'source/ctmouse/copying']
}, signal);

export async function loadCuteMouse (archive, signal) {
    signal?.throwIfAborted();
    const source = archive ?? await downloadGuestWebArtifact(guestWebMedia.cutemouse, signal);
    const files = await readCuteMouse(source, signal);
    signal?.throwIfAborted();
    return files;
}
