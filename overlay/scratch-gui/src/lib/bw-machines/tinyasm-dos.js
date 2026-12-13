// SPDX-License-Identifier: BSD-3-Clause
import {readGuestFileBytes} from './guest-file-bytes.js';
import {createFreedosGuest, dosText, readFreedosGuestPackage} from './freedos-guest.js';

const release = {
    title: 'TinyASM 2020-11-27a', name: 'TinyASM', size: 180716,
    sha256: '7274ad15e3d5d06a4889123640cd947d66bf6cee29138505714ccf099afd4029',
    directory: 'DEVEL/TINYASM', files: ['TINYASM.EXE', 'LICENSE', 'README']
};
export const tinyasmDownloadUrl = 'https://www.ibiblio.org/pub/micro/pc-stuff/freedos/files/repositories/1.4/devel/tinyasm.zip';
export const tinyasmLicenseUrl = 'https://github.com/nanochess/tinyasm/blob/84232d5845a677aa6924b51ee9123c16954cf7d4/LICENSE';

export const tinyasmSample = [
    '; Original Brickwright example. DOS function 09h prints the string at DS:DX.',
    'org 0x100',
    'mov dx, message',
    'mov ah, 0x09',
    'int 0x21',
    'mov ax, 0x4c00',
    'int 0x21',
    'message: db "Hello from the XT!", 13, 10, 0x24'
];

export async function readTinyasmSource (file, signal) {
    signal?.throwIfAborted();
    if (!file) return dosText(tinyasmSample);
    const size = file.size;
    if (!Number.isSafeInteger(size) || size < 1 || size > 16384) {
        throw new Error('Choose a nonempty ASM source file up to 16 KiB.');
    }
    const bytes = await readGuestFileBytes(file, size, 'selected TinyASM source', signal);
    const source = new TextDecoder().decode(bytes);
    if (!source.trim() || /[^\x09\x0a\x0d\x20-\x7e]/.test(source)) {
        throw new Error('TinyASM source must be plain ASCII text.');
    }
    return dosText(source.replace(/\r\n?/g, '\n').replace(/\n$/, '').split('\n'));
}

export async function createTinyasmMachine (floppy, signal, archive, source) {
    const input = await readTinyasmSource(source, signal);
    return createFreedosGuest(floppy, {
        title: 'TinyASM (DOS)', machine: 'i8086',
        readFiles: async () => [
            ...await readFreedosGuestPackage(archive, release, signal),
            {name: 'HELLO.ASM', bytes: input},
            {name: 'BUILD.BAT', bytes: dosText([
                '@ECHO OFF',
                'IF EXIST HELLO.COM DEL HELLO.COM',
                'IF EXIST HELLO.LST DEL HELLO.LST',
                'TINYASM -f bin HELLO.ASM -o HELLO.COM -l HELLO.LST',
                'IF NOT ERRORLEVEL 1 GOTO END',
                'IF EXIST HELLO.COM DEL HELLO.COM',
                ':END'
            ])}
        ],
        startup: ['IF NOT EXIST HELLO.COM CALL BUILD.BAT', 'IF EXIST HELLO.COM HELLO.COM']
    }, signal);
}

export async function readTinyasmCode (floppy, archive, source, signal) {
    const bytes = await readTinyasmSource(source, signal);
    return {
        language: 'asm', machine: 'i8086', title: 'TinyASM (DOS)',
        text: new TextDecoder().decode(bytes).replace(/\r\n/g, '\n'),
        rebuild: (text, signal) => createTinyasmMachine(floppy, signal, archive, new Blob([text]))
    };
}
