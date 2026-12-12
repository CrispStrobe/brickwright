// SPDX-License-Identifier: BSD-3-Clause
// IX addresses the BBCZ80 CALL table (count, then type/address triples).
// Accept only 32-bit integer parameters. No addresses leave the VM.
export function integerArgs (mem, ix) {
    const count = mem[ix];
    if (count > 14 || ix + 1 + count * 3 > mem.length) return null;
    const values = [];
    for (let i = 0; i < count; i++) {
        const field = ix + 1 + i * 3;
        if (mem[field] !== 4) return null;
        const address = mem[field + 1] | (mem[field + 2] << 8);
        if (address + 3 >= mem.length) return null;
        values.push(mem[address] | (mem[address + 1] << 8) | (mem[address + 2] << 16) | (mem[address + 3] << 24));
    }
    return values;
}
