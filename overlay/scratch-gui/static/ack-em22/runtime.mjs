// SPDX-License-Identifier: BSD-3-Clause
export const EM22_MAX_IMAGE_BYTES = 16 * 1024 * 1024;
const MAX_OUTPUT = 64 * 1024;

export function validateEm22Image (image) {
    if (!(image instanceof Uint8Array) || image.length < 32 || image.length > EM22_MAX_IMAGE_BYTES) {
        throw new Error('Invalid EM22 executable size.');
    }
    const header = new DataView(image.buffer, image.byteOffset, image.byteLength);
    if (header.getUint16(0, true) !== 0x0ead || header.getUint16(4, true) !== 0 ||
        header.getUint16(6, true) !== 3 || header.getUint16(8, true) !== 2 ||
        header.getUint16(10, true) !== 2) {
        throw new Error('Expected a linked ACK EM22 version 3 executable with the 2/2 data model.');
    }
}

export async function executeEm22 (createModule, wasmBinary, image, onOutput, onOutputLimit = () => {}) {
    validateEm22Image(image);
    const chunk = new Uint8Array(512);
    let used = 0;
    let total = 0;
    let limitError;
    const flush = () => {
        if (used) onOutput(chunk.slice(0, used));
        used = 0;
    };
    const write = byte => {
        if (byte == null) return;
        if (total === MAX_OUTPUT) {
            if (!limitError) {
                limitError = new Error('EM22 console output limit reached.');
                flush();
                onOutputLimit(limitError);
            }
            throw limitError;
        }
        total++;
        chunk[used++] = byte;
        if (byte === 10 || used === chunk.length) flush();
    };
    const encoder = new TextEncoder();
    const print = text => {
        for (const byte of encoder.encode(text + '\n')) write(byte);
    };

    try {
        const module = await createModule({
            wasmBinary,
            noInitialRun: true,
            thisProgram: 'em_int',
            stdin: () => null,
            stdout: write,
            stderr: write,
            print,
            printErr: print,
            preRun: [instance => {
                for (const key of ['USER', 'LOGNAME', 'PATH', 'PWD', 'HOME', 'LANG', '_']) {
                    instance.ENV[key] = undefined;
                }
                instance.FS.mkdir('/work');
                instance.FS.chdir('/work');
                instance.FS.writeFile('program.out', image);
            }]
        });
        let status;
        try {
            status = module.callMain(['program.out']);
        } catch (error) {
            if (error?.name !== 'ExitStatus' || !Number.isInteger(error.status)) throw error;
            status = error.status;
        }
        if (limitError) throw limitError;
        return status;
    } finally {
        flush();
    }
}
