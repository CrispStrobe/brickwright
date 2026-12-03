// SPDX-License-Identifier: BSD-3-Clause
export const ACK_EM_MAX_IMAGE_BYTES = 16 * 1024 * 1024;
export const ACK_EM_MODELS = Object.freeze({
    em22: Object.freeze({word: 2, pointer: 2}),
    em24: Object.freeze({word: 2, pointer: 4}),
    em44: Object.freeze({word: 4, pointer: 4})
});
const MAX_OUTPUT = 64 * 1024;

export function validateAckEmImage (image, platform) {
    const model = Object.hasOwn(ACK_EM_MODELS, platform) && ACK_EM_MODELS[platform];
    if (!model) throw new Error('Unsupported ACK EM data model.');
    const {word, pointer} = model;
    const name = platform.toUpperCase();
    if (!(image instanceof Uint8Array) || image.length < 16 + 8 * pointer || image.length > ACK_EM_MAX_IMAGE_BYTES) {
        throw new Error(`Invalid ${name} executable size.`);
    }
    const header = new DataView(image.buffer, image.byteOffset, image.byteLength);
    if (header.getUint16(0, true) !== 0x0ead || header.getUint16(4, true) !== 0 ||
        header.getUint16(6, true) !== 3 || header.getUint16(8, true) !== word ||
        header.getUint16(10, true) !== pointer) {
        throw new Error(`Expected a linked ACK ${name} version 3 executable with the ${word}/${pointer} data model.`);
    }
}

export function readAckEmImagePlatform (image) {
    if (!(image instanceof Uint8Array) || image.length < 2) {
        throw new Error('Choose a linked ACK EM22, EM24 or EM44 image.');
    }
    const header = new DataView(image.buffer, image.byteOffset, image.byteLength);
    const magic = header.getUint16(0, true);
    if (magic === 0x00ad) throw new Error('Link the compact EM module before running it.');
    if (magic !== 0x0ead || image.length < 12) {
        throw new Error('Choose a linked ACK EM22, EM24 or EM44 image.');
    }
    const word = header.getUint16(8, true);
    const pointer = header.getUint16(10, true);
    const platform = Object.keys(ACK_EM_MODELS).find(name =>
        ACK_EM_MODELS[name].word === word && ACK_EM_MODELS[name].pointer === pointer);
    if (!platform) throw new Error(`Unsupported ACK EM data model ${word}/${pointer}.`);
    validateAckEmImage(image, platform);
    return platform;
}

export const validateEm22Image = image => validateAckEmImage(image, 'em22');

export async function executeAckEm (createModule, wasmBinary, image, platform, onOutput, onOutputLimit = () => {}) {
    validateAckEmImage(image, platform);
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
                limitError = new Error(`${platform.toUpperCase()} console output limit reached.`);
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

export const executeEm22 = (createModule, wasmBinary, image, onOutput, onOutputLimit) =>
    executeAckEm(createModule, wasmBinary, image, 'em22', onOutput, onOutputLimit);
