// SPDX-License-Identifier: BSD-3-Clause
// Build separate listings so a translated activity needs neither a sidecar
// file at runtime nor a translation lookup in its animation / input loop.
// Catalogs and .bas files use UTF-8 on disk. All admitted display characters
// occupy one Latin-1 byte in tokenized strings and one BBCSDL text cell.
function displayText(value, context, width = 255) {
    if (typeof value !== 'string' || !value.length || value.length > width || /[^ -~ÄÖÜäöüß]|"/.test(value)) {
        throw new Error(`${context}: expected 1..${width} printable ASCII or German letters without quotes`);
    }
}

// The dictionaries describe complete BASIC literals, including any spaces
// needed for alignment. Never replace substrings of a word, key or path.
export function germanStarterSource(source, id, dictionary, programs, activities) {
    const messages = new Map(Object.entries(dictionary));
    if (!messages.size) throw new Error(`${id}: missing German text`);
    if (id === 'intro') {
        // Do not translate the EN and DE command names or string comparisons.
        const initial = /^menuLang\$="EN"$/m;
        if (!initial.test(source)) throw new Error('Missing INTRO language setting');
        source = source.replace(initial, 'menuLang$="DE"');
        for (const program of programs) {
            const card = activities[program.id];
            for (const field of ['summary', 'controls', 'try']) {
                const value = card?.[field];
                displayText(value, `${program.id}.${field}`, field === 'summary' ? 35 : 38);
                messages.set(program[field], value);
            }
        }
    }
    const unused = new Set(messages.keys());
    for (const [key, value] of messages) {
        if (!key.trim()) throw new Error(`${id}: empty translation key`);
        displayText(value, `${id}: ${key}`);
    }
    const result = source.replace(/^[ \t]*REM\b[^\n]*|"((?:[^"\r\n]|"")*)"/gm, (literal, text) => {
        if (!messages.has(text)) return literal;
        unused.delete(text);
        return '"' + messages.get(text) + '"';
    });
    if (unused.size) throw new Error(`${id}: unused German translations for ${JSON.stringify([...unused])}`);
    return result;
}
