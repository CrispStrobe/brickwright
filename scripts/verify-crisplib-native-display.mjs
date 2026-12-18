// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {stm32WiredReplayFactory} from './lib/crisplib-stm32-wired-replay.mjs';

const sdk = process.env.CRISPLIB_SDK_DIR;
assert.ok(sdk, 'Set CRISPLIB_SDK_DIR to the CrispLib SDK checkout.');
const compiler = process.env.CRISPBASIC ??
    fileURLToPath(new URL('../packages/crisp-basic/bin/crispbasic.mjs', import.meta.url));
const fixtures = new URL('../overlay/scratch-gui/native-examples/', import.meta.url);

const tests = {
    'seven-segment': {
        card: 'gpio-peripherals', pins: ['PA0', 'PA1', 'PA2'],
        calls: ['Segment595Show(0, 2, 1, 10, 1)', 'DelayMs(20)'],
        check: board => assert.equal(board.getDeviceState('shift').latchReg, 0xf7)
    },
    max7219: {
        card: 'spi-sensors', pins: ['PA2', 'PA3', 'PA5'],
        calls: ['MatrixSelect(2, 3, 5)', 'MatrixBegin(7)', 'MatrixFill(255)', 'MatrixClear', 'MatrixRow(1, 4)'],
        check: board => assert.deepEqual([...board.getDeviceState('matrix').digits], [0, 4, 0, 0, 0, 0, 0, 0])
    },
    lcd20: {
        card: 'lcd20', pins: ['PA0', 'PA1'],
        calls: ['Lcd20Begin(0, 1, 39, 0)', 'Lcd20Clear', 'Lcd20Cursor(18, 3)', 'Lcd20Text("OK")', 'LcdBacklight(1)'],
        check: board => {
            assert.equal(String.fromCharCode(...board.getDeviceState('lcd').ddram.slice(78, 80)), 'OK');
            assert.equal(board.getDeviceState('backpack').outputReg & 8, 8);
        }
    },
    'oled-text': oledTest('oled-text', 'Ssd1306Begin(0, 1, 60)'),
    'sh1106-text': oledTest('sh1106-text', 'Sh1106Begin(0, 1, 60, 2)')
};

function oledTest(card, begin) {
    return {
        card, pins: ['PA0', 'PA1'],
        calls: [begin, 'OledClear', 'OledPixel(127, 0, 1)', 'OledText(124, 60, 1, "AB")', 'OledShow'],
        check: board => {
            const {displayOn, fb} = board.getDeviceState('oled');
            assert.equal(displayOn, true);
            assert.equal(fb[127], 1);
            assert.equal(fb[1023], 0x30);
        }
    };
}

const scratch = await mkdtemp(join(tmpdir(), 'crisplib-native-display-'));
try {
    for (const [platform, profile] of [['stm32f030', 'stm32'], ['stm32g030', 'stm32g030']]) {
        for (const [scenario, {card, pins, calls, check}] of Object.entries(tests)) {
            const source = join(scratch, scenario + '.bas');
            const out = join(scratch, platform, scenario);
            const program = calls.map((call, index) => (10 * (index + 1)) + ' IF FNCircuit' + call + ' <> 0 THEN GOTO 900');
            program.push('100 PRINT "DISPLAY OK"', '110 END', '900 PRINT "DISPLAY FAILED"', '910 END');
            await writeFile(source, program.join('\n') + '\n');
            execFileSync(resolve(sdk, 'tools/build-stm32f030-circuit.sh'), [scenario, out, platform], {
                env: {...process.env, CRISPBASIC: compiler, CRISPBASIC_PROGRAM: source}
            });
            const firmware = await readFile(join(out, 'crispbasic.bin'));
            const fixture = new URL('crisplib-' + profile + '-' + card + '/circuit.json', fixtures);
            const circuit = JSON.parse(await readFile(fixture, 'utf8'));
            const {board, output} = stm32WiredReplayFactory(platform, firmware)(circuit, {
                complete: /DISPLAY (?:OK|FAILED)\r?\n/, wiredPins: pins, deadlineMs: 1500
            });
            assert.match(output, /DISPLAY OK/, platform + ' ' + scenario + ' ' + JSON.stringify(output));
            check(board);
            console.log(platform, scenario, 'passed');
        }
    }
} finally {
    await rm(scratch, {recursive: true, force: true});
}
