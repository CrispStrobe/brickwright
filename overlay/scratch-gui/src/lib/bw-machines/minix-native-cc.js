// SPDX-License-Identifier: BSD-3-Clause
import {defaultImageFetcher, sha256Hex} from './activate.js';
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
const confText = '[autoexec]\nimgmount c minix204.img -size 512,63,16,130 -t hdd -fs none\nboot -l c\n';

async function verify (bytes, {size, sha256}, label) {
    if (bytes.length !== size || await sha256Hex(bytes) !== sha256) {
        throw new Error(`The MINIX ${label} checksum differs from the reviewed release.`);
    }
}

export async function openMinixCompilerDisk (file, signal) {
    signal?.throwIfAborted();
    if (file?.size !== minixCompilerArchive.size && file?.size !== minixCompilerDisk.size) {
        throw new Error('Choose the original MINIX hd-64MB.img.gz or the prepared minix204.img.');
    }
    let bytes = new Uint8Array(await file.arrayBuffer());
    signal?.throwIfAborted();
    if (file.size === minixCompilerArchive.size) {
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
    const config = localDosboxMachine({confText, fileName, byteLength: bytes.length});
    config.title = 'MINIX 2.0.4 · native C';
    return {config, fetcher: (ref, options) => ref.url === config.slots.hdd.url ?
        {bytes} : defaultImageFetcher(ref, options)};
}
