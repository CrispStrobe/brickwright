// SPDX-License-Identifier: BSD-3-Clause
import {readDosFloppyFiles, writeDosFloppyFiles} from './kim1-xkim-fat.js';
import {localFloppyMedia} from './local-floppy.js';
import {sha256Hex} from './activate.js';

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

export async function verifySavedElksDesmet (floppy, signal) {
    signal?.throwIfAborted();
    if (await sha256Hex(floppy.subarray(0, 512)) !== bootSectorHash) {
        throw new Error('Choose a prepared or saved DeSmet work floppy. The boot sector differs.');
    }
    const files = new Map(readDosFloppyFiles(floppy).map(({name, bytes}) => [name, bytes]));
    for (const [name, expected] of Object.entries(lessonFiles)) {
        signal?.throwIfAborted();
        const bytes = files.get(name);
        if (!bytes || await sha256Hex(bytes) !== expected) {
            throw new Error(`The saved DeSmet work floppy is missing or has changed ${name}.`);
        }
    }
    signal?.throwIfAborted();
    if (![sourceName, 'CTEMP1', 'CTEMP2'].every(name => files.has(name))) {
        throw new Error('The saved DeSmet work floppy is missing its source or compiler temporary files.');
    }
}

export function elksDesmetCode ({config, fetcher}) {
    const {bytes: floppy} = fetcher(config.slots.floppy);
    const source = readDosFloppyFiles(floppy).find(file => file.name === sourceName);
    if (!source) throw new Error('The DeSmet work floppy is missing DEMO.C.');
    return {
        language: 'c',
        machine: 'i8086',
        title: config.title,
        text: decoder.decode(source.bytes).replace(/\r\n?/g, '\n'),
        rebuild (text, signal) {
            signal?.throwIfAborted();
            if (!text.trim() || /[^\x09\x0a\x0d\x20-\x7e]/.test(text)) {
                throw new Error('Use nonempty plain ASCII C source for DeSmet C.');
            }
            const lines = text.replace(/\r\n?/g, '\n');
            const bytes = encoder.encode(lines.endsWith('\n') ? lines : lines + '\n');
            return localFloppyMedia(config, writeDosFloppyFiles(floppy, [{name: sourceName, bytes}]));
        }
    };
}
