// SPDX-License-Identifier: BSD-3-Clause
import {join} from 'node:path';

// Keep guest differential execution and host sanitizer execution on the same
// BASIC source and independent byte anchors.
export function completedFileIOFixture(directory) {
    const path = join(directory, 'a.bin'), missing = join(directory, 'missing.bin');
    return {
        path,
        output: '6|6\r\n65|hi|no|-1\r\n65|0\r\n0\r\n',
        bytes: Buffer.from('Ahi\nno'),
        source: [
            `f% = OPENOUT("${path}")`,
            'BPUT#f%, 65 : BPUT#f%, "hi" : BPUT#f%, "no";',
            'PRINT ;PTR#f%;"|";EXT#f%',
            'CLOSE#f%',
            `g% = OPENIN("${path}")`,
            'PRINT ;BGET#g%;"|";GET$#g%;"|";GET$#g%;"|";EOF#g%',
            'PTR#g% = 0',
            'PRINT ;BGET#g%;"|";EOF#g%',
            'CLOSE#0',
            `PRINT ;OPENIN("${missing}")`,
            'END'
        ].join('\n') + '\n'
    };
}
