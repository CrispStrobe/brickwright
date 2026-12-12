// SPDX-License-Identifier: BSD-3-Clause
import {CRISP_CIRCUIT_LOGO} from '../crisplib-circuit-api.js';

// Only compile the reporters used by this program. User definitions win.
export function withCircuitLogoLibrary (source) {
    const code = source.replace(/;[^\r\n]*/g, '');
    const identifiers = new Set((code.toLowerCase().match(/\bcl[a-z0-9]+\b/g) || []));
    for (const match of code.matchAll(/^\s*to\s+(\w+)/gim)) identifiers.delete(match[1].toLowerCase());
    const library = [...CRISP_CIRCUIT_LOGO.matchAll(/^to (\w+)[^\n]*\n[^]*?^end$/gm)]
        .filter(([, name]) => identifiers.has(name)).map(([definition]) => definition);
    return library.length ? `${library.join('\n\n')}\n\n${source}` : source;
}
