// SPDX-License-Identifier: BSD-3-Clause
import {crispLibPascalCrcSource} from './code-example-pascal-crc.js';
import {c89Files} from './bw-lang/crisplib-pascal-c89.js';

const declarationsStart = '{ Generated from abi/bindings/ack-v1.json.';
const caller = 'procedure printCrc(';
const declarations = source => source.slice(source.indexOf(declarationsStart), source.indexOf(caller));

// Keep edits outside the supplier declarations in both providers' first drafts.
// If the user moved the declarations, keep the whole original in its own draft.
export function pascalCrcProviderSource (source, provider) {
    const c89 = provider === 'crisplib.crc16.c89';
    const old = c89 ? crispLibPascalCrcSource : c89Files['checksum.p'];
    const next = c89 ? c89Files['checksum.p'] : crispLibPascalCrcSource;
    const endings = source.match(/\r\n|\n|\r/)?.[0] || '\n';
    const previous = declarations(old).replaceAll('\n', endings);
    const replacement = declarations(next).replaceAll('\n', endings);
    const start = source.indexOf(previous);
    if (start >= 0) return {code: source.slice(0, start) + replacement + source.slice(start + previous.length)};
    const first = source.indexOf(declarationsStart);
    const last = source.indexOf(caller);
    if (first >= 0 && last > first && last === source.lastIndexOf(caller)) {
        return {code: source.slice(0, first) + replacement + source.slice(last), switchedDeclarations: true};
    }
    return {code: next.replaceAll('\n', endings), freshTemplate: true};
}
