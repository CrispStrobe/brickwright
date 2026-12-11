// SPDX-License-Identifier: BSD-3-Clause
import downloadBlob from '../download-blob.js';
import {createKim1Tty} from './kim1-tty.js';
import {kim1T} from './kim1-l10n.js';
import {saveDiskImage} from './disk-image-download.js';
import {readGuestFileBytes} from './guest-file-bytes.js';
import {
    readXkimFatImage, writeXkimFatImage, XKIM_FAT_IMAGE_LIMIT, XKIM_FILE_COUNT, XKIM_FILE_LIMIT,
    XKIM_SHORT_NAME, XKIM_TOTAL_LIMIT
} from './kim1-xkim-fat.js';

export const XKIM_SOURCE = 'https://github.com/CorshamTech/xKIM/tree/0ce44974504514563e86cdf84ac8a9848b8bcdb5';

const romSize = 8192;
const validSize = (size, min, max) => Number.isSafeInteger(size) && size >= min && size <= max;

function admitXkimFiles (files, getSize, locale) {
    const count = files?.length;
    if (!validSize(count, 0, XKIM_FILE_COUNT)) throw new Error(kim1T(locale, 'xkimFilesLimit'));
    const names = new Set();
    let total = 0;
    return Array.from({length: count}, (_, index) => {
        const file = files[index];
        const name = file?.name;
        const size = getSize(file);
        if (typeof name !== 'string' || !XKIM_SHORT_NAME.test(name) ||
            !validSize(size, 0, XKIM_FILE_LIMIT) || names.has(name.toUpperCase())) {
            throw new Error(kim1T(locale, 'xkimFileNames'));
        }
        names.add(name.toUpperCase());
        total += size;
        if (total > XKIM_TOTAL_LIMIT) throw new Error(kim1T(locale, 'xkimFilesLimit'));
        return {file, name, size};
    });
}

async function readXkimFile (file, size, name, locale, signal) {
    try {
        return await readGuestFileBytes(file, size, name, signal);
    } catch (error) {
        signal?.throwIfAborted();
        throw new Error(kim1T(locale, 'xkimReadFailed', {name}), {cause: error});
    }
}

export async function readXkimMedia (romFile, files = [], diskImage, locale = 'en', {signal} = {}) {
    signal?.throwIfAborted();
    if (romFile?.size !== romSize) throw new Error(kim1T(locale, 'xkimRomSize'));
    if (diskImage && files?.length) throw new Error(kim1T(locale, 'xkimMediaChoice'));
    const diskSize = diskImage?.size;
    const diskName = diskImage?.name;
    if (diskImage && !validSize(diskSize, 512, XKIM_FAT_IMAGE_LIMIT)) {
        throw new Error(kim1T(locale, 'xkimImageLimit'));
    }
    const selected = admitXkimFiles(files, file => file?.size, locale);
    const rom = await readXkimFile(romFile, romSize, kim1T(locale, 'xkimRom'), locale, signal);
    signal?.throwIfAborted();
    if (diskImage) {
        const source = await readXkimFile(diskImage, diskSize, diskName || kim1T(locale, 'xkimImage'), locale, signal);
        signal?.throwIfAborted();
        return {rom, files: readXkimFatImage(source), diskImage: {name: diskName, source}};
    }
    const mounted = await Promise.all(selected.map(async ({file, name, size}) =>
        ({name, bytes: await readXkimFile(file, size, name, locale, signal)})));
    signal?.throwIfAborted();
    return {rom, files: mounted};
}

export function createXkimMemoryMap (rom, locale = 'en') {
    if (!(rom instanceof Uint8Array) || rom.length !== romSize) throw new Error(kim1T(locale, 'xkimMemoryRom'));
    const map = new Uint8Array(131072);
    for (let index = 1; index < map.length; index += 2) map[index] = 1;
    // Keep base RAM, RIOTs, the onboard ROM and the hardware reset vectors.
    for (let address = 0x2000; address < 0xe000; address++) map[address * 2 + 1] = 2;
    for (let address = 0xe000; address < 0xfffa; address++) {
        map[address * 2] = rom[address - 0xe000];
        map[address * 2 + 1] = 0;
    }
    return map;
}

export async function createXkimArchive (files, locale = 'en') {
    const selected = admitXkimFiles(files, file =>
        file?.bytes instanceof Uint8Array ? file.bytes.length : undefined, locale);
    const snapshot = selected.map(({file, name}) => ({name, bytes: new Uint8Array(file.bytes)}));
    const {default: JSZip} = await import('jszip');
    const archive = new JSZip();
    for (const {name, bytes} of snapshot) archive.file(name, bytes);
    return archive.generateAsync({type: 'blob', compression: 'STORE'});
}

export function createXkimTerminal ({rom, files, diskImage, timerLine = 'none', locale = 'en'}) {
    return createKim1Tty({
        locale,
        setup: control => {
            control('setMemoryCard', createXkimMemoryMap(rom, locale));
            control('mountCorshamFiles', files);
            control('setCorshamTimerLine', timerLine);
        },
        boot: 'E000 G', bootPrompt: /Extended KIM Monitor[\s\S]*>\s*$/,
        // xKIM takes one key at its main prompt and a line at the file prompt.
        encodeInput: (line, transcript) =>
            !line || /(?:filename|display to console|load from console):\s*$/i.test(transcript) ? line + '\r' : line,
        exportFiles: async (snapshot, isCurrent) => downloadBlob('xkim-files.zip', await createXkimArchive(snapshot, locale),
            {isCurrent}),
        exportImage: diskImage && ((snapshot, isOpen) => {
            const updated = writeXkimFatImage(diskImage.source, snapshot);
            const stem = diskImage.name?.replace(/\.[^.]+$/, '') || 'xkim';
            return saveDiskImage(stem + '-updated.img', updated, isOpen);
        }),
        title: kim1T(locale, 'xkimTerminalTitle'),
        inputLabel: kim1T(locale, 'xkimInput'),
        help: kim1T(locale, 'xkimTerminalHelp') + (diskImage ? ' ' + kim1T(locale, 'xkimSaveHelp') : '')
    });
}
