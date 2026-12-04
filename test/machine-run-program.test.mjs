// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtemp, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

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
