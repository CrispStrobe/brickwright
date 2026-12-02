// SPDX-License-Identifier: BSD-3-Clause
import {mikeosBasicProfile} from '../bw-matrix/code-languages.js';
import {readDosFloppyFiles, writeDosFloppyFiles} from './kim1-xkim-fat.js';
import {localFloppyMedia} from './local-floppy.js';

export const mikeosBasicSample = [
    'REM Original Brickwright example',
    'PRINT "TILE CALCULATOR"',
    'PRINT "Tiles across?"',
    'INPUT A',
    'B = A * 7',
    'PRINT "Total tiles: " ;',
    'PRINT B',
    'PRINT "Press a key to return."',
    'WAITKEY C',
    'END',
    ''
].join('\n');

export function mikeosBasicSource (text) {
    if (!text.trim() || text.length > 8192) throw new Error('Choose nonempty MikeOS BASIC source up to 8 KiB.');
    if (/[^\x09\x0a\x0d\x20-\x7e]/.test(text)) throw new Error('MikeOS BASIC source must be plain ASCII.');
    const normalized = text.replace(/\r\n?/g, '\n').replace(/\n*$/, '\n');
    if (normalized.length > 8192) throw new Error('MikeOS BASIC source must fit in 8 KiB including its final newline.');
    return new TextEncoder().encode(normalized);
}

export function mikeosBasicCode ({config, fetcher}) {
    const {bytes: floppy} = fetcher(config.slots.floppy);
    const saved = readDosFloppyFiles(floppy).find(file => file.name === 'AUTORUN.BAS');
    const decoder = new TextDecoder('utf-8', {ignoreBOM: true});
    const text = saved ? decoder.decode(mikeosBasicSource(decoder.decode(saved.bytes))) : mikeosBasicSample;
    return {
        language: 'basic', machine: 'i80386', title: 'MikeOS BASIC',
        basicProfile: mikeosBasicProfile, text,
        rebuild: (text, signal) => {
            signal?.throwIfAborted();
            const bytes = writeDosFloppyFiles(floppy, [{name: 'AUTORUN.BAS', bytes: mikeosBasicSource(text)}]);
            return localFloppyMedia(config, bytes);
        }
    };
}
