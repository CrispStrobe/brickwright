// SPDX-License-Identifier: BSD-3-Clause
// Inspect linked-file structure, not the language that its code implements.
// A provider's AOT attestation still needs compiler/runtime qualification.

export class ArtifactInspectionError extends Error {
    constructor (code, message) {
        super(message);
        this.name = 'ArtifactInspectionError';
        this.code = code;
    }
}

const fail = (code, message) => { throw new ArtifactInspectionError(code, message); };
const bytesOf = input => input instanceof Uint8Array ? input : input instanceof ArrayBuffer ?
    new Uint8Array(input) : fail('artifact-bytes', 'Artifact inspection requires bytes.');

export function inspectApplicationArtifact (input) {
    const bytes = bytesOf(input);
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const need = (offset, length, what) => {
        if (!Number.isSafeInteger(offset) || !Number.isSafeInteger(length) || offset < 0 || length < 0 ||
            offset > bytes.length || length > bytes.length - offset) {
            fail('artifact-truncated', `Truncated or out-of-range ${what}.`);
        }
    };
    const number64 = (offset, little, what) => {
        need(offset, 8, what);
        const value = view.getBigUint64(offset, little);
        if (value > BigInt(Number.MAX_SAFE_INTEGER)) fail('artifact-range', `${what} exceeds the supported file range.`);
        return Number(value);
    };
    const result = (format, arch, kind, bits, extra = {}) =>
        ({format, arch, kind, bits, byteLength: bytes.byteLength, ...extra});

    need(0, 4, 'artifact signature');
    if (bytes[0] === 0x7f && bytes[1] === 0x45 && bytes[2] === 0x4c && bytes[3] === 0x46) {
        need(0, 16, 'ELF identification');
        const bits = bytes[4] === 1 ? 32 : bytes[4] === 2 ? 64 :
            fail('artifact-class', 'Unsupported ELF class.');
        if (![1, 2].includes(bytes[5]) || bytes[6] !== 1) fail('artifact-header', 'Invalid ELF encoding or version.');
        const little = bytes[5] === 1;
        const header = bits === 64 ? 64 : 52;
        need(0, header, 'ELF header');
        const type = view.getUint16(16, little);
        const machine = view.getUint16(18, little);
        const arch = ({3: 'x86', 40: 'arm32', 62: 'x86_64', 183: 'aarch64'})[machine];
        if (!arch) fail('artifact-architecture', `Unsupported ELF machine ${machine}.`);
        if ((['x86_64', 'aarch64'].includes(arch) ? 64 : 32) !== bits) {
            fail('artifact-architecture', 'ELF machine and word size disagree.');
        }
        if (![1, 2, 3].includes(type) || view.getUint32(20, little) !== 1 ||
            view.getUint16(bits === 64 ? 52 : 40, little) !== header) {
            fail('artifact-header', 'Invalid or unsupported ELF header.');
        }
        const phoff = bits === 64 ? number64(32, little, 'ELF program table offset') : view.getUint32(28, little);
        const entrySize = view.getUint16(bits === 64 ? 54 : 42, little);
        const count = view.getUint16(bits === 64 ? 56 : 44, little);
        if (count === 0xffff) fail('artifact-header', 'Extended ELF program counts are not supported by this contract.');
        if (count && entrySize !== (bits === 64 ? 56 : 32)) fail('artifact-header', 'Invalid ELF program entry size.');
        need(phoff, count * entrySize, 'ELF program table');
        const addressWord = offset => bits === 64 ? view.getBigUint64(offset, little) : BigInt(view.getUint32(offset, little));
        const addressLimit = 1n << BigInt(bits);
        // ARM32 encodes Thumb state in entry bit 0; it is not part of the address.
        const entry = arch === 'arm32' ? addressWord(24) & ~1n : addressWord(24);
        let load = false;
        let executable = type === 2;
        let executableEntry = false;
        for (let index = 0; index < count; index++) {
            const offset = phoff + index * entrySize;
            const segment = view.getUint32(offset, little);
            const fileOffset = bits === 64 ? number64(offset + 8, little, 'ELF segment offset') : view.getUint32(offset + 4, little);
            const fileSize = bits === 64 ? number64(offset + 32, little, 'ELF segment size') : view.getUint32(offset + 16, little);
            const memorySize = addressWord(offset + (bits === 64 ? 40 : 20));
            need(fileOffset, fileSize, 'ELF segment');
            if (segment === 1) {
                const address = addressWord(offset + (bits === 64 ? 16 : 8));
                const flags = view.getUint32(offset + (bits === 64 ? 4 : 24), little);
                if (memorySize < BigInt(fileSize)) fail('artifact-header', 'ELF load segment is smaller than its file data.');
                if (address + memorySize > addressLimit) fail('artifact-range', 'ELF load segment exceeds its address space.');
                load ||= fileSize > 0;
                executableEntry ||= Boolean(flags & 1) && entry >= address && entry - address < BigInt(fileSize);
            }
            if (segment === 3) executable = true; // PT_INTERP identifies a dynamically linked executable.
            if (segment === 2) { // A static PIE can have no PT_INTERP; DF_1_PIE records its role.
                const stride = bits === 64 ? 16 : 8;
                for (let pos = fileOffset; pos + stride <= fileOffset + fileSize; pos += stride) {
                    const tag = bits === 64 ? view.getBigUint64(pos, little) : BigInt(view.getUint32(pos, little));
                    if (tag === 0n) break;
                    const value = bits === 64 ? view.getBigUint64(pos + 8, little) : BigInt(view.getUint32(pos + 4, little));
                    if (tag === 0x6ffffffbn && (value & 0x08000000n)) executable = true;
                }
            }
        }
        if (type !== 1 && !load) fail('artifact-header', 'Linked ELF has no file-backed load segment.');
        // Shared libraries need no process entry. For executable roles, require
        // an entry in actual executable file data, not a zero-filled memory tail.
        // This structural check does not establish OS or dependency compatibility.
        if (type !== 1 && executable && !executableEntry) {
            fail('artifact-entry', 'ELF executable entry is outside every file-backed executable load segment.');
        }
        return result('elf', arch, type === 1 ? 'object' : executable ? 'executable' : 'shared-library', bits);
    }

    if (bytes[0] === 0x4d && bytes[1] === 0x5a) {
        need(0, 64, 'DOS/PE header');
        const offset = view.getUint32(60, true);
        need(offset, 24, 'PE header');
        if (offset < 64 || view.getUint32(offset, true) !== 0x00004550) fail('artifact-header', 'Invalid PE signature.');
        const machine = view.getUint16(offset + 4, true);
        const arch = ({0x14c: 'x86', 0x8664: 'x86_64', 0xaa64: 'aarch64', 0x1c4: 'arm32'})[machine];
        if (!arch) fail('artifact-architecture', `Unsupported PE machine ${machine}.`);
        const count = view.getUint16(offset + 6, true);
        const optionalSize = view.getUint16(offset + 20, true);
        const flags = view.getUint16(offset + 22, true);
        need(offset + 24, optionalSize, 'PE optional header');
        if (!count || !(flags & 2) || optionalSize < 2) fail('artifact-header', 'PE is not a linked executable image.');
        const magic = view.getUint16(offset + 24, true);
        const bits = magic === 0x20b ? 64 : magic === 0x10b ? 32 : fail('artifact-header', 'Unsupported PE optional header.');
        if (optionalSize < (bits === 64 ? 112 : 96) ||
            (['x86_64', 'aarch64'].includes(arch) ? 64 : 32) !== bits) {
            fail('artifact-architecture', 'PE machine, word size or optional header disagree.');
        }
        const sections = offset + 24 + optionalSize;
        need(sections, count * 40, 'PE section table');
        let fileBacked = false;
        for (let index = 0; index < count; index++) {
            const section = sections + index * 40;
            const size = view.getUint32(section + 16, true);
            const start = view.getUint32(section + 20, true);
            need(start, size, 'PE section');
            fileBacked ||= size > 0;
        }
        if (!fileBacked) fail('artifact-header', 'PE image has no file-backed section.');
        return result('pe', arch, flags & 0x2000 ? 'shared-library' : 'executable', bits);
    }

    const magic = view.getUint32(0, false);
    if ([0xcafebabe, 0xbebafeca, 0xcafebabf, 0xbfbafeca].includes(magic)) {
        fail('artifact-universal', 'Universal Mach-O needs separately verified architecture slices; use a thin artifact here.');
    }
    if ([0xfeedface, 0xcefaedfe, 0xfeedfacf, 0xcffaedfe].includes(magic)) {
        const little = [0xcefaedfe, 0xcffaedfe].includes(magic);
        const bits = [0xfeedfacf, 0xcffaedfe].includes(magic) ? 64 : 32;
        const header = bits === 64 ? 32 : 28;
        need(0, header, 'Mach-O header');
        const machine = view.getUint32(4, little);
        const arch = ({7: 'x86', 12: 'arm32', 0x01000007: 'x86_64', 0x0100000c: 'aarch64'})[machine];
        if (!arch || (['x86_64', 'aarch64'].includes(arch) ? 64 : 32) !== bits) {
            fail('artifact-architecture', 'Unsupported or inconsistent Mach-O CPU.');
        }
        const type = view.getUint32(12, little);
        if (![1, 2, 6, 8].includes(type)) fail('artifact-header', 'Unsupported Mach-O file type.');
        const count = view.getUint32(16, little);
        const commandsSize = view.getUint32(20, little);
        need(header, commandsSize, 'Mach-O load commands');
        if (count > commandsSize / 8) fail('artifact-header', 'Mach-O command count exceeds its table.');
        let position = header;
        let fileBacked = false;
        for (let index = 0; index < count; index++) {
            need(position, 8, 'Mach-O command');
            const command = view.getUint32(position, little);
            const size = view.getUint32(position + 4, little);
            if (size < 8 || size % 4 || size > header + commandsSize - position) {
                fail('artifact-header', 'Invalid Mach-O command size.');
            }
            if (command === 1 || command === 0x19) {
                const is64 = command === 0x19;
                if (size < (is64 ? 72 : 56)) fail('artifact-header', 'Truncated Mach-O segment command.');
                const start = is64 ? number64(position + 40, little, 'Mach-O segment offset') : view.getUint32(position + 32, little);
                const length = is64 ? number64(position + 48, little, 'Mach-O segment size') : view.getUint32(position + 36, little);
                need(start, length, 'Mach-O segment');
                fileBacked ||= length > 0;
            }
            position += size;
        }
        if (position !== header + commandsSize) fail('artifact-header', 'Mach-O load command table has trailing bytes.');
        if (type !== 1 && !fileBacked) fail('artifact-header', 'Linked Mach-O has no file-backed segment.');
        return result('mach-o', arch, type === 1 ? 'object' : type === 2 ? 'executable' : 'shared-library', bits);
    }

    if (magic === 0x0061736d) {
        need(0, 8, 'WebAssembly header');
        if (view.getUint32(4, true) !== 1 || typeof WebAssembly === 'undefined' || !WebAssembly.validate(bytes)) {
            fail('artifact-header', 'Invalid WebAssembly module for this verifier.');
        }
        let pos = 8;
        let functions = 0;
        const leb = () => {
            let value = 0;
            let scale = 1;
            for (let index = 0; index < 5; index++) {
                need(pos, 1, 'WebAssembly section length');
                const byte = bytes[pos++];
                value += (byte & 127) * scale;
                if (!(byte & 128)) return value;
                scale *= 128;
            }
            return fail('artifact-header', 'Invalid WebAssembly section length.');
        };
        const name = () => {
            const length = leb();
            need(pos, length, 'WebAssembly import name');
            pos += length;
        };
        const valueType = () => {
            need(pos, 1, 'WebAssembly value type');
            const type = bytes[pos++];
            if ([0x63, 0x64].includes(type)) leb(); // nullable/non-null reference with signed heap type
            else if (![0x7f, 0x7e, 0x7d, 0x7c, 0x7b, 0x70, 0x6f].includes(type)) {
                fail('artifact-header', 'This WebAssembly reference type is outside contract v1.');
            }
        };
        const limits = () => {
            const flags = leb();
            if (flags & 4) fail('artifact-architecture', 'Memory64 and table64 are not wasm32 application artifacts.');
            if (flags & ~3) fail('artifact-header', 'Unsupported WebAssembly limits flags.');
            leb();
            if (flags & 1) leb();
        };
        while (pos < bytes.length) {
            const section = bytes[pos++];
            const length = leb();
            const end = pos + length;
            need(pos, length, 'WebAssembly section');
            if (section === 10) functions = leb();
            if (section === 2) {
                const count = leb();
                for (let index = 0; index < count; index++) {
                    name(); name();
                    need(pos, 1, 'WebAssembly import kind');
                    const kind = bytes[pos++];
                    if (kind === 0) leb();
                    else if (kind === 1) { valueType(); limits(); }
                    else if (kind === 2) limits();
                    else if (kind === 3) { valueType(); need(pos, 1, 'WebAssembly global mutability'); pos++; }
                    else if (kind === 4) { leb(); leb(); }
                    else fail('artifact-header', 'Unsupported WebAssembly import kind.');
                }
            }
            if (section === 4 || section === 5) {
                const count = leb();
                for (let index = 0; index < count; index++) {
                    if (section === 4) valueType();
                    limits();
                }
            }
            if (pos > end) fail('artifact-header', 'WebAssembly declarations exceed their section.');
            pos = end;
        }
        if (!functions) fail('artifact-header', 'WebAssembly artifact contains no compiled function bodies.');
        return result('wasm', 'wasm32', 'module', 32, {definedFunctions: functions});
    }
    return fail('artifact-format', 'Artifact is not a supported ELF, PE, thin Mach-O or WebAssembly file.');
}
