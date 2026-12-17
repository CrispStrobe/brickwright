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
    ina219: [/Bus voltage mV:\s*4800/, /Current mA:\s*-125/, /Bus power mW:\s*-600/]
};
const scratch = await mkdtemp(join(tmpdir(), 'crisplib-stc89-measurements-'));
try {
    for (const [bench, patterns] of Object.entries(tests)) {
        const fixture = new URL(`../overlay/scratch-gui/native-examples/crisplib-stc89-${bench}/circuit.json`, import.meta.url);
        const data = JSON.parse(await readFile(fixture, 'utf8'));
        const spi = bench === 'mcp3008' || bench === 'tmp36';
        // The native firmware fixture uses P1 pins. The editable simulator
        // profile has a separate logical pin map.
        const lesson = crispBasicBenchSource(bench);
        const source = spi ?
            lesson.replace('FNCircuitAdcSelect(13, 11, 10, 12)', 'FNCircuitAdcSelect(2, 3, 6, 4)') :
            lesson.replace('scl% = 19', 'scl% = 6').replace('sda% = 18', 'sda% = 7');
        assert.notEqual(source, lesson, bench);
        const input = join(scratch, `${bench}.bas`);
        const output = join(scratch, bench);
        await writeFile(input, source);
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
