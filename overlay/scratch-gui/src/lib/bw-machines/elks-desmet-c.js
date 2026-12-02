// SPDX-License-Identifier: BSD-3-Clause
import {readDosFloppyFiles, writeDosFloppyFiles} from './kim1-xkim-fat.js';
import {localFloppyMedia} from './local-floppy.js';

const sourceName = 'DEMO.C';
const decoder = new TextDecoder();
const encoder = new TextEncoder();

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
