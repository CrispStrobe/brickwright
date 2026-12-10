// SPDX-License-Identifier: BSD-3-Clause
// Both profiles mirror the same BASIC bindings, with different on-wire
// descriptor order. The 6502 layout also matches compiler/guest-runtime.mjs.
export const CALL_TABLE = 0x600;
const table = CALL_TABLE, workspace = 0x700, limit = 0x2000;
const byte = 0, word = 4, fixed = 128, movable = 129;

function checkDirect(guest, {address, type}, z80) {
    if (!Number.isInteger(address) || address < 0 || address > 65535)
        throw new RangeError('CALL address outside memory');
    const size = type === fixed ? 256 : type === word ? 4 : 1;
    for (let i = 0; i < size; ++i) {
        const p = address + i;
        const stack = z80 ? p >= 0xfffc && p < 0xfffe : p >= 0x100 && p < 0x200;
        if (p > 65535 || stack || (p >= table && p < limit))
            throw new RangeError('CALL argument crosses memory or workspace boundary');
        if (type === fixed && guest.load(p, 0, 1) === 13) return;
    }
    if (type === fixed) throw new RangeError('Unterminated CALL string');
}

/**
 * Each BASIC allocation has a unique JS array of values. Scalar aliases
 * share a one-element array. Repeated array arguments and individual
 * elements use the same allocation even if an element is passed first.
 * Indirect arguments already live in guest RAM and need no copy.
 */
export function prepareCall(guest, args, {z80 = false} = {}) {
    // BBCZ80 uses type/lo/hi at IX+1 and length/capacity/lo/hi
    // for strings. A byte variable has type 1, direct ?address type 0.
    const typeOffset = z80 ? 1 : 3, pointerOffset = z80 ? 2 : 1;
    const lengthOffset = z80 ? 0 : 3, capacityOffset = z80 ? 1 : 2, dataOffset = z80 ? 2 : 0;
    if (args.length > 85) throw new RangeError('CALL parameter block exceeds one page');
    const allocations = new Map();
    let next = workspace;
    const put = (p, n) => guest.store(p, 0, 1, n);
    const get = p => guest.load(p, 0, 1);
    function put16(p, n) {
        put(p, n);
        put(p + 1, n >> 8);
    }
    const get16 = p => get(p) | (get(p + 1) << 8);

    const entries = args.map(arg => {
        if (!arg.values) {
            checkDirect(guest, arg, z80);
            return arg;
        }
        const {values, type, index} = arg;
        const width = type === byte ? 1 : 4;
        if (!allocations.has(values)) {
            const base = next;
            next += values.length * (width + (type === movable ? 255 : 0));
            if (next > limit) throw new RangeError('CALL workspace exhausted');
            allocations.set(values, {base, width, type});
        }
        return {address: allocations.get(values).base + index * width, type: z80 && type === byte ? 1 : type};
    });

    put(table, entries.length);
    entries.forEach(({address, type}, i) => {
        put16(table + pointerOffset + 3 * i, address);
        put(table + typeOffset + 3 * i, type);
    });
    // String descriptors are contiguous, followed by 255 bytes per string.
    for (const [values, {base, width, type}] of allocations) {
        values.forEach((v, i) => {
            const p = base + i * width;
            if (type === movable) {
                const data = base + values.length * width + 255 * i;
                put16(p + dataOffset, data);
                put(p + capacityOffset, 255);
                put(p + lengthOffset, v.length);
                for (let j = 0; j < 255; j++) put(data + j, j < v.length ? v.charCodeAt(j) : 0);
            } else guest.store(p, 0, width, v);
        });
    }

    return function finishCall() {
        // Validate *all* descriptors before copying any modified cell back.
        if (get(table) !== entries.length) throw new Error('Damaged CALL count');
        entries.forEach(({address, type}, i) => {
            if (get16(table + pointerOffset + 3 * i) !== address || get(table + typeOffset + 3 * i) !== type)
                throw new Error('Damaged CALL descriptor');
            if (!args[i].values) checkDirect(guest, args[i], z80);
        });
        for (const [values, {base, width, type}] of allocations) {
            if (type !== movable) continue;
            for (let i = 0; i < values.length; i++) {
                const p = base + i * width;
                if (get16(p + dataOffset) !== base + values.length * width + 255 * i || get(p + capacityOffset) !== 255)
                    throw new Error('Damaged CALL string descriptor');
            }
        }
        for (const [values, {base, width, type}] of allocations) {
            for (let i = 0; i < values.length; ++i) {
                const p = base + i * width;
                if (type === movable) {
                    const data = get16(p + dataOffset), length = get(p + lengthOffset);
                    let value = '';
                    for (let j = 0; j < length; ++j) value += String.fromCharCode(get(data + j));
                    values[i] = value;
                } else values[i] = guest.load(p, 0, width);
            }
        }
        for (let p = workspace; p < next; ++p) put(p, 0);
        for (let p = table; p <= table + 3 * entries.length; ++p) put(p, 0);
    };
}
