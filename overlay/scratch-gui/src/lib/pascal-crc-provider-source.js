// SPDX-License-Identifier: BSD-3-Clause
import {crispLibPascalCrcSource} from './code-example-pascal-crc.js';
import {c89Files} from './bw-lang/crisplib-pascal-c89.js';

const caller = 'procedure printCrc(';
const declarations = source => source.slice(source.indexOf('\n\n') + 2, source.indexOf(caller));

// Keep the learner's input and main program on the first provider change if the
// supplier declaration block still matches. Independent drafts retain all edits.
export function pascalCrcProviderSource (source, provider) {
    const c89 = provider === 'crisplib.crc16.c89';
    const old = c89 ? crispLibPascalCrcSource : c89Files['checksum.p'];
    const next = c89 ? c89Files['checksum.p'] : crispLibPascalCrcSource;
    const endings = source.match(/\r\n|\n|\r/)?.[0] || '\n';
    const previous = declarations(old).replaceAll('\n', endings);
    const start = source.indexOf(previous);
    return start < 0 ? next.replaceAll('\n', endings) :
        source.slice(0, start) + declarations(next).replaceAll('\n', endings) + source.slice(start + previous.length);
}
