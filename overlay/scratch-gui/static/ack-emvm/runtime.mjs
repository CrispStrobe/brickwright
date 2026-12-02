// SPDX-License-Identifier: BSD-3-Clause
export const EMVM_MAX_IMAGE_BYTES = 64 * 1024;
const MAX_OUTPUT = 256 * 1024;

export function validateEmvmImage (image) {
    if (!(image instanceof Uint8Array) || image.length < 32 || image.length > EMVM_MAX_IMAGE_BYTES) {
        throw new Error('EMVM requires an EM e.out image of at most 64 KiB.');
    }
    const header = new DataView(image.buffer, image.byteOffset, image.byteLength);
    const word = offset => header.getUint16(offset, true);
    if (word(0) !== 0x0ead || word(4) !== 0 || word(6) !== 3 ||
        word(8) !== 2 || word(10) !== 2 || 32 + word(16) > image.length) {
        throw new Error('EMVM requires a complete linked version 3 e.out image with 16-bit words and pointers.');
    }
}

export async function executeEmvm (module, image, onOutput) {
    validateEmvmImage(image);
    const chunk = new Uint8Array(512);
    let used = 0;
    let total = 0;
    const flush = () => {
        if (used) onOutput(chunk.slice(0, used));
        used = 0;
    };
    const vm = await WebAssembly.instantiate(module, {env: {
        em_image: index => image[index] ?? 0,
        em_getc: () => -1,
        em_putc: value => {
            if (++total > MAX_OUTPUT) throw new Error('EMVM console output limit reached.');
            chunk[used++] = value;
            if (value === 10 || used === chunk.length) flush();
        }
    }});
    let status;
    try {
        status = vm.exports.emvm_run();
    } finally {
        flush();
    }
    if (status < 256) return status & 0xff;

    const {memory, emvm_fault_pc: pc, emvm_fault_op: op, emvm_bad_mon: mon} = vm.exports;
    const globals = new DataView(memory.buffer);
    const monitor = globals.getUint16(mon.value, true);
    const cause = status < 512 ? `trap ${status - 256}` : `failure ${status}`;
    throw new Error(`EMVM ${cause} at PC ${globals.getUint16(pc.value, true)}, opcode ${globals.getUint8(op.value)}` +
        (monitor ? ` (unsupported monitor call ${monitor})` : '.'));
}
