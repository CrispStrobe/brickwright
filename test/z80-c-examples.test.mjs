// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import test from 'node:test';
import {loadAckCompiler} from './helpers/ack-wasm-package.mjs';
import {packageSourceRoot} from './helpers/package-source.mjs';
import {ackMachineConfig, ackRouteFor, compileAck} from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import {codeLanguageRoutes} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import examples from '../overlay/scratch-gui/src/lib/code-example-z80-c.js';

const ackOutput = new Map([
    ['euclid', 'GCD = 6'],
    ['fibonacci', '0 1 1 2 3 5 8'],
    ['binary-search', 'Index = 4'],
    ['bit-count', 'Set bits = 5'],
    ['rolling-checksum', 'Checksum = 210'],
    ['rle', 'A3B2C4D1'], ['sum-digits', 'Digit sum = 13'], ['reverse-word', '08Z'],
    ['histogram', 'Bins: 2 1 3'], ['insertion-sort', '1 3 4 5 6'],
    ['fixed-point', '2.37'], ['matrix-trace', 'Diagonal = 20']
]);

const sdccOutput = new Map([
    ['walking-zero', [254, 253, 251, 247, 239, 223, 191, 127, 254]],
    ['gray-code', [0, 1, 3, 2, 6, 7, 5, 4, 0]],
    ['bounce', [1, 2, 4, 8, 16, 32, 64, 128, 64, 32, 16, 8, 4, 2, 1]],
    ['thermometer', [0, 1, 3, 7, 15, 31, 63, 127, 255, 0]],
    ['pairs', [129, 66, 36, 24, 129]],
    ['lfsr', [1, 184, 92, 46, 23, 179, 225, 200]],
    ['checkerboard', [85, 170, 85, 170]], ['nibbles', [15, 30, 60, 120, 240, 15]],
    ['outward', [24, 36, 66, 129, 24]], ['shift-mask', [1, 5, 21, 85, 1]],
    ['bits-rotate', [7, 14, 28, 56, 112, 224, 193, 131, 7]], ['persistence', [255, 0, 255, 0, 0, 255, 0, 0, 0]]
]);

const hosted = process.env.BW_VERIFY_SDCC_Z80_EXAMPLES === '1';
// CI's unit job installs these tools for this file's shard and sets BW_REQUIRE_NATIVE_TOOLCHAINS=1:
// there a missing tool FAILS the test instead of skipping it (test/gate-shapes.test.mjs, AMBIENT-BINDING).
const requireNativeTools = process.env.BW_REQUIRE_NATIVE_TOOLCHAINS === '1';
const hasNativeSdcc = ['sdcc', 'makebin'].every(tool => spawnSync(tool, ['--version']).error?.code !== 'ENOENT');
const benchRoute = ackRouteFor('c', 'z80', 'z80bench');
const {createZ80Adapter} = await import(pathToFileURL(join(packageSourceRoot('bw-board'), 'z80-adapter.js')).href);

function traceLatch (rom, stepLimit, sampleLimit = Infinity) {
    const adapter = createZ80Adapter({config: ackMachineConfig(benchRoute).machineConfig, rom});
    const latch = adapter.machine.chips.latch1;
    const write = latch.write.bind(latch);
    const bytes = [];
    latch.write = (register, byte) => {
        bytes.push(byte);
        write(register, byte);
    };
    for (let step = 0; step < stepLimit && bytes.length < sampleLimit; ++step) {
        adapter.advanceNs(10_000_000);
    }
    return bytes;
}

async function sdccRom (source) {
    if (hosted) {
        const response = await fetch('https://stc-compiler.vercel.app/compile', {
            method: 'POST', headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({code: source, language: 'c', target: 'z80', format: 'bin'}),
            signal: AbortSignal.timeout(60000)
        });
        const result = await response.json();
        assert.ok(response.ok && result.success, JSON.stringify(result));
        return Buffer.from(result.base64, 'base64');
    }
    const directory = mkdtempSync(join(tmpdir(), 'bw-sdcc-z80-'));
    try {
        writeFileSync(join(directory, 'main.c'), source);
        execFileSync('sdcc', ['-mz80', '--code-loc', '0x0200', '--data-loc', '0x8000', 'main.c'], {cwd: directory});
        execFileSync('makebin', ['-s', '32768', 'main.ihx', 'main.bin'], {cwd: directory});
        return readFileSync(join(directory, 'main.bin'));
    } finally {
        rmSync(directory, {recursive: true, force: true});
    }
}

test('Z80 C examples declare the exact compatible profile and have unique catalog entries', () => {
    const profiles = codeLanguageRoutes('c', 'z80', {remoteToolchains: true});
    assert.equal(new Set(examples.map(example => example.id)).size, 24);
    assert.equal(new Set(examples.map(example => example.title)).size, 24);
    for (const {id, language, machine, routes, runProfile} of examples) {
        const name = id.slice('c-z80-'.length);
        const ack = ackOutput.has(name);
        assert.ok(ack || sdccOutput.has(name), id);
        assert.equal(language, 'c');
        assert.equal(machine, 'z80');
        assert.deepEqual(routes, [ack ? 'ack:z80bench' : 'sdcc-z80']);
        assert.ok(profiles.some(profile => profile.id === routes[0] && profile.available !== false), id);
        assert.equal(runProfile, ack ? 'bw-ack-z80bench-run' : 'bw-run-c-z80');
    }
});

test('ACK Wasm ROM examples print the expected result on the actual Z80 adapter', async t => {
    for (const [name, expected] of ackOutput) {
        await t.test(name, async () => {
            const {source} = examples.find(example => example.id === `c-z80-${name}`);
            const rom = await compileAck(source, benchRoute, {
                loadCompiler: loadAckCompiler,
                fetcher: () => assert.fail('ACK Z80 must use the packaged compiler')
            });
            const output = Buffer.from(traceLatch(rom, 100)).toString('latin1');
            assert.equal(output.replace(/\r/g, ''), `${expected}\n`);
        });
    }
});

test('SDCC ROM examples write the expected hardware patterns on the actual Z80 adapter', {
    skip: !hosted && !hasNativeSdcc && !requireNativeTools && 'SDCC and makebin are required for local qualification'
}, async t => {
    for (const [name, expected] of sdccOutput) {
        await t.test(name, async () => {
            const {source} = examples.find(example => example.id === `c-z80-${name}`);
            const rom = await sdccRom(source);
            assert.equal(rom[0], 0xc3, 'SDCC emits a jump at the reset vector');
            assert.deepEqual(traceLatch(rom, 1000, expected.length).slice(0, expected.length), expected);
        });
    }
});
