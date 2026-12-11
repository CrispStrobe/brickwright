// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {ackActionPrefix, ackAvailableRoutes, ackFirmware, compileAck} from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import {ACK_8052_DEVICE} from '../overlay/scratch-gui/src/lib/bw-lang/ack-8052.js';
import {load8051Hex} from '../overlay/scratch-gui/src/lib/bw-asm/stc-image.js';
import {examplesForCode, matchesCodeExampleScope, galleryExamplesForCode} from '../overlay/scratch-gui/src/lib/code-example-library.js';
import emu from '../overlay/scratch-gui/src/lib/emu8051/emu8051.js';
import {createAck8052Bench} from '../overlay/scratch-gui/static/emu8052/bench.mjs';
import {loadAckCompiler} from './helpers/ack-wasm-package.mjs';
import {importPackageSource} from './helpers/package-source.mjs';

const targets = {mcs51: ACK_8052_DEVICE, stc12: 'stc12c5a60s2', stc15: 'stc15f2k60s2',
    stc15w: 'stc15w408as', stc89: 'stc89c52rc'};
const expected = new Map([
    ['uart-42', '42'], ['message', 'Hello, UART!'], ['count-up', '1|2|3|4|5'],
    ['count-down', '5|4|3|2|1|Go!'], ['port-pin', 'P1.0 high|P1.0 low|P1.0 high'],
    ['walk-bits', '1|2|4|8|16|32|64|128'], ['branch', 'below threshold'], ['sum', '15'],
    ['maximum', '71'], ['minutes', '12|34'], ['pack', '165|10|5'], ['checksum', '4']
]);
const decoder = new TextDecoder();
const {createEmu8051Adapter, createEmu8051DebugTarget, BoardImpl} = await importPackageSource('bw-board/index.js');

async function runGeneric (bytes) {
    const bench = await createAck8052Bench(bytes);
    let output = '';
    for (let slice = 0; slice < 1200; slice++) {
        const result = bench.runSlice();
        output += decoder.decode(result.bytes);
        if (result.status !== null) {
            assert.equal(result.status, 0, output);
            return output;
        }
    }
    assert.fail(`8052 did not exit: ${JSON.stringify(output)}`);
}

async function runStc (route, bytes, watchPin, serialBudgetNs = 30_000_000) {
    const {firmware} = ackFirmware(route, bytes, null);
    assert.equal(firmware.device, route.device);
    assert.equal(firmware.fCpu, 11059200);
    const core = await emu();
    const adapter = createEmu8051Adapter(core, {fosc: firmware.fCpu, part: firmware.device});
    const board = new BoardImpl();
    board.setNetlist([], []);
    board.setPower(true);
    const pinLevels = [];
    if (watchPin) {
        const setPin = board.setPin.bind(board);
        board.setPin = (pin, mode, high) => {
            if (pin === 'P1.0' && high !== pinLevels.at(-1)) pinLevels.push(high);
            return setPin(pin, mode, high);
        };
    }
    try {
        adapter.attachBoard(board);
        let output = '';
        adapter.onSerial(byte => { output += String.fromCharCode(byte); });
        assert.equal(load8051Hex(core, firmware.text), 0);
        const target = createEmu8051DebugTarget(core, {clockHz: firmware.fCpu});
        try {
            target.reset();
            target.run();
            for (let elapsed = 0; elapsed < serialBudgetNs && !output.includes('\0'); elapsed += 250_000) {
                target.runFor(250_000);
            }
            assert.ok(output.endsWith('\0'), `STC did not exit with UART status 0: ${JSON.stringify(output)}`);
            if (watchPin) assert.deepEqual(pinLevels.slice(-3), [true, false, true]);
            return output.slice(0, -1);
        } finally {
            target.detach();
        }
    } finally {
        adapter.destroy();
    }
}

const optimizerProbe = `#include <stdio.h>
static volatile unsigned char trials = 5;
static volatile unsigned char limit = 3;
static volatile unsigned int initial = 65534u;
static volatile unsigned int counter = 0;
static unsigned char table[4];
static unsigned char adjust(unsigned char value, unsigned char offset) {
    const unsigned char low = 17;
    if (value < 10) return value + low + offset;
    return value - low + offset;
}
int main(void) {
    unsigned char i;
    unsigned int total = 0;
    unsigned int word = initial;
    unsigned long wide = 0x12345678UL;
    for (i = 0; i < trials; i++) total += i * (i + 1);
    if (total != 40) return 1;
    printf("loop %u\\n", total);
    for (i = 0; i < limit; i++) word++;
    if (word != 1) return 2;
    printf("word %u\\n", word);
    for (i = 0; i < 4; i++) table[i] = adjust(i * 6, 2);
    if (table[0] != 19 || table[1] != 25 || table[2] != 253 || table[3] != 3) return 3;
    printf("bytes %u %u %u %u\\n", (unsigned)table[0], (unsigned)table[1],
        (unsigned)table[2], (unsigned)table[3]);
    do { counter++; } while (counter < limit);
    if (counter != 3) return 4;
    printf("volatile %u\\n", counter);
    for (i = 0; i < limit; i++) wide <<= 1;
    if (wide != 0x91a2b3c0UL) return 5;
    printf("wide %lx\\n", wide);
    return 0;
}
`;

test('ACK 8051 optimizer preserves loops, word wrap, byte locals, volatile stores and long shifts', async t => {
    const oracle = ['loop 40', 'word 1', 'bytes 19 25 253 3', 'volatile 3', 'wide 91a2b3c0'];
    for (const platform of ['mcs51', 'stc15']) {
        const route = ackAvailableRoutes('c', targets[platform]).find(candidate => candidate.platform === platform);
        assert.ok(route);
        for (const optimize of [0, 1]) {
            await t.test(`${platform} O${optimize}`, async () => {
                const bytes = await compileAck(optimizerProbe, route, {optimize, loadCompiler: loadAckCompiler,
                    fetcher: () => assert.fail('8051 firmware compiles offline')});
                const output = platform === 'mcs51' ? await runGeneric(bytes) : await runStc(route, bytes, false);
                assert.deepEqual(output.trim().split(/\r?\n/), oracle);
            });
        }
    }
});

const consoleOutput = new Map([
    ['greeting', 'Hello, Brickwright!'], ['rectangle-area', '42'],
    ['count-up', '1|2|3|4|5'], ['count-down', '5|4|3|2|1|Go!'], ['choose-message', 'Level complete'],
    ['sum', '15'], ['squares', '1|4|9|16|25'], ['coordinates', '11|12|13|21|22|23'],
    ['powers-of-two', '1|2|4|8|16|32'], ['swap', '25|14'], ['minutes-and-seconds', '12|34'], ['cube-function', '64'], ['smallest-reading', '4']
]);
for (const [platform, languages] of Object.entries({
    mcs51: ['c', 'pascal', 'modula2', 'ack-basic'],
    stc12: ['c', 'pascal'],
    stc15: ['c', 'pascal', 'modula2', 'ack-basic'],
    stc15w: ['c', 'pascal'],
    stc89: ['c', 'pascal']
})) {
    const machine = targets[platform];
    for (const language of languages) {
        const compactPascal = language === 'pascal' && ['stc15w', 'stc89'].includes(platform);
        const optimizations = compactPascal ? [0, 1] : [1];
        // STC89 Pascal coordinates completes at 36.0 ms of guest time at either optimization level.
        const serialBudgetNs = compactPascal ? 50_000_000 : 30_000_000;
        test(`ACK ${language} gallery runs on ${machine} and exposes the correct profile`, async t => {
            const route = ackAvailableRoutes(language, machine).find(candidate => candidate.platform === platform);
            assert.ok(route);
            const scope = target => galleryExamplesForCode.filter(example => example.routes?.includes(`ack:${platform}`) &&
                matchesCodeExampleScope(example, {machine: target, language}));
            const board = scope(machine);
            const stage = scope('stage');
            assert.equal(board.length, 12);
            assert.equal(new Set(board.map(example => example.title.en)).size, 12);
            assert.ok(board.every(example => example.runProfile === `${ackActionPrefix(route, machine)}-run`));
            if (platform === 'mcs51') {
                assert.equal(stage.length, 0);
            } else {
                assert.deepEqual(stage.map(example => example.source), board.map(example => example.source));
                assert.ok(stage.every(example => example.runProfile === `${ackActionPrefix(route, null)}-run`));
            }
            for (const example of board) {
                if (example.id === `${language}-ack-check-8052-uart`) continue;
                const prefix = `${language}-ack-${machine}-${platform}-`;
                assert.ok(example.id.startsWith(prefix), example.id);
                const lesson = example.id.slice(prefix.length);
                await t.test(lesson, async () => {
                    const oracle = (language === 'c' ? expected : consoleOutput).get(lesson);
                    assert.ok(oracle, example.id);
                    for (const optimize of optimizations) {
                        const bytes = await compileAck(example.source, route, {optimize, loadCompiler: loadAckCompiler,
                            fetcher: () => assert.fail('8051 examples compile offline')});
                        const output = platform === 'mcs51' ? await runGeneric(bytes) :
                            await runStc(route, bytes, lesson === 'port-pin', serialBudgetNs);
                        assert.equal(output.trim().split(/\r?\n/).map(line => line.trim()).join('|'), oracle, `-O${optimize}`);
                    }
                });
            }
        });
    }
}
