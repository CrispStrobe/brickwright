import assert from 'node:assert/strict';
import test from 'node:test';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdtemp, readFile, readdir, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createNativeSession} from '../index.mjs';
import {isTokenizedBbc, sourceFromFileBytes} from '../src/file-source.mjs';
import {executable, target, runner, nativeOptions, nativeCliArgs} from './native-test-target.mjs';

const cli = fileURLToPath(new URL('../bin/crispbasic.mjs', import.meta.url));
function command(args, cwd) {
    const result = spawnSync(process.execPath, [cli, ...args], {cwd, input: '', timeout: 30000});
    assert.ifError(result.error);
    return result;
}
function execute(path, cwd, useRunner = false) {
    const result = spawnSync(useRunner && runner ? runner.executable : path,
        useRunner && runner ? [...(runner.args || []), path] : [], {cwd, input: '', timeout: 10000});
    assert.ifError(result.error);
    return result;
}
async function workspace(t) {
    const dir = await mkdtemp(join(tmpdir(), 'crisp-file-source-'));
    t.after(() => rm(dir, {recursive: true, force: true}));
    return dir;
}
async function reference(t, source, cwd) {
    const session = createNativeSession(nativeOptions());
    t.after(() => session.dispose());
    const result = await session.run(source, {filename: 'direct.bas', input: '', loadDir: cwd});
    assert.equal(result.status, 'completed', JSON.stringify(result));
    assert.equal(result.exitCode, 0);
    return Buffer.from(result.output);
}
async function interpreterFileRoutes(dir, filename, expected) {
    const direct = command(nativeCliArgs([filename]), dir);
    assert.equal(direct.status, 0, direct.stderr.toString());
    assert.deepEqual(direct.stdout, expected);
    assert.equal(direct.stderr.length, 0);
    const bundled = command(['bundle', filename, '--profile', 'headless', '--target', target.name,
        '--runtime', executable, '-o', 'packed', '--json'], dir);
    assert.equal(bundled.status, 0, bundled.stderr.toString());
    const result = execute(JSON.parse(bundled.stdout).path, dir, true);
    assert.equal(result.status, 0, result.stderr.toString());
    assert.deepEqual(result.stdout, expected);
    assert.equal(result.stderr.length, 0);
}

for (const [name, source] of [
    ['accented CRLF', `10 PRINT "À${'A'.repeat(35)}"\r\n20 END\r\n`],
    ['accented CR-only complete record', `10 PRINT "À${'A'.repeat(35)}"\r`],
    ['ASCII CR-only complete records', `${'10 PRINT "FIRST"'.padEnd(48)}\r${'20 PRINT "SECOND":END'.padEnd(49)}\r`]
]) {
    test(`file routes preserve actual BBCSDL bytes: ${name}`, async t => {
        const dir = await workspace(t);
        // The extension deliberately cannot choose binary or text semantics.
        const filename = join(dir, 'source.bbc');
        await writeFile(filename, source);
        const expected = await reference(t, source, dir);
        await interpreterFileRoutes(dir, filename, expected);
        const compiled = command(['compile', filename, '-o', 'compiled', '--json'], dir);
        assert.equal(compiled.status, 0, compiled.stderr.toString() || compiled.stdout.toString());
        const result = execute(join(dir, 'compiled'), dir);
        assert.equal(result.status, 0, result.stderr.toString());
        assert.deepEqual(result.stdout, expected);
        assert.equal(result.stderr.length, 0);
    });
}

test('binary file routes execute real tokenized records while compile refuses them before output', async t => {
    const dir = await workspace(t);
    const filename = join(dir, 'tokenized.bas');
    const bytes = Buffer.from([10, 10, 0, 0xF1, 32, 34, 72, 73, 34, 13, 5, 20, 0, 0xE0, 13, 0, 255, 255]);
    await writeFile(filename, bytes);
    const expected = await reference(t, '10 PRINT "HI"\n20 END\n', dir);
    // The interpreter's CHAIN loads these bytes directly, independently of the
    // JavaScript file routing and detokenizer being tested.
    assert.deepEqual(await reference(t, `CHAIN "${filename}"\n`, dir), expected);
    await interpreterFileRoutes(dir, filename, expected);
    const before = (await readdir(dir)).sort();
    const compiled = command(['compile', filename, '-o', 'refused', '--json'], dir);
    assert.equal(compiled.status, 1);
    const error = JSON.parse(compiled.stdout).error;
    assert.equal(error.code, 'invalid-source-type');
    assert.match(error.message, /tokenized.*plain-text/i);
    assert.deepEqual((await readdir(dir)).sort(), before);
    assert.deepEqual(await readFile(filename), bytes);
});

test('the pinned upstream BBCSDL binary library remains a binary file input', async () => {
    const lock = JSON.parse(await readFile(new URL('../native/libraries.lock.json', import.meta.url), 'utf8'));
    const entry = lock.bbcSDL.files.find(file => file.path === 'lib/aagfxlib.bbc');
    assert.ok(entry);
    // build:native and native-session share this library directory, including
    // cross builds whose executables live under .build/targets/<target>/.
    const bytes = await readFile(new URL(`../.build/${entry.path}`, import.meta.url));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), entry.sha256);
    assert.deepEqual([...bytes.subarray(-3)], [0, 255, 255]);
    assert.equal(isTokenizedBbc(bytes), true);
    assert.equal(sourceFromFileBytes(bytes), bytes);
});

test('corrupt UTF-8 and controls are refused at their source position by every file route', async t => {
    const dir = await workspace(t);
    for (const [name, bytes, diagnostic] of [
        ['control', Buffer.from('PRINT "\0"\n'), /raw control byte 0x00/],
        ['corrupt', Buffer.from([80, 82, 73, 78, 84, 32, 34, 0x80, 34, 10]), /U\+FFFD/]
    ]) {
        const filename = join(dir, `${name}.bas`);
        await writeFile(filename, bytes);
        for (const args of [nativeCliArgs([filename]), ['bundle', filename, '--profile', 'headless', '--runtime', executable],
            ['compile', filename, '--emit-c']]) {
            const result = command(args, dir);
            assert.equal(result.status, 1, result.stdout.toString());
            assert.match(result.stderr.toString(), /:1:8:/);
            assert.match(result.stderr.toString(), diagnostic);
        }
        assert.deepEqual((await readdir(dir)).sort(), name === 'control' ? ['control.bas'] : ['control.bas', 'corrupt.bas']);
    }
});
