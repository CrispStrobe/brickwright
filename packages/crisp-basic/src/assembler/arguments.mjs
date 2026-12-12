// SPDX-License-Identifier: BSD-3-Clause
// Both profiles mirror the same BASIC bindings, with different on-wire
// descriptor order. The 6502 layout also matches compiler/guest-runtime.mjs.
export const CALL_TABLE = 0x600;
const table = CALL_TABLE, workspace = 0x700, limit = 0x2000;
const byte = 0, word = 4, real = 5, fixed = 128, movable = 129;

// The packed image fits exactly in a JS number. The 6502 presents that
// image most-significant byte first. BBCZ80 reverses the byte order, uses
// an exponent one lower, and reserves exponent zero for signed integers.
function realImage(value, z80) {
    if (!value) return 0;
    if (z80 && (value | 0) === value) return value >>> 0;
    const magnitude = Math.abs(value);
    let power = Math.floor(Math.log2(magnitude));
    // log2 can round up just below an exact power of two.
    if (magnitude < 2 ** power) power--;
    let fraction = Math.round(magnitude / 2 ** power * 0x80000000);
    if (fraction === 0x100000000) { fraction = 0x80000000; power++; }
    const exponent = power + (z80 ? 128 : 129);
    if (exponent < 1 || exponent > 255) throw new RangeError('CALL real out of range');
    return exponent * 0x100000000 + fraction - (value > 0 ? 0x80000000 : 0);
}

function realValue(image, z80) {
    const exponent = Math.floor(image / 0x100000000);
    if (!exponent) return z80 ? image | 0 : 0;
    const magnitude = ((image | 0x80000000) >>> 0) * 2 ** (exponent - (z80 ? 159 : 160));
    return (image & 0x80000000) ? -magnitude : magnitude;
}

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
    const allocations = new Map(), shapes = new Map();
    // Even if a cell comes first, a later whole-array argument needs the
    // BBCZ80 pointer, rank and dimensions immediately before the cells.
    if (z80) for (const {values, bounds} of args) if (bounds) {
        if (bounds.length > 255) throw new RangeError('Z80 CALL array rank exceeds one byte');
        shapes.set(values, bounds);
    }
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
        const width = type === byte ? 1 : type === real ? 5 : 4;
        if (!allocations.has(values)) {
            const header = next, bounds = shapes.get(values);
            if (bounds) next += 3 + 2 * bounds.length;
            const base = next;
            next += values.length * (width + (type === movable ? 255 : 0));
            if (next > limit) throw new RangeError('CALL workspace exhausted');
            const images = type === real ? values.map(value => realImage(value, z80)) : null;
            allocations.set(values, {base, width, type, header, bounds, images});
        }
        const {base, header} = allocations.get(values);
        const tag = z80 && type === byte ? 1 : type;
        return z80 && arg.bounds ? {address: header, type: tag | 0x40} : {address: base + index * width, type: tag};
    });

    put(table, entries.length);
    entries.forEach(({address, type}, i) => {
        put16(table + pointerOffset + 3 * i, address);
        put(table + typeOffset + 3 * i, type);
    });
    // String descriptors are contiguous, followed by 255 bytes per string.
    for (const [values, {base, width, type, header, bounds, images}] of allocations) {
        if (bounds) {
            put16(header, header + 2);
            put(header + 2, bounds.length);
            bounds.forEach((bound, i) => put16(header + 3 + i * 2, bound + 1));
        }
        values.forEach((v, i) => {
            const p = base + i * width;
            if (type === movable) {
                const data = base + values.length * width + 255 * i;
                put16(p + dataOffset, data);
                put(p + capacityOffset, 255);
                put(p + lengthOffset, v.length);
                for (let j = 0; j < 255; j++) put(data + j, j < v.length ? v.charCodeAt(j) : 0);
            } else if (type === real) {
                let image = images[i];
                for (let j = 0; j < 5; ++j) {
                    put(p + (z80 ? j : 4 - j), image & 255);
                    image = Math.floor(image / 256);
                }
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
        for (const [values, {base, width, type, header, bounds}] of allocations) {
            if (bounds && (get16(header) !== header + 2 || get(header + 2) !== bounds.length ||
                bounds.some((bound, i) => get16(header + 3 + i * 2) !== bound + 1)))
                throw new Error('Damaged CALL array descriptor');
            if (type !== movable) continue;
            for (let i = 0; i < values.length; i++) {
                const p = base + i * width;
                if (get16(p + dataOffset) !== base + values.length * width + 255 * i || get(p + capacityOffset) !== 255)
                    throw new Error('Damaged CALL string descriptor');
            }
        }
        for (const [values, {base, width, type, images}] of allocations) {
            for (let i = 0; i < values.length; ++i) {
                const p = base + i * width;
                if (type === movable) {
                    const data = get16(p + dataOffset), length = get(p + lengthOffset);
                    let value = '';
                    for (let j = 0; j < length; ++j) value += String.fromCharCode(get(data + j));
                    values[i] = value;
                } else if (type === real) {
                    let image = 0;
                    for (let j = 0; j < 5; ++j) image = image * 256 + get(p + (z80 ? 4 - j : j));
                    // Passing a reference alone must not lose BASIC precision.
                    if (image !== images[i]) values[i] = realValue(image, z80);
                } else values[i] = guest.load(p, 0, width);
            }
        }
        for (let p = workspace; p < next; ++p) put(p, 0);
        for (let p = table; p <= table + 3 * entries.length; ++p) put(p, 0);
    };
}
