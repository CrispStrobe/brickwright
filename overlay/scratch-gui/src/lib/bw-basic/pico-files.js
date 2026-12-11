// SPDX-License-Identifier: BSD-3-Clause
import {makeWasmRecords} from './electron-wasm-records.js';

// PicoBB and Wasm both speak BBC INPUT#/PRINT#. The console, however,
// interprets raw control bytes as keys. Send A..P nibble pairs on request,
// with 00 followed by a run length for the unused part of fixed arrays.
// No names, commands or other learner data become BASIC source.
const inputs = ['progress.in', 'remember.in', 'project.in'];
const outputs = ['progress.out', 'project.out'];
const limit = 32768;
function pack (bytes) {
    const pair = n => String.fromCharCode(65 + (n >> 4), 65 + (n & 15));
    let out = '';
    for (let i = 0; i < bytes.length; i++) {
        out += pair(bytes[i]);
        if (!bytes[i]) {
            const start = i;
            while (i - start < 255 && bytes[i + 1] === 0) i++;
            out += pair(i - start);
        }
    }
    return out;
}

// Files live in a private copy of the firmware's initially empty LittleFS.
// Request at most one 16-byte UART FIFO per round trip. Keyboard input is
// disabled until the last file closes. The ID and sizes are the only values
// that vary with the input. Binary output bypasses the VDU and ANSI parser.
function fileService (packed) {
    const lines = [
        'DEF PROCbwRestore',
        ...packed.flatMap((data, i) => data ? ['PROCbwReceive(' + i + ',"' + inputs[i] + '",' + data.length + ')'] : []),
        'PROCbwPico(42,0,0,0,0)',
        'ENDPROC',
        'DEF PROCbwReceive(bwId%,bwName$,bwSize%)',
        'LOCAL bwFile%,bwAt%,bwPair%,bwZeros%,bwN%',
        'bwFile%=OPENOUT(bwName$)',
        'FOR bwAt%=0 TO bwSize%-2 STEP 2',
        'IF bwAt% MOD 16=0 THEN',
        'bwN%=bwSize%-bwAt%:IF bwN%>16 bwN%=16',
        'PROCbwPico(40,bwId%,bwAt%,bwN%,0)',
        'ENDIF',
        'bwPair%=(GET-65)*16+GET-65',
        'IF bwZeros% THEN',
        'BPUT#bwFile%,STRING$(bwPair%+1,CHR$0);',
        'bwZeros%=FALSE',
        'ELSE',
        'IF bwPair%=0 THEN bwZeros%=TRUE ELSE BPUT#bwFile%,bwPair%',
        'ENDIF',
        'NEXT',
        'CLOSE#bwFile%',
        'ENDPROC',
        'DEF PROCbwSave',
        ...outputs.map((file, i) => 'PROCbwSend(' + i + ',"' + file + '")'),
        'ENDPROC',
        'DEF PROCbwSend(bwId%,bwName$)',
        'LOCAL bwFile%,bwData$,bwN%',
        'bwFile%=OPENIN(bwName$)',
        'IF bwFile%=0 ENDPROC',
        'bwN%=EXT#bwFile%',
        'bwData$=GET$#bwFile% BY bwN%',
        'CLOSE#bwFile%',
        'PROCbwPico(41,bwId%,bwN%,0,0)',
        'SYS "uart_write_blocking",&40034000,bwData$,bwN%',
        'ENDPROC'
    ];
    return lines.map((line, i) => 65010 + i + ' ' + line);
}

export function picoFiles ({book, slot, id, current, remember, changed, today}) {
    if (!current()) throw Error('PicoBB lesson changed');
    const {workspace, commit} = makeWasmRecords({book, slot, id, rememberVisitors: remember, today});
    const packed = inputs.map(name => workspace[name] ? pack(workspace[name]) : '');
    const positions = packed.map(() => 0);
    const total = packed.reduce((sum, data) => sum + data.length, 0);
    let sent = 0;
    const files = {};
    let restoring = true;
    let receiving;
    let offset;
    return {
        commands: fileService(packed),
        get restoring () { return restoring; },
        get percent () { return total ? Math.floor(sent * 100 / total) : 100; },
        request (op, index, a, b) {
            if (op === 40 && restoring && packed[index] && positions[index] === a &&
                b > 0 && b === Math.min(16, packed[index].length - a)) {
                positions[index] += b;
                sent += b;
                return packed[index].slice(a, a + b);
            }
            if (op === 42 && restoring && positions.every((n, i) => n === packed[i].length)) {
                restoring = false;
                return '';
            }
            const name = outputs[index];
            if (op === 41 && !restoring && !receiving && name && !files[name] && a > 0 && a <= limit) {
                receiving = files[name] = new Uint8Array(a);
                offset = 0;
                return '';
            }
            throw Error('Invalid PicoBB file request');
        },
        consume (byte) {
            if (!receiving) return false;
            receiving[offset++] = byte;
            if (offset === receiving.length) receiving = null;
            return true;
        },
        finish () {
            if (restoring || receiving) throw Error('Incomplete PicoBB file');
            if (current() && commit(files)) changed?.();
        }
    };
}
