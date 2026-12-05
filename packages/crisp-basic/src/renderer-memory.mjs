// SPDX-License-Identifier: BSD-3-Clause
// Renderer memory policy (graphics ABI revision 5, operations 50-53). The
// compiled program's VDU variables, palette and SDL-allocated blocks live in
// the native SDL renderer process. The program addresses them with renderer
// addresses; this policy admits an access only inside a region the renderer
// itself reported or allocated, and refuses any region that overlaps the
// program's own address ranges (its reservation, static block and the low
// addresses BASIC maps there), where the program would read its own memory
// instead. No dependency on Node, the DOM or a renderer.

export const MEMORY_OPEN = 50, MEMORY_READ = 51, MEMORY_WRITE = 52, MEMORY_STRING = 53;
// _hrect (@vdu{}'s data, 8 bytes below vduvar) to the end of the VDU
// variables at vduvar+256 (prnty), and the 256-entry palette at @hpal%.
export const VDU_REGION_BEFORE = 8n, VDU_REGION_LENGTH = 264n, PALETTE_REGION_LENGTH = 1024n;
const STATIC_BLOCK = 0x400n, LOW_ADDRESSES = 0x10000n;
const MAX_STRING_SCAN = 0x7FFFFFFF;

const join = (low, high) => BigInt.asIntN(64, (BigInt(high) << 32n) | BigInt(low >>> 0));
const unsigned = value => BigInt.asUintN(64, value);
const hex = value => '&' + unsigned(value).toString(16).toUpperCase();
const words = (...values) => {
    const out = Buffer.alloc(values.length * 4);
    values.forEach((value, i) => out.writeInt32LE(value, i * 4));
    return out;
};

/** refuse(message) returns the Error to throw. */
export function createRendererMemoryPolicy(refuse) {
    const regions = [];
    let local = null, keyboard = 0n;
    const fail = message => { throw refuse(message); };
    const overlap = (base, length) => local?.find(([start, end]) => unsigned(base) < end && start < unsigned(base) + length);
    function add(base, length, writable, kind) {
        if (base === 0n || length <= 0n) return;
        const clash = overlap(base, length);
        if (clash) fail(`renderer ${kind} at ${hex(base)} overlaps the compiled program's own memory at ${hex(clash[0])}; its addresses would name the program's bytes`);
        regions.push({base: unsigned(base), length, writable, kind});
    }
    function find(address, length, write) {
        const a = unsigned(address);
        for (const region of regions)
            if (a >= region.base && a + length <= region.base + region.length) {
                if (write && !region.writable) fail(`renderer ${region.kind} at ${hex(region.base)} is read-only`);
                return region;
            }
        return fail(`renderer memory ${hex(address)} (${length} byte${length === 1n ? '' : 's'}) is outside every region the renderer reported or allocated`);
    }
    return {
        get regions() { return regions.map(region => ({...region})); },
        get opened() { return local !== null; },
        handles: operation => operation >= MEMORY_OPEN && operation <= MEMORY_STRING,
        /** Validate a request and return the payload forwarded to the renderer. */
        admit(operation, values) {
            if (operation === MEMORY_OPEN) {
                if (local) fail('the renderer memory window is already open');
                const base = unsigned(join(values[0], values[1])), limit = unsigned(join(values[2], values[3]));
                const statics = unsigned(join(values[4], values[5]));
                if (limit <= base) fail('invalid compiled memory range');
                local = [[0n, LOW_ADDRESSES], [base, limit], [statics, statics + STATIC_BLOCK]];
                for (const region of regions) {
                    const clash = overlap(region.base, region.length);
                    if (clash) fail(`renderer ${region.kind} at ${hex(region.base)} overlaps the compiled program's own memory at ${hex(clash[0])}; its addresses would name the program's bytes`);
                }
                return words(...values);
            }
            if (!local) fail('renderer memory is used before its window was opened');
            if (operation === MEMORY_READ) {
                const length = values[2];
                if (!Number.isInteger(length) || length < 1 || length > 64) fail('invalid renderer memory read length');
                find(join(values[0], values[1]), BigInt(length), false);
                return words(...values);
            }
            if (operation === MEMORY_WRITE) {
                const bytes = Buffer.from(values);
                if (bytes.length < 9) fail('invalid renderer memory write');
                find(bytes.readBigInt64LE(0), BigInt(bytes.length - 8), true);
                return bytes;
            }
            const address = join(values[0], values[1]), terminator = values[2];
            if (terminator !== 0 && terminator !== 13) fail('invalid string terminator');
            const region = find(address, 1n, false);
            const limit = region.base + region.length - unsigned(address);
            return words(values[0], values[1], terminator, Number(limit > BigInt(MAX_STRING_SCAN) ? BigInt(MAX_STRING_SCAN) : limit));
        },
        keyboardQueue(address) {
            if (address === 0n || (keyboard && address !== keyboard))
                fail('the renderer reported an invalid keyboard queue address');
            if (!keyboard) {
                add(address, 256n, true, 'keyboard queue');
                keyboard = address;
            }
        },
        /** A SYS pointer argument ('ptr4', 'rect'): NULL, or bytes inside
         * one region, writable when the function writes them. Checked when
         * the call executes. */
        pointer(address, length, write) {
            if (address === 0n) return;
            if (!local) fail(`SYS pointer argument ${hex(address)} names renderer memory before its window was opened`);
            find(address, BigInt(length), write);
        },
        completed(operation, results) {
            if (operation !== MEMORY_OPEN) return;
            add(join(results[0], results[1]) - VDU_REGION_BEFORE, VDU_REGION_LENGTH, true, 'VDU variables');
            add(join(results[2], results[3]), PALETTE_REGION_LENGTH, true, 'palette');
        },
        /** After a SYS call: SDL_malloc and SDL_GetClipboardText return
         * blocks; SDL_free releases them. exchange(op, payload, count)
         * runs a renderer request in the same queue slot. */
        async called(name, args, result, exchange) {
            if (name === 'SDL_malloc' && result !== 0n) {
                const size = args[0]?.kind === 'int' ? unsigned(args[0].value) : 0n;
                add(result, size, true, 'SDL_malloc block');
            } else if (name === 'SDL_GetClipboardText' && result !== 0n) {
                const u = unsigned(result);
                const reply = await exchange(MEMORY_STRING, words(Number(BigInt.asIntN(32, u & 0xFFFFFFFFn)),
                    Number(BigInt.asIntN(32, u >> 32n)), 0, MAX_STRING_SCAN), 1);
                if (!Array.isArray(reply) || reply[0] < 0) fail('SDL_GetClipboardText returned text without a terminator');
                add(result, BigInt(reply[0]) + 1n, false, 'clipboard text');
            } else if (name === 'SDL_free' && args[0]?.kind === 'int') {
                const base = unsigned(args[0].value);
                const at = regions.findIndex(region => region.base === base &&
                    (region.kind === 'SDL_malloc block' || region.kind === 'clipboard text'));
                if (at >= 0) regions.splice(at, 1);
            }
        }
    };
}
