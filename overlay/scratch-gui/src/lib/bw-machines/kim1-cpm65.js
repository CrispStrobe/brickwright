// SPDX-License-Identifier: BSD-3-Clause
import {defaultImageFetcher, sha256Hex} from './activate.js';
import {createKim1Tty} from './kim1-tty.js';
import {kim1T} from './kim1-l10n.js';
import {readGuestFileBytes} from './guest-file-bytes.js';
import {saveDiskImage} from './disk-image-download.js';
import {readAsmWorkspaceDisk, readPascalWorkspaceDisk} from './kim1-pascal-disk.js';
import {stageSourceDisk} from './cpm65-media/stage-source.mjs';
const upstream = 'https://github.com/davidgiven/cpm65/releases/download/dev/';
const corshamDevelopmentRevision = 'a497e3b36938e9e273fe95ad3ce61df5d0534522';
const developmentRevision = 'ffa863cf74fc249268796fd646d61e5aba4e5c71';
const floppyPascalRevision = '63dc1e8de3d99cf2c40d7c328898c039a77c70e3';
const mediaArchive = (revision, name) =>
    `https://raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/${revision}/projects/kim1-cpm65/${name}.zip`;
const developmentArchive = (revision, drive) => mediaArchive(revision, `${drive}-development`);

// Boot tracks are identical in each original and minimal disk. They distinguish the
// two floppy interfaces, which otherwise have the same raw geometry.
export const kim1CpmProfiles = [
    {id: 'sdcard', diskKind: 'spi', label: kim1T('en', 'cpmSpi'), tape: 'bootsd.pap', disk: 'diskimage.raw', mount: 'mountSD',
        rawBootSize: 8192, rawBootSha256: '03f538657d31512103277e1cf7a2b1de3c9074e1dd590e3e1fed8e73e9d0966c',
        hosted: {url: developmentArchive(developmentRevision, 'spi'), size: 58177,
            sha256: '4eeb6b167722b581205d299d138d27e2f360cacaa6cbc28281fc43f62f028777'},
        pascalHosted: {
            url: mediaArchive('4dc0b0787c54464209bb51460ac4fe405e1c8706', 'spi-pascal'),
            size: 77069, sha256: 'a4b764e8d22ea0d3e97efce7073a9c5a70b6f0c6381784ba92a2649e67dc3749'
        },
        pascalLocal: {
            maxArchiveBytes: 131072, diskSize: 33554432,
            tapeHash: '6be9f369d0bdf1f2368510aed42af99fcaa8e66ceb6b24cda322d4d0ddc2a36c',
            diskHash: '8593793b3f6308e499afdf21b0e91d363b0b4cf74b28822e6d0a18c06c483b7e'
        },
        size: 33556529, tapeSize: 952, diskSize: 33554432,
        sha256: '156090198dfda6b4edd82320c80fa05a543f057f0f267c451e85bbcf041fad7d'},
    {id: 'sdshield', diskKind: 'corsham', label: kim1T('en', 'cpmCorsham'), tape: 'bootsdshield.pap', disk: 'CPM-BOOT.DSK', mount: 'mountCorshamDisk',
        hosted: {
            url: developmentArchive(corshamDevelopmentRevision, 'corsham'),
            size: 25985, sha256: '08439c405fe022dd4d5ff3540bb1072425650be07b16289531687c8cbe9a98b0'
        },
        rawBootSize: 6656, rawBootSha256: '36c923ea83761e9aed329d4c2854ff74adfc9bbf550fe38157f8329d7545f754',
        pascalHosted: {
            url: mediaArchive(floppyPascalRevision, 'corsham-pascal'), size: 45610,
            sha256: '34132bf6756f516d3edbcf2aa2855da9ee6bfabaea584d10267b156f087d8ba7'
        },
        pascalLocal: {
            maxArchiveBytes: 65536, diskSize: 512512,
            tapeHash: '18b00666c9a3bf63a1d2ac955fb1b8229be6d2ba3b583ae109b97fe1645ee047',
            diskHash: 'ca205b655eca132d0d192a72b3362dd640159b39e82db898b7c289902fb538b0'
        },
        size: 514318, tapeSize: 748, diskSize: 512512,
        sha256: 'cbdba313cc503995d80009b194253cce589cfeed76cc9668a1de2b83a926f0e0'},
    {id: 'k1013', diskKind: 'k1013', label: kim1T('en', 'cpmK1013'), tape: 'boot.pap', disk: 'diskimage.imd', mount: 'mountK1013',
        hosted: {url: developmentArchive(developmentRevision, 'k1013'), size: 25557, diskSize: 34479,
            sha256: 'dba63f432782941f57d5300d7343be393759df2a607e6ae7ae4df990b699eb36'},
        rawDiskSize: 512512, rawBootSize: 6656,
        rawBootSha256: '45d5dbbeb36cdb281abbfa09d0abbd9950ff967ed6eab86abc11e8d40d647547',
        pascalHosted: {
            url: mediaArchive(floppyPascalRevision, 'k1013-pascal'), size: 44863, diskSize: 49269,
            sha256: '7eaec007280e79df0a33933f60cbd3310a584827fcd870091d4d575771c4d680'
        },
        pascalLocal: {
            maxArchiveBytes: 65536, diskSize: 49269,
            tapeHash: 'd575a3d49dbc1f012ab693ba872e7ea65dc7dc5ab67501bce85b92b0a55b834b',
            diskHash: 'bc6736cd0436a7993c4146fd6153972b52e067aba0a893017ed58cc7f0e51c22'
        },
        size: 426488, tapeSize: 552, diskSize: 425412,
        sha256: '9b3fe45a55136d993f8ec8e8b2e7e235df4b864a27dd549b7702eb6e71083534'}
].map(profile => ({...profile, url: upstream + 'kim-1-' + profile.id + '.zip'}));

export const kim1PascalRecipe = profile => {
    const spi = profile.id === 'sdcard';
    const revision = spi ? '4c4fb91c9f463121079991b40e35ceb3225aface' : floppyPascalRevision;
    const section = spi ? 'build-a-compact-working-zip-locally' : 'pascal-m-on-corsham-and-k-1013';
    return `https://github.com/CrispStrobe/brickwright-media-lab/blob/${revision}/projects/kim1-cpm65/README.md#${section}`;
};

// Admit the exact disk and tape regardless of the ZIP compressor used locally.
const isCompactPascalSize = (profile, size) =>
    Boolean(profile?.pascalLocal && Number.isSafeInteger(size) && size >= 4 &&
        size <= profile.pascalLocal.maxArchiveBytes && size !== profile.hosted.size);

export const mayBeCompactKim1Pascal = (profile, file) => isCompactPascalSize(profile, file?.size);

export const canRunKim1PascalSample = (profile, file, downloadsAllowed) =>
    Boolean(profile?.pascalHosted && (file ? file.size === profile.size ||
        file.size === profile.pascalHosted.size || mayBeCompactKim1Pascal(profile, file) : downloadsAllowed));

async function digestMedia (bytes, signal) {
    try {
        return await sha256Hex(bytes);
    } finally {
        signal?.throwIfAborted();
    }
}

async function readMediaFile (file, size, locale, label, sizeError, signal) {
    try {
        return await readGuestFileBytes(file, size, kim1T(locale, label), signal);
    } catch (cause) {
        signal?.throwIfAborted();
        const message = cause instanceof RangeError ?
            kim1T(locale, sizeError) : kim1T(locale, 'cpmMediaRead', {media: kim1T(locale, label)});
        throw new Error(message, {cause});
    }
}

export async function readKim1CpmArchive (id, file, locale = 'en', signal) {
    signal?.throwIfAborted();
    const profile = kim1CpmProfiles.find(entry => entry.id === id);
    const size = file?.size;
    const pins = [profile, profile?.hosted, profile?.pascalHosted].filter(entry => entry && size === entry.size);
    const compact = isCompactPascalSize(profile, size);
    if (!pins.length && !compact) throw new Error(kim1T(locale, 'cpmPinnedZip'));

    const bytes = await readMediaFile(file, size, locale, 'cpmZip', 'cpmMediaLengths', signal);
    signal?.throwIfAborted();
    if (pins.length) {
        const hash = await digestMedia(bytes, signal);
        const pin = pins.find(entry => hash === entry.sha256);
        if (pin) {
            return unpackKim1CpmArchive(profile, bytes, locale, pin.diskSize, {
                pascal: pin === profile.pascalHosted || (Boolean(profile.pascalLocal) && pin === profile),
                signal
            });
        }
        // A repacked Pascal ZIP may happen to have the same size as the hosted one.
        if (!compact || pins.some(entry => entry !== profile.pascalHosted)) {
            throw new Error(kim1T(locale, 'cpmChecksum'));
        }
    }
    const header = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    if (header.getUint32(0, true) !== 0x04034b50) {
        throw new Error(kim1T(locale, pins.length ? 'cpmChecksum' : 'cpmPinnedZip'));
    }
    return unpackKim1CpmArchive(profile, bytes, locale, profile.pascalLocal.diskSize, {compact: true, pascal: true, signal});
}

async function readSavedDisk (profile, file, locale, signal) {
    signal?.throwIfAborted();
    const size = profile && (profile.rawDiskSize ?? profile.diskSize);
    if (!profile || file?.size !== size) throw new Error(kim1T(locale, 'cpmDiskSize'));
    const bytes = await readMediaFile(file, size, locale, 'cpmSavedDisk', 'cpmDiskSize', signal);
    signal?.throwIfAborted();
    if (await digestMedia(bytes.subarray(0, profile.rawBootSize), signal) !== profile.rawBootSha256) {
        throw new Error(kim1T(locale, 'cpmDiskBootTrack'));
    }
    return bytes;
}

export async function readKim1AsmWorkspace (id, savedImage, locale = 'en', signal) {
    const profile = kim1CpmProfiles.find(entry => entry.id === id);
    const bytes = await readSavedDisk(profile, savedImage, locale, signal);
    signal?.throwIfAborted();
    return readAsmWorkspaceDisk(bytes, profile.diskKind, locale);
}

export async function readKim1PascalWorkspace (id, savedImage, locale = 'en', signal) {
    signal?.throwIfAborted();
    const profile = kim1CpmProfiles.find(entry => entry.id === id);
    const bytes = await readSavedDisk(profile, savedImage, locale, signal);
    signal?.throwIfAborted();
    return readPascalWorkspaceDisk(bytes, profile.diskKind, locale);
}

export async function loadKim1CpmMedia (id, file, locale = 'en', signal, savedImage) {
    signal?.throwIfAborted();
    const profile = kim1CpmProfiles.find(entry => entry.id === id);
    const savedDisk = savedImage && await readSavedDisk(profile, savedImage, locale, signal);
    signal?.throwIfAborted();
    const media = file ? await readKim1CpmArchive(id, file, locale, signal) : await loadHostedDisk(profile, locale, signal);
    signal?.throwIfAborted();
    return savedDisk ? {...media, disk: savedDisk, pascal: false} : media;
}

export async function loadKim1PascalMedia (id, file, locale = 'en', signal) {
    signal?.throwIfAborted();
    const profile = kim1CpmProfiles.find(entry => entry.id === id);
    if (!profile?.pascalHosted) throw new Error(kim1T(locale, 'cpmPascalMedia'));
    const media = file ? await readKim1CpmArchive(id, file, locale, signal) :
        await loadHostedDisk(profile, locale, signal, {pascal: true});
    signal?.throwIfAborted();
    if (!media.pascal) throw new Error(kim1T(locale, 'cpmPascalMedia'));
    return media;
}

async function loadHostedDisk (profile, locale, signal, {pascal = false} = {}) {
    const archive = pascal ? profile?.pascalHosted : profile?.hosted;
    if (!archive) throw new Error(kim1T(locale, 'cpmPinnedZip'));
    const {bytes} = await defaultImageFetcher(archive, {signal});
    signal?.throwIfAborted();
    if (bytes.length !== archive.size) throw new Error(kim1T(locale, 'cpmMediaLengths'));
    return unpackKim1CpmArchive(profile, bytes, locale, archive.diskSize, {pascal, signal});
}

// Bound inflation by the expected size even when a ZIP member declares a different length.
function readBoundedMember (entry, length, locale, signal) {
    const sizeError = () => new Error(kim1T(locale, 'cpmMediaLengths'));
    signal?.throwIfAborted();
    if (!entry || entry.dir) throw sizeError();
    return new Promise((resolve, reject) => {
        const stream = entry.internalStream('uint8array');
        const bytes = new Uint8Array(length);
        let offset = 0;
        let settled = false;
        const finish = (settle, result) => {
            if (settled) return;
            settled = true;
            signal?.removeEventListener('abort', abort);
            settle(result);
        };
        const fail = error => {
            if (settled) return;
            finish(reject, error);
            stream.pause();
        };
        const abort = () => fail(signal.reason);
        signal?.addEventListener('abort', abort, {once: true});
        stream.on('data', chunk => {
            if (settled) return;
            if (offset + chunk.length > length) {
                fail(sizeError());
                return;
            }
            bytes.set(chunk, offset);
            offset += chunk.length;
        }).on('error', fail).on('end', () => {
            if (offset === length) finish(resolve, bytes);
            else fail(sizeError());
        });
        if (signal?.aborted) abort();
        else stream.resume();
    });
}

async function unpackKim1CpmArchive (profile, bytes, locale, diskSize = profile.diskSize, {compact, pascal, signal}) {
    const {default: JSZip} = await import('jszip');
    signal?.throwIfAborted();
    let archive;
    try {
        archive = await JSZip.loadAsync(bytes);
    } catch (cause) {
        signal?.throwIfAborted();
        throw new Error(kim1T(locale, 'cpmArchiveUnreadable'), {cause});
    }
    signal?.throwIfAborted();

    let program;
    const tape = await readBoundedMember(archive.file(profile.tape), profile.tapeSize, locale, signal);
    if (compact && await digestMedia(tape, signal) !== profile.pascalLocal.tapeHash) {
        throw new Error(kim1T(locale, 'cpmChecksum'));
    }
    signal?.throwIfAborted();
    try {
        program = new TextDecoder('utf-8', {fatal: true}).decode(tape);
    } catch (cause) {
        throw new Error(kim1T(locale, 'cpmTapeEncoding'), {cause});
    }

    const disk = await readBoundedMember(archive.file(profile.disk), diskSize, locale, signal);
    if (compact && await digestMedia(disk, signal) !== profile.pascalLocal.diskHash) {
        throw new Error(kim1T(locale, 'cpmChecksum'));
    }
    signal?.throwIfAborted();
    return {profile, program, disk, pascal: Boolean(pascal)};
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

export function createKim1CpmTerminal ({profile, program, disk}, locale = 'en', {prepareDisk, startup, helpKey = 'cpmHelp'} = {}) {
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
        help: kim1T(locale, helpKey)
    });
}

function createKim1PascalSession (media, locale, {name, prepareDisk, helpKey, checkRun}) {
    if (!media.pascal || !media.profile.pascalLocal) throw new Error(kim1T(locale, 'cpmPascalMedia'));
    const files = {source: `${name}.PAS`, object: `${name}.OBP`, program: `${name}.OBB`};
    const check = (pattern, message) => output => pattern.test(output) ? null : kim1T(locale, message, files);
    const listed = extension => new RegExp(`(?:^|[\\r\\n])A: ${name} +${extension}\\b`, 'i');
    return createKim1CpmTerminal(media, locale, {prepareDisk, helpKey, startup: [
        {line: `PINT PASC.OBB ${files.source} ${files.object}`,
            check: check(/Compilation successful\.[\s\S]*No compilation errors/i, 'cpmPascalCompile')},
        {line: `DIR ${files.object}`, check: check(listed('OBP'), 'cpmPascalCompile')},
        {line: `PLOAD ${files.object} ${files.program}`, check: check(/(?:^|\r?\n)Success\./, 'cpmPascalLink')},
        {line: `DIR ${files.program}`, check: check(listed('OBB'), 'cpmPascalLink')},
        {line: `PINT ${files.program}`, check: checkRun}
    ]});
}

export function createKim1PascalTerminal (media, locale) {
    return createKim1PascalSession(media, locale, {
        name: 'HELLO',
        helpKey: 'cpmPascalHelp',
        checkRun: output => /(?:^|\r?\n)[ \t]*Hello from Pascal![ \t]*\r?\n/i.test(output) ? null :
            kim1T(locale, 'cpmPascalRunFailed')
    });
}

export async function createKim1PascalSourceTerminal (media, source, locale) {
    let finished = false;
    const session = await createKim1PascalSession(media, locale, {
        name: 'DEMO',
        helpKey: 'cpmPascalSourceHelp',
        prepareDisk: disk => stageSourceDisk(disk, media.profile.diskKind, source, 'DEMO.PAS'),
        checkRun: output => {
            const started = /^PINT DEMO\.OBB[\r\n]+Pascal-M interpreter for CP\/M-65: [0-9A-F]+ bytes free[\r\n]+/i.test(output);
            const fault = /(?:^|\n)(?:Out of stack|Not implemented|Div by zero|Case index|Write to nil) at [0-9A-F]{4}\r?[\r\n]*A>\s*$/i.test(output);
            if (!started || fault) return kim1T(locale, 'cpmPascalProgramFailed');
            finished = true;
            return null;
        }
    });
    return {
        ...session,
        exportImage: () => {
            if (!finished) throw new Error(kim1T(locale, 'cpmPascalExportNotReady'));
            return session.exportImage();
        }
    };
}
