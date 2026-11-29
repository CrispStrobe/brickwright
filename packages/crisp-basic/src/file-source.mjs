// SPDX-License-Identifier: BSD-3-Clause
// File-format framing only: no BBCSDL tokens, parser, or executor. The compiler
// CLI uses this module to refuse binary input without importing the interpreter.

/**
 * Test BBC BASIC (Z80/x86/SDL) record framing, not whether bytes are text.
 * Records are [length, line-low, line-high, ...body, CR], terminated by a zero
 * length or exact EOF after at least one record. Preserve the interpreter API's
 * existing zero-terminator tolerance, including BBCSDL SAVE's 00 FF FF trailer.
 */
export function isTokenizedBbc(bytes) {
    if (!(bytes instanceof Uint8Array) || bytes.length < 4) return false;
    let pos = 0;
    let lines = 0;
    while (pos < bytes.length) {
        const len = bytes[pos];
        if (len === 0) return lines > 0;
        if (len < 4 || pos + len > bytes.length || bytes[pos + len - 1] !== 0x0D) return false;
        lines++;
        pos += len;
    }
    return lines > 0;
}

const forbiddenSourceControls = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/;

/**
 * Select file input for the text/binary interpreter API. Lossless UTF-8 without
 * forbidden source controls takes precedence: ordinary CR-only numbered text
 * can also satisfy every binary record boundary. Explicit Uint8Array API input
 * remains binary and does not use this automatic file policy.
 *
 * Do not test raw 80..9F bytes: they can be UTF-8 continuation bytes. Printable
 * Unicode beyond Latin-1 remains text so source preparation reports the actual
 * unsupported character. Preserve an initial BOM for normal source preparation.
 * Malformed nonrecords also remain text for the existing source diagnostics;
 * replacement characters from invalid UTF-8 are refused there, never executed.
 *
 * @param {Uint8Array} bytes
 * @returns {string | Uint8Array}
 */
export function sourceFromFileBytes(bytes) {
    let text;
    try {
        text = new TextDecoder('utf-8', {fatal: true, ignoreBOM: true}).decode(bytes);
    } catch {
        // A binary program can contain arbitrary byte sequences.
    }
    if (text !== undefined && !forbiddenSourceControls.test(text)) return text;
    if (isTokenizedBbc(bytes)) return bytes;
    return text ?? new TextDecoder('utf-8', {ignoreBOM: true}).decode(bytes);
}
