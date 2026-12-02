// SPDX-License-Identifier: BSD-3-Clause
import {defaultImageFetcher, sha256Hex} from './activate.js';
import {createKim1Tty} from './kim1-tty.js';
import {kim1T} from './kim1-l10n.js';
import {saveDiskImage} from './disk-image-download.js';
const upstream = 'https://github.com/davidgiven/cpm65/releases/download/dev/';
const corshamDevelopmentRevision = 'a497e3b36938e9e273fe95ad3ce61df5d0534522';
const developmentRevision = 'ffa863cf74fc249268796fd646d61e5aba4e5c71';
const developmentArchive = (revision, drive) =>
    `https://raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/${revision}/projects/kim1-cpm65/${drive}-development.zip`;

// Boot tracks are identical in each original and minimal disk. They distinguish the
// two floppy interfaces, which otherwise have the same raw geometry.
export const kim1CpmProfiles = [
    {id: 'sdcard', label: kim1T('en', 'cpmSpi'), tape: 'bootsd.pap', disk: 'diskimage.raw', mount: 'mountSD',
        rawBootSize: 8192, rawBootSha256: '03f538657d31512103277e1cf7a2b1de3c9074e1dd590e3e1fed8e73e9d0966c',
        hosted: {url: developmentArchive(developmentRevision, 'spi'), size: 58177,
            sha256: '4eeb6b167722b581205d299d138d27e2f360cacaa6cbc28281fc43f62f028777'},
        size: 33556529, tapeSize: 952, diskSize: 33554432,
        sha256: '156090198dfda6b4edd82320c80fa05a543f057f0f267c451e85bbcf041fad7d'},
    {id: 'sdshield', label: kim1T('en', 'cpmCorsham'), tape: 'bootsdshield.pap', disk: 'CPM-BOOT.DSK', mount: 'mountCorshamDisk',
        hosted: {
            url: developmentArchive(corshamDevelopmentRevision, 'corsham'),
            size: 25985, sha256: '08439c405fe022dd4d5ff3540bb1072425650be07b16289531687c8cbe9a98b0'
        },
        rawBootSize: 6656, rawBootSha256: '36c923ea83761e9aed329d4c2854ff74adfc9bbf550fe38157f8329d7545f754',
        size: 514318, tapeSize: 748, diskSize: 512512,
        sha256: 'cbdba313cc503995d80009b194253cce589cfeed76cc9668a1de2b83a926f0e0'},
    {id: 'k1013', label: kim1T('en', 'cpmK1013'), tape: 'boot.pap', disk: 'diskimage.imd', mount: 'mountK1013',
        hosted: {url: developmentArchive(developmentRevision, 'k1013'), size: 25557, diskSize: 34479,
            sha256: 'dba63f432782941f57d5300d7343be393759df2a607e6ae7ae4df990b699eb36'},
        rawDiskSize: 512512, rawBootSize: 6656,
        rawBootSha256: '45d5dbbeb36cdb281abbfa09d0abbd9950ff967ed6eab86abc11e8d40d647547',
        size: 426488, tapeSize: 552, diskSize: 425412,
        sha256: '9b3fe45a55136d993f8ec8e8b2e7e235df4b864a27dd549b7702eb6e71083534'}
].map(profile => ({...profile, url: upstream + 'kim-1-' + profile.id + '.zip'}));

export async function readKim1CpmArchive (id, file, locale = 'en') {
    const profile = kim1CpmProfiles.find(entry => entry.id === id);
    const archive = [profile, profile?.hosted].find(entry => entry && file?.size === entry.size);
    if (!archive) throw new Error(kim1T(locale, 'cpmPinnedZip'));
    const bytes = await file.arrayBuffer();
    if (await sha256Hex(bytes) !== archive.sha256) throw new Error(kim1T(locale, 'cpmChecksum'));
    return unpackKim1CpmArchive(profile, bytes, locale, archive.diskSize);
}

async function readSavedDisk (profile, file, locale) {
    if (!profile || file.size !== (profile.rawDiskSize ?? profile.diskSize)) {
        throw new Error(kim1T(locale, 'cpmDiskSize'));
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (await sha256Hex(bytes.subarray(0, profile.rawBootSize)) !== profile.rawBootSha256) {
        throw new Error(kim1T(locale, 'cpmDiskBootTrack'));
    }
    return bytes;
}

export async function loadKim1CpmMedia (id, file, locale = 'en', signal, savedImage) {
    signal?.throwIfAborted();
    const profile = kim1CpmProfiles.find(entry => entry.id === id);
    const savedDisk = savedImage && await readSavedDisk(profile, savedImage, locale);
    signal?.throwIfAborted();
    const media = file ? await readKim1CpmArchive(id, file, locale) : await loadHostedDisk(profile, locale, signal);
    signal?.throwIfAborted();
    return savedDisk ? {...media, disk: savedDisk} : media;
}

async function loadHostedDisk (profile, locale, signal) {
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

function mountedDiskImage (machine, drive) {
    switch (drive) {
    case 'sdcard': return machine.sdCard.image;
    case 'sdshield': return machine.corshamDisk.image;
    case 'k1013': return machine.k1013.chip.drives[0].image;
    }
}

function cpmCommandPrompt () {
    let editing = false;
    return output => {
        if (!/[\r\n]/.test(output)) return false;
        if (/[A-P]>[ \t]*$/.test(output)) {
            editing = false;
            return true;
        }
        // ASM also prints lines beginning with > while it is still running.
        if (!/[\r\n]\*?>[ \t]*$/.test(output)) return false;
        if (/^(?:[A-P]:)?BEDIT[ \t\r\n]/i.test(output) &&
            /[\r\n]Basic Text Editor[\r\n]/.test(output)) editing = true;
        return editing;
    };
}

export function createKim1CpmTerminal ({profile, program, disk}, locale = 'en', {prepareDisk, startup} = {}) {
    return createKim1Tty({
        locale,
        setup: (control, machine) => {
            const mount = image => control(profile.mount, profile.id === 'k1013' ? {drive: 0, image} : image);
            mount(disk);
            if (prepareDisk) mount(prepareDisk(mountedDiskImage(machine, profile.id)));
            control('loadProgram', program);
        },
        startup,
        boot: '0200 G', bootPrompt: /CP\/M-65 for the KIM-1[\s\S]*A>\s*$/,
        commandPrompt: cpmCommandPrompt(),
        captureImage: (machine, ready) => {
            if (!ready) throw new Error(kim1T(locale, 'cpmDiskNotReady'));
            return mountedDiskImage(machine, profile.id);
        },
        exportImage: (bytes, isOpen) => saveDiskImage(`cpm65-${profile.id}.img`, bytes, isOpen),
        title: kim1T(locale, 'cpmTerminalTitle', {drive: profile.label}),
        inputLabel: kim1T(locale, 'cpmInput'),
        help: kim1T(locale, 'cpmHelp')
    });
}
