// SPDX-License-Identifier: BSD-3-Clause
import {decodeInterpreterSource} from './detokenize.mjs';
import {compileSource} from './compiler/index.mjs';

/** Decode a BBC file at the compiler boundary and retain its original records
 * as read-only data for routines whose DEF addresses the program reads. */
export function compileTokenizedSource(bytes, options) {
    if (!(bytes instanceof Uint8Array)) throw new TypeError('Expected tokenized BBC BASIC bytes');
    const snapshot = new Uint8Array(bytes);
    const source = decodeInterpreterSource(snapshot, options);
    const offsets = new Map();
    let record = 0;
    while (snapshot[record]) {
        const end = record + snapshot[record] - 1;
        let p = record + 3;
        while (snapshot[p] === 32) p++;
        if (snapshot[p++] === 0xdd) { // DEF
            while (snapshot[p] === 32) p++;
            const prefix = snapshot[p] === 0xf2 ? 'PROC' : snapshot[p] === 0xa4 ? 'FN' : '';
            if (prefix) {
                const tail = String.fromCharCode(...snapshot.subarray(p + 1, end));
                const name = /^[A-Za-z_0-9`@]+(?:\$|%%|%|#|&)?/.exec(tail)?.[0];
                if (name && !tail.slice(name.length).trimStart().startsWith('('))
                    offsets.set(prefix + name, p + 1 + name.length);
            }
        }
        record = end + 1;
    }
    return compileSource(source, {...options, tokenizedProgram: {bytes: snapshot.slice(0, record), offsets}});
}
