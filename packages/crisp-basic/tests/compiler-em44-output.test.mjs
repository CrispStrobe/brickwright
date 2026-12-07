// SPDX-License-Identifier: BSD-3-Clause
// Independent EM load-format controls and production-builder output preservation.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {chmod, link, mkdir, mkdtemp, readFile, readdir, rm, stat, symlink, writeFile} from 'node:fs/promises';
import fs from 'node:fs/promises';
import {syncBuiltinESMExports} from 'node:module';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {compileSource} from '../src/compiler/index.mjs';
import {buildCompactC, validateCompactArtifact} from '../src/compiler-compact-targets.mjs';

const emText = ' mes 2,4,4\n exp $main\n pro $main,0\n loc 0\n ret 4\n end 0\n';

// Layout independently follows the pinned ACK EM load-file v3 contract. Text
// bytes are intentionally opaque here; unchanged live tests execute real ACK output.
function image({descriptors = [[1, 2]], dataBytes = 8, procedures = [[0, 0]], entry = 0} = {}) {
    const data = Buffer.from(descriptors.flat());
    const bytes = Buffer.alloc(48 + 4 + data.length + procedures.length * 8);
    for (const [offset, value] of [[0, 0x0ead], [6, 3], [8, 4], [10, 4]]) bytes.writeUInt16LE(value, offset);
    for (const [offset, value] of [[16, 4], [20, descriptors.length], [24, procedures.length],
        [28, entry], [32, 1], [36, dataBytes]]) bytes.writeUInt32LE(value, offset);
    data.copy(bytes, 52);
    procedures.forEach(([locals, address], index) => {
        bytes.writeUInt32LE(locals, 52 + data.length + index * 8);
        bytes.writeUInt32LE(address, 56 + data.length + index * 8);
    });
    return bytes;
}

test('EM44 rejects the original accepted 12-byte truncated header and every section truncation', () => {
    const original = Buffer.from('ad0e00000000000004000400', 'hex');
    assert.throws(() => validateCompactArtifact('em44', original), /EM44.*header/);
    const complete = image();
    for (let length = 0; length < complete.length; length++) {
        assert.throws(() => validateCompactArtifact('em44', complete.subarray(0, length)),
            undefined, `accepted a load image truncated to ${length} bytes`);
    }
    assert.equal(validateCompactArtifact('em44', complete).emModel, 'em44');
    assert.throws(() => validateCompactArtifact('em44', Buffer.concat([complete, Buffer.from([0])])), /trailing|length/);
});

test('EM44 checks version, unresolved references, reserved fields and text/procedure bounds', () => {
    for (const [label, offset, width, value] of [
        ['flags', 2, 2, 0x8000], ['unresolved', 4, 2, 1], ['version', 6, 2, 2],
        ['reserved header', 12, 2, 1], ['reserved header', 14, 2, 1],
        ['empty text', 16, 4, 0], ['unaligned text', 16, 4, 3],
        ['text beyond file', 16, 4, 0xfffffffc], ['too many descriptors', 20, 4, 0xffffffff],
        ['empty procedure table', 24, 4, 0], ['oversized procedure table', 24, 4, 0xffffffff],
        ['entry procedure', 28, 4, 1], ['data address space', 36, 4, 0xffffffff],
        ['reserved model header', 40, 4, 1], ['reserved model header', 44, 4, 1],
    ]) {
        const bytes = image();
        width === 2 ? bytes.writeUInt16LE(value, offset) : bytes.writeUInt32LE(value, offset);
        assert.throws(() => validateCompactArtifact('em44', bytes), undefined, label);
    }
    assert.throws(() => validateCompactArtifact('em44', image({procedures: [[0, 4]]})), /procedure.*text/);
    assert.throws(() => validateCompactArtifact('em44', image({procedures: [[0xffffffff, 0]]})), /local|address/);
});

test('EM44 validates all data initializer forms and bounds repeated data without expansion', () => {
    for (const [descriptor, dataBytes] of [
        [[1, 2], 8], [[2, 3, 0, 127, 255], 3], [[3, 1, 255, 255, 255, 255], 4],
        [[4, 1, 0, 0, 0, 0], 4], [[5, 1, 0, 0, 0, 0], 4],
        [[6, 2, 0, 128], 2], [[7, 1, 255], 1], [[8, 8, ...Buffer.from('1.25\0')], 8],
    ]) assert.equal(validateCompactArtifact('em44', image({descriptors: [descriptor], dataBytes})).emModel, 'em44');
    const repeated = image({descriptors: [[1, 2], [0, 2, 0, 0, 0]], dataBytes: 24});
    assert.equal(validateCompactArtifact('em44', repeated).dataBytes, 24);
    for (const [descriptors, dataBytes] of [
        [[[9, 1]], 0], [[[0, 1, 0, 0, 0]], 0], [[[1, 2]], 7], [[[1, 2]], 9],
        [[[1, 2], [0, 255, 255, 255, 255]], 8],
        [[[1, 2], [0, 0, 0, 0, 0], [0, 1, 0, 0, 0]], 8],
        [[[6, 8, 0, 0, 0, 0, 0, 0, 0, 0]], 8], [[[7, 3, 0, 0, 0]], 3],
        [[[8, 2, 49, 0]], 2], [[[8, 8, ...Array(128).fill(49), 0]], 8],
    ]) assert.throws(() => validateCompactArtifact('em44', image({descriptors, dataBytes})));
});

async function workspace(t) {
    const dir = await mkdtemp(path.join(os.tmpdir(), 'crispbasic-em44-output-'));
    t.after(() => rm(dir, {recursive: true, force: true}));
    return dir;
}

test('EM44 emission keeps the numbered BASIC source map, including physical blank lines', () => {
    const filename = 'numbered source.bas';
    const source = '10 REM fixture\r\n\r\n270 x%=42: PRINT x%\r\n990 END\r\n';
    const {sourceMap, metadata} = compileSource(source, {filename, target: 'em44'});
    assert.deepEqual({...sourceMap}, {10: 1, 270: 3, 990: 4});
    assert.equal(metadata.filename, filename);
    assert.equal(metadata.variables, 1);
});

test('EM44 CLI reports positioned refusals before replacing the existing artifacts', async t => {
    const dir = await workspace(t), filename = path.join(dir, 'numbered source.bas');
    const cli = fileURLToPath(new URL('../bin/crispbasic.mjs', import.meta.url));
    const output = path.join(dir, 'out.em'), companion = path.join(dir, 'out.e');
    const previousImage = image();
    await writeFile(output, previousImage);
    await writeFile(companion, emText);
    for (const [statement, code, column] of [
        ['PRINT 1.25', 'target-precision', 8],
        ['DIM a%(8192)', 'target-capacity', 9],
        ['INPUT "enter number",x%', 'target-profile', 2],
        ['READ x%', 'target-profile', 2],
        ['ON ERROR END', 'target-profile', 2],
        ['PRINT FNx(4)', 'target-profile', 8]
    ]) {
        await writeFile(filename, `10 REM fixture\r\n\r\n270 ${statement}\r\n990 END\r\n`);
        const result = spawnSync(process.execPath, [cli, 'compile', filename, '--target', 'em44',
            '--output', output, '--cc', path.join(dir, 'absent-ack'), '--json'], {encoding: 'utf8', timeout: 30000});
        assert.ifError(result.error);
        assert.equal(result.status, 1, statement);
        const {error} = JSON.parse(result.stdout);
        assert.deepEqual([error.filename, error.line, error.basicLine, error.column, error.code],
            [filename, 3, 270, column, code], statement);
        assert.deepEqual(await readFile(output), previousImage);
        assert.equal(await readFile(companion, 'utf8'), emText);
        assert.deepEqual((await readdir(dir)).sort(), ['numbered source.bas', 'out.e', 'out.em']);
    }
});

// A portable native provider shim supplies controlled external-tool results;
// unlike the live test it makes no ACK compilation/execution claim.
async function provider(dir, bytes = image(), {failLink = false, text = emText} = {}) {
    const source = path.join(dir, 'provider.c'), executable = path.join(dir, 'provider' + (process.platform === 'win32' ? '.exe' : ''));
    await writeFile(source, `#include <stdio.h>\n#include <string.h>\n
int main(int argc, char **argv) {
    static const unsigned char image[] = {${[...bytes].join(',')}};
    static const unsigned char text[] = {${[...Buffer.from(text)].join(',')}};
    const char *output = 0; int exporting = 0, i; FILE *file;
    for (i = 1; i < argc; ++i) {
        if (!strcmp(argv[i], "-c.e")) exporting = 1;
        if (!strcmp(argv[i], "-o") && i + 1 < argc) output = argv[++i];
    }
    if (!output || (!exporting && ${failLink ? 1 : 0})) return 1;
    file = fopen(output, "wb"); if (!file) return 2;
    if (exporting) fwrite(text, 1, sizeof(text), file); else fwrite(image, 1, sizeof(image), file);
    return fclose(file) ? 3 : 0;
}\n`);
    const built = spawnSync(process.env.CRISP_BASIC_C99_CC || 'gcc', ['-std=c89', source, '-o', executable],
        {encoding: 'utf8', timeout: 30000});
    assert.equal(built.status, 0, built.stderr);
    return executable;
}

test('EM44 preserves the original image when its companion destination is a directory', async t => {
    const dir = await workspace(t), sourcePath = path.join(dir, 'source.c'), output = path.join(dir, 'out.em');
    await writeFile(sourcePath, 'int main(void) { return 0; }\n');
    await writeFile(output, 'ORIGINAL');
    await mkdir(path.join(dir, 'out.e'));
    await writeFile(path.join(dir, 'out.e', 'keep'), 'directory contents');
    await assert.rejects(buildCompactC({sourcePath, target: 'em44', output, cc: await provider(dir)}));
    assert.equal(await readFile(output, 'utf8'), 'ORIGINAL');
    assert.equal(await readFile(path.join(dir, 'out.e', 'keep'), 'utf8'), 'directory contents');
    assert.deepEqual((await readdir(dir)).filter(name => /\.tmp$|\.bak$|^\.crispbasic/.test(name)), []);
});

test('EM44 refuses direct, hard-link and symbolic-link source companions before running a provider', async t => {
    for (const kind of ['direct', 'hard', 'symbolic']) {
        const dir = await workspace(t), output = path.join(dir, 'out.em'), companion = path.join(dir, 'out.e');
        const sourcePath = kind === 'direct' ? companion : path.join(dir, 'source.c');
        const source = 'int main(void) { return 0; }\n';
        await writeFile(sourcePath, source);
        await writeFile(output, 'previous image');
        if (kind === 'hard') await link(sourcePath, companion);
        if (kind === 'symbolic') {
            try { await symlink(sourcePath, companion); }
            catch (error) {
                if (process.platform === 'win32' && error.code === 'EPERM') continue;
                throw error;
            }
        }
        await assert.rejects(buildCompactC({sourcePath, target: 'em44', output,
            cc: path.join(dir, 'unavailable-provider')}), /source/);
        assert.equal(await readFile(sourcePath, 'utf8'), source);
        assert.equal(await readFile(companion, 'utf8'), source);
        assert.equal(await readFile(output, 'utf8'), 'previous image');
    }
});

test('EM44 failed export, link and malformed-image validation preserve both old outputs', async t => {
    for (const options of [{text: 'not EM'}, {failLink: true}, {bytes: image().subarray(0, 12)}]) {
        const dir = await workspace(t), sourcePath = path.join(dir, 'source.c'), output = path.join(dir, 'out.em');
        const companion = path.join(dir, 'out.e');
        await writeFile(sourcePath, 'int main(void) { return 0; }\n');
        await writeFile(output, 'previous image'); await writeFile(companion, 'previous EM');
        const cc = await provider(dir, options.bytes, options);
        await assert.rejects(buildCompactC({sourcePath, target: 'em44', output, cc}));
        assert.equal(await readFile(output, 'utf8'), 'previous image');
        assert.equal(await readFile(companion, 'utf8'), 'previous EM');
        assert.deepEqual((await readdir(dir)).filter(name => /\.tmp$|\.bak$|^\.crispbasic/.test(name)), []);
    }
});

test('EM44 publishes matching image and EM companions while preserving existing file modes', async t => {
    const dir = await workspace(t), sourcePath = path.join(dir, 'source.c'), output = path.join(dir, 'out.em');
    const companion = path.join(dir, 'out.e'), bytes = image();
    await writeFile(sourcePath, 'int main(void) { return 0; }\n');
    await writeFile(output, 'previous image'); await writeFile(companion, 'previous EM');
    await chmod(output, 0o600); await chmod(companion, 0o640);
    const built = await buildCompactC({sourcePath, target: 'em44', output, cc: await provider(dir, bytes)});
    assert.deepEqual(await readFile(output), bytes);
    assert.equal(await readFile(companion, 'utf8'), emText);
    assert.deepEqual(built.artifacts.map(item => path.basename(item.path)), ['out.em', 'out.e']);
    if (process.platform !== 'win32') {
        assert.equal((await stat(output)).mode & 0o777, 0o600);
        assert.equal((await stat(companion)).mode & 0o777, 0o640);
    }
    assert.deepEqual((await readdir(dir)).filter(name => /\.tmp$|\.bak$|^\.crispbasic/.test(name)), []);
});

test('EM44 rolls back both output paths when the primary-image rename fails after companion publication', async t => {
    for (const [oldImage, oldCompanion] of [[true, true], [true, false], [false, true], [false, false]]) {
        const dir = await workspace(t), sourcePath = path.join(dir, 'source.c'), output = path.join(dir, 'out.em');
        const companion = path.join(dir, 'out.e');
        await writeFile(sourcePath, 'int main(void) { return 0; }\n');
        if (oldImage) { await writeFile(output, 'previous image'); await chmod(output, 0o600); }
        if (oldCompanion) { await writeFile(companion, 'previous EM'); await chmod(companion, 0o640); }
        const cc = await provider(dir), originalRename = fs.rename;
        let injected = false;
        const replacement = t.mock.method(fs, 'rename', async (from, to) => {
            if (to === output && from.endsWith('.tmp')) {
                assert.equal(await readFile(companion, 'utf8'), emText,
                    'exercise failure after the companion really changed');
                injected = true;
                throw Object.assign(new Error('injected final-image publication failure'), {code: 'EIO'});
            }
            return originalRename(from, to);
        });
        syncBuiltinESMExports();
        try {
            await assert.rejects(buildCompactC({sourcePath, target: 'em44', output, cc}), error => error.code === 'EIO');
        } finally {
            replacement.mock.restore();
            syncBuiltinESMExports();
        }
        assert.ok(injected, 'publication failure must occur');
        for (const [file, existed, contents, mode] of [
            [output, oldImage, 'previous image', 0o600], [companion, oldCompanion, 'previous EM', 0o640]
        ]) {
            if (existed) {
                assert.equal(await readFile(file, 'utf8'), contents);
                if (process.platform !== 'win32') assert.equal((await stat(file)).mode & 0o777, mode);
            } else await assert.rejects(stat(file), error => error.code === 'ENOENT');
        }
        assert.deepEqual((await readdir(dir)).filter(name => /\.tmp$|\.bak$|^\.crispbasic/.test(name)), []);
    }
});
