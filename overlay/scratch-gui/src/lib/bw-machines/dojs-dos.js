// SPDX-License-Identifier: BSD-3-Clause
import {buildFat16} from 'bw-board/experimental/i80386-fat16.js';
import {createFreedosGuest, dosText, readFreedosGuestPackage} from './freedos-guest.js';
import {readDjgppCoprocessor} from './freedos-djgpp.js';

const geometry = {cylinders: 306, heads: 4, sectors: 17};
const release = {
    title: 'DOjS 1.14.0 for DOS', name: 'DOjS', size: 10006728,
    sha256: '0a61ec4f843d7ac0aa21364610999acea49a8ee500e7d9e16849f1175ab41e49',
    files: ['dojs.exe', 'JSBOOT.ZIP', 'LICENSE', 'CWSDPMI.EXE']
};
export const dojsDownload = 'https://github.com/SuperIlu/DOjS/releases/download/v1.140/dojs-1.14.0.zip';
export const dojsLicense = 'https://github.com/SuperIlu/DOjS/blob/1f67c1a3c907c8136301138f5992b0b44e1d8574/LICENSE';
export const dojsSample = [
    '// Original Brickwright DOjS sketch. Press Space to move and save the square.',
    'var squareX = 32;',
    'var save = false;',
    '',
    'function Setup() {',
    '    SetFramerate(12);',
    '    OutPortByte(0x3c6, 255); // Enable all eight DAC index bits.',
    '    OutPortByte(0x3c8, 10); // Palette entry for the square.',
    '    OutPortByte(0x3c9, 0);',
    '    OutPortByte(0x3c9, 63);',
    '    OutPortByte(0x3c9, 0);',
    '}',
    '',
    'function Loop() {',
    '    ClearScreen(0);',
    '    FilledBox(squareX, 32, squareX + 31, 63, 10);',
    '    if (save) {',
    '        SaveBmpImage("A:\\\\FRAME.BMP");',
    '        save = false;',
    '    }',
    '}',
    '',
    'function Input(event) {',
    '    if ((event.key & 255) === 32) {',
    '        squareX = 144;',
    '        save = true;',
    '    }',
    '}'
].join('\n');

async function coreBootScripts (bytes) {
    const {default: JSZip} = await import('jszip');
    const original = await JSZip.loadAsync(bytes);
    const boot = new JSZip();
    for (const file of ['func.js', 'color.js', 'file.js', '3dfx.js', 'socket.js']) {
        boot.file(`JSBOOT/${file}`, await original.file(`jsboot/${file}`).async('uint8array'));
    }
    return boot.generateAsync({type: 'uint8array', compression: 'STORE'});
}

async function readDojsDisk (archive, runtime) {
    const files = await readFreedosGuestPackage(archive, release);
    const jsboot = files.find(file => file.name === 'JSBOOT.ZIP');
    jsboot.bytes = await coreBootScripts(jsboot.bytes);
    files.find(file => file.name === 'LICENSE').name = 'LICENSE.TXT';
    files.push(...await readDjgppCoprocessor(runtime));
    return buildFat16({geometry, volLabel: 'DOJS LAB', files: files.map(({name, bytes}) => {
        const [base, extension] = name.split('.');
        return {name: base.padEnd(8) + (extension || '').padEnd(3), bytes};
    })}).image;
}

export async function createDojsMachine (floppy, signal, archive, runtime, source = dojsSample) {
    if (!source?.trim() || source.length > 16 * 1024 || /[^\x09\x0a\x0d\x20-\x7e]/.test(source)) {
        throw new Error('Enter nonempty ASCII JavaScript up to 16 KiB.');
    }
    const media = await createFreedosGuest(floppy, {
        title: 'DOjS (DOS)',
        readFiles: () => [{name: 'SKETCH.JS', bytes: dosText(source.trimEnd().split(/\r\n?|\n/))}],
        startup: ['C:', 'SET 387=N', 'SET EMU387=C:\\EMU387.DXE', 'CWSDPMI -p -s-', 'ECHO Starting DOjS...',
            'DOJS -r -w 320 -b 8 -s -f -t -j A:\\JSLOG.TXT A:\\SKETCH.JS',
            'IF EXIST A:\\JSLOG.TXT TYPE A:\\JSLOG.TXT']
    }, signal);
    const hardDisk = await readDojsDisk(archive, runtime);
    signal?.throwIfAborted();
    media.config.slots.hdd = {url: 'local-media:hdd', geometry};
    media.config.bootOrder.push('hdd');
    media.config.widgets[0].name = 'DOjS · VGA';
    media.config.widgets[0].config.floppyExportFile = 'FRAME.BMP';
    return {...media, fetcher: ref => ref.url === 'local-media:hdd' ? {bytes: hardDisk} : media.fetcher(ref)};
}

export function readDojsCode (floppy, archive, runtime) {
    return {
        language: 'javascript', machine: 'i80386', title: 'DOjS (DOS)', interpreter: 'dojs',
        text: dojsSample, rebuild: (text, signal) => createDojsMachine(floppy, signal, archive, runtime, text)
    };
}
