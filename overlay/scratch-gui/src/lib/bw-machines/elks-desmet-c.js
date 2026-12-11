// SPDX-License-Identifier: BSD-3-Clause
import {preserveDosFloppyFileCase, readDosFloppyFiles, writeDosFloppyFiles} from './kim1-xkim-fat.js';
import {localFloppyMedia, pcXtFloppy} from './local-floppy.js';
import {sha256Hex} from './activate.js';
import {readGuestFileBytes} from './guest-file-bytes.js';

const sourceName = 'DEMO.C';
const decoder = new TextDecoder();
const encoder = new TextEncoder();

// These files define the original lesson's boot and toolchain. The source,
// build outputs and other guest files can change between sessions.
const lessonFiles = {
    LINUX: '6763b9c6f062cde5cf152722c74e08eaf7474e4b92b31e225bd4959124480d23',
    BOOTOPTS: 'aa55c3431ac461cd4553bf31c079ef6f9ef04e83fd7b62d4fa3ea61fcfb10196',
    BWSTART: 'ffa26c416074dc3e4f98ba4cf6224b45f0b23862960ef9e3a2b585f75de8bf74',
    BWBUILD: '5ca68b56d3d4747a7b4859fff6ba938e1d38d926e67aab5db669263a7aaf3da9',
    'START.S': '9c5928a424daa216ae57446f88e6f3b541506dcb9acc4a08ab6b3482801549e7',
    'CSTDIO.A': 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    C88: '074bdad4cf201c8be3ae36bf66e62d72d145675986b8daa031d93495b6192c3c',
    GEN88: 'ab52e5ab710cb8fbfe652281a0fcdf82f11d60184136b2875178b60eaa078c44',
    ASM88: 'd9796331e4071adef66ac595588cf73757a45668ded7343c9ff16b7d83283e30',
    LINK88: 'be6d4e632ddb5407c102b306938a08ee8aa68b9aa4f81f9300c0cda6452990f5'
};
const bootSectorHash = 'ca757f70211e9e9b5ea59a9f9e4f8a9d7fbf21e62a06988ef801e1cfed920dd8';

export const elksBootFloppy = {
    name: 'fd1440-fat.img', url: 'https://github.com/ghaerr/elks/releases/download/v0.9.2/fd1440-fat.img',
    size: 1474560, sha256: '637a1d07ac1b18c7e8fafbf64911ceaa5864a37c60e23878d498534ccaae366b'
};
export const elksCompilerDisk = {
    name: 'hd32-fat.img', url: 'https://github.com/ghaerr/elks/releases/download/v0.9.2/hd32-fat.img',
    size: 32514048, sha256: 'd588b4e1ef7eb023270bcb5e1e9b0362cba968fb42098456a7bd2c4fb9f5817d'
};

// Original lesson sources from Media Lab projects/elks-desmet-c.
const lessonSource = {
    BWSTART: `export PATH=/:/bin
cd /
asm88 start.s L || exit 1
sh /bwbuild && echo BUILD-ONE-OK
exec /bin/sh -i
`,
    BWBUILD: `# Runs inside ELKS from the root of the work floppy.
export PATH=/:/bin
cd /
rm -f demo demo.o
c88 demo.c PW || { echo C88-FAILED; exit 1; }
# VE preserves the case-sensitive temporary entries for a subsequent build.
gen88 demo ZVE || exit 1
link88 demo.o start.o -Odemo -_ || exit 1
./demo
`,
    'DEMO.C': `int write();
int main() {
    char row[3];
    int n = 6 * 7;
    row[0] = n / 10 + '0';
    row[1] = n % 10 + '0';
    row[2] = '\\n';
    write(1, row, 3);
    return 0;
}
`,
    'START.S': `        CSEG
        PUBLIC _CSETUP,main_,write_
_CSETUP:
        call main_
        mov bx,ax
        mov ax,1
        int 128
write_:
        push bp
        mov bp,sp
        mov bx,[bp+4]
        mov cx,[bp+6]
        mov dx,[bp+8]
        mov ax,4
        int 128
        pop bp
        ret
`
};

function checkReleaseImage (file, release) {
    if (file?.size !== release.size) throw new Error(`Choose the original ELKS 0.9.2 ${release.name}.`);
}

async function readReleaseImage (file, release, signal) {
    const bytes = await readGuestFileBytes(file, release.size, release.name, signal);
    signal?.throwIfAborted();
    const hash = await sha256Hex(bytes);
    signal?.throwIfAborted();
    if (hash !== release.sha256) {
        throw new Error(`ELKS 0.9.2 ${release.name} checksum differs.`);
    }
    return bytes;
}

export async function prepareElksDesmetFloppy (files, signal) {
    signal?.throwIfAborted();
    const [bootFile, compilerFile] = Array.isArray(files) ? files : [];
    checkReleaseImage(bootFile, elksBootFloppy);
    checkReleaseImage(compilerFile, elksCompilerDisk);
    const floppy = await readReleaseImage(bootFile, elksBootFloppy, signal);
    const hardDisk = await readReleaseImage(compilerFile, elksCompilerDisk, signal);
    signal?.throwIfAborted();
    const root = readDosFloppyFiles(floppy);
    const bootOptions = decoder.decode(root.find(file => file.name === 'BOOTOPTS').bytes);
    const tools = readDosFloppyFiles(hardDisk, ['USR', 'DCC', 'BIN']);
    const toolNames = new Set(['C88', 'GEN88', 'ASM88', 'LINK88']);
    const tempNames = ['CTEMP1', 'CTEMP2'];
    const entries = [
        {name: 'BOOTOPTS', bytes: encoder.encode(bootOptions.trimEnd() + '\ninit=/bin/sh /bwstart\n')},
        ...Object.entries(lessonSource).map(([name, text]) => ({name, bytes: encoder.encode(text)})),
        {name: 'CSTDIO.A', bytes: new Uint8Array()},
        ...tempNames.map(name => ({name, bytes: encoder.encode(' ')})),
        ...tools.filter(file => toolNames.has(file.name))
    ];
    const working = preserveDosFloppyFileCase(writeDosFloppyFiles(floppy, entries), tempNames);
    await verifySavedElksDesmet(working, signal);
    signal?.throwIfAborted();
    return pcXtFloppy({title: 'DeSmet C on ELKS', bytes: working, cylinders: 80, sectors: 18,
        provenance: {source: 'local-elks-desmet-build'}});
}

export async function verifySavedElksDesmet (floppy, signal) {
    signal?.throwIfAborted();
    const bootHash = await sha256Hex(floppy.subarray(0, 512));
    signal?.throwIfAborted();
    if (bootHash !== bootSectorHash) {
        throw new Error('Choose a prepared or saved DeSmet work floppy. The boot sector differs.');
    }
    const files = new Map(readDosFloppyFiles(floppy).map(({name, bytes}) => [name, bytes]));
    for (const [name, expected] of Object.entries(lessonFiles)) {
        signal?.throwIfAborted();
        const bytes = files.get(name);
        const hash = bytes && await sha256Hex(bytes);
        signal?.throwIfAborted();
        if (hash !== expected) {
            throw new Error(`The saved DeSmet work floppy is missing or has changed ${name}.`);
        }
    }
    signal?.throwIfAborted();
    if (![sourceName, 'CTEMP1', 'CTEMP2'].every(name => files.has(name))) {
        throw new Error('The saved DeSmet work floppy is missing its source or compiler temporary files.');
    }
}

export function elksDesmetCode ({config, fetcher}) {
    const {bytes} = fetcher(config.slots.floppy);
    const floppy = new Uint8Array(bytes);
    const source = readDosFloppyFiles(floppy).find(file => file.name === sourceName);
    if (!source) throw new Error('The DeSmet work floppy is missing DEMO.C.');
    return {
        language: 'c',
        machine: 'i8086',
        title: config.title,
        text: decoder.decode(source.bytes).replace(/\r\n?/g, '\n'),
        rebuild (text, signal) {
            signal?.throwIfAborted();
            if (typeof text !== 'string' || !text.trim() || /[^\x09\x0a\x0d\x20-\x7e]/.test(text)) {
                throw new Error('Use nonempty plain ASCII C source for DeSmet C.');
            }
            const lines = text.replace(/\r\n?/g, '\n');
            const bytes = encoder.encode(lines.endsWith('\n') ? lines : lines + '\n');
            return localFloppyMedia(config, writeDosFloppyFiles(floppy, [{name: sourceName, bytes}]));
        }
    };
}
