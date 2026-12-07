// SPDX-License-Identifier: BSD-3-Clause
import {parseTzx} from 'bw-board/zx-tzx.js';

export function validateSpectrumTape (tape, filename) {
    if (/\.tzx$/i.test(filename) || String.fromCharCode(...tape.subarray(0, 7)) === 'ZXTape!') {
        parseTzx(tape, {standardOnly: true});
        return;
    }
    let offset = 0;
    for (let block = 1; offset < tape.length; block++) {
        const label = `Spectrum TAP block ${block}`;
        if (offset + 2 > tape.length) throw new Error(`${label} is truncated.`);
        const length = tape[offset] | (tape[offset + 1] << 8);
        offset += 2;
        if (length < 2) throw new Error(`${label} has an invalid length.`);
        const end = offset + length;
        if (end > tape.length) throw new Error(`${label} is truncated.`);
        let checksum = 0;
        while (offset < end) checksum ^= tape[offset++];
        if (checksum !== 0) throw new Error(`${label} has a bad checksum.`);
    }
}

export function spectrumSnapshotSuffix (filename) {
    return filename?.match(/\.(sna|z80)$/i)?.[0].toLowerCase() || '';
}
