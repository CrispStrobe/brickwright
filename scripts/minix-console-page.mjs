// SPDX-License-Identifier: BSD-3-Clause
export function readMinixConsolePage (target) {
    const columns = 80;
    const rowBytes = columns * 2;
    // MINIX hard-scrolling can move the prompt beyond the first 25 rows.
    // Read every complete row in the first 8 KiB console page.
    const rows = Math.floor(0x2000 / rowBytes);
    const bytes = target.readMem('mem', 0xb8000, rows * rowBytes);
    return Array.from({length: rows}, (_, row) => {
        const chars = Array.from({length: columns}, (_, col) => bytes[row * rowBytes + col * 2] || 32);
        return String.fromCharCode(...chars).trim();
    }).join('\n');
}
