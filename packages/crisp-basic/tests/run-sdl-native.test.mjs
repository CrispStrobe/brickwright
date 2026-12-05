// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {access, mkdtemp, mkdir, readFile, readdir, realpath, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
import {hostSDLTarget, sdlNativeTarget} from '../scripts/sdl-native-targets.mjs';

const script = fileURLToPath(new URL('../scripts/run-sdl-native.mjs', import.meta.url));
// Two ordinary BBCSDL records (PRINT "é", END) and its SAVE trailer. This
// fixed byte fixture does not use the implementation to generate its oracle.
const tokenized = Buffer.from([9, 10, 0, 0xF1, 32, 34, 0xE9, 34, 13,
    5, 20, 0, 0xE0, 13, 0, 255, 255]);

async function fixture(t, bytes, name = 'source with spaces.bbc') {
    const directory = await realpath(await mkdtemp(join(tmpdir(), 'crisp-sdl-runner-test-')));
    t.after(() => rm(directory, {recursive: true, force: true}));
    const pack = join(directory, 'runtime pack');
    const temporary = join(directory, 'temporary source');
    const cwd = join(directory, 'caller directory');
    for (const path of [pack, temporary, cwd]) await mkdir(path);
    const filename = join(directory, name);
    const record = join(directory, 'capture.json');
    const wrapper = join(directory, 'capture runtime.mjs');
    await writeFile(filename, bytes);
    await writeFile(wrapper, `import {readFileSync, writeFileSync} from 'node:fs';
const sourcePath = process.env.CRISP_BASIC_SOURCE ?? null;
writeFileSync(process.env.CRISP_SDL_TEST_RECORD, JSON.stringify({
    args: process.argv.slice(2), cwd: process.cwd(), sourcePath,
    source: sourcePath ? readFileSync(sourcePath, 'latin1') : null,
    binary: sourcePath ? null : [...readFileSync(process.argv[3])],
    programPath: process.env.CRISP_BASIC_PROGRAM_PATH,
    callerDirectory: process.env.CRISP_BASIC_CWD,
    batch: process.env.CRISP_BASIC_BATCH,
    libraries: process.env.LD_LIBRARY_PATH
}));
process.stdout.write('runtime stdout\\n');
process.stderr.write('runtime stderr\\n');
process.exitCode = Number(process.env.CRISP_SDL_TEST_EXIT || 0);
`);
    const target = hostSDLTarget();
    const env = {...process.env, TMPDIR: temporary, TMP: temporary, TEMP: temporary,
        CRISP_BASIC_TARGET: target, CRISP_BASIC_SDL_RUNTIME_PACK: pack,
        CRISP_BASIC_SDL_RUNNER: JSON.stringify({executable: process.execPath, args: [wrapper]}),
        CRISP_SDL_TEST_RECORD: record, CRISP_SDL_TEST_EXIT: '0', LD_LIBRARY_PATH: 'retained-library-path'};
    const run = (args = [], overrides = {}) => {
        const result = spawnSync(process.execPath, [script, filename, ...args], {
            cwd, env: {...env, ...overrides}, encoding: 'utf8', timeout: 10000
        });
        assert.ifError(result.error);
        return result;
    };
    return {directory, pack, temporary, cwd, filename, record, target, run};
}

test('direct SDL runner accepts tokenized BBC input and preserves launch context', async t => {
    const f = await fixture(t, tokenized);
    const result = f.run(['argument with spaces', '"quoted"', '']);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, 'runtime stdout\n');
    assert.equal(result.stderr, 'runtime stderr\n');
    const captured = JSON.parse(await readFile(f.record, 'utf8'));
    assert.equal(captured.source, null);
    assert.equal(captured.sourcePath, null);
    assert.deepEqual(captured.binary, [...tokenized]);
    assert.equal(captured.programPath, f.filename);
    assert.equal(captured.cwd, f.cwd);
    assert.equal(captured.callerDirectory, f.cwd);
    assert.equal(captured.batch, '1');
    assert.equal(captured.libraries, f.pack + ':retained-library-path');
    assert.deepEqual(captured.args, [join(f.pack, sdlNativeTarget(f.target).runtime),
        f.filename, 'argument with spaces', '"quoted"', '']);
    assert.deepEqual(await readdir(f.temporary), []);
    assert.deepEqual(await readFile(f.filename), tokenized);
});

test('direct SDL runner retains UTF-8 text, BOM and CR line handling', async t => {
    const f = await fixture(t, Buffer.from('\uFEFF10 PRINT "À"\r20 END\r'), 'text source.bas');
    const result = f.run();
    assert.equal(result.status, 0, result.stderr);
    const captured = JSON.parse(await readFile(f.record, 'utf8'));
    assert.equal(captured.source, '10 PRINT "À"\n20 END\n');
    assert.deepEqual(await readdir(f.temporary), []);
});

test('direct SDL runner preserves text precedence when CR records also fit binary framing', async t => {
    const original = '10 PRINT "FIRST"'.padEnd(48) + '\r';
    const f = await fixture(t, Buffer.from(original), 'ambiguous.bas');
    const result = f.run();
    assert.equal(result.status, 0, result.stderr);
    const captured = JSON.parse(await readFile(f.record, 'utf8'));
    assert.equal(captured.source, original.replace(/\r/g, '\n'));
    assert.deepEqual(await readdir(f.temporary), []);
});

test('direct SDL runner refuses malformed binary before launching or creating temporary source', async t => {
    const f = await fixture(t, Buffer.from([6, 10, 0, 0xF1, 49, 13, 9, 20]));
    const result = f.run();
    assert.equal(result.status, 1);
    assert.match(result.stderr, /SourceError: .*source with spaces\.bbc:1:1: raw control byte/);
    await assert.rejects(access(f.record), {code: 'ENOENT'});
    assert.deepEqual(await readdir(f.temporary), []);
});

test('direct SDL runner preserves binary child failure status without temporary source', async t => {
    const f = await fixture(t, tokenized);
    const result = f.run([], {CRISP_SDL_TEST_EXIT: '23'});
    assert.equal(result.status, 23, result.stderr);
    const captured = JSON.parse(await readFile(f.record, 'utf8'));
    assert.equal(captured.sourcePath, null);
    assert.deepEqual(captured.binary, [...tokenized]);
    assert.deepEqual(await readdir(f.temporary), []);
});

test('direct SDL runner removes prepared source when the runtime cannot be launched', async t => {
    const f = await fixture(t, Buffer.from('PRINT "text"\nEND\n'));
    const result = f.run([], {CRISP_BASIC_SDL_RUNNER: JSON.stringify({
        executable: join(f.directory, 'missing-runtime')
    })});
    assert.equal(result.status, 1);
    assert.match(result.stderr, /ENOENT/);
    await assert.rejects(access(f.record), {code: 'ENOENT'});
    assert.deepEqual(await readdir(f.temporary), []);
});

test('direct SDL binary route removes an inherited text-source override', async t => {
    const f = await fixture(t, tokenized);
    const result = f.run([], {CRISP_BASIC_SOURCE: join(f.directory, 'unrelated.bas')});
    assert.equal(result.status, 0, result.stderr);
    const captured = JSON.parse(await readFile(f.record, 'utf8'));
    assert.equal(captured.sourcePath, null);
    assert.deepEqual(captured.binary, [...tokenized]);
    assert.deepEqual(await readdir(f.temporary), []);
});

test('direct SDL binary route rejects oversized input before launching', async t => {
    const f = await fixture(t, Buffer.concat([tokenized, Buffer.alloc(4 * 1024 * 1024)]));
    const result = f.run();
    assert.equal(result.status, 1);
    assert.match(result.stderr, /tokenized source exceeds the 4 MiB limit/);
    await assert.rejects(access(f.record), {code: 'ENOENT'});
    assert.deepEqual(await readdir(f.temporary), []);
});

test('direct SDL binary route rejects native path truncation using UTF-8 byte length', async t => {
    const f = await fixture(t, tokenized, 'é'.repeat(115) + '.bbc');
    assert.ok(Buffer.byteLength(f.filename) > 255);
    const result = f.run();
    assert.equal(result.status, 1);
    assert.match(result.stderr, /tokenized program path exceeds the native SDL 255-byte limit/);
    await assert.rejects(access(f.record), {code: 'ENOENT'});
    assert.deepEqual(await readdir(f.temporary), []);
});

test('direct SDL runner preserves text child failure status and removes prepared source', async t => {
    const f = await fixture(t, Buffer.from('PRINT "text"\nEND\n'));
    const result = f.run([], {CRISP_SDL_TEST_EXIT: '23'});
    assert.equal(result.status, 23, result.stderr);
    const captured = JSON.parse(await readFile(f.record, 'utf8'));
    assert.equal(captured.source, '1 PRINT "text"\n2 END\n');
    await assert.rejects(access(captured.sourcePath), {code: 'ENOENT'});
    assert.deepEqual(await readdir(f.temporary), []);
});

test('direct SDL text route keeps C1 controls and unsupported Unicode refused', async t => {
    for (const [source, error] of [
        ['PRINT "\u0080"\n', /raw control byte 0x80/],
        ['PRINT "\u2014"\n', /U\+2014 is not supported/]
    ]) {
        const f = await fixture(t, Buffer.from(source), 'plain-text.bas');
        const result = f.run();
        assert.equal(result.status, 1);
        assert.match(result.stderr, error);
        await assert.rejects(access(f.record), {code: 'ENOENT'});
        assert.deepEqual(await readdir(f.temporary), []);
    }
});
