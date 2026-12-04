// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtemp, readFile, readdir, rm, symlink, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {ackRouteFor, compileAck} from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';

const cli = fileURLToPath(new URL('../bin/bwlite.mjs', import.meta.url));
const call = (cwd, ...args) => spawnSync(process.execPath, [cli, 'machine', 'run-program', ...args], {
    cwd, encoding: 'utf8', env: {...process.env, NODE_NO_WARNINGS: '1'}, timeout: 30000
});

async function fixture (t, files) {
    const dir = await mkdtemp(join(tmpdir(), 'brickwright-machine-run-'));
    t.after(() => rm(dir, {recursive: true, force: true}));
    for (const [name, bytes] of Object.entries(files)) await writeFile(join(dir, name), bytes);
    return dir;
}

const com = (...bytes) => Uint8Array.of(...bytes);

// DOS INT 21h functions 08h (read without echo), 02h (write), 4Ch (exit).
const dosEcho = com(0xb4, 0x08, 0xcd, 0x21, 0x88, 0xc2, 0xb4, 0x02, 0xcd, 0x21, 0xb8, 42, 0x4c, 0xcd, 0x21);
// CP/M BDOS functions 06h with E=FFh (read), 02h (write), then return to CP/M.
const cpmEcho = com(0x0e, 6, 0x1e, 0xff, 0xcd, 5, 0, 0x5f, 0x0e, 2, 0xcd, 5, 0, 0xc9);

for (const [target, program, status, printLoop] of [
    // Print '!' once, then jump back to the jump instruction.
    ['msdos86', dosEcho, 42, com(0xb2, 33, 0xb4, 2, 0xcd, 0x21, 0xeb, 0xfe)],
    ['cpm', cpmEcho, 0, com(0x1e, 33, 0x0e, 2, 0xcd, 5, 0, 0xc3, 7, 1)]
]) {
    test(`machine run-program feeds console bytes to ${target} and returns status ${status}`, async t => {
        const cwd = await fixture(t, {'ECHO.COM': program, 'keys': 'Q'});
        const result = call(cwd, 'ECHO.COM', '--target', target, '--stdin', 'keys');
        assert.equal(result.status, status, result.stderr);
        assert.equal(result.stdout, 'Q');
        assert.equal(result.stderr, '');
    });

    test(`machine run-program bounds ${target} execution and keeps pending output`, async t => {
        const cwd = await fixture(t, {'loop.com': printLoop});
        const result = call(cwd, 'loop.com', '--target', target, '--max-steps', '30');
        assert.equal(result.status, 124, result.stderr);
        assert.equal(result.stdout, '!');
        assert.match(result.stderr, /instruction limit \(30\)/);
    });
}

const copySource = `
#include <errno.h>
#include <fcntl.h>
#include <stdio.h>
#include <unistd.h>
#if ACKCONF_WANT_O_TEXT_O_BINARY
#define BINARY O_BINARY
#else
#define BINARY 0
#endif
static unsigned char data[256];
int main(int argc, char **argv) {
    int first, second, out, written;
    if (argc != 4) { puts("expected two input names and one output name"); return 1; }
    first = open(argv[1], O_RDONLY | BINARY);
    second = open(argv[2], O_RDONLY | BINARY);
    if (first < 0 || second < 0) { puts("open failed"); return 1; }
    if (read(first, data, 128) != 128 || read(second, data + 128, 128) != 128) {
        puts("read failed");
        return 2;
    }
    close(first);
    close(second);
    out = open(argv[3], O_WRONLY | O_CREAT | O_TRUNC | BINARY, 0666);
    if (out < 0) { puts("create failed"); return 3; }
    written = write(out, data, 256);
    if (written != 256) { printf("write returned %d (errno %d)\\n", written, errno); return 4; }
    if (close(out) < 0) { puts("close failed"); return 5; }
    printf("copied %s\\n", argv[1]);
    return 0;
}
`;

for (const [target, cpu] of [['msdos86', 'i8086'], ['cpm', 'z80']]) {
    test(`machine run-program passes file arguments to an ACK-built ${target} program`, async t => {
        const {loadAckCompiler} = await import('./helpers/ack-wasm-package.mjs');
        const program = await compileAck(copySource, ackRouteFor('c', cpu, target), {
            loadCompiler: loadAckCompiler,
            fetcher: () => { throw new Error('Test requires the bundled ACK compiler.'); }
        });
        const first = Buffer.from(Array.from({length: 128}, (_, i) => i));
        const second = Buffer.from(Array.from({length: 128}, (_, i) => 255 - i));
        const cwd = await fixture(t, {'copy.com': program, 'part 1.bin': first, 'part=2.bin': second});
        const result = call(cwd, 'copy.com', '--target', target, '--args', '  First.Dat Second.Dat Result.Dat  ',
            '--mount', 'first.dat=part 1.bin', '--mount', 'SECOND.DAT=part=2.bin',
            '--extract', 'result.dat=joined.bin');
        assert.equal(result.status, 0, result.stderr || result.stdout);
        const extracted = await readFile(join(cwd, 'joined.bin'));
        const firstArgument = target === 'cpm' ? 'FIRST.DAT' : 'First.Dat';
        assert.equal(result.stdout, `copied ${firstArgument}\r\n`, `${result.stdout} Extracted ${extracted.length} bytes.`);
        assert.equal(result.stderr, '');
        assert.deepEqual(extracted, Buffer.concat([first, second]));
        assert.deepEqual(await readFile(join(cwd, 'part 1.bin')), first);
        assert.deepEqual(await readFile(join(cwd, 'part=2.bin')), second);
        assert.deepEqual((await readdir(cwd)).sort(), ['copy.com', 'joined.bin', 'part 1.bin', 'part=2.bin']);
    });
}

const dosExit = com(0xb8, 0, 0x4c, 0xcd, 0x21);

test('machine run-program preserves the largest DOS command tail and its terminator', async t => {
    // Print the length byte at PSP:80h and the terminator at PSP:FFh, then exit.
    const program = com(0x8a, 0x16, 0x80, 0x00, 0xb4, 2, 0xcd, 0x21,
        0x8a, 0x16, 0xff, 0x00, 0xb4, 2, 0xcd, 0x21, 0xb8, 0, 0x4c, 0xcd, 0x21);
    const cwd = await fixture(t, {'tail.com': program});
    const result = call(cwd, 'tail.com', '--target', 'msdos86', '--args', 'X'.repeat(125));
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, '~\r');
    assert.equal(result.stderr, '');
});

test('machine run-program rejects oversized and non-ASCII command tails on both targets', async t => {
    const cwd = await fixture(t, {'program.com': dosEcho});
    for (const target of ['msdos86', 'cpm']) {
        for (const [args, message] of [
            ['X'.repeat(126), /125 characters/],
            ['café', /printable ASCII/],
            ['FIRST\rSECOND', /printable ASCII/]
        ]) {
            const result = call(cwd, 'program.com', '--target', target, '--args', args);
            assert.equal(result.status, 1, result.stderr);
            assert.equal(result.stdout, '');
            assert.match(result.stderr, message);
        }
    }
});

test('machine run-program refuses invalid or ambiguous guest mappings and an oversized mount set', async t => {
    const half = new Uint8Array(4 * 1024 * 1024 + 1);
    const cwd = await fixture(t, {'halt.com': dosExit, 'input.bin': 'data', 'large.bin': half});
    const cases = [
        [['--mount', 'D:INPUT.DAT=input.bin'], /guest 8.3 file name/],
        [['--mount', '../A.DAT=input.bin'], /guest 8.3 file name/],
        [['--mount', 'A.DAT=input.bin', '--mount', 'a.dat=input.bin'], /mounted more than once/],
        [['--mount', 'A.DAT=large.bin', '--mount', 'B.DAT=large.bin'], /total at most 8 MiB/],
        [['--extract', 'A.DAT=out', '--extract', 'B.DAT=out2'], /at most one --extract/],
        [['--extract', 'A.DAT=out'], /A.DAT was not present at exit/]
    ];
    for (const [args, message] of cases) {
        const result = call(cwd, 'halt.com', '--target', 'msdos86', ...args);
        assert.equal(result.status, 1, result.stderr);
        assert.equal(result.stdout, '');
        assert.match(result.stderr, message);
    }
    assert.deepEqual((await readdir(cwd)).sort(), ['halt.com', 'input.bin', 'large.bin']);
});

test('machine run-program preserves existing files and symlinks at the extraction path', async t => {
    const cwd = await fixture(t, {'halt.com': dosExit, 'input.bin': 'new', 'existing.bin': 'original'});
    await symlink('existing.bin', join(cwd, 'alias.bin'));
    for (const path of ['existing.bin', 'alias.bin']) {
        const result = call(cwd, 'halt.com', '--target', 'msdos86', '--mount', 'A.DAT=input.bin',
            '--extract', `A.DAT=${path}`);
        assert.equal(result.status, 1, result.stderr);
        assert.match(result.stderr, /Extraction destination already exists/);
        assert.equal(await readFile(join(cwd, path), 'utf8'), 'original');
    }
    assert.deepEqual((await readdir(cwd)).sort(), ['alias.bin', 'existing.bin', 'halt.com', 'input.bin']);
});

test('machine run-program leaves the host disk alone on nonzero DOS exit or an exhausted CP/M run', async t => {
    const cwd = await fixture(t, {
        'fail.com': com(0xb8, 42, 0x4c, 0xcd, 0x21),
        'loop.com': com(0xc3, 0, 1),
        'input.bin': 'data'
    });
    for (const [program, target, status] of [['fail.com', 'msdos86', 42], ['loop.com', 'cpm', 124]]) {
        const result = call(cwd, program, '--target', target, '--max-steps', '30',
            '--mount', 'A.DAT=input.bin', '--extract', 'A.DAT=output.bin');
        assert.equal(result.status, status, result.stderr);
    }
    assert.deepEqual((await readdir(cwd)).sort(), ['fail.com', 'input.bin', 'loop.com']);
});

test('machine run-program requires an explicit supported target and a positive instruction budget', async t => {
    const cwd = await fixture(t, {'test.com': dosEcho});
    const cases = [
        [[], /Supply one .COM program and --target/],
        [['--target', 'pc86'], /Supply one .COM program and --target/],
        [['--target', 'msdos86', '--max-steps', '0'], /--max-steps must be an integer/],
        [['--target', 'msdos86', '--max-steps', '20000001'], /--max-steps must be an integer/],
        [['--target', 'msdos86', '--max-steps', '1e3'], /--max-steps must be an integer/],
        [['--target', 'msdos86', '--unexpected'], /Unknown option/]
    ];
    for (const [args, message] of cases) {
        const result = call(cwd, 'test.com', ...args);
        assert.equal(result.status, 1, result.stderr);
        assert.equal(result.stdout, '');
        assert.match(result.stderr, message);
    }
});

test('machine run-program rejects invalid images and oversized console input before emulation', async t => {
    const cwd = await fixture(t, {
        'not-com.exe': dosEcho, 'mz.com': 'MZ', 'empty.com': '', 'cpm-oversize.com': new Uint8Array(0xe301),
        'dos-oversize.com': new Uint8Array(0xff01), 'valid.com': dosEcho, 'long-input': new Uint8Array(65537)
    });
    const cases = [
        ['not-com.exe', 'msdos86', [], /Choose a \.COM file/],
        ['mz.com', 'msdos86', [], /raw \.COM program/],
        ['empty.com', 'msdos86', [], /between 1 and/],
        ['cpm-oversize.com', 'cpm', [], /between 1 and/],
        ['dos-oversize.com', 'msdos86', [], /between 1 and/],
        ['valid.com', 'msdos86', ['--stdin', 'long-input'], /--stdin must be at most 64 KiB/],
        ['valid.com', 'msdos86', ['--stdin', '.'], /must be a regular file/]
    ];
    for (const [name, target, args, message] of cases) {
        const result = call(cwd, name, '--target', target, ...args);
        assert.equal(result.status, 1, result.stderr);
        assert.equal(result.stdout, '');
        assert.match(result.stderr, message);
    }
});

test('machine run-program executes the three pinned ACK DOS catalog programs', {
    skip: process.env.BW_VERIFY_MACHINE_RUN_MEDIA !== '1' && 'Opt in to the Media Lab downloads'
}, async t => {
    const {libraryMedia, openLibraryMedia} = await import('../overlay/scratch-gui/src/lib/bw-machines/library-media.js');
    const {defaultImageFetcher} = await import('../overlay/scratch-gui/src/lib/bw-machines/activate.js');
    const primes = '2 3 5 7 11 13 17 19 23 29 31 37 41 43 47';
    const cases = [
        ['ack-c', 'Factorials, compiled by ACK, running on the 8086:', '8! = 40320'],
        ['ack-pascal', 'Primes up to 50:', primes],
        ['ack-modula2', 'Primes up to 50, from Modula-2:', primes]
    ];
    for (const [id, banner, expected] of cases) {
        await t.test(id, async t => {
            const item = libraryMedia.find(entry => entry.id === id);
            assert.ok(item);
            const signal = AbortSignal.timeout(30000);
            const config = await openLibraryMedia(item, {signal});
            assert.match(config.slots.com.sha256, /^[a-f0-9]{64}$/);
            const {bytes} = await defaultImageFetcher(config.slots.com, {signal});
            const cwd = await fixture(t, {[item.sample.file]: bytes});
            const result = call(cwd, item.sample.file, '--target', 'msdos86');
            assert.equal(result.status, 0, result.stderr);
            assert.equal(result.stderr, '');
            const lines = result.stdout.split(/\r?\n/).map(line => line.trim().replace(/ +/g, ' '));
            assert.ok(lines.includes(banner), result.stdout);
            assert.ok(lines.includes(expected), result.stdout);
        });
    }
});
