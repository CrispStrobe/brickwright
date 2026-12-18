// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {replayStc89I2c} from './lib/crisplib-stc89-i2c.mjs';
import {replayStc89Wired} from './lib/crisplib-stc89-wired.mjs';
import {stm32WiredReplayFactory} from './lib/crisplib-stm32-wired-replay.mjs';

const sdk = process.env.CRISPLIB_SDK_DIR;
assert.ok(sdk, 'Set CRISPLIB_SDK_DIR to the CrispLib SDK checkout.');
const compiler = process.env.CRISPBASIC ??
    fileURLToPath(new URL('../packages/crisp-basic/bin/crispbasic.mjs', import.meta.url));

const profiles = {
    stc89c52rc: {folder: 'stc89', buttonPin: 0, scl: 6, sda: 7},
    stm32f030: {folder: 'stm32', buttonPin: 2, scl: 0, sda: 1},
    stm32g030: {folder: 'stm32g030', buttonPin: 2, scl: 0, sda: 1}
};
const tests = {
    'gpio-input': {
        fixture: 'button-led',
        stm32Fixture: 'gpio-motor',
        control: 'button',
        instructions: ({buttonPin}) => [
            `IF FNCircuitGpioInputPullup(${buttonPin}) <> 0 THEN GOTO 900`,
            `STATE%=FNCircuitButtonPoll(${buttonPin},0,2,0)`,
            'IF STATE% <> 2 THEN GOTO 900',
            'IF FNCircuitDelayMs(10) <> 0 THEN GOTO 900',
            `NEWSTATE%=FNCircuitButtonPoll(${buttonPin},0,2,STATE%)`,
            'IF FNCircuitButtonEvent(STATE%,NEWSTATE%) <> 1 THEN GOTO 900',
            'IF FNCircuitButtonIsPressed(NEWSTATE%) <> 1 THEN GOTO 900'
        ]
    },
    'pcf8574': {
        fixture: 'pcf8574',
        stm32Fixture: 'i2c-peripherals',
        control: 'expButton',
        instructions: ({scl, sda}) => [
            `IF FNCircuitPcf8574Write(${scl},${sda},32,255) <> 0 THEN GOTO 900`,
            `LEVELS%=FNCircuitPcf8574Read(${scl},${sda},32)`,
            'IF LEVELS% <> 254 THEN GOTO 900',
            'IF FNCircuitPcf8574Pin(LEVELS%,0) <> 0 THEN GOTO 900',
            'LATCH%=FNCircuitPcf8574UpdateLatch(255,12,8)',
            'IF LATCH% <> 251 THEN GOTO 900',
            `IF FNCircuitPcf8574Write(${scl},${sda},32,LATCH%) <> 0 THEN GOTO 900`,
            `IF FNCircuitPcf8574Read(${scl},${sda},32) <> 250 THEN GOTO 900`
        ]
    },
    '74hc595': {
        fixture: 'shift-registers',
        stm32Fixture: 'gpio-peripherals',
        pins: [0, 1, 2],
        instructions: () => [
            'IF FNCircuitShift595Write(0,2,1,165) <> 0 THEN GOTO 900',
            'LATCH%=FNCircuitShift595SetOutput(165,1,1)',
            'IF FNCircuitShift595Write(0,2,1,LATCH%) <> 0 THEN GOTO 900'
        ]
    },
    '74hc165': {
        fixture: 'shift-registers',
        stm32Fixture: 'gpio-peripherals',
        pins: [2, 5, 7],
        instructions: () => [
            'LEVELS%=FNCircuitShift165Read(7,2,5)',
            'IF LEVELS% <> 165 THEN GOTO 900',
            'IF FNCircuitShift165Input(LEVELS%,0) <> 1 THEN GOTO 900',
            'IF FNCircuitShift165Input(LEVELS%,1) <> 0 THEN GOTO 900'
        ]
    },
    'keypad': {
        fixture: 'keypad',
        pins: [0, 1, 2, 3, 4, 5, 6, 7],
        instructions: () => [
            'KEY%=FNCircuitKeypad4Scan(0,4)',
            'STATE%=FNCircuitKeypad4Debounce(0,KEY%,1)',
            'KEYPOS%=FNCircuitKeypad4PressedKey(0,STATE%)',
            'IF FNCircuitKeypad4KeyAscii(KEYPOS%) <> 56 THEN GOTO 900'
        ]
    }
};

const requested = process.argv.slice(2);
assert.ok(requested.every(device => Object.hasOwn(tests, device)), 'Unknown digital lesson');
const selected = process.env.CRISPLIB_DIGITAL_BOARD;
assert.ok(!selected || Object.hasOwn(profiles, selected), 'Unknown native digital board');
const scratch = await mkdtemp(join(tmpdir(), 'crisplib-native-digital-'));
try {
    for (const platform of selected ? [selected] : Object.keys(profiles)) {
        const profile = profiles[platform];
        const stm32 = platform.startsWith('stm32');
        for (const device of requested.length ? requested : Object.keys(tests)) {
            const {fixture, stm32Fixture, pins, control, instructions} = tests[device];
            const program = [...instructions(profile), 'PRINT "DIGITAL OK"', 'END'].map((line, index) =>
                `${(index + 1) * 10} ${line}`);
            const input = join(scratch, `${device}.bas`);
            const output = join(scratch, platform, device);
            await writeFile(input, [...program, '900 PRINT "DIGITAL FAILED"', '910 END', ''].join('\n'));
            const builder = stm32 ? 'build-stm32f030-circuit.sh' : 'build-stc89-circuit.sh';
            const operands = stm32 ? [device, output, platform] : [output, device];
            // gate-shapes-allow (AMBIENT-BINDING): POSIX sh only interprets the SDK's own build script from CRISPLIB_SDK_DIR; the verdict is the replayed firmware below, and a missing sh throws.
            execFileSync('sh', [resolve(sdk, 'tools', builder), ...operands],
                {env: {...process.env, CRISPBASIC: compiler, CRISPBASIC_PROGRAM: input}, stdio: 'inherit'});
            const name = stm32 && stm32Fixture ? stm32Fixture : fixture;
            const schematic = new URL(
                `../overlay/scratch-gui/native-examples/crisplib-${profile.folder}-${name}/circuit.json`, import.meta.url);
            const data = JSON.parse(await readFile(schematic, 'utf8'));
            const options = {deadlineMs: 1200, complete: /DIGITAL (?:OK|FAILED)/,
                configure: control ? board => board.setControl(control, 1) : undefined};
            const io = pins || (device === 'gpio-input' ? [profile.buttonPin] : [profile.scl, profile.sda]);
            let replay;
            if (stm32) {
                const firmware = await readFile(join(output, 'crispbasic.bin'));
                const run = stm32WiredReplayFactory(platform, firmware);
                replay = run(data, {...options, wiredPins: io.map(pin => `PA${pin}`)});
            } else {
                const firmware = await readFile(join(output, 'crispbasic.ihx'), 'utf8');
                replay = device === 'pcf8574' ? await replayStc89I2c(data, firmware, options) :
                    await replayStc89Wired(data, firmware,
                        {...options, sample: () => {}, wiredPins: io.map(pin => `P1.${pin}`)});
            }
            assert.match(replay.output, /DIGITAL OK/, `${platform} ${device}\n${replay.output}`);
            if (device === '74hc595') assert.equal(replay.board.getDeviceState('shift').latchReg, 167);
            if (device === 'pcf8574') assert.equal(replay.board.getDeviceState('expander').outputReg, 251);
            console.log(`${platform} CrispBASIC ${device} passed`);
        }
    }
} finally {
    await rm(scratch, {recursive: true, force: true});
}
