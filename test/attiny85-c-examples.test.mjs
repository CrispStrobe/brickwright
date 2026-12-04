// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {createDebugTarget} from 'bw-board';
import {requestSketchBuild} from '../overlay/scratch-gui/src/lib/bw-debug/arduino-sketch.js';
import {examplesForCode, matchesCodeExampleScope} from '../overlay/scratch-gui/src/lib/code-example-library.js';

const machine = 'attiny85';
const prefix = `${machine}-starter-`;
const examples = examplesForCode.filter(example => example.id.startsWith(prefix));
// CI's unit job installs these tools for this file's shard and sets BW_REQUIRE_NATIVE_TOOLCHAINS=1:
// there a missing tool FAILS the test instead of skipping it (test/gate-shapes.test.mjs, AMBIENT-BINDING).
const requireNativeTools = process.env.BW_REQUIRE_NATIVE_TOOLCHAINS === '1';
const toolsAvailable = ['avr-gcc', 'avr-objcopy'].every(command =>
    spawnSync(command, ['--version'], {stdio: 'ignore'}).status === 0);
const runHosted = process.env.BW_TEST_TINY85_HOSTED === '1';

test('ATtiny85 C examples are all available to the sketch runner in the Code catalog', () => {
    assert.equal(examples.length, 12);
    assert.equal(new Set(examples.map(({title}) => title)).size, examples.length);
    for (const example of examples) {
        assert.ok(matchesCodeExampleScope(example, {machine, language: 'c'}), example.id);
        assert.equal(matchesCodeExampleScope(example, {machine, language: 'pseudocode'}), false, example.id);
        assert.equal(matchesCodeExampleScope(example, {machine: 'arduino-uno', language: 'c'}), false, example.id);
        assert.deepEqual(example.routes, ['arduino']);
        assert.equal(example.runProfile, 'bw-run-arduino-sketch');
    }
});

const compile = (example, directory) => {
    const source = join(directory, 'main.c');
    const elf = join(directory, 'main.elf');
    const image = join(directory, 'main.hex');
    // Match the sketch's setup/loop contract with a C entry point for the
    // local compiler, without depending on an installed Arduino frontend.
    writeFileSync(source, `${example.source}\nint main(void) { setup(); for (;;) loop(); }\n`);
    execFileSync('avr-gcc', ['-mmcu=attiny85', '-DF_CPU=8000000UL', '-std=gnu11', '-Os',
        '-Wall', '-Wextra', '-Werror', '-o', elf, source]);
    execFileSync('avr-objcopy', ['-O', 'ihex', '-R', '.eeprom', elf, image]);
    return readFileSync(image, 'utf8');
};

const simulate = async hex => {
    const events = [];
    const levels = {};
    let voltage = 0;
    let button = 1;
    let time = 0;
    const board = {
        setPin (pin, mode, high) {
            if (mode === 'pushpull' && levels[pin] !== high) {
                levels[pin] = high;
                events.push({pin, high, time, data: levels.PB0});
            }
        },
        advanceTo (next) { time = Number(next); },
        readPin: name => name === 'PB2' ? button : 1,
        readAnalog: name => name === 'PB2' ? voltage : 0
    };
    const {adapter} = await createDebugTarget('attiny85', {board, hex, clockHz: 8000000});
    return {
        events,
        read: pin => Number(levels[pin]),
        outputs: () => ['PB0', 'PB1', 'PB2'].reduce((mask, pin, index) => mask | (Number(levels[pin]) << index), 0),
        advance: ms => adapter.advanceNs(ms * 1e6),
        setInput: value => { button = value; },
        setVoltage: value => { voltage = value; }
    };
};

async function checkBehavior (id, hex) {
    const sim = await simulate(hex);
    const led = () => sim.read('PB0');
    // Give avr-libc and the Arduino core enough time to initialize.
    sim.advance(1);
    switch (id) {
    case 'blink':
    case 'timer-blink': {
        const first = led();
        sim.advance(255);
        assert.equal(led(), 1 - first);
        sim.advance(250);
        assert.equal(led(), first);
        break;
    }
    case 'double-pulse': {
        sim.advance(310);
        const rising = sim.events.filter(event => event.pin === 'PB0' && event.high);
        assert.equal(rising.length, 2);
        assert.ok(Math.abs((rising[1].time - rising[0].time) / 1e6 - 150) < 1);
        break;
    }
    case 'traffic-light':
        assert.equal(sim.outputs(), 1);
        sim.advance(610);
        assert.equal(sim.outputs(), 4);
        sim.advance(600);
        assert.equal(sim.outputs(), 2);
        break;
    case 'binary-counter':
    case 'gray-counter':
        assert.equal(sim.outputs(), 0);
        sim.advance(205);
        assert.equal(sim.outputs(), 1);
        sim.advance(200);
        assert.equal(sim.outputs(), id === 'binary-counter' ? 2 : 3);
        break;
    case 'button-follow':
    case 'button-toggle':
        assert.equal(led(), 0);
        if (id === 'button-toggle') {
            sim.setInput(0);
            sim.advance(5);
            sim.setInput(1);
            sim.advance(22);
            assert.equal(led(), 0);
        }
        sim.setInput(0);
        sim.advance(25);
        assert.equal(led(), 1);
        sim.setInput(1);
        sim.advance(25);
        assert.equal(led(), id === 'button-toggle' ? 1 : 0);
        if (id === 'button-toggle') {
            sim.setInput(0);
            sim.advance(25);
            assert.equal(led(), 0);
        }
        break;
    case 'pwm-dimmer': {
        sim.advance(8);
        const transitions = sim.events.filter(event => event.pin === 'PB0');
        const index = transitions.findIndex((event, position) => event.high && position + 2 < transitions.length);
        assert.ok(index >= 0);
        const [rise, fall, next] = transitions.slice(index, index + 3);
        assert.ok(Math.abs((fall.time - rise.time) / (next.time - rise.time) - 0.25) < 0.02);
        break;
    }
    case 'buzzer': {
        sim.advance(10);
        const rising = sim.events.filter(event => event.pin === 'PB0' && event.high);
        const hz = 1e9 / (rising[2].time - rising[1].time);
        assert.ok(Math.abs(hz - 440) < 4.4, `${hz} Hz`);
        break;
    }
    case 'adc-window':
        assert.equal(led(), 0);
        sim.setVoltage(4.0);
        sim.advance(22);
        assert.equal(led(), 1);
        sim.setVoltage(2.5);
        sim.advance(22);
        assert.equal(led(), 1);
        sim.setVoltage(0.5);
        sim.advance(22);
        assert.equal(led(), 0);
        break;
    case 'shift-byte': {
        sim.advance(405);
        const samples = sim.events.filter(event => event.pin === 'PB1' && event.high);
        const decode = bits => bits.reduce((value, {data}) => (value << 1) | Number(data), 0);
        assert.equal(samples.length, 16);
        assert.deepEqual([decode(samples.slice(0, 8)), decode(samples.slice(8))], [0xa6, 0x59]);
        assert.equal(sim.events.filter(event => event.pin === 'PB2' && event.high).length, 2);
        break;
    }
    default:
        assert.fail(`Missing outcome check for ${id}`);
    }
}

test('AVR GNU compiles every ATtiny85 example as C and the debugger simulates its pin outputs', {
    skip: !toolsAvailable && !requireNativeTools && 'local avr-gcc and avr-objcopy are unavailable'
}, async () => {
    const directory = mkdtempSync(join(tmpdir(), 'bw-tiny85-c-'));
    try {
        for (const example of examples) {
            const id = example.id.slice(prefix.length);
            await assert.doesNotReject(checkBehavior(id, compile(example, directory)), example.id);
        }
    } finally {
        rmSync(directory, {recursive: true, force: true});
    }
});

test('the hosted Arduino C profile builds all twelve examples and its firmware produces the same outputs', {
    skip: !runHosted && 'set BW_TEST_TINY85_HOSTED=1 to run the hosted compiler check'
}, async () => {
    const compileOnline = async (code, target, format, language, options) => {
        const response = await fetch('https://stc-compiler.vercel.app/compile', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({code, target, format, language, ...options}),
            signal: AbortSignal.timeout(60000)
        });
        const result = await response.json();
        if (!result.success) throw new Error(result.error);
        return result;
    };
    for (const example of examples) {
        const built = await requestSketchBuild({source: example.source, device: machine, compile: compileOnline});
        assert.equal(built.builtForHz, 8000000, example.id);
        await assert.doesNotReject(checkBehavior(example.id.slice(prefix.length), built.hex), example.id);
    }
});
