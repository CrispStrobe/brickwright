// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {inspectApplicationArtifact} from '../overlay/scratch-gui/src/lib/bw-app/artifact.js';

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
