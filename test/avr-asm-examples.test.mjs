import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

import {
    AVRUSART, AVRIOPort, AVRTimer, CPU, PinState, avrInstruction,
    portBConfig, portDConfig, timer0Config, usart0Config
} from 'avr8js';
import {asmExamplesFor} from '../overlay/scratch-gui/src/lib/bw-asm/examples.js';

const sourceExamples = asmExamplesFor('atmega328p');
const supportedBoards = ['atmega328p', 'arduino-uno', 'arduino-nano'];
const compileTargets = ['atmega328p', 'atmega168p', 'atmega2560'];
const hasTool = command => spawnSync(command, ['--version'], {stdio: 'ignore'}).status === 0;
// CI's unit job installs these tools for this file's shard and sets BW_REQUIRE_NATIVE_TOOLCHAINS=1:
// there a missing tool FAILS the test instead of skipping it (test/gate-shapes.test.mjs, AMBIENT-BINDING).
const requireNativeTools = process.env.BW_REQUIRE_NATIVE_TOOLCHAINS === '1';
const unavailable = !requireNativeTools && (!hasTool('avr-gcc') || !hasTool('avr-objcopy')) ? 'local AVR GNU toolchain is unavailable' : false;

test('all supported ATmega328P editors offer at least twelve distinct ASM examples', () => {
    for (const board of supportedBoards) {
        const examples = asmExamplesFor(board);
        assert.ok(examples.length >= 12, board);
        assert.equal(new Set(examples.map(({id}) => id)).size, examples.length, board);
        assert.equal(new Set(examples.map(({source}) => source)).size, examples.length, board);
        assert.deepEqual(examples, sourceExamples, board);
    }
});

const assembled = new Map();
for (const target of compileTargets) {
    test(`all examples assemble with avr-gcc for ${target}`, {skip: unavailable}, () => {
        const scratch = mkdtempSync(join(tmpdir(), 'bw-avr-examples-'));
        const source = join(scratch, 'main.S');
        const image = join(scratch, 'main.elf');
        const binary = join(scratch, 'main.bin');
        try {
            for (const example of sourceExamples) {
                writeFileSync(source, example.source);
                execFileSync('avr-gcc', [`-mmcu=${target}`, '-nostdlib', '-gdwarf-2', '-x', 'assembler-with-cpp',
                    '-o', image, source]);
                execFileSync('avr-objcopy', ['-O', 'binary', '-R', '.eeprom', image, binary]);
                const bytes = readFileSync(binary);
                assert.ok(bytes.length > 4, example.id);
                if (target === 'atmega328p') assembled.set(example.id, bytes);
            }
        } finally {
            rmSync(scratch, {recursive: true, force: true});
        }
    });
}

function runExample (id) {
    const bytes = assembled.get(id);
    assert.ok(bytes, `${id} code was assembled`);
    const program = new Uint16Array(0x4000);
    new Uint8Array(program.buffer).set(bytes);
    const cpu = new CPU(program, 2048);
    const portB = new AVRIOPort(cpu, portBConfig);
    const portD = new AVRIOPort(cpu, portDConfig);
    new AVRTimer(cpu, timer0Config);
    const usart = new AVRUSART(cpu, usart0Config, 16_000_000);
    const advance = (cycles, observe) => {
        const end = cpu.cycles + cycles;
        while (cpu.cycles < end) {
            avrInstruction(cpu);
            cpu.tick();
            observe?.();
        }
    };
    return {cpu, portB, portD, usart, advance};
}

test('AVR8js executes arithmetic, SRAM, flash, and stack examples', {skip: unavailable}, () => {
    const results = [
        ['avr-add-carry', [2, 1]],
        ['avr-multiply', [0x56, 1]],
        ['avr-read-flash', [0x48]],
        ['avr-subroutine-stack', [0xa7]]
    ];
    for (const [id, expected] of results) {
        const {cpu, advance} = runExample(id);
        advance(120);
        assert.deepEqual([...cpu.data.subarray(20, 20 + expected.length)], expected, id);
        if (id === 'avr-subroutine-stack') {
            assert.equal(cpu.data[18], 0x35);
            assert.equal(cpu.SP, 0x8ff);
        }
    }
    const {cpu, advance} = runExample('avr-copy-sram');
    advance(120);
    assert.deepEqual([...cpu.data.subarray(0x100, 0x108)], [11, 22, 33, 44, 11, 22, 33, 44]);
});

test('AVR8js GPIO examples react to a button and produce distinct LED patterns', {skip: unavailable}, () => {
    for (const latch of [false, true]) {
        const {portB, portD, advance} = runExample(latch ? 'avr-button-latch' : 'avr-input-follow');
        portD.setPin(2, true);
        advance(40);
        assert.equal(portD.pinState(2), PinState.InputPullUp);
        assert.equal(portB.pinState(0), PinState.Low);
        portD.setPin(2, false);
        advance(100);
        assert.equal(portB.pinState(0), PinState.High);
        portD.setPin(2, true);
        advance(100);
        assert.equal(portB.pinState(0), latch ? PinState.High : PinState.Low);
        portD.setPin(2, false);
        advance(100);
        assert.equal(portB.pinState(0), latch ? PinState.Low : PinState.High);
    }
    const outputs = [
        ['blink', 1, 0, 5_300_000],
        ['avr-led-counter', 0, 1, 4_200_000],
        ['avr-led-chase', 1, 2, 4_200_000]
    ];
    for (const [id, before, after, interval] of outputs) {
        const {cpu, advance} = runExample(id);
        advance(50);
        assert.equal(cpu.data[portBConfig.PORT] & 15, before, id);
        advance(interval);
        assert.equal(cpu.data[portBConfig.PORT] & 15, after, id);
    }
});

test('AVR8js emulates Timer0 polling and its PWM output', {skip: unavailable}, () => {
    const milliseconds = runExample('avr-timer-match');
    milliseconds.advance(17_000);
    assert.equal(milliseconds.cpu.data[18], 249);
    assert.equal(milliseconds.portB.pinState(0), PinState.Low);
    milliseconds.advance(4_000_000);
    assert.equal(milliseconds.portB.pinState(0), PinState.High);

    const dimmer = runExample('avr-pwm-led');
    dimmer.advance(1024);
    let duty = 0;
    let observed = 0;
    dimmer.advance(1024, () => {
        observed++;
        if (dimmer.portD.pinState(6) === PinState.High) duty++;
    });
    assert.ok(duty / observed > 0.23 && duty / observed < 0.27, `duty was ${duty}/${observed}`);
});

test('AVR8js emits the UART example greeting at 9600 baud', {skip: unavailable}, () => {
    const {usart, advance} = runExample('avr-uart-hello');
    const sent = [];
    usart.onByteTransmit = byte => sent.push(byte);
    advance(300_000);
    assert.ok(Math.abs(usart.baudRate - 9600) < 70);
    assert.equal(usart.bitsPerChar, 8);
    assert.equal(Buffer.from(sent).toString('ascii'), 'AVR says hello!\r\n');
});
