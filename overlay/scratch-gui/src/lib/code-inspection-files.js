// SPDX-License-Identifier: BSD-3-Clause
// Read-only, flat siblings of the current C or C++ buffer. Never resolve
// imports on disk. Limit reads before allocating or decoding their contents.
export async function readInspectionFiles (selection, context) {
    const files = Array.from(selection);
    const cpp = ['wasm32-wasi-cxx', 'wasm32-wasi-libcxx'].includes(context.profile);
    const names = new Set();
    const objects = new Set(['editor']);
    let total = new TextEncoder().encode(context.source).length;
    if (total > (1 << 20)) throw new Error('size');
    if (!files.length || files.length > 63) throw new Error('file-count');
    for (const {name, size} of files) {
        if (!Number.isSafeInteger(size) || size < 0 || size > (1 << 20) || (total += size) > (4 << 20)) {
            throw new Error('size');
        }
        if (names.has(name) || !/^[a-zA-Z0-9_][a-zA-Z0-9_.-]*\.(c|cc|cpp|h|hh|hpp)$/.test(name) ||
            (!cpp && /\.(cpp|cc)$/.test(name))) throw new Error('filename');
        names.add(name);
        if (/\.(c|cc|cpp)$/.test(name)) {
            const stem = name.slice(0, name.lastIndexOf('.'));
            if (objects.has(stem) || objects.size >= 8) throw new Error('unit');
            objects.add(stem);
        }
    }
    const entries = await Promise.all(files.map(async file => {
        const text = new TextDecoder('utf-8', {fatal: true}).decode(await file.arrayBuffer());
        if (text.includes('\0')) throw new Error('non-text');
        return [file.name, text.replace(/\r\n?/g, '\n')];
    }));
    return Object.freeze(Object.fromEntries(entries));
}
