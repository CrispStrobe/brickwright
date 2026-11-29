// SPDX-License-Identifier: BSD-3-Clause
import {defaultImageFetcher, sha256Hex} from './activate.js';

const guestDownloads = {
    'berkeley-logo-dos': ['freedos14'],
    'alice-pascal': ['freedos14'],
    opengem: ['freedos14'],
    'sqlite-dos': ['freedos14', 'sqlite', 'cwsdpmi', 'djgpp205'],
    'dojs-dos': ['freedos14', 'dojs', 'djgpp205'],
    'tpasm-dos': ['freedos14', 'tpasm', 'djgpp205'],
    'grafx2-dos': ['freedos14', 'grafx2', 'cwsdpmi', 'djgpp205', 'cutemouse']
};

const dojsRevision = '46390571a06ee1ef43696464e1df34e496a720ec';
const mediaRevision = 'c84d85eba292ea27665c6851087754b2a33c961b';
const mediaBase = `https://raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/${mediaRevision}/projects/dos-guest-media/`;
export const guestMediaProject = `https://github.com/CrispStrobe/brickwright-media-lab/tree/${mediaRevision}/projects/dos-guest-media`;
export const dojsMediaProject = `https://github.com/CrispStrobe/brickwright-media-lab/tree/${dojsRevision}/projects/dojs-dos`;
export const guestWebMedia = {
    dojs: {url: `https://raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/${dojsRevision}/projects/dojs-dos/dojs-vga.zip`,
        size: 764825, sha256: 'f9330042b84ff41002af8cb0b2b7b4e5b374f27bdfbb2c8e1894207717099c13'},
    freedos14: {file: 'freedos-1200.img', size: 1228800,
        sha256: '54b70edf382fff83110c624319e0994e96fa6c05dd22e17dd5299b75b776a410'},
    sqlite: {file: 'sqlite-dos.zip', size: 1553649,
        sha256: '5abf43570aa91c5d855bd7dc1fc66666c4bf47555cc063e2d853705b669430d8'},
    cwsdpmi: {file: 'cwsdpmi.zip', size: 163241,
        sha256: '6ae65336f780e54dee889b5ac865992cf72738717aff5565ef84ccba3459e141'},
    djgpp205: {file: 'emu387.zip', size: 89901,
        sha256: 'b979185a3628c15c65f72c7d078c45b0d7542af9bbdc3dff090b4f2223c895fc'},
    tpasm: {file: 'tpasm-dos.zip', size: 391454,
        sha256: 'af8798b3bf391d9f9d108422673aa187c762e3adeafc485cc39d21875e2de9a6'},
    grafx2: {file: 'grafx2.zip', size: 2586292,
        sha256: '31c678629ca647a951decda1aa3b39337dd1c9bc40270c2de778b001bb0d8096'},
    cutemouse: {file: 'cutemouse.zip', size: 277435,
        sha256: '1d7f04687bafe20d9313db56d15c9df870c055dc63548aa91488e13dd741d50e'}
};

export const canDownloadGuest = id => Object.hasOwn(guestDownloads, id);
export const canDownloadGuestOnWeb = id => canDownloadGuest(id) &&
    guestDownloads[id].every(artifact => Object.hasOwn(guestWebMedia, artifact));

export async function resolveGuestDownloads (id, localFiles, {invoke, signal, artifacts, web = false} = {}) {
    if (web ? !canDownloadGuestOnWeb(id) : !canDownloadGuest(id) || !invoke) return localFiles;
    const files = [...localFiles];
    // Sequential downloads bound the amount of binary data in transit and
    // let closing Machines prevent further requests and guest activation.
    for (const [index, artifactId] of guestDownloads[id].entries()) {
        signal?.throwIfAborted();
        if (files[index]) continue;
        const {size, sha256, file, url} = (web ? guestWebMedia : artifacts)[artifactId];
        const bytes = web ? (await defaultImageFetcher({url: url || mediaBase + file, sha256}, {signal})).bytes :
            new Uint8Array(await invoke('download_machine_media', {artifactId}));
        signal?.throwIfAborted();
        if (bytes.length !== size || (!web && await sha256Hex(bytes) !== sha256)) {
            throw new Error(`Download checksum differs for ${artifactId}.`);
        }
        files[index] = new Blob([bytes]);
    }
    return files;
}
