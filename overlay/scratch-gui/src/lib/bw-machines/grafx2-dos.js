// SPDX-License-Identifier: BSD-3-Clause
import {readGuestFileBytes} from './guest-file-bytes.js';
import {createFreedosGuest, readFreedosGuestPackage} from './freedos-guest.js';
import {readCwsdpmi, readDjgppCoprocessor} from './freedos-djgpp.js';
import {readCuteMouse} from './freedos-mouse.js';
import {imgEditStarterBmp} from './imgedit-dos.js';

const revision = '4258bdd7dd527b33cb0f4a7486642587af122d59';
export const grafx2Download = `https://raw.githubusercontent.com/deverac/grafx2-dos/${revision}/dist/grafx2.zip`;
export const grafx2License = `https://github.com/deverac/grafx2-dos/blob/${revision}/dos/doc/README.txt`;
const tileName = 'TILE.BMP';

const release = {
    title: 'GrafX2 2.2 for FreeDOS', name: 'GrafX2', size: 2586292,
    sha256: '31c678629ca647a951decda1aa3b39337dd1c9bc40270c2de778b001bb0d8096',
    directory: 'apps/grafx2',
    files: ['bin/grafx2.exe', 'doc/gpl-2_0.txt', 'doc/readme.txt',
        'share/grafx2/gfx2def.ini', 'share/grafx2/gfx2.gif',
        'share/grafx2/skins/skin_cla.png', 'share/grafx2/skins/font_cla.png']
};

const resourcePaths = {
    'GRAFX2.EXE': 'BIN/GRAFX2.EXE',
    'GFX2DEF.INI': 'SHARE/GRAFX2/GFX2DEF.INI',
    'GFX2.GIF': 'SHARE/GRAFX2/GFX2.GIF',
    'SKIN_CLA.PNG': 'SHARE/GRAFX2/SKINS/SKIN_CLA.PNG',
    'FONT_CLA.PNG': 'SHARE/GRAFX2/SKINS/FONT_CLA.PNG'
};

export function grafx2StarterBmp () {
    // Reuse the original 24 × 24 tile. GrafX2 also uses image colors for its
    // toolbars, so include a 16-color palette with contrasting UI shades.
    const starter = imgEditStarterBmp();
    const palette = [
        0x000000, 0x808080, 0xffffff, 0x404040, 0x00e0ff, 0xffb020, 0xef4060, 0x60de70,
        0x103048, 0x9080ff, 0x4080d0, 0xc060b0, 0xe8e070, 0x706048, 0xc0c0c0, 0x506070
    ];
    const headerSize = 54;
    const pixels = headerSize + 4 * palette.length;
    const bytes = new Uint8Array(pixels + 24 * 24);
    const header = new DataView(bytes.buffer);
    bytes.set(starter.subarray(0, headerSize));
    bytes.set(starter.subarray(new DataView(starter.buffer).getUint32(10, true)), pixels);
    header.setUint32(2, bytes.length, true);
    header.setUint32(10, pixels, true);
    header.setUint32(46, palette.length, true);
    palette.forEach((rgb, index) => header.setUint32(headerSize + index * 4, rgb, true));
    return bytes;
}

async function readTile (file, signal) {
    signal?.throwIfAborted();
    const error = 'Choose a bottom-up, uncompressed 8-bit BMP up to 256 × 256.';
    const size = file.size;
    if (!Number.isSafeInteger(size) || size < 54 || size > 128 * 1024) throw new Error(error);
    const bytes = await readGuestFileBytes(file, size, 'selected GrafX2 BMP', signal);
    const header = new DataView(bytes.buffer);
    const width = header.getInt32(18, true);
    const height = header.getInt32(22, true);
    const offset = header.getUint32(10, true);
    const paletteSize = header.getUint32(46, true) || 256;
    if (header.getUint16(0, true) !== 0x4d42 || header.getUint32(14, true) !== 40 ||
        header.getUint16(26, true) !== 1 || header.getUint16(28, true) !== 8 ||
        header.getUint32(30, true) !== 0 || width < 1 || width > 256 || height < 1 || height > 256 ||
        paletteSize > 256 || offset < 54 + 4 * paletteSize || offset + Math.ceil(width / 4) * 4 * height > bytes.length) {
        throw new Error(error);
    }
    return bytes;
}

function useClassicSkin (bytes) {
    // The DOS binary's fallback names are longer than DOS short names.
    // Keep the other original defaults and the original single-byte encoding.
    const ini = Array.from(bytes, byte => String.fromCharCode(byte)).join('')
        .replace(/^  Skin_file = *$/m, '  Skin_file = skin_cla.png')
        .replace(/^  Font_file = *$/m, '  Font_file = font_cla.png');
    return Uint8Array.from(ini, char => char.charCodeAt(0));
}

export async function createGrafx2Machine (floppy, signal, archive, extender, coprocessor, mouse, savedTile) {
    const tile = savedTile ? await readTile(savedTile, signal) : grafx2StarterBmp();
    const media = await createFreedosGuest(floppy, {
        title: 'GrafX2 (DOS)',
        hardDiskLabel: 'GRAFX2 LAB',
        readFiles: async () => [{name: tileName, bytes: tile}],
        async readHardDiskFiles () {
            const [program, [binary, notice], x87, [driver, mouseNotice]] = await Promise.all([
                readFreedosGuestPackage(archive, release, signal), readCwsdpmi(extender, signal),
                readDjgppCoprocessor(coprocessor, signal), readCuteMouse(mouse, signal)
            ]);
            return [...program.map(file => ({name: resourcePaths[file.name] || file.name,
                bytes: file.name === 'GFX2DEF.INI' ? useClassicSkin(file.bytes) : file.bytes})),
            {...binary, name: 'CWSDPMI.EXE'}, notice, ...x87, driver, {...mouseNotice, name: 'CTMOUSE.LIC'}];
        },
        startup: ['C:', 'SET LFN=N', 'SET 387=N', 'SET EMU387=C:\\EMU387.DXE', 'CWSDPMI -p -s-', 'CTMOUSE /P',
            'A:', `C:\\BIN\\GRAFX2.EXE /mode 320x200 ${tileName}`]
    }, signal);
    media.config.widgets[0].name = 'GrafX2 · VGA';
    media.config.widgets[0].config.floppyExportFile = tileName;
    return media;
}
