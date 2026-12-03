// SPDX-License-Identifier: BSD-3-Clause
// Independent EM22 load-format controls, cross-model refusal and builder output preservation.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtemp, readFile, readdir, rm, writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {buildCompactC, validateCompactArtifact} from '../src/compiler-compact-targets.mjs';

const emText = ' mes 2,2,2\n exp $main\n pro $main,0\n loc 0\n ret 2\n end 0\n';

// Layout independently follows the pinned ACK EM load-file v3 contract
// (util/ass/assrl.c writes it, util/int/read.c reads it): eight 16-bit fields,
// then eight pointer-sized (here 2-byte) fields: text bytes, data descriptors,
// procedures, entry procedure, source lines, data bytes and two unused fields.
// Text bytes are opaque here; live tests execute real ACK output on em_int.
function image({descriptors = [[1, 2]], dataBytes = 4, procedures = [[0, 0]], entry = 0, text = 2} = {}) {
    const data = Buffer.from(descriptors.flat());
    const bytes = Buffer.alloc(32 + text + data.length + procedures.length * 4);
    for (const [offset, value] of [[0, 0x0ead], [6, 3], [8, 2], [10, 2], [16, text], [18, descriptors.length],
        [20, procedures.length], [22, entry], [24, 1], [26, dataBytes]]) bytes.writeUInt16LE(value, offset);
    data.copy(bytes, 32 + text);
    procedures.forEach(([locals, address], index) => {
        bytes.writeUInt16LE(locals, 32 + text + data.length + index * 4);
        bytes.writeUInt16LE(address, 34 + text + data.length + index * 4);
    });
    return bytes;
}

// A complete EM44 specimen (4-byte words, pointers and second-half header).
function em44Image() {
    const bytes = Buffer.alloc(48 + 4 + 2 + 8);
    for (const [offset, value] of [[0, 0x0ead], [6, 3], [8, 4], [10, 4]]) bytes.writeUInt16LE(value, offset);
    for (const [offset, value] of [[16, 4], [20, 1], [24, 1], [32, 1], [36, 8]]) bytes.writeUInt32LE(value, offset);
    bytes.set([1, 2], 52);
    return bytes;
}

test('EM22 accepts a complete specimen and rejects every truncation and trailing data', () => {
    const complete = image();
    const info = validateCompactArtifact('em22', complete);
    assert.deepEqual([info.emModel, info.format, info.wordBytes, info.pointerBytes, info.textBytes, info.dataBytes,
        info.procedures, info.sourceLines], ['em22', 'em22-load', 2, 2, 2, 4, 1, 1]);
    assert.throws(() => validateCompactArtifact('em22', complete.subarray(0, 31)), /EM22.*header/);
    for (let length = 0; length < complete.length; length++) {
        assert.throws(() => validateCompactArtifact('em22', complete.subarray(0, length)),
            undefined, `accepted a load image truncated to ${length} bytes`);
    }
    assert.throws(() => validateCompactArtifact('em22', Buffer.concat([complete, Buffer.from([0])])), /trailing|length/);
});

test('EM22 and EM44 images are refused by the other model', () => {
    assert.equal(validateCompactArtifact('em44', em44Image()).emModel, 'em44');
    assert.throws(() => validateCompactArtifact('em22', em44Image()), /EM22 image must use 2-byte words/);
    assert.throws(() => validateCompactArtifact('em44', image()), /EM44/);
    const em22Header = image();
    em22Header.writeUInt16LE(4, 8); em22Header.writeUInt16LE(4, 10);
    assert.throws(() => validateCompactArtifact('em22', em22Header), /2-byte words/);
    const mixed = image();
    mixed.writeUInt16LE(4, 10);
    assert.throws(() => validateCompactArtifact('em22', mixed), /2-byte pointers/);
    assert.throws(() => validateCompactArtifact('em22', Buffer.from('7f454c46', 'hex')), /ELF|magic/);
});

test('EM22 checks version, unresolved references, reserved fields and text/procedure bounds', () => {
    for (const [label, offset, value] of [
        ['magic', 0, 0x0107], ['flags', 2, 0x8000], ['unresolved', 4, 1], ['version', 6, 2],
        ['reserved header', 12, 1], ['reserved header', 14, 1],
        ['empty text', 16, 0], ['unaligned text', 16, 1], ['text beyond file', 16, 0xfffe],
        ['too many descriptors', 18, 0xffff], ['empty procedure table', 20, 0],
        ['oversized procedure table', 20, 0xffff], ['entry procedure', 22, 1],
        ['data address space', 26, 0xffff], ['reserved model header', 28, 1], ['reserved model header', 30, 1],
    ]) {
        const bytes = image();
        bytes.writeUInt16LE(value, offset);
        assert.throws(() => validateCompactArtifact('em22', bytes), undefined, label);
    }
    assert.throws(() => validateCompactArtifact('em22', image({procedures: [[0, 2]]})), /procedure.*text/);
    assert.throws(() => validateCompactArtifact('em22', image({procedures: [[0xffff, 0]]})), /local|address/);
    assert.equal(validateCompactArtifact('em22', image({procedures: [[0xfffe, 0], [4, 0]], entry: 1})).entryProcedure, 1);
});

test('EM22 validates word- and pointer-sized initializers and 2-byte repetition counts', () => {
    for (const [descriptor, dataBytes] of [
        [[1, 2], 4], [[2, 3, 0, 127, 255], 3], [[3, 2, 255, 255, 0, 128], 4],
        [[4, 1, 0, 0], 2], [[5, 2, 0, 0, 2, 0], 4],
        [[6, 2, 0, 128], 2], [[6, 4, 0, 0, 0, 128], 4], [[7, 1, 255], 1], [[8, 8, ...Buffer.from('1.25\0')], 8],
    ]) assert.equal(validateCompactArtifact('em22', image({descriptors: [descriptor], dataBytes})).emModel, 'em22', String(descriptor));
    const repeated = image({descriptors: [[1, 2], [0, 2, 0]], dataBytes: 12});
    assert.equal(validateCompactArtifact('em22', repeated).dataBytes, 12);
    assert.equal(validateCompactArtifact('em22', image({descriptors: [[1, 1], [0, 0xfe, 0x7f]], dataBytes: 0xfffe})).dataBytes, 0xfffe);
    for (const [descriptors, dataBytes] of [
        [[[9, 1]], 0], [[[0, 1, 0]], 0], [[[1, 2]], 3], [[[1, 2]], 5], [[[1, 2]], 8],
        // EM44-sized descriptors: 4-byte words/pointers and a 4-byte repetition count.
        [[[3, 1, 0, 0, 0, 0]], 4], [[[4, 1, 0, 0, 0, 0]], 4], [[[1, 2], [0, 2, 0, 0, 0]], 12],
        [[[1, 2], [0, 255, 255]], 4],
        [[[1, 2], [0, 0, 0], [0, 1, 0]], 4],
        [[[6, 8, 0, 0, 0, 0, 0, 0, 0, 0]], 8], [[[7, 3, 0, 0, 0]], 3],
        [[[8, 2, 49, 0]], 2], [[[8, 8, ...Array(128).fill(49), 0]], 8],
    ]) assert.throws(() => validateCompactArtifact('em22', image({descriptors, dataBytes})), undefined, JSON.stringify(descriptors));
});

async function workspace(t) {
    const dir = await mkdtemp(path.join(os.tmpdir(), 'crispbasic-em22-output-'));
    t.after(() => rm(dir, {recursive: true, force: true}));
    return dir;
}

// A portable native provider shim supplies controlled external-tool results and
// records its arguments; unlike the live test it makes no ACK compilation claim.
async function provider(dir, bytes = image(), {text = emText} = {}) {
    const source = path.join(dir, 'provider.c'), executable = path.join(dir, 'provider' + (process.platform === 'win32' ? '.exe' : ''));
    await writeFile(source, `#include <stdio.h>\n#include <string.h>\n
int main(int argc, char **argv) {
    static const unsigned char image[] = {${[...bytes].join(',')}};
    static const unsigned char text[] = {${[...Buffer.from(text)].join(',')}};
    const char *output = 0; int exporting = 0, em22 = 0, i; FILE *file;
    for (i = 1; i < argc; ++i) {
        if (!strcmp(argv[i], "-c.e")) exporting = 1;
        if (!strcmp(argv[i], "-mem22")) em22 = 1;
        if (!strcmp(argv[i], "-o") && i + 1 < argc) output = argv[++i];
    }
    if (!output || !em22) return 1;
    file = fopen(output, "wb"); if (!file) return 2;
    if (exporting) fwrite(text, 1, sizeof(text), file); else fwrite(image, 1, sizeof(image), file);
    return fclose(file) ? 3 : 0;
}\n`);
    const built = spawnSync(process.env.CRISP_BASIC_C99_CC || 'gcc', ['-std=c89', source, '-o', executable],
        {encoding: 'utf8', timeout: 30000});
    assert.equal(built.status, 0, built.stderr);
    return executable;
}

test('EM22 builds export then link with -mem22 and publish both companions', async t => {
    const dir = await workspace(t), sourcePath = path.join(dir, 'source.c'), output = path.join(dir, 'out.em');
    await writeFile(sourcePath, 'int main(void) { return 0; }\n');
    const built = await buildCompactC({sourcePath, target: 'em22', output, cc: await provider(dir)});
    const [exporting, linking] = built.commands.map(item => item.args);
    assert.equal(built.commands.length, 2);
    assert.deepEqual(exporting.slice(0, 4), ['-mem22', '-ansi', '-O', '-c.e']);
    assert.deepEqual([...linking.slice(0, 2), linking[3]], ['-mem22', '-.c', '-o']);
    assert.equal(linking[2], exporting[6], 'the image must be linked from the exported EM');
    assert.equal(path.basename(linking[2]), 'program.e');
    assert.deepEqual(await readFile(output), image());
    assert.equal(await readFile(path.join(dir, 'out.e'), 'utf8'), emText);
    assert.deepEqual(built.artifacts.map(item => [path.basename(item.path), item.emModel]), [['out.em', 'em22'], ['out.e', 'em22']]);
    assert.deepEqual((await readdir(dir)).filter(name => /\.tmp$|\.bak$|^\.crispbasic/.test(name)), []);
});

test('EM22 refuses EM44 text or images from the provider and preserves both old outputs', async t => {
    for (const options of [{text: ' mes 2,4,4\n exp $main\n'}, {bytes: em44Image()}, {bytes: image().subarray(0, 12)}]) {
        const dir = await workspace(t), sourcePath = path.join(dir, 'source.c'), output = path.join(dir, 'out.em');
        const companion = path.join(dir, 'out.e');
        await writeFile(sourcePath, 'int main(void) { return 0; }\n');
        await writeFile(output, 'previous image'); await writeFile(companion, 'previous EM');
        const cc = await provider(dir, options.bytes, options);
        await assert.rejects(buildCompactC({sourcePath, target: 'em22', output, cc}));
        assert.equal(await readFile(output, 'utf8'), 'previous image');
        assert.equal(await readFile(companion, 'utf8'), 'previous EM');
        assert.deepEqual((await readdir(dir)).filter(name => /\.tmp$|\.bak$|^\.crispbasic/.test(name)), []);
    }
});
