// SPDX-License-Identifier: BSD-3-Clause
import {defaultImageFetcher, sha256Hex} from './activate.js';

const guestDownloads = {
    'minix-native-cc': ['minixNativeCc'],
    'elks-desmet-c': ['elks092Floppy', 'elks092HardDisk'],
    'relay-room-dos': ['freedos720', 'frotz255'],
    'sopwith-dos': ['freedos14', 'sopwith'],
    'berkeley-logo-dos': ['freedos14'],
    'alice-pascal': ['freedos14'],
    'amb-reader': ['freedos720', 'amb'],
    'tinyasm-dos': ['freedos720', 'tinyasm'],
    opengem: ['freedos14'],
    'sqlite-dos': ['freedos14', 'sqlite', 'cwsdpmi', 'djgpp205'],
    'dojs-dos': ['freedos14', 'dojs', 'djgpp205'],
    'tpasm-dos': ['freedos14', 'tpasm', 'djgpp205'],
    'grafx2-dos': ['freedos14', 'grafx2', 'cwsdpmi', 'djgpp205', 'cutemouse'],
    sudoku86: ['freedos1200', 'sudoku86', 'cutemouse'],
    'imgedit-dos': ['freedos14', 'imgedit', 'cutemouse'],
    'microweb-dos': ['freedos1200', 'microweb'],
    zmiy: ['freedos720', 'zmiy'],
    'uhex-dos': ['freedos1200', 'uhex'],
    'uhex-dos-xt': ['freedos720', 'uhex'],
    'wde-dos': ['freedos14', 'wde'],
    'ldebug-dos': ['freedos14', 'ldebug'],
    'gifsicle-dos': ['freedos14', 'gifsicle', 'cwsdpmi']
};

const dojsRevision = '46390571a06ee1ef43696464e1df34e496a720ec';
export const freedosBootRevision = '23e7838ab732a5f0a1a2c15ebfe468e1bfe31403';
const toolsRevision = 'd45e9f7669735afdebf9cdb1f06ea699d57d9304';
const mediaRevision = 'c84d85eba292ea27665c6851087754b2a33c961b';
const mediaBase = `https://raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/${mediaRevision}/projects/dos-guest-media/`;
export const guestMediaProject = `https://github.com/CrispStrobe/brickwright-media-lab/tree/${freedosBootRevision}/projects/dos-guest-media`;
export const dojsMediaProject = `https://github.com/CrispStrobe/brickwright-media-lab/tree/${dojsRevision}/projects/dojs-dos`;
const toolsBase = `https://raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/${toolsRevision}/projects/dos-guest-media/tools/`;
export const guestWebMedia = {
    sopwith: {url: 'https://raw.githubusercontent.com/fragglet/sdl-sopwith/5f39d553386a1fefa1d5f2fd75c9591826e74fe3/original-files/swauth.zip',
        size: 41262, sha256: 'e8a147911e3f0a1ed70e7914a4a48837a4f42ac3ae99d3c0c5d3a49eafcf6035'},
    imgedit: {url: 'https://raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/bc9ae6b01598cce3eef4472a316cce98f7262e01/projects/imgedit-dos/imgedit.zip',
        size: 192882, sha256: '5bde6fa30f2922f0b7a31c946839f502f5234815584e376f6b5af0c9c026f9a3'},
    frotz255: {url: 'https://www.ifarchive.org/if-archive/infocom/interpreters/frotz/frotz255.zip',
        size: 75550, sha256: '08f4102752f3e0db26d0b61fc8ff62e18a00f6d37eba46f5bd02bf676165f153'},
    wde: {url: toolsBase + 'wde-dos.zip', size: 45521,
        sha256: 'e6fa7c7d2d8d3e064dc8ae18b6bdf7a10c8c010ecf73933d8c4f4b25b9af47a8'},
    ldebug: {url: toolsBase + 'ldebug-dos.zip', size: 133631,
        sha256: '936bd2b52c9daf43aa32fb9e32c85a94ac502593faac530fa06c542f97df9d08'},
    gifsicle: {url: toolsBase + 'gifsicle-dos.zip', size: 218023,
        sha256: 'b250b87618b7b6dc7e5d9404e45dd460261b88141dc8ca2cec16aa9b6d182a8b'},
    dojs: {url: `https://raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/${dojsRevision}/projects/dojs-dos/dojs-vga.zip`,
        size: 764825, sha256: 'f9330042b84ff41002af8cb0b2b7b4e5b374f27bdfbb2c8e1894207717099c13'},
    freedos720: {file: 'freedos-720.img', size: 737280,
        url: `https://raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/${freedosBootRevision}/projects/dos-guest-media/freedos-720.img`,
        sha256: 'd1b2f735daab1adc838653c3cf4cae442d7be0f86b546da178728f3046f9eb93'},
    freedos14: {file: 'freedos-1200.img', size: 1228800,
        url: `https://raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/${freedosBootRevision}/projects/dos-guest-media/freedos-1200.img`,
        sha256: '5feef85e05b161d242f9e816b86d72e16ed24ffe90d5c19cbfc215beb109e7d9'},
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

export async function downloadGuestWebArtifact ({url, file, size, sha256}, signal) {
    const {bytes} = await defaultImageFetcher({url: url || mediaBase + file, sha256}, {signal});
    signal?.throwIfAborted();
    if (bytes.length !== size) throw new Error(`Download size differs for ${file || url}.`);
    return new Blob([bytes]);
}

export async function downloadGuestNativeArtifact (artifactId, {invoke, artifacts, signal}) {
    signal?.throwIfAborted();
    if (!artifacts || !Object.hasOwn(artifacts, artifactId)) throw new Error(`Unknown machine media: ${artifactId}`);
    const {size, sha256} = artifacts[artifactId];
    const bytes = new Uint8Array(await invoke('download_machine_media', {artifactId}));
    signal?.throwIfAborted();
    if (bytes.length !== size || await sha256Hex(bytes) !== sha256) {
        throw new Error(`Download checksum differs for ${artifactId}.`);
    }
    signal?.throwIfAborted();
    return new Blob([bytes]);
}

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
        if (web) {
            files[index] = await downloadGuestWebArtifact(guestWebMedia[artifactId], signal);
            continue;
        }
        files[index] = await downloadGuestNativeArtifact(artifactId, {invoke, artifacts, signal});
    }
    return files;
}
