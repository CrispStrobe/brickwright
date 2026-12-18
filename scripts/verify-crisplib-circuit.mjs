#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import {clockFrames} from './lib/crisplib-i2c-trace.mjs';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import test, {before, after} from 'node:test';
import {createCrispBasicBrowserServer} from './lib/crispbasic-browser-server.mjs';
import {CRISPBASIC_DESTINATION, packageCrispBasic} from './package-crispbasic.mjs';

import {crispLibCircuitExamples} from '../overlay/scratch-gui/src/lib/code-example-stage.js';
import {circuitStopChecks} from '../overlay/scratch-gui/src/lib/code-example-crisplib-bench.js';
import {crispLibCircuitAvailability} from '../overlay/scratch-gui/src/lib/code-example-crisplib-board.js';
import {basicProfileFor, CRISPBASIC_CIRCUIT_PROFILE} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const require = createRequire(import.meta.url);
const basicRequire = createRequire(resolve(root, 'packages/crisp-basic/package.json'));
const gui = resolve(root, 'overlay/scratch-gui');
const libraries = ['gpio', 'pwm', 'motor', 'pcf8574', 'hd44780',
    'ds3231', 'mcp4725', 'at24c02', 'max7219', 'mcp3008', 'bh1750', 'as5600', 'ssd1306', 'bmp280', 'servo',
    'tcs34725', 'ina219', 'mpu6050', 'veml7700', 'sgp30', '74hc595', '74hc165', 'seven-segment', 'keypad-4x4', 'tmp36'];
const languages = ['ack-basic', 'crispbasic', 'logo', 'cowgol', 'pascal'];
const checkTmp36 = result => {
    const [input, reference] = result.adcVoltages;
    assert.ok(Math.abs(input - 0.75) < 0.001);
    assert.ok([3.3, 5].some(rail => Math.abs(reference - rail) < 0.001));
    const [warm, cold] = result.adcCodes;
    assert.ok(Math.abs(warm - input / reference * 1023) <= 0.51);
    assert.ok(Math.abs(cold - 0.4 / reference * 1023) <= 0.51);
    const printed = result.text.split(/\r?\n/).map(line => line.trim()).find(line => /^\d+$/.test(line));
    assert.equal(Number(printed), Math.round(warm * Math.round(reference * 1000) / 1024));
};
let server, browser, context, origin, page;
const outbound = [];
const failures = [];
const pageErrors = [];

before(async () => {
    await packageCrispBasic({check: true});
    const sdk = process.env.CRISPLIB_SDK_DIR;
    execFileSync(process.execPath, [resolve(root, 'scripts/package-crisplib-circuit.mjs'), '--check',
        ...(sdk ? [sdk] : [])]);
    const playwrightPath = process.env.CRISP_BASIC_PLAYWRIGHT ?
        require.resolve(process.env.CRISP_BASIC_PLAYWRIGHT) : basicRequire.resolve('playwright');
    const {chromium} = require(playwrightPath);
    const {build, transform} = process.env.CRISP_BASIC_PLAYWRIGHT ?
        createRequire(playwrightPath)('esbuild') : basicRequire('esbuild');
    await Promise.all(['gui/gui.jsx', 'tw-pseudocode/pseudocode-importer.jsx',
        'tw-pseudocode/pseudocode-importer-actions.jsx', 'tw-pseudocode/circuit-tab.jsx', 'tw-pseudocode/circuit-panels.jsx'].map(async path =>
        transform(await readFile(resolve(gui, 'src/components', path), 'utf8'),
            {loader: 'jsx', format: 'esm', target: 'chrome126'})));
    const base = {bundle: true, platform: 'browser', format: 'esm', target: 'chrome126', external: ['node:*'], write: false};
    const ownerSource = await readFile(resolve(gui, 'src/components/tw-pseudocode/circuit-tab.jsx'), 'utf8');
    const start = ownerSource.indexOf('        this._couplingHandler = event => {');
    const end = ownerSource.indexOf('        this._couplingOpen = ', start);
    assert.ok(start >= 0 && end > start);
    const startPage = `
        import * as bench from './scripts/lib/crisplib-circuit-browser.mjs';
        function listen(runtime, action) {
            const owner = {props: {vm: {runtime}}, state: {}, setState(patch, ready) {
                Object.assign(this.state, patch); ready?.();
            }};
            (function () {${ownerSource.slice(start, end)}}).call(owner);
            return owner._couplingHandler;
        }
        window.addEventListener('bw-circuit-clock-owner', listen(null));
        window.bench = bench;`;
    const [main, worker] = await Promise.all([
        build({...base, stdin: {contents: startPage, resolveDir: root}}),
        build({...base, entryPoints: [resolve(gui, 'src/lib/cowgol-wasm/worker.js')]})
    ]);
    const html = '<!doctype html><meta charset="utf-8"><base href="/workbench/">' +
        '<title>CrispLib wired Circuit verification</title><script type="module" src="bench.mjs"></script>';
    server = createCrispBasicBrowserServer({html,
        dynamic: new Map([['/workbench/bench.mjs', main.outputFiles[0].contents],
            ['/workbench/worker.js', worker.outputFiles[0].contents]]),
        gui: resolve(gui, 'src'), boardSource: dirname(require.resolve('bw-board/board.js')),
        runtimeAssets: CRISPBASIC_DESTINATION, compilerAssets: resolve(root, 'packages/scratch-gui/static/crispbasic-compiler'),
        assetDirectories: [
            ...['ack-circuit', 'ack-wasm-cpm', 'ack-em22', 'code-examples'].map(directory =>
                [`/workbench/static/${directory}/`, resolve(gui, 'static', directory)]),
            ['/workbench/examples/', resolve(gui, 'native-examples')],
            ['/workbench/static/cowgol-wasm/', resolve(gui, 'src/lib/cowgol-wasm/dist')]
        ]});
    await new Promise((done, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', done); });
    origin = `http://127.0.0.1:${server.address().port}`;
    browser = await chromium.launch({headless: true,
        executablePath: process.env.CRISP_BASIC_CHROMIUM || process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
    context = await browser.newContext({serviceWorkers: 'block'});
    await context.route('**/*', route => {
        if (new URL(route.request().url()).origin === origin) return route.continue();
        outbound.push(route.request().url());
        return route.abort();
    });
    page = await context.newPage();
    page.on('pageerror', error => pageErrors.push(error.message));
    page.on('response', response => {
        if (!response.ok() && response.status() >= 400) failures.push(`${response.status()} ${response.url()}`);
    });
    await page.goto(`${origin}/workbench/`);
    await page.waitForFunction(() => Boolean(window.bench));
    assert.equal(await page.evaluate(() => crossOriginIsolated), false);
}, {timeout: 30000});

after(async () => {
    try {
        await browser?.close();
        assert.deepEqual(outbound, []);
        assert.deepEqual(failures, []);
        assert.deepEqual(pageErrors, []);
    } finally {
        if (server?.listening) {
            server.closeAllConnections();
            await new Promise((done, reject) => server.close(error => error ? reject(error) : done()));
        }
    }
});

for (const language of languages) {
    for (const board of crispLibCircuitAvailability('max7219-scroll').targets) {
        test(`${language} scrolls all eight visible MAX7219 rows on ${board}`, {timeout: 90000}, async () => {
            const result = await page.evaluate(([lang, device]) =>
                window.bench.runBench(lang, 'max7219-scroll', false, null, device), [language, board]);
            assert.equal(result.status, language === 'crispbasic' ? 'completed' : 0, result.text);
            assert.deepEqual(result.matrixRows, [0, 1, 2, 3, 4, 5, 6, 7]);
            assert.equal(result.released, true);
        });
    }
}
for (const language of languages) {
    for (const board of crispLibCircuitAvailability('max7219-chain').targets) {
        test(`${language} drives two MAX7219 panels from editable source on ${board}`, {timeout: 90000}, async () => {
            const result = await page.evaluate(([lang, device]) =>
                window.bench.runBench(lang, 'max7219-chain', false, null, device), [language, board]);
            assert.equal(result.status, language === 'crispbasic' ? 'completed' : 0, result.text);
            assert.match(result.text, /CIRCUIT[- ]OK/);
            assert.deepEqual(result.matrixPair, [
                {digits: [0, 0, 0, 0, 0, 0, 0, 2], intensity: 4, shutdown: false},
                {digits: [65, 0, 0, 0, 0, 0, 0, 1], intensity: 2, shutdown: false}
            ]);
            assert.equal(result.released, true);
        });
    }
}

for (const language of languages) {
    test(`${language} makes both LED states visible in the PWM gallery example`, {timeout: 90000}, async () => {
        const result = await page.evaluate(lang => window.bench.runBench(lang, 'pwm', false), language);
        assert.equal(result.status, language === 'crispbasic' ? 'completed' : 0, result.text);
        assert.match(result.text, /CIRCUIT[- ]OK/);
        const firstOn = result.visibleLed.indexOf(true);
        assert.notEqual(firstOn, -1, 'No visible on phase');
        assert.equal(result.visibleLed[firstOn + 1], false, 'No visible off phase');
        assert.equal(result.elapsedMs, 9600);
    });
}

for (const language of languages) {
    for (const library of libraries) {
        test(`${language} exercises ${library} through the offline wired Circuit`, {timeout: 90000}, async () => {
            const result = await page.evaluate(([lang, id]) => window.bench.runBench(lang, id), [language, library]);
            assert.equal(result.status, language === 'crispbasic' ? 'completed' : 0, result.text);
            assert.match(result.text, /CIRCUIT[- ]OK/);
            assert.doesNotMatch(result.text, /FAILED/);
            assert.equal(result.powered, false);
            assert.equal(result.released, true);
            switch (library) {
            case 'gpio':
                assert.ok(result.led[0] > 0.0005, JSON.stringify(result));
                assert.equal(result.elapsedMs, 10);
                assert.equal(result.contact[0], 1);
                assert.equal(result.contact.at(-1), 0);
                assert.ok(result.contact.length >= 3, `Missing physical contact bounce: ${result.contact}`);
                break;
            case 'pwm':
                assert.deepEqual(result.edges, [[0, false], [0, true], [5, false],
                    [20, true], [25, false], [40, true], [45, false], [80, true], [100, false]]);
                assert.ok(result.led[0] > 0.0005 && Math.abs(result.led[1]) < 0.00001);
                assert.ok(Math.abs(result.led[2]) < 0.00001 && result.led[3] > 0.0005);
                assert.equal(result.elapsedMs, 100);
                break;
            case 'motor':
                assert.ok(result.maxVelocity > 1 && result.minVelocity < -1);
                assert.equal(result.elapsedMs, 520);
                assert.equal(result.safeDirection, true);
                assert.equal(result.braked, true);
                break;
            case 'pcf8574':
                assert.equal(result.expander, 0xfb);
                assert.ok(result.expelledLed > 0.0005);
                break;
            case 'hd44780':
                assert.deepEqual(result.display, {row1: 'CRISP', row2: 'OK', on: true});
                break;
            case 'ds3231':
                assert.ok(result.repeatedStarts >= 4, JSON.stringify(result));
                assert.deepEqual(result.rtcTimes.at(-1), [24, 2, 29, 0, 0, 0, false]);
                assert.ok(result.rtcTimes.some(fields => String(fields) === '24,2,28,23,59,59,false'));
                break;
            case 'mcp4725':
                assert.deepEqual(result.dacReadings.map(row => row[0]), [0, 2048, 3072]);
                for (const [code, volt] of result.dacReadings) {
                    assert.ok(Math.abs(volt - (code / 4096) * 5) < 0.01, JSON.stringify(result.dacReadings));
                }
                break;
            case 'at24c02':
                assert.ok(result.repeatedStarts >= 5, JSON.stringify(result));
                assert.deepEqual(result.eeprom, [91, 166, 195, 255]);
                break;
            case 'max7219':
                assert.deepEqual(result.matrix, {digits: [129, 66, 36, 24, 24, 36, 66, 129],
                    intensity: 7, scanLimit: 7, decodeMode: 0, shutdown: false, displayTest: false});
                assert.equal(result.displayTest, true);
                break;
            case '74hc595':
                assert.deepEqual(result.outputPatterns.filter(([value]) => value), [[165, 165], [90, 90]]);
                break;
            case '74hc165':
                // The bench program checks the exact byte and rejects a repeated GPIO assignment.
                break;
            case 'seven-segment': {
                const expected = [0x77, 0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f,
                    0x6f, 0x77, 0x7c, 0x39, 0x5e, 0x79, 0x71, 0x00, 0x77];
                const first = result.outputPatterns.findIndex(([value]) => value === 0x77);
                assert.deepEqual(result.outputPatterns.slice(first), expected.map(value => [value, value]));
                break;
            }
            case 'keypad-4x4':
                assert.equal(result.keypadReleased, true);
                break;
            case 'tmp36':
                checkTmp36(result);
                break;
            case 'mcp3008':
                assert.deepEqual(result.adcCodes, [512, 0, 1023, 767, 1023, 512, 0]);
                const expected = [2.5, 0, 5, 3.75, 5];
                assert.equal(result.adcVoltages.length, expected.length);
                assert.ok(result.adcVoltages.every((volt, index) => Math.abs(volt - expected[index]) < 0.001));
                break;
            case 'bh1750':
                assert.deepEqual(result.device, {mode: 16, lux: 40000, addrHigh: true});
                assert.ok(result.elapsedMs >= 180);
                break;
            case 'as5600':
                assert.deepEqual(result.device, {angle: 270, magnitude: 3000});
                assert.ok(result.repeatedStarts >= 5);
                break;
            case 'ssd1306':
                // The classic fixture writes the pattern and the last byte.
                // The other sampled pixels are only drawn by the gallery programs.
                assert.deepEqual(result.device, {
                    on: true, mode: 2, pump: true, bytes: [24, 36, 66, 129], final: 165,
                    corner: 0, title: [0, 0, 0, 0, 0, 0, 0, 0]
                });
                break;
            case 'bmp280':
                assert.deepEqual(result.device, {mode: 39, temperature: -12.5, pressure: 98760});
                assert.ok(result.repeatedStarts >= 5);
                break;
            case 'servo': {
                const highs = result.edges.flatMap(([time, high], index) => high ? [result.edges[index + 1][0] - time] : []);
                assert.deepEqual(highs, [...Array(20).fill(1), ...Array(35).fill(2)]);
                assert.equal(result.elapsedMs, 1100);
                assert.deepEqual(result.device, {target: 180, actual: 180, signal: 'pulse'});
                break;
            }
            }
        });
    }
}
for (const language of languages) {
    for (const [bench, minimum, maximum] of circuitStopChecks) {
        test(`${language} Stop releases the shared Circuit during ${bench}`, {timeout: 90000}, async () => {
            const result = await page.evaluate(([lang, id]) => window.bench.stopBench(lang, id), [language, bench]);
            const {elapsedMs, ...outcome} = result;
            assert.ok(elapsedMs >= minimum && elapsedMs <= maximum, `Unexpected stop time ${elapsedMs} ms`);
            assert.deepEqual(outcome, {status: 'cancelled', stopped: true, powered: false, released: true});
        });
    }
}
for (const language of languages) test(`${language} rejects an I2C bus without pull-ups`, {timeout: 90000}, async () => {
    const result = await page.evaluate(lang => window.bench.runBench(lang, 'bus-held'), language);
    assert.equal(result.status, language === 'crispbasic' ? 'completed' : 0, result.text);
    assert.match(result.text, /CIRCUIT[- ]OK/);
    assert.ok(result.elapsedMs >= 1 && result.elapsedMs < 2);
    assert.equal(result.powered, false);
    assert.equal(result.released, true);
});

test('A computing ACK guest reaches its instruction limit and releases the Circuit', {timeout: 90000}, async () => {
    const result = await page.evaluate(() => window.bench.exhaustAckBudget());
    assert.match(result.message, /instruction limit reached/i);
    assert.deepEqual({elapsedMs: result.elapsedMs, powered: result.powered, released: result.released},
        {elapsedMs: 0, powered: false, released: true});
});

if (process.env.CRISPLIB_CHECK_MEASUREMENTS) {
    const measurementLessons = {
        mcp4725: [/DAC code read back:?\s*2048/, /DAC code read back:?\s*3072/],
        mcp3008: [/ADC input mV:?\s*(2500|1650)/],
        tmp36: [/Temperature in tenths of a degree C:?\s*(247|251)/],
        bh1750: [/Thousands of lux:?\s*40/, /Remaining lux:?\s*0/],
        ina219: [/Bus voltage mV:?\s*4800/, /Shunt voltage in tenths of a mV:?\s*-125/,
            /Current mA:?\s*-125/, /Bus power mW:?\s*-600/],
        as5600: [/Magnet present:?\s*1/, /Angle in tenths of a degree:?\s*2700/, /Angle from software zero in tenths:?\s*1800/],
        bmp280: [/Temperature in tenths of a degree C:?\s*-125/, /Pressure in tenths of a hPa:?\s*9876/],
        tcs34725: [/Clear thousands:?\s*50/, /Clear remainder:?\s*0/, /Blue thousands:?\s*65/, /Blue remainder:?\s*535/],
        veml7700: [/Ambient light lux:?\s*2688/],
        mpu6050: [/X acceleration mg:?\s*250/, /Y acceleration mg:?\s*-500/, /Z acceleration mg:?\s*1000/,
            /X gyro in tenths of a degree per second:?\s*-200/, /Sensor temperature in tenths of a degree C:?\s*965/]
    };
    for (const language of languages) {
        for (const board of ['arduino-uno', 'pico']) {
            for (const [bench, patterns] of Object.entries(measurementLessons)) {
                test(`${language} reads ${bench} in physical units on ${board}`, {timeout: 150000}, async () => {
                    const result = await page.evaluate(([lang, id, device]) =>
                        window.bench.runBench(lang, id, false, null, device, null, 120000), [language, bench, board]);
                    assert.equal(result.status, language === 'crispbasic' ? 'completed' : 0, result.text);
                    assert.match(result.text, /CIRCUIT[- ]OK/);
                    const output = language === 'logo' ? result.text.replace(/([a-z])-(?=[a-z])/gi, '$1 ') : result.text;
                    for (const pattern of patterns) assert.match(output, pattern);
                    if (bench === 'mcp4725') {
                        const reference = board === 'pico' ? 3.3 : 5;
                        const outputs = result.dacReadings.slice(-2).map(row => row[1]);
                        assert.equal(outputs.length, 2);
                        assert.ok(Math.abs(outputs[0] - reference / 2) < 0.01, JSON.stringify(outputs));
                        assert.ok(Math.abs(outputs[1] - reference * 0.75) < 0.01, JSON.stringify(outputs));
                    }
                    assert.equal(result.released, true);
                });
            }
        }
    }
}

if (process.env.CRISPLIB_CHECK_DIGITAL_CONTROLS) {
    const digitalLessons = {
        gpio: [/Initial button state:?\s*0/, /New button state:?\s*1/, /Button press event:?\s*1/],
        pcf8574: [/Actual pin levels:?\s*254/, /Button input P0:?\s*0/, /Updated pin levels:?\s*250/],
        '74hc595': [/Output byte with Q1 high:?\s*167/],
        '74hc165': [/Captured input byte:?\s*165/, /Input bit zero:?\s*1/],
        'keypad-4x4': [/Key position:?\s*10/, /Key character code:?\s*56/]
    };
    for (const language of languages) {
        for (const [bench, patterns] of Object.entries(digitalLessons)) {
            for (const board of crispLibCircuitAvailability(bench).targets) {
                test(`${language} uses named digital controls for ${bench} on ${board}`,
                    {timeout: 150000}, async () => {
                        const result = await page.evaluate(([lang, id, device]) =>
                            window.bench.runBench(lang, id, false, null, device, null, 120000), [language, bench, board]);
                        assert.equal(result.status, language === 'crispbasic' ? 'completed' : 0, result.text);
                        assert.match(result.text, /CIRCUIT[- ]OK/);
                        const output = language === 'logo' ? result.text.replace(/([a-z0-9])-(?=[a-z0-9])/gi, '$1 ') :
                            result.text;
                        for (const pattern of patterns) assert.match(output, pattern);
                        if (bench === '74hc595') {
                            assert.deepEqual(result.outputPatterns.filter(([value]) => value), [[165, 165], [167, 167]]);
                        }
                        if (bench === 'pcf8574') {
                            assert.equal(result.expander, 251);
                            assert.ok(result.expelledLed > 0.0005, JSON.stringify(result));
                        }
                        assert.equal(result.released, true);
                    });
            }
        }
    }
}

if (process.env.CRISPLIB_CHECK_CALENDAR) {
    test('commits bounded extended I2C frames and probes the EEPROM address', {timeout: 60000}, async () => {
        assert.deepEqual(await page.evaluate(() => window.bench.exerciseI2cFrames()), {
            shortFrame: 'invalid-level', excess: 'invalid-level', wrongBus: 'invalid-level', abandoned: 'invalid-level',
            uncommitted: 255, write: 0, ready: 0, missing: -3, read: 0,
            bytes: [0, 17, 34, 51, 68, 85, 102, 255]
        });
    });
    const card = crispLibCircuitExamples().find(entry => entry.id === 'crisplib-ds3231');
    for (const language of languages) {
        for (const board of crispLibCircuitAvailability('ds3231').targets) {
            test(language + ' sets the hosted DS3231 calendar on ' + board, {timeout: 150000}, async () => {
                const variant = card.variants.find(({codeExample}) =>
                    codeExample.language === (language === 'crispbasic' ? 'basic' : language));
                assert.ok(variant);
                const source = board === 'arduino-uno' ? variant.codeExample.source : null;
                const result = await page.evaluate(([lang, target, code]) =>
                    window.bench.runBench(lang, 'ds3231', false, code, target, null, 120000),
                [language, board, source]);
                assert.equal(result.status, language === 'crispbasic' ? 'completed' : 0, result.text);
                assert.match(result.text, /CIRCUIT[- ]OK/);
                assert.equal(result.released, true);
                const frames = clockFrames(result.i2cEdges);
                assert.deepEqual(frames.map(frame => frame.values), [
                    [0xd0, 0, 0x59, 0x59, 0x23, 4, 0x28, 2, 0x24],
                    [0xd0, 0], [0xd1, 0, 0, 0, 5, 0x29, 2, 0x24],
                    [0xd0, 0x0f], [0xd1, 0x80]
                ]);
                assert.equal(frames[2].repeated, true);
                assert.equal(frames[4].repeated, true);
            });
        }
    }
}

if (process.env.CRISPLIB_CHECK_DISPLAY_CONTROLS) {
    const cards = new Map(crispLibCircuitExamples().map(card => [card.id, card]));
    const displays = ['seven-segment', 'hd44780', 'lcd20', 'max7219', 'ssd1306', 'sh1106'];
    for (const language of languages) {
        for (const bench of displays) {
            for (const board of crispLibCircuitAvailability(bench).targets) {
                test(`${language} draws with named display controls for ${bench} on ${board}`, {timeout: 300000}, async () => {
                    const lesson = bench === 'sh1106' ? 'sh1106-text' : bench;
                    const card = cards.get(`crisplib-${lesson}`);
                    const variant = card.variants.find(({codeExample}) =>
                        codeExample.language === (language === 'crispbasic' ? 'basic' : language));
                    assert.ok(variant, 'Missing the editable Circuit example');
                    const source = board === 'arduino-uno' ? variant.codeExample.source : null;
                    const result = await page.evaluate(([lang, id, code, target]) =>
                        window.bench.runBench(lang, id, false, code, target, null, 180000),
                    [language, bench, source, board]);
                    assert.equal(result.status, language === 'crispbasic' ? 'completed' : 0, result.text);
                    assert.match(result.text, /CIRCUIT[- ]OK/);
                    assert.equal(result.released, true);
                    if (bench === 'seven-segment') {
                        assert.deepEqual(result.outputPatterns.filter(([value]) => value), [[247, 247], [119, 119]]);
                    } else if (bench === 'hd44780' || bench === 'lcd20') {
                        assert.equal(result.display.row1, 'CRISP');
                        assert.ok(result.backlightLevels.includes(false), JSON.stringify(result.backlightLevels));
                        assert.equal(result.backlightLevels.at(-1), true);
                        assert.equal(bench === 'lcd20' ? result.display.row4End : result.display.row2, 'OK');
                    } else if (bench === 'max7219') {
                        assert.ok(result.matrixFills.includes(255), JSON.stringify(result));
                        assert.deepEqual(result.matrix.digits, [0, 4, 0, 0, 0, 0, 0, 0]);
                    } else {
                        assert.equal(result.device.on, true);
                        assert.equal(result.device.corner, 1);
                        assert.equal(result.device.final, 0x30);
                        assert.deepEqual(result.device.title, [28, 62, 99, 65, 65, 99, 34, 0]);
                    }
                });
            }
        }
    }
}

if (process.env.CRISPLIB_CHECK_EXAMPLE_SOURCE) {
    const cards = new Map(crispLibCircuitExamples().map(card => [card.id, card]));
    for (const language of languages) {
        for (const device of libraries) {
            test(`${language} runs the ${device} Code Examples source`, {timeout: 90000}, async () => {
                const card = cards.get('crisplib-' + device);
                const variant = card.variants.find(({codeExample}) =>
                    codeExample.language === (language === 'crispbasic' ? 'basic' : language));
                assert.ok(variant, 'Missing language example');
                const result = await page.evaluate(([lang, id, source]) => window.bench.runBench(lang, id, false, source),
                    [language, device, variant.codeExample.source]);
                assert.equal(result.status, language === 'crispbasic' ? 'completed' : 0, result.text);
                assert.match(result.text, /CIRCUIT[- ]OK/);
                assert.doesNotMatch(result.text, /FAILED/);
                assert.equal(result.released, true);
                if (device === 'hd44780') assert.deepEqual(result.display, {row1: 'CRISP', row2: 'OK', on: true});
            });
        }
    }
}

if (process.env.CRISPLIB_CHECK_API_DOCS && process.env.CRISPLIB_SDK_DIR) {
    const headings = {'ack-basic': 'ACK EM BASIC', crispbasic: 'CrispBASIC',
        logo: 'CrispLogo', cowgol: 'Cowgol', pascal: 'ACK Pascal'};
    const pages = {pwm: 'led-pwm', motor: 'l293d'};
    // Each number is the quick start's last printed value on the authored Uno fixture.
    const expectedConsole = {
        gpio: 1, pwm: 0, motor: 0, pcf8574: 0, hd44780: 0, ds3231: 29,
        mcp4725: 2048, at24c02: 91, max7219: 0, mcp3008: 2500, bh1750: 156,
        as5600: 2700, ssd1306: 0, sh1106: 0, bmp280: 9876, servo: 0, tcs34725: 195,
        ina219: 4800, mpu6050: 1000, veml7700: 2688, sgp30: 38,
        '74hc595': 0, '74hc165': 1, 'seven-segment': 0, 'keypad-4x4': 56, tmp36: 247
    };
    const fence = String.fromCharCode(96).repeat(3);
    for (const language of languages) {
        for (const device of [...libraries, 'sh1106']) {
            test(`${language} runs the ${device} API quick start`, {timeout: 90000}, async () => {
                const text = await readFile(resolve(process.env.CRISPLIB_SDK_DIR,
                    `docs/circuit-api/${pages[device] || device}.md`), 'utf8');
                const section = text.split(`<summary>${headings[language]}</summary>`)[1];
                assert.ok(section, `Missing ${headings[language]} quick start`);
                const code = section.split(fence)[1]?.replace(/^\w+\n/, '');
                assert.ok(code?.trim(), 'Missing source example');
                const result = await page.evaluate(([lang, id, source]) =>
                    window.bench.runBench(lang, id, false, source), [language, device, code]);
                assert.equal(result.status, language === 'crispbasic' ? 'completed' : 0, result.text);
                assert.equal(result.released, true);
                assert.equal(result.powered, false);
                const output = result.text.trim();
                assert.match(output, /^-?\d+$/, result.text);
                assert.equal(Number(output), expectedConsole[device], result.text);
                if (device === 'gpio') {
                    assert.equal(result.contact[0], 1);
                    assert.equal(result.contact.at(-1), 0);
                    assert.ok(result.contact.length > 2, 'The fixture should exercise contact bounce');
                    assert.equal(result.elapsedMs, 10);
                }
                if (device === 'pwm') {
                    assert.deepEqual(result.edges.filter(([, high]) => high), [[0, true], [400, true], [800, true]]);
                    assert.equal(result.elapsedMs, 1200);
                }
                if (device === 'mcp4725') {
                    const [code, volts] = result.dacReadings.at(-1);
                    assert.equal(code, 2048);
                    assert.ok(Math.abs(volts - 2.5) < 0.01, JSON.stringify(result.dacReadings));
                }
                if (device === 'at24c02') assert.equal(result.eeprom[0], 91);
                if (device === 'max7219') assert.deepEqual(result.matrix.digits, [0, 4, 0, 0, 0, 0, 0, 0]);
                if (device === 'ssd1306' || device === 'sh1106') assert.equal(result.device.corner, 1);
                if (device === 'servo') {
                    const highs = result.edges.flatMap(([time, high], index) => high ? [result.edges[index + 1][0] - time] : []);
                    assert.deepEqual(highs, [...Array(20).fill(1), ...Array(20).fill(2)]);
                }
                if (device === 'hd44780') assert.deepEqual(result.display, {row1: 'CRISP', row2: 'OK', on: true});
                if (device === 'motor') {
                    assert.ok(result.maxVelocity > 1, JSON.stringify(result));
                    assert.equal(result.safeDirection, true);
                    assert.equal(result.elapsedMs, 250);
                }
            });
        }
    }
}

if (process.env.CRISPLIB_RESEAT) {
    const devices = process.env.CRISPLIB_RESEAT.split(',');
    for (const target of devices) {
        for (const bench of [...libraries, 'bus-held']) {
            if (!crispLibCircuitAvailability(bench).targets.includes(target)) continue;
            for (const language of languages) {
                test(`reseated ${target} ${language} exercises ${bench}`, {timeout: 90000}, async () => {
                    const expectedController = language === 'crispbasic' ?
                        basicProfileFor(target, CRISPBASIC_CIRCUIT_PROFILE) : undefined;
                    const result = await page.evaluate(([lang, id, device, controller]) =>
                        window.bench.runBench(lang, id, true, null, device, controller),
                    [language, bench, target, expectedController]);
                    assert.equal(result.status, language === 'crispbasic' ? 'completed' : 0, result.text);
                    assert.match(result.text, /CIRCUIT[- ]OK/);
                    assert.doesNotMatch(result.text, /FAILED/);
                    assert.equal(result.powered, false);
                    assert.equal(result.released, true);
                    if (bench === '74hc595') assert.deepEqual(result.outputPatterns.filter(([value]) => value), [[165, 165], [90, 90]]);
                    if (bench === 'seven-segment') assert.deepEqual(result.outputPatterns.at(-1), [0x77, 0x77]);
                    if (bench === 'keypad-4x4') assert.equal(result.keypadReleased, true);
                    if (bench === 'tmp36') checkTmp36(result);
                    if (bench === 'pcf8574') {
                        assert.equal(result.expander, 0xfb);
                        assert.ok(result.expelledLed > 0.0005);
                    }
                    if (bench === 'hd44780') assert.deepEqual(result.display, {row1: 'CRISP', row2: 'OK', on: true});
                    if (bench === 'motor') assert.ok(result.maxVelocity > 1 && result.minVelocity < -1);
                    if (bench === 'pwm') assert.ok(result.led[0] > 0.0005 && Math.abs(result.led[1]) < 0.00001);
                    if (bench === 'max7219') assert.deepEqual(result.matrix?.digits, [129, 66, 36, 24, 24, 36, 66, 129]);
                    if (bench === 'mcp3008') assert.deepEqual(result.adcCodes, [512, 0, 1023, 767, 1023, 512, 0]);
                    if (bench === 'ssd1306') assert.deepEqual(result.device?.bytes, [24, 36, 66, 129]);
                });
            }
        }
        for (const language of languages) {
            test(`reseated ${target} ${language} PWM Stop releases the selected board`, {timeout: 90000}, async () => {
                const result = await page.evaluate(([lang, device]) => window.bench.stopBench(lang, 'pwm', device),
                    [language, target]);
                const {elapsedMs, ...outcome} = result;
                assert.ok(elapsedMs >= 2 && elapsedMs <= 16, `Unexpected stop time ${elapsedMs} ms`);
                assert.deepEqual(outcome, {status: 'cancelled', stopped: true, powered: false, released: true});
            });
        }
    }
}

if (process.env.CRISPLIB_SDK_DIR) {
    for (const [language, heading, fence] of [
        ['ack-basic', 'ACK EM BASIC', 'basic'], ['crispbasic', 'CrispBASIC', 'basic'],
        ['logo', 'CrispLogo', 'logo'], ['cowgol', 'Cowgol', 'cowgol'], ['pascal', 'ACK Pascal', 'pascal']
    ]) {
        test(`${language} runs the published L293D guide program through the wired Circuit`, async () => {
            const sdk = process.env.CRISPLIB_SDK_DIR;
            const guide = await readFile(resolve(sdk, 'docs/l293d.md'), 'utf8');
            const fenceMark = String.fromCharCode(96).repeat(3);
            const block = guide.split(`## ${heading}\n`)[1].split(fenceMark);
            assert.ok(block[1]?.startsWith(fence + '\n'));
            let source = block[1].slice(fence.length + 1);
            if (language === 'crispbasic') source += '\n' +
                await readFile(resolve(sdk, 'bindings/basic/gpio-motor.bas'), 'utf8');
            const result = await page.evaluate(([lang, program]) => window.bench.runBench(lang, 'motor', false, program),
                [language, source]);
            assert.equal(result.status, language === 'crispbasic' ? 'completed' : 0, result.text);
            assert.doesNotMatch(result.text, /motor[- ]error/i);
            assert.ok(result.maxVelocity > 1, JSON.stringify(result));
            assert.equal(result.elapsedMs, 200);
            assert.equal(result.safeDirection, true);
            assert.equal(result.released, true);
        });
    }
}
