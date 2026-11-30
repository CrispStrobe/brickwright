// SPDX-License-Identifier: BSD-3-Clause
import {defaultImageFetcher} from './activate.js';
import {createKim1Tty} from './kim1-tty.js';
import {kim1T} from './kim1-l10n.js';
const upstream = 'https://github.com/davidgiven/cpm65/releases/download/dev/';
const spiMediaRevision = '7f326bb657f197dd05fc2b2494bafc8905521583';
const spiMedia = {
    url: `https://raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/${spiMediaRevision}/projects/kim1-cpm65/spi-minimal.zip`,
    size: 40686,
    sha256: 'fbc279a0898d48e7832227092519efaee66249467cb40733fdbf046ae45ff450'
};
const floppyMediaRevision = '62e073111afe13a773b944e7119fc40b548ade5b';
const floppyMediaBase = `https://raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/${floppyMediaRevision}/projects/kim1-cpm65/`;

export const kim1CpmProfiles = [
    {id: 'sdcard', label: kim1T('en', 'cpmSpi'), tape: 'bootsd.pap', disk: 'diskimage.raw', mount: 'mountSD',
        hosted: spiMedia, size: 33556529, tapeSize: 952, diskSize: 33554432,
        sha256: '156090198dfda6b4edd82320c80fa05a543f057f0f267c451e85bbcf041fad7d'},
    {id: 'sdshield', label: kim1T('en', 'cpmCorsham'), tape: 'bootsdshield.pap', disk: 'CPM-BOOT.DSK', mount: 'mountCorshamDisk',
        hosted: {url: floppyMediaBase + 'corsham-minimal.zip', size: 8395,
            sha256: 'df3d64b7b56ce6e034e5f1789ee671e173d8be215112b375d16fffd9abae757f'},
        size: 514318, tapeSize: 748, diskSize: 512512,
        sha256: 'cbdba313cc503995d80009b194253cce589cfeed76cc9668a1de2b83a926f0e0'},
    {id: 'k1013', label: kim1T('en', 'cpmK1013'), tape: 'boot.pap', disk: 'diskimage.imd', mount: 'mountK1013',
        hosted: {url: floppyMediaBase + 'k1013-minimal.zip', size: 7814, diskSize: 15354,
            sha256: 'a027acf91c8b2c9cf2feeb07db5c6c0c40a27852bd2c95c70ecc7287d48ac938'},
        size: 426488, tapeSize: 552, diskSize: 425412,
        sha256: '9b3fe45a55136d993f8ec8e8b2e7e235df4b864a27dd549b7702eb6e71083534'}
].map(profile => ({...profile, url: upstream + 'kim-1-' + profile.id + '.zip'}));

export async function readKim1CpmArchive (id, file, locale = 'en') {
    const profile = kim1CpmProfiles.find(entry => entry.id === id);
    if (!profile || file?.size !== profile.size) {
        throw new Error(kim1T(locale, 'cpmPinnedZip'));
    }
    const bytes = await file.arrayBuffer();
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    const hash = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
    if (hash !== profile.sha256) throw new Error(kim1T(locale, 'cpmChecksum'));
    return unpackKim1CpmArchive(profile, bytes, locale);
}

export async function loadKim1CpmMedia (id, file, locale = 'en', signal) {
    signal?.throwIfAborted();
    if (file) return readKim1CpmArchive(id, file, locale);
    const profile = kim1CpmProfiles.find(entry => entry.id === id);
    if (!profile?.hosted) throw new Error(kim1T(locale, 'cpmPinnedZip'));
    const {bytes} = await defaultImageFetcher(profile.hosted, {signal});
    signal?.throwIfAborted();
    if (bytes.length !== profile.hosted.size) throw new Error(kim1T(locale, 'cpmMediaLengths'));
    return unpackKim1CpmArchive(profile, bytes, locale, profile.hosted.diskSize);
}

async function unpackKim1CpmArchive (profile, bytes, locale, diskSize = profile.diskSize) {
    const {default: JSZip} = await import('jszip');
    const archive = await JSZip.loadAsync(bytes);
    const [tape, disk] = await Promise.all([archive.file(profile.tape)?.async('uint8array'),
        archive.file(profile.disk)?.async('uint8array')]);
    if (tape?.length !== profile.tapeSize || disk?.length !== diskSize) {
        throw new Error(kim1T(locale, 'cpmMediaLengths'));
    }
    return {profile, program: new TextDecoder('utf-8', {fatal: true}).decode(tape), disk};
}

export function createKim1CpmTerminal ({profile, program, disk}, locale = 'en') {
    return createKim1Tty({
        locale,
        setup: control => {
            control(profile.mount, profile.id === 'k1013' ? {drive: 0, image: disk} : disk);
            control('loadProgram', program);
        },
        boot: '0200 G', bootPrompt: /CP\/M-65 for the KIM-1[\s\S]*A>\s*$/,
        commandPrompt: /[A-P]>\s*$/,
        title: kim1T(locale, 'cpmTerminalTitle', {drive: profile.label}),
        inputLabel: kim1T(locale, 'cpmInput'),
        help: kim1T(locale, 'cpmHelp')
    });
}
