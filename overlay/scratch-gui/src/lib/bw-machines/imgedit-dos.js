// SPDX-License-Identifier: BSD-3-Clause
import {createFreedosGuest, readFreedosGuestPackage} from './freedos-guest.js';

export const imgEditDownload = 'https://www.ibiblio.org/pub/micro/pc-stuff/freedos/files/repositories/1.4/apps/imgedit.zip';
export const imgEditLicenseUrl = 'https://gitlab.com/DangerApps/imgedit/-/blob/main/LICENSE';
export const cuteMouseDownload = 'https://cutemouse.sourceforge.net/download/cutemouse21b4.zip';

const imgEdit = {
    title: 'FreeDOS ImgEdit 2024-08-06', name: 'ImgEdit', size: 192882,
    sha256: '5bde6fa30f2922f0b7a31c946839f502f5234815584e376f6b5af0c9c026f9a3',
    files: ['BIN/IMGEDIT.EXE']
};
const cuteMouse = {
    title: 'CuteMouse 2.1 beta 4', name: 'CuteMouse', size: 277435,
    sha256: '1d7f04687bafe20d9313db56d15c9df870c055dc63548aa91488e13dd741d50e',
    files: ['bin/ctmouse.exe', 'source/ctmouse/copying']
};

export function imgEditStarterBmp () {
    // Windows 3.1 BITMAPINFOHEADER, 8-bit indexed, bottom-up rows.
    const width = 24;
    const height = 24;
    const paletteOffset = 54;
    const paletteSize = 2;
    const pixelsOffset = paletteOffset + paletteSize * 4;
    const bytes = new Uint8Array(pixelsOffset + width * height);
    const view = new DataView(bytes.buffer);
    bytes.set([0x42, 0x4d]);
    view.setUint32(2, bytes.length, true);
    view.setUint32(10, pixelsOffset, true);
    view.setUint32(14, 40, true);
    view.setInt32(18, width, true);
    view.setInt32(22, height, true);
    view.setUint16(26, 1, true);
    view.setUint16(28, 8, true);
    view.setUint32(34, width * height, true);
    view.setUint32(46, paletteSize, true);
    // Mid-gray matches an entry in ImgEdit’s VGA palette.
    bytes.set([0x80, 0x80, 0x80, 0], paletteOffset + 4);

    const pixel = (x, y) => pixelsOffset + (height - 1 - y) * width + x;
    for (let coord = 8; coord <= 14; coord++) {
        bytes[pixel(coord, 11)] = 1;
        bytes[pixel(11, coord)] = 1;
    }
    return bytes;
}

export function createImgEditMachine (floppy, signal, archive, driver) {
    return createFreedosGuest(floppy, {
        title: 'ImgEdit (DOS)',
        async readFiles () {
            const [editor, mouse] = await Promise.all([
                readFreedosGuestPackage(archive, imgEdit),
                readFreedosGuestPackage(driver, cuteMouse)
            ]);
            return [...editor, ...mouse, {name: 'DOT.BMP', bytes: imgEditStarterBmp()}];
        },
        startup: ['CTMOUSE /P', 'IMGEDIT DOT.BMP']
    }, signal);
}
