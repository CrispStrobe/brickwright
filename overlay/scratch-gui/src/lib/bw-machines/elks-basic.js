// SPDX-License-Identifier: BSD-3-Clause
import {elksBasicProfile} from '../bw-matrix/code-languages.js';
import {defaultImageFetcher} from './activate.js';
import {readGuestFileBytes} from './guest-file-bytes.js';
import {readDosFloppyFiles, writeDosFloppyFiles} from './kim1-xkim-fat.js';
import {localFloppyMedia} from './local-floppy.js';

const encoder = new TextEncoder();
const decoder = new TextDecoder();
const sourceName = 'LESSON.BAS';
const bootLine = 'init=/bin/sh /bwstart';
const startup = '/bin/basic /bwrun.bas\nexec /bin/sh -i\n';
const basicStartup = 'LOAD "/lesson.bas"\nRUN\n';

const sample = [
    '10 REM Original Brickwright example',
    '20 PRINT "Tiles across?"',
    '30 INPUT A',
    '40 PRINT "Total tiles: ";A*7',
    ''
].join('\n');

function sourceBytes (source) {
    const lines = source.trimEnd().replace(/\r\n?/g, '\n').split('\n').filter(line => line.trim());
    if (!lines.length || source.length > 8192 || /[^\x09\x0a\x0d\x20-\x7e]/.test(source) ||
        lines.some(line => line.length > 255 || !/^\s*\d/.test(line))) {
        throw new Error('Use numbered ASCII ELKS BASIC source up to 8 KiB and 255 characters per line.');
    }
    return encoder.encode(lines.join('\n') + '\n');
}

export async function prepareElksBasic (config, file, signal, fetcher = defaultImageFetcher) {
    signal?.throwIfAborted();
    const ref = config.slots.floppy;
    const {cylinders, heads, sectors, bytesPerSector} = ref.geometry;
    const size = cylinders * heads * sectors * bytesPerSector;
    if (file && file.size !== size) throw new Error('Choose a 1.44 MB ELKS BASIC lesson floppy.');
    const bytes = file ? await readGuestFileBytes(file, size, 'ELKS BASIC floppy', signal)
        : (await fetcher(ref, {signal})).bytes;
    signal?.throwIfAborted();
    if (bytes.length !== size || decoder.decode(bytes.subarray(3, 11)) !== 'ELKSFAT1') {
        throw new Error('Choose a 1.44 MB ELKS BASIC lesson floppy.');
    }
    const files = new Map(readDosFloppyFiles(bytes).map(entry => [entry.name, entry.bytes]));
    const read = name => decoder.decode(files.get(name));
    const bootOptions = read('BOOTOPTS');
    if (!bootOptions || (file && (!bootOptions.split('\n').includes(bootLine) ||
        read('BWSTART') !== startup || read('BWRUN.BAS') !== basicStartup || !files.has(sourceName)))) {
        throw new Error('Choose a floppy saved from the ELKS BASIC lesson.');
    }

    const localConfig = {...config, slots: {floppy: {url: 'local-media:floppy', geometry: ref.geometry}}};
    const working = file ? bytes : writeDosFloppyFiles(bytes, [
        {name: 'BOOTOPTS', bytes: encoder.encode(bootOptions.trimEnd() + '\n' + bootLine + '\n')},
        {name: 'BWSTART', bytes: encoder.encode(startup)},
        {name: 'BWRUN.BAS', bytes: encoder.encode(basicStartup)},
        {name: sourceName, bytes: sourceBytes(sample)}
    ]);
    const code = {
        language: 'basic', machine: elksBasicProfile.device, title: config.title,
        basicProfile: elksBasicProfile, text: file ? read(sourceName) : sample,
        rebuild: (source, runSignal) => {
            runSignal?.throwIfAborted();
            return localFloppyMedia(localConfig,
                writeDosFloppyFiles(working, [{name: sourceName, bytes: sourceBytes(source)}]));
        }
    };
    return {...localFloppyMedia(localConfig, working), code};
}
