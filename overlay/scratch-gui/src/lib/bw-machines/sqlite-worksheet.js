// SPDX-License-Identifier: BSD-3-Clause

/** Normalize editor text before either DOS SQLite entry point consumes it. */
export function sqliteWorksheetLines (source) {
    if (typeof source !== 'string') throw new TypeError('Enter an SQL worksheet as text.');
    const text = source.replace(/^\uFEFF/, '');
    if (!text.trim() || text.length > 16 * 1024 || /[^\x09\x0a\x0d\x20-\x7e]/.test(text)) {
        throw new Error('Enter nonempty ASCII SQL up to 16 KiB.');
    }
    return text.split(/\r\n|\r|\n/);
}
