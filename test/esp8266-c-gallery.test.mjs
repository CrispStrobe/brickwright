// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import examples from '../overlay/scratch-gui/src/lib/code-example-esp8266-c.js';
import {examplesForCode, groupCodeExamples, matchesCodeExampleScope, galleryExamplesForCode} from '../overlay/scratch-gui/src/lib/code-example-library.js';
import {codeLanguageRoutes, directCProfile} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {importPackageSource} from './helpers/package-source.mjs';

const scope = {machine: 'esp8266', language: 'c', runProfile: 'bw-run-direct-c'};
const oracles = new Map([
    ['greeting', 'Hello from ESP8266!\n'], ['status-led', 'LED on\nLED off\n'.repeat(3)],
    ['pull-up', 'GPIO4 open\n'], ['shift-byte', 'Shifted A6 MSB first.\n'],
    ['millisecond-clock', '35 ms elapsed\n'], ['microsecond-clock', '400 us interval measured\n'],
    ['average', 'Average: 15\n'], ['highest', 'Peak: 734\n'], ['checksum', 'Checksum: 223\n'],
    ['hysteresis', 'Alarm off\nAlarm on\nAlarm on\nAlarm on\nAlarm off\n'],
    ['calibration', '0\n16\n0\n'], ['sample-period', '3 s and 742 ms\n']
]);

const millis = 1_000_000;

function circuit (board, groundedInput) {
    const node = (part, terminal) => ({part, terminal});
    board.setNetlist([
        {id: 'ESP', kind: 'esp8266', params: {}, terminals: ['gpio2', 'gpio4', 'gpio5', 'gnd']},
        {id: '3V3', kind: 'vcc', params: {volts: 3.3}, terminals: ['vcc']},
        {id: 'GND', kind: 'gnd', params: {}, terminals: ['gnd']},
        {id: 'R', kind: 'resistor', params: {ohms: 220}, terminals: ['a', 'b']},
        {id: 'LED', kind: 'led', params: {vForward: 2}, terminals: ['anode', 'cathode']}
    ], [
        {id: 'supply', terminals: [node('3V3', 'vcc'), node('R', 'a')]},
        {id: 'indicator', terminals: [node('R', 'b'), node('LED', 'anode')]},
        {id: 'status', terminals: [node('ESP', 'gpio2'), node('LED', 'cathode')]},
        {id: 'ground', terminals: [node('GND', 'gnd'), node('ESP', 'gnd'),
            ...(groundedInput ? [node('ESP', 'gpio4')] : [])]},
        ...(!groundedInput ? [{id: 'input', terminals: [node('ESP', 'gpio4')]}] : []),
        {id: 'clock', terminals: [node('ESP', 'gpio5')]}
    ]);
    board.setPower(true);
}

async function runFirmware (factory, image, lesson, groundedInput = false) {
    const {BoardImpl, createDebugTarget} = factory;
    const board = new BoardImpl(3.3);
    circuit(board, groundedInput);
    const clockBits = [];
    const setPin = board.setPin.bind(board);
    let data = false;
    board.setPin = (name, mode, high) => {
        if (mode === 'pushpull' && lesson === 'shift-byte') {
            if (name === 'GPIO4') data = high;
            if (name === 'GPIO5' && high) clockBits.push(Number(data));
        }
        return setPin(name, mode, high);
    };
    const {target, adapter} = await createDebugTarget('esp8266', {board, image});
    let serial = '';
    adapter.onSerial(byte => { serial += String.fromCharCode(byte); });
    target.run();
    const levels = [];
    const sampleTimes = lesson === 'status-led' ? [50, 150, 250, 350, 450, 550, 650] : [25, 50];
    for (const point of sampleTimes) {
        const deadline = point * millis;
        while (Number(adapter.timeNs()) < deadline) {
            const duration = Math.min(5 * millis, deadline - Number(adapter.timeNs()));
            assert.equal(target.runFor(duration), 'budget', JSON.stringify(adapter.fault));
        }
        levels.push(board.ledBrightness('LED') > 0.1);
    }
    assert.equal(adapter.fault, null);
    return {serial, clockBits, levels};
}

test('ESP8266 exposes twelve localized direct C entries in its machine scope', () => {
    assert.deepEqual(directCProfile('esp8266', true), {
        kind: 'esp8266', target: 'esp8266', format: 'bin', label: 'ESP8266'
    });
    assert.ok(codeLanguageRoutes('c', 'esp8266', {remoteToolchains: true}).some(route => route.id === 'direct-c'));
    const registered = galleryExamplesForCode.filter(example => matchesCodeExampleScope(example, scope));
    assert.deepEqual(registered, examples);
    assert.equal(registered.length, 12);
    assert.equal(new Set(registered.map(example => example.source)).size, 12);
    for (const locale of ['en', 'de']) assert.equal(groupCodeExamples(registered, example => example.title[locale]).length, 12);
    for (const example of registered) {
        assert.deepEqual(example.routes, ['direct-c']);
        assert.ok(!matchesCodeExampleScope(example, {...scope, machine: 'stage'}));
    }
});

test('hosted ESP8266 C listings run on the board emulator with the expected UART and pins', {
    skip: process.env.BW_VERIFY_DIRECT_BOARD_C !== '1' && 'Set BW_VERIFY_DIRECT_BOARD_C=1 to run the hosted compiler'
}, async t => {
    const factory = await importPackageSource('bw-board/index.js');
    factory.registerAllDevices();
    const {target, format} = directCProfile('esp8266', true);
    for (const {id, source} of examples) {
        const lesson = id.slice('c-esp8266-'.length);
        await t.test(lesson, async () => {
            const response = await fetch('https://stc-compiler.vercel.app/compile', {
                method: 'POST', headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({code: source, language: 'c', target, format}), signal: AbortSignal.timeout(30000)
            });
            const artifact = await response.json();
            assert.ok(response.ok && artifact.success, artifact.error || JSON.stringify(artifact));
            assert.equal(artifact.toolchain, 'xtensa-lx106-elf-gcc');
            assert.equal(artifact.mcu, 'lx106');
            const image = Buffer.from(artifact.base64, 'base64');
            assert.equal(image.length, artifact.bytes);
            assert.equal(image[0], 0xe9);
            const result = await runFirmware(factory, image, lesson);
            assert.equal(result.serial, oracles.get(lesson));
            if (lesson === 'status-led') assert.deepEqual(result.levels, [false, true, false, true, false, true, false]);
            if (lesson === 'shift-byte') assert.deepEqual(result.clockBits, [1, 0, 1, 0, 0, 1, 1, 0]);
            if (lesson === 'pull-up') {
                const grounded = await runFirmware(factory, image, lesson, true);
                assert.equal(grounded.serial, 'GPIO4 grounded\n');
            }
        });
    }
});
