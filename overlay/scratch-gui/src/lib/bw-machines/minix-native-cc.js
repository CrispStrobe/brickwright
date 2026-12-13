// SPDX-License-Identifier: BSD-3-Clause
import {defaultImageFetcher, sha256Hex} from './activate.js';
import {readGuestFileBytes} from './guest-file-bytes.js';
import {localDosboxMachine} from './local-dosbox.js';

export const minixCompilerArchive = {
    url: 'https://github.com/davidgiven/minix2/releases/download/v1/hd-64MB.img.gz',
    size: 5845622,
    sha256: 'aa88c11e433016b41e9fe1cd98ce852addc7163fae63e916b1bff37b9edf1358'
};
const publisherDisk = {
    size: 67108864,
    sha256: '0ae62dfeb9608b76643cdcfb7189161981569240ad91246df0ac4c3c743769d8'
};
export const minixCompilerDisk = {
    size: 67092480,
    sha256: '9a8c754f703e87422052d5e24e82bc59fb4379d72fdb53a3a8b6aeb85c7e2e39'
};
const fileName = 'minix204.img';
const minixSavedDiskName = 'minix204-session.img';
const confText = '[autoexec]\nimgmount c minix204.img -size 512,63,16,130 -t hdd -fs none\nboot -l c\n';

function launcher (bytes) {
    const config = localDosboxMachine({confText, fileName, byteLength: bytes.length});
    config.title = 'MINIX 2.0.4 · native C';
    Object.assign(config.widgets[0].config, {minixNativeCc: true, diskImageFileName: minixSavedDiskName});
    return {config, fetcher: (ref, options) => ref.url === config.slots.hdd.url ?
        {bytes} : defaultImageFetcher(ref, options)};
}

function checkSavedDisk (bytes) {
    if (!(bytes instanceof Uint8Array) || bytes.length !== minixCompilerDisk.size) {
        throw new Error('Choose a saved MINIX native C disk from Controller.');
    }
    const disk = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const partition = 446;
    const start = disk.getUint32(partition + 8, true);
    const sectors = disk.getUint32(partition + 12, true);
    if (disk.getUint16(510, true) !== 0xaa55 || disk.getUint8(partition) !== 0x80 ||
        disk.getUint8(partition + 4) !== 0x81 || start !== 1 || (start + sectors) * 512 !== bytes.length ||
        disk.getUint16(start * 512 + 1024 + 16, true) !== 0x2468) {
        throw new Error('The saved disk does not have the MINIX native C partition layout.');
    }
}


async function verify (bytes, {size, sha256}, label) {
    if (bytes.length !== size || await sha256Hex(bytes) !== sha256) {
        throw new Error(`The MINIX ${label} checksum differs from the reviewed release.`);
    }
}

export async function openMinixCompilerDisk (file, signal) {
    signal?.throwIfAborted();
    const size = file?.size;
    if (size !== minixCompilerArchive.size && size !== minixCompilerDisk.size) {
        throw new Error('Choose the original MINIX hd-64MB.img.gz or the prepared minix204.img.');
    }
    let bytes = await readGuestFileBytes(file, size, 'MINIX release image', signal);
    if (size === minixCompilerArchive.size) {
        await verify(bytes, minixCompilerArchive, 'archive');
        signal?.throwIfAborted();
        if (typeof DecompressionStream !== 'function') {
            throw new Error('This browser needs the prepared MINIX minix204.img file. See the preparation instructions.');
        }
        // Only the exact publisher archive reaches the gzip decoder.
        const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
        bytes = new Uint8Array(await new Response(stream).arrayBuffer());
        signal?.throwIfAborted();
        await verify(bytes, publisherDisk, 'publisher disk');
        // The known image has 32 zero sectors past the active partition.
        bytes = bytes.subarray(0, minixCompilerDisk.size);
    }
    await verify(bytes, minixCompilerDisk, 'prepared disk');
    signal?.throwIfAborted();
    return launcher(bytes);
}

export async function openMinixSavedCompilerDisk (file, signal) {
    signal?.throwIfAborted();
    if (file?.size !== minixCompilerDisk.size) {
        throw new Error('Choose a saved MINIX native C disk from Controller.');
    }
    const bytes = await readGuestFileBytes(file, minixCompilerDisk.size, 'saved MINIX disk', signal);
    checkSavedDisk(bytes);
    return launcher(bytes);
}

export async function captureMinixCompilerDisk (runner) {
    const vga = runner.readMem('mem', 0xb8000, 4000);
    let lastLine = '';
    for (let row = 0; row < 25; row++) {
        const offset = row * 160;
        const line = Array.from({length: 80}, (_, column) =>
            String.fromCharCode(vga[offset + column * 2] || 32)).join('').trim();
        if (line) lastLine = line;
    }
    if (!/^(?:c0|h)?d0(?:p\d+)?\s*>$/i.test(lastLine)) {
        throw new Error('In MINIX, run shutdown -h now and wait for the boot monitor before saving.');
    }
    runner.pause();
    const snapshot = await runner.snapshotAtaMaster();
    if (snapshot?.refused) throw new Error(snapshot.refused.reason);
    if (snapshot?.schema !== 'bw.i80386-master-hdd-copy.v1' ||
        snapshot.drive !== 'master' || snapshot.geometry?.cylinders !== 130 ||
        snapshot.geometry.heads !== 16 || snapshot.geometry.sectors !== 63 ||
        snapshot.byteLength !== minixCompilerDisk.size) {
        throw new Error('The machine returned an invalid MINIX disk snapshot.');
    }
    checkSavedDisk(snapshot.bytes);
    await verify(snapshot.bytes, {size: minixCompilerDisk.size, sha256: snapshot.sha256}, 'saved disk');
    return snapshot.bytes;
}
