// SPDX-License-Identifier: BSD-3-Clause
import {createFreedosGuest, dosText, readFreedosGuestPackage} from './freedos-guest.js';

export const tpasmDownload = 'https://github.com/SuperIlu/TPASM/releases/download/V1.12/tpasm-1.12-dos.zip';
export const tpasmLicense = 'https://github.com/SuperIlu/TPASM/blob/35ff0711532c71f3657d4ca972488a1dfdf10884/LICENSE.TXT';
export const djgppDownload = 'https://www.delorie.com/pub/djgpp/current/v2/djdev205.zip';
const djgpp = {
    title: 'DJGPP 2.05 development kit', name: 'DJGPP', size: 2509574,
    sha256: '4557dfb6c161d326680ae5fa71f0098ac49425a1b11b90a020b83162eb705dda',
    files: ['bin/emu387.dxe', 'copying.dj', 'copying']
};
const release = {
    title: 'TPASM V1.12 for DOS', name: 'TPASM', size: 209033,
    sha256: '09158e0b7b32b5b3e92e382e6bdc0c689de1da0085a77b04f334ab41cc5d5301',
    directory: 'tpasm-1.12-dos', files: ['tpasm.exe', 'CWSDPMI.EXE', 'LICENSE.TXT', 'MANUAL.TXT']
};

export const tpasmSample = [
    '; Original Brickwright program for a KIM-1.',
    '    processor 6502',
    '    org $0200',
    '    ldx #0',
    '    lda #$2A',
    '    sta $10,x',
    '    brk'
].join('\n');
export const tpasmOutput = 'PROG.HEX';

function readSource (source) {
    if (!source?.trim() || source.length > 16 * 1024) throw new Error('Choose nonempty ASM source up to 16 KiB.');
    if (/[^\x09\x0a\x0d\x20-\x7e]/.test(source)) throw new Error('TPASM source must be plain ASCII text.');
    return source.replace(/\r\n?/g, '\n').replace(/\n$/, '');
}

export async function createTpasmMachine (floppy, signal, archive, runtime, source = tpasmSample) {
    const sourceBytes = dosText(readSource(source).split('\n'));
    const media = await createFreedosGuest(floppy, {
        title: 'TPASM (DOS)',
        readFiles: async () => [
            ...await readFreedosGuestPackage(archive, release),
            ...await readFreedosGuestPackage(runtime, djgpp),
            {name: 'PROG.ASM', bytes: sourceBytes}
        ],
        startup: ['CWSDPMI -p -s-', 'SET 387=N', 'SET EMU387=A:\\EMU387.DXE', `IF EXIST ${tpasmOutput} DEL ${tpasmOutput}`,
            'ECHO Assembling PROG.ASM...', `TPASM -o intel ${tpasmOutput} -l PROG.LST PROG.ASM`,
            'IF NOT ERRORLEVEL 1 GOTO BUILT', `IF EXIST ${tpasmOutput} DEL ${tpasmOutput}`,
            'ECHO Assembly failed.', 'GOTO END', ':BUILT',
            `IF EXIST ${tpasmOutput} ECHO ${tpasmOutput} ready`, ':END']
    }, signal);
    media.config.widgets[0].name = 'TPASM · VGA';
    media.config.widgets[0].config.floppyExportFile = tpasmOutput;
    return media;
}

export function readTpasmCode (floppy, archive, runtime) {
    return {
        language: 'asm', machine: 'i80386', title: 'TPASM (DOS)', assembler: 'tpasm',
        text: tpasmSample,
        rebuild: (text, signal) => createTpasmMachine(floppy, signal, archive, runtime, text)
    };
}
