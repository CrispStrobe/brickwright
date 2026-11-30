// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtemp, readFile, readdir, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {verifyCompilerBoard} from '../scripts/verify-compiler-boards.mjs';

async function workspace(t) {
    const dir = await mkdtemp(join(tmpdir(), 'crispbasic-board-source-'));
    t.after(() => rm(dir, {recursive: true, force: true}));
    return dir;
}

test('caller-supplied board sources and named fixtures are mutually exclusive', async () => {
    for (const fixture of ['all', 'input']) {
        await assert.rejects(verifyCompilerBoard({target: 'uno', sourceFile: 'outside.bas', fixture}),
            /mutually exclusive/);
    }
    for (const sourceFile of ['', null, 42]) {
        await assert.rejects(verifyCompilerBoard({target: 'pico', sourceFile}), /plain-text BASIC file path/);
    }
});

test('custom board sources reject tokenized files before reference execution or output creation', async t => {
    const dir = await workspace(t), sourceFile = join(dir, 'program.bbc');
    const bytes = Buffer.from([6, 10, 0, 0xF1, 49, 13, 0, 255, 255]);
    await writeFile(sourceFile, bytes);
    await assert.rejects(verifyCompilerBoard({target: 'uno', sourceFile, outputDirectory: join(dir, 'out')}),
        error => error.code === 'invalid-source-type' && error.filename === sourceFile);
    assert.deepEqual(await readFile(sourceFile), bytes);
    assert.deepEqual(await readdir(dir), ['program.bbc']);
});

test('unsupported external source receives its own filename before a toolchain is invoked', async t => {
    const dir = await workspace(t), sourceFile = join(dir, 'external.bas');
    await writeFile(sourceFile, 'PRINT EVAL("1+1")\nEND\n');
    await assert.rejects(verifyCompilerBoard({target: 'pico', sourceFile, outputDirectory: join(dir, 'out')}),
        error => error.filename === sourceFile && /EVAL/.test(error.message));
    assert.deepEqual(await readdir(dir), ['external.bas']);
});

test('digest-named custom source cannot be replaced by its report or generated artifact', async t => {
    const source = 'PRINT "preserved"\nEND\n';
    const digest = createHash('sha256').update(source).digest('hex').slice(0, 16);
    for (const extension of ['json', 'c', 'hex', 'elf']) {
        const dir = await workspace(t), filename = `arduino-uno-source-${digest}.${extension}`;
        const sourceFile = join(dir, filename);
        await writeFile(sourceFile, source);
        await assert.rejects(verifyCompilerBoard({target: 'uno', sourceFile, outputDirectory: dir}),
            /must not replace.*source file/);
        assert.equal(await readFile(sourceFile, 'utf8'), source);
        assert.deepEqual(await readdir(dir), [filename]);
    }
});
