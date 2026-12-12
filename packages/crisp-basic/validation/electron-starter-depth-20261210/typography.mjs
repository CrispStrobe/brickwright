// SPDX-License-Identifier: BSD-3-Clause
// Exercise real tokenisation, interpreters, SDL glyphs and compiled executables.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {compileSource, createNativeSession, createWasmSession, runCompiledWasm} from '../../index.mjs';
import {buildCompiledC} from '../../src/compiler-targets.mjs';
import {tokenizeStarterSource} from '../../scripts/package-electron-starter.mjs';
import {runSDL} from '../../tests/helpers/electron-starter-sdl.mjs';

const letters = 'ÄÖÜäöüß';
const expected = Buffer.from(letters + '\r\n', 'latin1');
const source = 'PRINT "' + letters + '"\nEND\n';
const tokens = await tokenizeStarterSource(source);
assert.ok(tokens.includes(expected.subarray(0, 7)));
for (const make of [createNativeSession, createWasmSession]) {
    const session = make();
    try {
        for (const input of [source, tokens]) {
            const result = await session.run(input);
            assert.equal(result.status, 'completed', result.error?.message);
            assert.deepEqual(Buffer.from(result.output), expected);
        }
        console.log(make.name, 'source and .bbc', expected.toString('hex'));
    } finally { await session.dispose(); }
}

// Compare equal-sized cells at the same column. A missing-glyph placeholder
// would produce identical bitmaps for multiple letters.
const cleanups = [];
try {
    const {frame} = await runSDL({after: f => cleanups.push(f)}, 'intro',
        'MODE 1\nOFF\nPRINT "AOUaous"\nPRINT "' + letters + '"\nWAIT 5',
        {capture: true, transformDefinitions: () => ''});
    const base = frame.readUInt32LE(10);
    const height = frame.readInt32LE(22);
    assert.equal(frame.readUInt16LE(28), 24);
    assert.equal(frame.readInt32LE(18), 640);
    assert.equal(Math.abs(height), 512);
    const cell = (col, row) => {
        const parts = [];
        for (let i = 0; i < 16; i++) {
            const y = 16 * row + i;
            const offset = base + 3 * ((height > 0 ? 511 - y : y) * 640 + 16 * col);
            parts.push(frame.subarray(offset, offset + 48));
        }
        return Buffer.concat(parts).toString('hex');
    };
    const glyphs = Array.from(letters, (_, i) => cell(i, 1));
    assert.equal(new Set(glyphs).size, letters.length);
    for (const [i, glyph] of glyphs.entries()) {
        assert.notEqual(glyph, cell(i, 0), letters[i]);
        assert.notEqual(glyph, cell(8, 1), letters[i]);
    }
    console.log('SDL', letters, 'distinct from blanks, each other and AOUaous');
} finally { await Promise.all(cleanups.map(f => f())); }

const directory = await mkdtemp(join(tmpdir(), 'starter-letters-'));
try {
    for (const target of ['native', 'wasm32-wasi', 'wasm32-brickwright']) {
        const sourcePath = join(directory, target + '.c');
        const output = join(directory, target + (target === 'native' ? '.exe' : '.wasm'));
        await writeFile(sourcePath, compileSource(source, {target}).c);
        await buildCompiledC({target, sourcePath, output});
        const result = target === 'native' ? spawnSync(output, {timeout: 5000}) : await runCompiledWasm(await readFile(output));
        assert.equal(result.status ?? result.exitCode, 0);
        assert.deepEqual(Buffer.from(result.stdout), expected);
        console.log(target, expected.toString('hex'));
    }
} finally { await rm(directory, {recursive: true, force: true}); }
