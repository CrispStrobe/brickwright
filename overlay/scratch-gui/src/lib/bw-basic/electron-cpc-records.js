// SPDX-License-Identifier: BSD-3-Clause
import {BbcZ80Runner} from 'bw-board/bbc-z80-runner.js';

// Both ROMs use BBCZ80 records. Let BBCBASIC.COM tokenise the whole file
// then ask for its bounds in direct mode instead of executing it on CP/M.
class Tokeniser extends BbcZ80Runner {
    _type (text) {
        super._type(text === 'RUN\r' ? 'PRINT PAGE,TOP\r' : text);
    }
}

export function cpcRecords (com, source) {
    const runner = new Tokeniser({com}).start(source);
    if (runner.runToCompletion().reason !== 'ok') throw new Error('BBCZ80 tokenisation failed');
    const bounds = /PRINT PAGE,TOP\r\n *(\d+) +(\d+)\r\n>$/.exec(runner.rawOutput);
    if (!bounds) throw new Error('No tokenised program bounds');
    const data = runner.mem.slice(Number(bounds[1]), Number(bounds[2]));
    let offset = 0;
    for (const line of source.trimEnd().split('\n')) {
        const length = data[offset];
        if (!length || length < 4 || data[offset + length - 1] !== 13 ||
            (data[offset + 1] | data[offset + 2] << 8) !== parseInt(line, 10)) {
            throw new Error('Invalid BBCZ80 record at ' + line.split(' ')[0]);
        }
        offset += length;
    }
    if (data.length !== offset + 3 || data[offset] || data[offset + 1] !== 255 || data[offset + 2] !== 255) {
        throw new Error('Unexpected BBCZ80 program terminator');
    }
    return data;
}
