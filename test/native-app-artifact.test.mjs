// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {inspectApplicationArtifact} from '../overlay/scratch-gui/src/lib/bw-app/artifact.js';
import {elfFixture} from './fixtures/native-app/elf.mjs';

const wasm = Uint8Array.from([0, 97, 115, 109, 1, 0, 0, 0,
    1, 5, 1, 0x60, 0, 1, 0x7f, 3, 2, 1, 0, 7, 7, 1, 3, 102, 111, 111, 0, 0,
    10, 6, 1, 4, 0, 0x41, 42, 0x0b]);

test('inspects the actual host executable without inferring the language it runs', () => {
    const bytes = readFileSync(process.execPath);
    const info = inspectApplicationArtifact(bytes);
    assert.equal(info.arch, process.arch === 'arm64' ? 'aarch64' : process.arch === 'x64' ? 'x86_64' : 'x86');
    assert.equal(info.kind, 'executable');
    assert.equal(info.byteLength, bytes.length);
    assert.equal(info.format, process.platform === 'win32' ? 'pe' : process.platform === 'darwin' ? 'mach-o' : 'elf');
    assert.equal(info.execution, undefined, 'an executable Node host is not evidence that a user program is AOT');
    if (info.format === 'elf') {
        const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
        const little = bytes[5] === 1;
        const word64 = info.bits === 64;
        const offset = word64 ? Number(view.getBigUint64(32, little)) : view.getUint32(28, little);
        const size = view.getUint16(word64 ? 54 : 42, little);
        const count = view.getUint16(word64 ? 56 : 44, little);
        const changed = [];
        for (let index = 0; index < count; index++) {
            const header = offset + index * size;
            const flagsOffset = header + (word64 ? 4 : 24);
            const flags = view.getUint32(flagsOffset, little);
            if (view.getUint32(header, little) === 1 && (flags & 1)) {
                changed.push([flagsOffset, flags]);
                view.setUint32(flagsOffset, flags & ~1, little);
            }
        }
        assert.ok(changed.length, 'The actual host ELF must contain executable PT_LOAD data.');
        assert.throws(() => inspectApplicationArtifact(bytes), {code: 'artifact-entry'});
        for (const [position, flags] of changed) view.setUint32(position, flags, little);
        const entry = word64 ? view.getBigUint64(24, little) : view.getUint32(24, little);
        if (word64) view.setBigUint64(24, 0xffffffffffffffffn, little);
        else view.setUint32(24, 0xffffffff, little);
        assert.throws(() => inspectApplicationArtifact(bytes), {code: 'artifact-entry'});
        if (word64) view.setBigUint64(24, entry, little);
        else view.setUint32(24, entry, little);
        assert.deepEqual(inspectApplicationArtifact(bytes), info, 'Restoring the actual ELF restores its original classification.');
    }
});

test('ELF32/64 entry points require executable file data with exact half-open boundaries', () => {
    for (const bits of [32, 64]) for (const little of [true, false]) {
        const load = {type: 1, flags: 5, address: 0x1000n, memorySize: 8n, bytes: Uint8Array.of(0xc3, 0xc3)};
        for (const entry of [0x1000n, 0x1001n]) {
            assert.equal(inspectApplicationArtifact(elfFixture({bits, little, entry, segments: [load]})).kind, 'executable');
        }
        for (const entry of [0xfffn, 0x1002n, 0x1007n]) {
            assert.throws(() => inspectApplicationArtifact(elfFixture({bits, little, entry, segments: [load]})),
                {code: 'artifact-entry'});
        }
        const data = {...load, flags: 4};
        const otherCode = {...load, address: 0x2000n};
        assert.throws(() => inspectApplicationArtifact(elfFixture({bits, little, segments: [data, otherCode]})),
            {code: 'artifact-entry'}, 'Executable bytes elsewhere cannot validate an entry in nonexecutable data.');
        assert.equal(inspectApplicationArtifact(elfFixture({bits, little, entry: 0n,
            segments: [{...load, address: 0n}]})).kind, 'executable', 'Address zero may be a mapped entry.');
    }
});

test('ELF virtual addresses remain exact beyond Number precision and cannot wrap the address space', () => {
    for (const little of [true, false]) {
        const address = 0x20000000000001n;
        const load = {type: 1, flags: 5, address, bytes: Uint8Array.of(0xc3)};
        assert.equal(inspectApplicationArtifact(elfFixture({little, entry: address, segments: [load]})).kind, 'executable');
        for (const entry of [address - 1n, address + 1n]) {
            assert.throws(() => inspectApplicationArtifact(elfFixture({little, entry, segments: [load]})), {code: 'artifact-entry'});
        }
        assert.equal(inspectApplicationArtifact(elfFixture({little, entry: 0n,
            segments: [{...load, address: 0n, memorySize: 0x20000000000001n}]})).kind, 'executable');
        for (const bits of [32, 64]) {
            const last = (1n << BigInt(bits)) - 1n;
            assert.equal(inspectApplicationArtifact(elfFixture({bits, little, entry: last,
                segments: [{...load, address: last}]})).kind, 'executable');
            assert.throws(() => inspectApplicationArtifact(elfFixture({bits, little, entry: last,
                segments: [{...load, address: last, memorySize: 2n}]})), {code: 'artifact-range'});
        }
    }
});

test('ARM32 Thumb state does not become an address bit or change other architectures', () => {
    const load = {type: 1, flags: 5, address: 0x1000n, bytes: Uint8Array.of(0)};
    for (const little of [true, false]) {
        assert.equal(inspectApplicationArtifact(elfFixture({bits: 32, little, machine: 40, entry: 0x1001n,
            segments: [load]})).kind, 'executable');
        for (const [bits, machine] of [[32, 3], [64, 62], [64, 183]]) {
            assert.throws(() => inspectApplicationArtifact(elfFixture({bits, little, machine, entry: 0x1001n,
                segments: [load]})), {code: 'artifact-entry'});
        }
    }
});

test('ET_DYN executable markers require a mapped entry without imposing it on shared libraries or objects', () => {
    for (const bits of [32, 64]) for (const little of [true, false]) {
        const data = {type: 1, flags: 4, address: 0x1000n, bytes: Uint8Array.of(0)};
        assert.equal(inspectApplicationArtifact(elfFixture({bits, little, type: 3, entry: 0n,
            segments: [data]})).kind, 'shared-library');
        assert.equal(inspectApplicationArtifact(elfFixture({bits, little, type: 1, entry: 0n,
            segments: []})).kind, 'object');
        const dynamic = new Uint8Array(bits === 64 ? 32 : 16);
        const view = new DataView(dynamic.buffer);
        if (bits === 64) {
            view.setBigUint64(0, 0x6ffffffbn, little); // DT_FLAGS_1
            view.setBigUint64(8, 0x08000000n, little); // DF_1_PIE
        } else {
            view.setUint32(0, 0x6ffffffb, little);
            view.setUint32(4, 0x08000000, little);
        }
        for (const marker of [{type: 3, bytes: new TextEncoder().encode('/ld\0')}, {type: 2, bytes: dynamic}]) {
            for (const first of [true, false]) {
                const segments = first ? [marker, data] : [data, marker];
                assert.throws(() => inspectApplicationArtifact(elfFixture({bits, little, type: 3, segments})), {code: 'artifact-entry'});
                data.flags = 5;
                assert.equal(inspectApplicationArtifact(elfFixture({bits, little, type: 3, segments})).kind, 'executable');
                data.flags = 4;
            }
        }
    }
});

test('validates a real Wasm function, rejecting header-only or malformed modules', async () => {
    assert.equal((await WebAssembly.instantiate(wasm)).instance.exports.foo(), 42);
    assert.deepEqual(inspectApplicationArtifact(wasm), {
        format: 'wasm', arch: 'wasm32', kind: 'module', bits: 32, byteLength: wasm.length, definedFunctions: 1
    });
    assert.throws(() => inspectApplicationArtifact(wasm.slice(0, 8)), /no compiled function bodies/);
    assert.throws(() => inspectApplicationArtifact(wasm.slice(0, -1)), /Invalid WebAssembly/);
});

test('never classifies local or imported memory64 as wasm32', () => {
    for (const hex of [
        '0061736d010000000104016000000302010005030104000a040102000b',
        '0061736d01000000010401600000020801016d016d020400030201000a040102000b'
    ]) {
        const bytes = Buffer.from(hex, 'hex');
        assert.throws(() => inspectApplicationArtifact(bytes), /Memory64|Invalid WebAssembly/);
    }
});

test('recognizes ELF objects but does not call them linked executables', () => {
    const bytes = new Uint8Array(64);
    bytes.set([0x7f, 0x45, 0x4c, 0x46, 2, 1, 1]);
    const view = new DataView(bytes.buffer);
    view.setUint16(16, 1, true); // ET_REL
    view.setUint16(18, 62, true); // EM_X86_64
    view.setUint32(20, 1, true);
    view.setUint16(52, 64, true);
    assert.equal(inspectApplicationArtifact(bytes).kind, 'object');
    view.setUint16(16, 2, true);
    assert.throws(() => inspectApplicationArtifact(bytes), /no file-backed load segment/);
    view.setUint16(18, 3, true);
    assert.throws(() => inspectApplicationArtifact(bytes), /machine and word size disagree/);
});

const pe = () => {
    const bytes = new Uint8Array(1024);
    const view = new DataView(bytes.buffer);
    bytes.set([0x4d, 0x5a]);
    view.setUint32(60, 128, true);
    view.setUint32(128, 0x4550, true);
    view.setUint16(132, 0x8664, true);
    view.setUint16(134, 1, true);
    view.setUint16(148, 240, true);
    view.setUint16(150, 2, true);
    view.setUint16(152, 0x20b, true);
    view.setUint32(392 + 16, 512, true);
    view.setUint32(392 + 20, 512, true);
    return bytes;
};

test('PE checks its real COFF CPU, DLL role, optional header and section bounds', () => {
    const bytes = pe();
    assert.equal(inspectApplicationArtifact(bytes).arch, 'x86_64');
    const view = new DataView(bytes.buffer);
    view.setUint16(132, 0xaa64, true);
    view.setUint16(150, 0x2002, true);
    assert.deepEqual(inspectApplicationArtifact(bytes), {
        format: 'pe', arch: 'aarch64', kind: 'shared-library', bits: 64, byteLength: 1024
    });
    assert.throws(() => inspectApplicationArtifact(bytes.slice(0, 800)), /PE section/);
    view.setUint32(60, 0xfffffffe, true);
    assert.throws(() => inspectApplicationArtifact(bytes), /PE header/);
});

const macho = () => {
    const bytes = new Uint8Array(104);
    const view = new DataView(bytes.buffer);
    view.setUint32(0, 0xfeedfacf, true);
    view.setUint32(4, 0x100000c, true); // CPU_TYPE_ARM64
    view.setUint32(12, 2, true); // MH_EXECUTE
    view.setUint32(16, 1, true);
    view.setUint32(20, 72, true);
    view.setUint32(32, 0x19, true); // LC_SEGMENT_64
    view.setUint32(36, 72, true);
    view.setBigUint64(32 + 48, 104n, true);
    return bytes;
};

test('Mach-O handles thin CPU identity and rejects malformed commands or universal ambiguity', () => {
    const bytes = macho();
    assert.equal(inspectApplicationArtifact(bytes).arch, 'aarch64');
    const view = new DataView(bytes.buffer);
    view.setUint32(12, 6, true);
    assert.equal(inspectApplicationArtifact(bytes).kind, 'shared-library');
    view.setUint32(36, 0, true);
    assert.throws(() => inspectApplicationArtifact(bytes), /command size/);
    assert.throws(() => inspectApplicationArtifact(Uint8Array.from([0xca, 0xfe, 0xba, 0xbe])), /Universal Mach-O/);
});

test('does not trust extensions, four-byte magic, or a backing buffer outside a view', () => {
    assert.throws(() => inspectApplicationArtifact(new TextEncoder().encode('{"name":"game.exe"}')), /not a supported/);
    assert.throws(() => inspectApplicationArtifact(Uint8Array.of(0x7f, 69, 76, 70)), /ELF identification/);
    const wrapped = new Uint8Array(wasm.length + 20);
    wrapped.set(wasm, 10);
    assert.equal(inspectApplicationArtifact(wrapped.subarray(10, -10)).format, 'wasm');
    assert.throws(() => inspectApplicationArtifact(wrapped.subarray(10, 18)), /no compiled function/);
});
