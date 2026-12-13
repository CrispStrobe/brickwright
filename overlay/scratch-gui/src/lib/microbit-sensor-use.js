// SPDX-License-Identifier: BSD-3-Clause

// MicroPython source from both the direct editor and the Pseudocode generator.
// Ignore comments and ordinary strings, keeping newlines for import statements.
export const usesMicrobitSensors = source => {
    if (typeof source !== 'string') return false;
    const code = source.replace(/"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|#[^\n]*/g,
        token => token.replace(/[^\r\n]/g, ' ')).replace(/\\\r?\n/g, ' ');
    if (/\b(?:temperature|read_light_level)\s*\(|\b(?:accelerometer|compass|microphone)\s*\.|\bpin[012]\s*\.\s*is_touched\s*\(/.test(code)) {
        return true;
    }
    for (const [, imports] of code.matchAll(/\bfrom\s+microbit\s+import\s*(\([^)]*\)|[^\r\n;]+)/g)) {
        for (const item of imports.replace(/[()]/g, '').split(',')) {
            const [, name, alias] = /^\s*(\w+)(?:\s+as\s+([A-Za-z_]\w*))?\s*$/.exec(item) || [];
            if (['temperature', 'accelerometer', 'compass', 'microphone'].includes(name)) return true;
            if (alias && /^pin[012]$/.test(name) && new RegExp(`\\b${alias}\\s*\\.\\s*is_touched\\s*\\(`).test(code)) return true;
        }
    }
    return false;
};
