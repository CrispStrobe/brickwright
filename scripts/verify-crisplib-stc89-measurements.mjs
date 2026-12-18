// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {crispBasicBenchSource} from '../overlay/scratch-gui/src/lib/code-example-crisplib-bench.js';
import {replayStc89I2c} from './lib/crisplib-stc89-i2c.mjs';
import {replayStc89Wired} from './lib/crisplib-stc89-wired.mjs';

const sdk = process.env.CRISPLIB_SDK_DIR;
assert.ok(sdk, 'Set CRISPLIB_SDK_DIR to the CrispLib SDK checkout.');
const compiler = process.env.CRISPBASIC ??
    fileURLToPath(new URL('../packages/crisp-basic/bin/crispbasic.mjs', import.meta.url));
const tests = {
    mcp4725: [/DAC code read back:\s*2048/, /DAC code read back:\s*3072/],
    mcp3008: [/ADC input mV:\s*2500/],
    tmp36: [/Temperature in tenths of a degree C:\s*247/],
    bh1750: [/Thousands of lux:\s*40/, /Remaining lux:\s*0/],
    ina219: [/Bus voltage mV:\s*4800/, /Current mA:\s*-125/, /Bus power mW:\s*-600/],
    as5600: [/Magnet present:\s*1/, /Angle in tenths of a degree:\s*2700/, /Angle from software zero in tenths:\s*1800/],
    bmp280: [/T10:\s*-125/, /P10:\s*9876/],
    tcs34725: [/Clear thousands:\s*50/, /Blue thousands:\s*65/, /Blue remainder:\s*535/],
    veml7700: [/Ambient light lux:\s*2688/],
    mpu6050: [/Y acceleration mg:\s*-500/, /Z acceleration mg:\s*1000/,
        /X gyro in tenths of a degree per second:\s*-200/, /Sensor temperature in tenths of a degree C:\s*965/]
};
const requested = process.argv.slice(2);
assert.ok(requested.every(bench => Object.hasOwn(tests, bench)), 'Unknown measurement lesson');
const scratch = await mkdtemp(join(tmpdir(), 'crisplib-stc89-measurements-'));
try {
    for (const bench of requested.length ? requested : Object.keys(tests)) {
        const patterns = tests[bench];
        const fixture = new URL(`../overlay/scratch-gui/native-examples/crisplib-stc89-${bench}/circuit.json`, import.meta.url);
        const data = JSON.parse(await readFile(fixture, 'utf8'));
        const spi = bench === 'mcp3008' || bench === 'tmp36';
        // The native firmware fixture uses P1 pins. The editable simulator
        // profile has a separate logical pin map.
        const lesson = crispBasicBenchSource(bench);
        let source = spi ?
            lesson.replace('FNCircuitAdcSelect(13, 11, 10, 12)', 'FNCircuitAdcSelect(2, 3, 6, 4)') :
            lesson.replace('scl% = 19', 'scl% = 6').replace('sda% = 18', 'sda% = 7');
        if (bench === 'bmp280') {
            // Use one failure branch and short UART labels in the 8 KiB ROM.
            source = [
                '10 IF FNCircuitBmp280Begin(6,7,119) <> 0 THEN GOTO 900',
                '20 IF FNCircuitBmp280Sample(6,7,119) <> 0 THEN GOTO 900',
                '30 PRINT "T10: ";FNCircuitBmp280TemperatureTenthsC',
                '40 PRINT "P10: ";FNCircuitBmp280PressureTenthsHpa',
                '50 PRINT "CIRCUIT OK"',
                '60 END',
                '900 PRINT "CIRCUIT FAILED"',
                '910 END',
                ''
            ].join('\n');
        }
        assert.notEqual(source, lesson, bench);
        const input = join(scratch, `${bench}.bas`);
        const output = join(scratch, bench);
        await writeFile(input, source);
        // gate-shapes-allow (AMBIENT-BINDING): POSIX sh only interprets the SDK's own build script from CRISPLIB_SDK_DIR; the verdict is the replayed firmware below, and a missing sh throws.
        execFileSync('sh', [resolve(sdk, 'tools/build-stc89-circuit.sh'), output, bench],
            {env: {...process.env, CRISPBASIC: compiler, CRISPBASIC_PROGRAM: input}, stdio: 'pipe'});
        const firmware = await readFile(join(output, 'crispbasic.ihx'), 'utf8');
        const options = {deadlineMs: 1200, complete: /CIRCUIT (?:OK|FAILED)/};
        const replay = spi ? await replayStc89Wired(data, firmware,
            {...options, sample: () => {}, wiredPins: ['P1.2', 'P1.3', 'P1.6', 'P1.4']}) :
            await replayStc89I2c(data, firmware, options);
        assert.match(replay.output, /CIRCUIT OK/, `${bench}\n${replay.output}`);
        for (const pattern of patterns) assert.match(replay.output, pattern, bench);
        console.log(`STC89 CrispBASIC ${bench} passed`);
    }
} finally {
    await rm(scratch, {recursive: true, force: true});
}
