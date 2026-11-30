// SPDX-License-Identifier: BSD-3-Clause
// Synthetic headers exercise the structural verifier only. Separate tests
// compile and execute a real host application; synthetic images are never run.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {buildCompiledC, verifyNativeCompiledExecutable, verifyWindowsCompiledExecutable} from '../src/compiler-targets.mjs';
import {nativePeFixture as pe} from './fixtures/native-pe.mjs';

function elf({architecture = 'x64', type = 3, byteOrder = 'LE'} = {}) {
    const [elfClass, machine] = {x64: [2, 62], arm64: [2, 183], arm: [1, 40], ia32: [1, 3], ppc: [1, 20]}[architecture];
    const wide = elfClass === 2, bytes = new Uint8Array(512), view = new DataView(bytes.buffer);
    const little = byteOrder === 'LE', header = wide ? 64 : 52;
    const u16 = (offset, value) => view.setUint16(offset, value, little);
    const u32 = (offset, value) => view.setUint32(offset, value, little);
    const word = (offset, value) => wide ? view.setBigUint64(offset, BigInt(value), little) : u32(offset, value);
    bytes.set([0x7f, 0x45, 0x4c, 0x46, elfClass, little ? 1 : 2, 1, 0]);
    u16(16, type); u16(18, machine); u32(20, 1); word(24, 0x1100);
    if (architecture === 'arm') u32(36, 0x05000400);
    word(wide ? 32 : 28, header); u16(wide ? 52 : 40, header);
    u16(wide ? 54 : 42, wide ? 56 : 32); u16(wide ? 56 : 44, 1);
    u32(header, 1); word(header + (wide ? 8 : 4), 0);
    word(header + (wide ? 16 : 8), 0x1000);
    word(header + (wide ? 32 : 16), bytes.length);
    word(header + (wide ? 40 : 20), bytes.length);
    u32(header + (wide ? 4 : 24), 5); word(header + (wide ? 48 : 28), 0x1000);
    return bytes;
}

function macho({architecture = 'arm64', legacy = false} = {}) {
    const bytes = new Uint8Array(1024), view = new DataView(bytes.buffer);
    const u32 = (offset, value) => view.setUint32(offset, value, true);
    const u64 = (offset, value) => view.setBigUint64(offset, BigInt(value), true);
    const words = architecture === 'x64' ? 42 : 68, startSize = legacy ? 16 + 4 * words : 24;
    u32(0, 0xfeedfacf); u32(4, architecture === 'x64' ? 0x01000007 : 0x0100000c);
    u32(12, 2); u32(16, 2); u32(20, 72 + startSize);
    u32(32, 0x19); u32(36, 72); u64(56, 0x100000000n);
    u64(64, 4096); u64(72, 0); u64(80, bytes.length); u32(88, 7); u32(92, 5);
    u32(104, legacy ? 5 : 0x80000028); u32(108, startSize);
    if (legacy) {
        u32(112, architecture === 'x64' ? 4 : 6); u32(116, words);
        u64(104 + (architecture === 'x64' ? 144 : 272), 0x100000200n);
    } else u64(112, 512);
    return bytes;
}

const verify = (bytes, platform, architecture, byteOrder = 'LE') =>
    verifyNativeCompiledExecutable(bytes, {platform, architecture, byteOrder});
const rejected = (bytes, platform, architecture, byteOrder) =>
    assert.throws(() => verify(bytes, platform, architecture, byteOrder), error => error.code === 'invalid-artifact');

for (const architecture of ['x64', 'arm64', 'arm', 'ia32']) {
    test('native ELF accepts complete ET_EXEC and PIE on ' + architecture, () => {
        for (const type of [2, 3]) {
            const receipt = verify(elf({architecture, type}), 'linux', architecture);
            assert.equal(receipt.architecture, architecture);
            assert.equal(receipt.elfType, type);
            assert.equal(receipt.entryPoint, '0x1100');
        }
    });
}

test('ELF byte order and ARM Thumb entry are interpreted explicitly', () => {
    const receipt = verify(elf({architecture: 'ppc', byteOrder: 'BE'}), 'linux', 'ppc', 'BE');
    assert.equal(receipt.machine, 20); assert.equal(receipt.byteOrder, 'BE');
    rejected(elf({architecture: 'ppc', byteOrder: 'BE'}), 'linux', 'ppc', 'LE');
    const thumb = elf({architecture: 'arm'});
    new DataView(thumb.buffer).setUint32(24, 0x1101, true);
    assert.equal(verify(thumb, 'linux', 'arm').entryPoint, '0x1101');
});

test('native ARM retains its EABI5 hard-float calling convention', () => {
    for (const flags of [0, 0x05000000, 0x05000200, 0x05000600, 0x04000400]) {
        const bytes = elf({architecture: 'arm'});
        new DataView(bytes.buffer).setUint32(36, flags, true);
        rejected(bytes, 'linux', 'arm');
    }
});

test('PIE may use a complete interpreter segment or be statically linked', () => {
    const bytes = elf(), view = new DataView(bytes.buffer);
    view.setUint16(56, 2, true); view.setUint32(120, 3, true);
    view.setBigUint64(128, 200n, true); view.setBigUint64(152, 11n, true);
    bytes.set([47, 108, 105, 98, 47, 108, 100, 46, 115, 111, 0], 200);
    assert.equal(verify(bytes, 'linux', 'x64').elfType, 3);
    const missingTerminator = bytes.slice(); missingTerminator[210] = 1;
    rejected(missingTerminator, 'linux', 'x64');
    view.setBigUint64(152, 1n, true);
    rejected(bytes, 'linux', 'x64');
    assert.equal(verify(elf(), 'linux', 'x64').elfType, 3);
});

test('native ELF rejects wrong architecture, class, ABI and truncated headers', () => {
    for (const mutate of [
        bytes => bytes.subarray(0, 63),
        bytes => { bytes[0] = 0; return bytes; },
        bytes => { bytes[4] = 1; return bytes; },
        bytes => { bytes[5] = 2; return bytes; },
        bytes => { bytes[7] = 9; return bytes; },
        bytes => { new DataView(bytes.buffer).setUint16(18, 183, true); return bytes; },
        bytes => { new DataView(bytes.buffer).setUint16(52, 52, true); return bytes; },
        bytes => { new DataView(bytes.buffer).setUint16(54, 32, true); return bytes; },
        bytes => { new DataView(bytes.buffer).setUint16(56, 0, true); return bytes; },
        bytes => { new DataView(bytes.buffer).setBigUint64(32, 500n, true); return bytes; },
        bytes => { new DataView(bytes.buffer).setBigUint64(40, 500n, true);
            new DataView(bytes.buffer).setUint16(58, 64, true); new DataView(bytes.buffer).setUint16(60, 1, true); return bytes; }
    ]) rejected(mutate(elf()), 'linux', 'x64');
    rejected(elf(), 'linux', 'unknown');
});

test('ELF libraries, objects, unmapped entries and truncated segment payloads cannot masquerade as applications', () => {
    for (const mutate of [
        bytes => { new DataView(bytes.buffer).setUint16(16, 1, true); return bytes; },
        bytes => { new DataView(bytes.buffer).setBigUint64(24, 0n, true); return bytes; },
        bytes => { new DataView(bytes.buffer).setBigUint64(24, 0x9000n, true); return bytes; },
        bytes => { new DataView(bytes.buffer).setUint32(68, 4, true); return bytes; },
        bytes => { new DataView(bytes.buffer).setBigUint64(96, 513n, true); return bytes; },
        bytes => { new DataView(bytes.buffer).setBigUint64(104, 511n, true); return bytes; },
        bytes => { new DataView(bytes.buffer).setBigUint64(96, 128n, true); return bytes; },
        bytes => { new DataView(bytes.buffer).setBigUint64(112, 3n, true); return bytes; },
        bytes => bytes.subarray(0, 400)
    ]) rejected(mutate(elf()), 'linux', 'x64');
});

for (const architecture of ['x64', 'arm64']) {
    test('Mach-O validates the host CPU and executable entry on ' + architecture, () => {
        for (const legacy of [false, true]) {
            const receipt = verify(macho({architecture, legacy}), 'darwin', architecture);
            assert.equal(receipt.format, 'mach-o-64'); assert.equal(receipt.architecture, architecture);
            assert.equal(receipt.fileType, 2);
            assert.equal(receipt.entryKind, legacy ? 'LC_UNIXTHREAD' : 'LC_MAIN');
        }
    });
}

test('Mach-O rejects another CPU, dylibs, objects and malformed load commands', () => {
    for (const mutate of [
        bytes => bytes.subarray(0, 31),
        bytes => { new DataView(bytes.buffer).setUint32(0, 0xcafebabe, true); return bytes; },
        bytes => { new DataView(bytes.buffer).setUint32(4, 0x01000007, true); return bytes; },
        bytes => { new DataView(bytes.buffer).setUint32(12, 6, true); return bytes; },
        bytes => { new DataView(bytes.buffer).setUint32(12, 1, true); return bytes; },
        bytes => { new DataView(bytes.buffer).setUint32(16, 0, true); return bytes; },
        bytes => { new DataView(bytes.buffer).setUint32(20, 1000, true); return bytes; },
        bytes => { new DataView(bytes.buffer).setUint32(36, 0, true); return bytes; },
        bytes => { new DataView(bytes.buffer).setUint32(36, 80, true); return bytes; },
        bytes => { new DataView(bytes.buffer).setUint32(96, 1, true); return bytes; },
        bytes => { new DataView(bytes.buffer).setUint32(108, 16, true); return bytes; },
        bytes => { new DataView(bytes.buffer).setBigUint64(80, 1025n, true); return bytes; },
        bytes => { new DataView(bytes.buffer).setBigUint64(64, 100n, true); return bytes; },
        bytes => { new DataView(bytes.buffer).setUint32(92, 3, true); return bytes; },
        bytes => { new DataView(bytes.buffer).setBigUint64(112, 0n, true); return bytes; },
        bytes => { new DataView(bytes.buffer).setBigUint64(112, 2048n, true); return bytes; },
        bytes => bytes.subarray(0, 512)
    ]) rejected(mutate(macho()), 'darwin', 'arm64');
    rejected(macho(), 'darwin', 'unknown');
});

test('native validation keeps the Windows PE verifier and receipt compatible', () => {
    assert.deepEqual(verify(pe(), 'win32', 'x64'), verifyWindowsCompiledExecutable(pe(), 'x64'));
    rejected(pe(), 'win32', 'arm64');
    rejected(elf(), 'darwin', 'x64');
    rejected(macho(), 'linux', 'arm64');
    rejected(elf(), 'unknown', 'x64');
});

async function workspace(t) {
    const directory = await mkdtemp(join(tmpdir(), 'crispbasic-native-artifacts-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    return directory;
}

test('a real host build publishes its verified ABI and executes successfully', async t => {
    const directory = await workspace(t), sourcePath = join(directory, 'source.c'), output = join(directory, 'program.exe');
    await writeFile(sourcePath, '#include <stdio.h>\nint main(void) { fputs("native", stdout); return 0; }\n');
    const receipt = await buildCompiledC({sourcePath, output});
    const bytes = await readFile(output);
    assert.deepEqual(receipt.artifacts[0].abi, verifyNativeCompiledExecutable(bytes));
    assert.equal(receipt.artifacts[0].abi.architecture, process.arch);
    const result = spawnSync(output, [], {timeout: 10000});
    assert.ifError(result.error); assert.equal(result.status, 0);
    assert.deepEqual(result.stdout, Buffer.from('native'));
});

test('a successful compiler process cannot publish invalid output over an existing program', async t => {
    const directory = await workspace(t), copierSource = join(directory, 'copy.c'), copier = join(directory, 'copy.exe');
    // Build an intentionally dishonest test compiler. It copies program.c to
    // the requested output and reports zero; these are not real build passes.
    await writeFile(copierSource, '#include <stdio.h>\nint main(int argc, char **argv) {' +
        'FILE *in=fopen("program.c","rb"), *out=fopen(argv[argc-1],"wb"); int c;' +
        'if(!in||!out)return 2; while((c=fgetc(in))!=EOF)if(fputc(c,out)==EOF)return 3;' +
        'if(fclose(in)||fclose(out))return 4; return 0;}\n');
    const built = spawnSync(process.env.CC || 'gcc', ['-std=c99', copierSource, '-o', copier], {encoding: 'utf8', timeout: 30000});
    assert.ifError(built.error); assert.equal(built.status, 0, built.stderr);
    const sourcePath = join(directory, 'input.c'), output = join(directory, 'existing.exe');
    const wrongArchitecture = process.platform === 'win32' ? elf() :
        process.platform === 'darwin' ? macho({architecture: process.arch === 'arm64' ? 'x64' : 'arm64'}) :
        elf({architecture: process.arch === 'arm64' ? 'x64' : 'arm64'});
    for (const input of [Buffer.from('not an executable'), wrongArchitecture]) {
        await writeFile(sourcePath, input); await writeFile(output, 'previous application');
        await assert.rejects(buildCompiledC({sourcePath, output, cc: copier}), error => error.code === 'invalid-artifact');
        assert.equal(await readFile(output, 'utf8'), 'previous application');
        assert.deepEqual(await readFile(sourcePath), Buffer.from(input));
    }
    // Exercise the real Windows publication path on every CI host. The helper
    // is still a native test executable; it deliberately returns malformed PE
    // bytes, which must be rejected before the existing output is replaced.
    const module = new URL('../src/compiler-targets.mjs', import.meta.url).href;
    const noEntry = pe(); noEntry.writeUInt32LE(0, 152 + 16);
    const dataEntry = pe(); dataEntry.writeUInt32LE(0x2000, 152 + 16);
    for (const input of [pe().subarray(0, 512), pe().subarray(0, 1535), noEntry, dataEntry]) {
        await writeFile(sourcePath, input); await writeFile(output, 'previous Windows application');
        const check = spawnSync(process.execPath, ['--input-type=module', '-e', `
            import assert from 'node:assert/strict';
            Object.defineProperty(process, 'platform', {value: 'win32'});
            Object.defineProperty(process, 'arch', {value: 'x64'});
            const {buildCompiledC} = await import(${JSON.stringify(module)});
            await assert.rejects(buildCompiledC({sourcePath: ${JSON.stringify(sourcePath)},
                output: ${JSON.stringify(output)}, cc: ${JSON.stringify(copier)}}),
                error => error.code === 'invalid-artifact');
        `], {encoding: 'utf8', timeout: 10000});
        assert.ifError(check.error); assert.equal(check.status, 0, check.stderr);
        assert.equal(await readFile(output, 'utf8'), 'previous Windows application');
        assert.deepEqual(await readFile(sourcePath), Buffer.from(input));
    }
});
