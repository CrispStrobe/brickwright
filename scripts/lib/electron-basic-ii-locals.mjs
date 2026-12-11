// SPDX-License-Identifier: BSD-3-Clause

// BASIC II keeps every distinct variable name even after ENDPROC. Reuse
// the same short LOCAL names (separately for numbers and strings) in
// each routine, while leaving all shared state in a disjoint namespace.
export function locals (source) {
    const blocks = source.split(/(?=^DEF )/m);
    const names = blocks.map(block => (block.match(/^DEF [^(\n]+\(([^)]*)\)/)?.[1] || '')
        .split(',').concat((block.match(/^LOCAL ([^\n]+)/m)?.[1] || '').split(',')).filter(Boolean));
    const globals = new Set();
    const symbols = /[a-z]+[$%]?/g;
    const parts = blocks.map((block, i) => {
        const code = block.split(/("[^"\n]*"|(?:FN|PROC)[a-z]+\$?)/);
        for (let j = 0; j < code.length; j += 2) {
            for (const name of code[j].match(symbols) || []) if (!names[i].includes(name)) globals.add(name);
        }
        return code;
    });
    return parts.map((code, i) => {
        const aliases = new Map();
        for (const suffix of ['', '$']) {
            const available = [...'abcdefghijklmnopqrstuvwxyz'].map(c => c + suffix).filter(c => !globals.has(c));
            for (const name of names[i]) {
                if (!name.endsWith('%') && name.endsWith('$') === Boolean(suffix) && !globals.has(name)) {
                    if (!available.length) throw Error('No short LOCAL name left for ' + name);
                    aliases.set(name, available.shift());
                }
            }
        }
        return code.map((part, j) => j % 2 ? part : part.replace(symbols, word => aliases.get(word) || word)).join('');
    }).join('');
}
