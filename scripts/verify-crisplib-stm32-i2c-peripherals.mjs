#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {BoardImpl} from 'bw-board/board.js';
import {registerAllDevices} from 'bw-board/register-all.js';
import {inferNetlist, checkWiring} from 'bw-board/infer-netlist.js';
import {getDevice} from 'bw-board/devices.js';
import {parseUF2} from 'bw-board/uf2.js';
import {createRp2040jsAdapter} from 'bw-board/rp2040js-adapter.js';
import {createAvr8jsAdapter} from 'bw-board/avr8js-adapter.js';
import {parseIntelHex} from 'bw-board/intel-hex.js';
import {createStm32F0Adapter, createStm32G0Adapter} from 'bw-board/stm32-adapter.js';
import {createZ80Adapter} from 'bw-board/z80-adapter.js';
import {CPM64K} from 'bw-board/z80-machine.js';
import {extractZ80Machine} from 'bw-board/z80-extract.js';
import {extractMachine} from 'bw-circuit-ui/model/machine-extract.js';
import {setEngine} from 'bw-circuit-ui/engine.js';
import {Circuit} from 'bw-circuit-ui/model/circuit.js';
import {clockFrames} from './lib/crisplib-i2c-trace.mjs';
import {createDebugTarget} from 'bw-board/debug-target-factory.js';
import {labwiredFirmwareImage} from '../overlay/scratch-gui/src/lib/bw-debug/labwired-firmware.js';

const [path, device, option] = process.argv.slice(2);
const z80 = device === 'z80';
const pico2 = device === 'pico2';
const pico = device === 'pico';
const microbit = device === 'microbit-v2';
const avr = device === 'uno' || device === 'nano';
const g030 = device === 'stm32g030';
assert.ok(path && (device === 'stm32f030' || g030 || avr || z80 || microbit || pico || pico2) && (!option || option === '--faults' || option === '--cold-boot'),
    'Usage: verify-crisplib-stm32-i2c-peripherals.mjs FIRMWARE stm32f030|stm32g030|uno|nano|z80|microbit-v2|pico|pico2 [--faults|--cold-boot]');
const firmware = await readFile(path);
const picoImage = pico ? parseUF2(firmware) : null;
if (picoImage) assert.equal(picoImage.base, 0x10000000);
const program = picoImage ? picoImage.image : avr ? parseIntelHex(firmware.toString('utf8')) :
    pico2 ? labwiredFirmwareImage({bytes: firmware}, 'pico2').image :
        microbit ? labwiredFirmwareImage({bytes: firmware}, 'microbit_v2').image : firmware;
const maxProgramSize = z80 ? 0xfeff : (microbit || pico || pico2 ? 512 : avr || g030 ? 32 : 16) * 1024;
assert.ok(program.length > 8 && program.length <= maxProgramSize);
const platform = pico ? 'pico' : pico2 ? 'pico2' : microbit ? 'microbit-v2' : z80 ? 'z80' : avr ? 'avr' : g030 ? 'stm32g030' : 'stm32';
const fixture = JSON.parse(await readFile(new URL(
    `../overlay/scratch-gui/native-examples/crisplib-${platform}-i2c-peripherals/${avr ? device : 'circuit'}.json`,
    import.meta.url), 'utf8'));
const createAdapter = g030 ? createStm32G0Adapter : createStm32F0Adapter;
const pins = pico ? ['GP5', 'GP4'] : pico2 ? ['gp5', 'gp4'] : microbit ? ['p0', 'p1'] : z80 ? ['buffer.1a1', 'buffer.1a0'] : avr ? ['A5', 'A4'] : ['PA0', 'PA1'];
const drivers = z80 ? ['latch.Q4', 'latch.Q5'] : pins;
let z80Config;
if (z80) {
    const extracted = extractMachine(fixture, {extractZ80Machine});
    assert.ok(extracted.ok, extracted.reasons.join('; '));
    assert.deepEqual(extracted.ports, [{kind: 'latch', name: 'latch', at: 0x40}, {kind: 'buffer', name: 'buffer', at: 0x41}]);
    z80Config = {...CPM64K, regions: extracted.regions, ports: extracted.ports};
}
const controller = pico || pico2 ? 'pico' : microbit ? 'mcu' : avr ? 'avr' : 'stm32';
const labwiredRoot = new URL('../packages/scratch-gui/static/labwired/', import.meta.url);
const wasm = microbit || pico2 ? await import(new URL('labwired_wasm.js', labwiredRoot)) : null;
if (wasm) wasm.initSync({module: await readFile(new URL('labwired_wasm_bg.wasm', labwiredRoot))});
registerAllDevices();
setEngine({BoardImpl, inferNetlist, checkWiring, getDevice});

function fixtureWithFault(pin) {
    const data = structuredClone(fixture);
    if (pin) {
        // The retry preflight uses only the GPIO expander. Keep its wires
        // and both supply domains without the unused peripheral load.
        if (!z80) {
            const required = new Set(['VCC', 'GND', 'supply3v3', 'stm32', 'level', 'expander',
            'avr', 'mcu', 'pico', 'sclPullup', 'sdaPullup', 'expButton', 'expLed', 'expLedR', 'probeR1', 'probeR3', 'probeR4', 'probeR5', 'probeR6', 'probeR7']);
            data.parts = data.parts.filter(part => required.has(part.id));
            data.wires = data.wires.filter(wire => required.has(wire.from.part) && required.has(wire.to.part));
        }
        data.parts.push({id: 'hold', kind: 'switch', x: 10, y: 120, params: {}});
        const line = z80 ? {part: 'buffer', terminal: pin.split('.')[1]} :
            {part: controller, terminal: pin.toLowerCase()};
        data.wires.push(
            {id: 'hold-ground', from: {part: 'GND', terminal: 'gnd'}, to: {part: 'hold', terminal: 'a'}},
            {id: 'hold-line', from: line, to: {part: 'hold', terminal: 'b'}}
        );
    }
    return data;
}

async function replay(pin, release = false) {
    const {board, netlistError} = Circuit.fromJSON(fixtureWithFault(pin));
    assert.equal(netlistError, null);
    const labwired = microbit || pico2 ? await createDebugTarget('labwired', {
        wasm, board, firmware: program, ...(pico2 ? {chipKind: 'pico2'} : {firmwareAddress: 0, chipKind: 'microbit_v2', clockHz: 64_000_000})
    }) : null;
    if (labwired) assert.deepEqual(labwired.refusals, []);
    const adapter = labwired?.adapter ?? (avr ? createAvr8jsAdapter({chip: 'atmega328p', clockHz: 16000000, program}) :
        z80 ? createZ80Adapter({config: z80Config, cpm: {com: new Uint8Array(program)}}) :
            pico ? createRp2040jsAdapter() : createAdapter({program: new Uint8Array(program)}));
    const trace = [];
    let output = '';
    let released = false;
    let beganAt = z80 ? undefined : 0n;
    const heldUntil = t => beganAt !== undefined && t >= beganAt + 3_000_000n;
    let terminalAtUs;
    const complete = /I2C[ -](OK|HELD|ERROR)[^\r\n]*\r?\n/;
    adapter.onSerial(byte => {
        output += String.fromCharCode(byte);
        if (byte === 10 && complete.test(output))
            terminalAtUs ??= Number(microbit ? board.getTime() : adapter.timeNs()) / 1000;
    });
    if (pico) adapter.bootFromFlash(program);
    board.setPower(true);
    if (pin) board.setControl('hold', 1);

    function sample() {
        const [scl, sda] = pins.map(p => board.readPin(p));
        if (trace.at(-1)?.scl !== scl || trace.at(-1)?.sda !== sda)
            trace.push({scl, sda, time: Number(board.getTime()) / 1000});
    }
    sample();
    const advanceBoard = board.advanceTo.bind(board);
    const deviceDeadline = board.dueDeviceDeadline.bind(board);
    const setBoardPin = board.setPin;
    const circuitPins = {
        advanceTo(t) {
            // The first bus attempt must time out before the hold goes away.
            if (release && !released && heldUntil(t)) {
                advanceBoard(beganAt + 3_000_000n);
                board.setControl('hold', 0);
                sample();
                released = true;
            }
            advanceBoard(t);
        },
        dueDeviceDeadline(t) {
            return (release && !released && heldUntil(t)) || deviceDeadline(t);
        },
        readPin(pin) { return pins.includes(pin) ? board.readPin(pin) : 0; },
        setPin(pin, mode, high) {
            if (z80 && pin === 'latch.Q2' && high)
                beganAt ??= board.getTime();
            if (!drivers.includes(pin)) return;
            if (!z80) assert.ok(mode !== 'pushpull' || !high, 'Firmware drove an I²C line high');
            board.setPin(pin, mode, high);
            sample();
        }
    };
    if (labwired) {
        assert.ok(adapter.maxBatchCycles, 'The fixture needs bounded GPIO feedback');
        board.advanceTo = circuitPins.advanceTo;
        board.dueDeviceDeadline = circuitPins.dueDeviceDeadline;
        board.setPin = (pin, mode, high) => {
            if (pins.includes(pin))
                assert.ok(mode !== 'pushpull' || !high, 'Firmware drove an I²C wire high');
            setBoardPin.call(board, pin, mode, high);
            if (pins.includes(pin)) sample();
        };
        labwired.target.run();
    } else adapter.attachBoard(circuitPins);
    const deadlineMs = z80 ? 5000 : pin ? 20 : avr || microbit || pico || pico2 ? 1200 : 500;
    try {
        for (let ms = 0; ms < deadlineMs; ms += 2) {
            if (labwired) labwired.target.runFor(2_000_000);
            else adapter.advanceNs(2_000_000);
            if (terminalAtUs !== undefined) break;
            // A CP/M startup error can halt before it reaches the first latch write.
            if (z80 && adapter.machine.cpu.halted) break;
            // The preflight completes before the 40 ms LCD power-up delay.
            if (release && clockFrames(trace, true).some(frame => frame.values[0] === 0x43)) break;
        }
    } finally {
        if (labwired) adapter.sim.free();
    }
    if (z80) {
        assert.notEqual(beganAt, undefined, 'Firmware did not initialize the latch');
        assert.ok(drivers.every(pin => board.readPin(pin) === 0), 'The latch left a bus sink enabled');
    } else {
        const pinStates = board.getPinStates().filter(({pin}) => pins.includes(pin));
        assert.equal(pinStates.length, 2);
        assert.ok(pinStates.every(({mode}) => mode === 'input'), JSON.stringify(pinStates));
    }

    if (pin && !release) {
        assert.match(output, /I2C[ -]HELD\r?\n/);
        assert.equal(board.getDeviceState('expander').outputReg, 255, 'A transfer reached the held bus');
        const duration = terminalAtUs - Number(beganAt) / 1000;
        assert.ok(duration < (z80 ? 80_000 : 20_000), `${pin} retry completed after ${duration} µs`);
        return {held: pin, microseconds: duration};
    }
    const frames = clockFrames(trace);
    assert.deepEqual(frames.slice(0, 3).map(({values, ack}) => [values, ack]),
        [[[0x40, 0xfb], [0, 0]], [[0x41, 0xfb], [0, 1]], [[0x43], [1]]], output);
    if (release) {
        assert.doesNotMatch(output, /I2C[ -](HELD|ERROR)/);
        assert.equal(frames.length, 3);
        assert.ok(frames.every(frame => frame.stop !== undefined));
        const elapsed = frames[0].start - Number(beganAt) / 1000;
        assert.ok(elapsed >= 5000, 'First I²C transaction preceded the retry delay');
        return {released: pin, firstTransactionUs: elapsed, frames: frames.length};
    }
    assert.match(output, /I2C[ -]OK\r?\n/, JSON.stringify({output, last: frames.slice(-3)}));
    const repeated = frames.filter(frame => frame.repeated);
    assert.deepEqual(repeated.map(frame => frame.values[0]), [0xd1, 0xd1, 0xa1, 0xa3]);
    for (const [index, frame] of frames.entries()) {
        const [address] = frame.values;
        assert.ok(frame.stop !== undefined || frames[index + 1]?.repeated, 'Transfer lacked STOP or repeated START');
        if (address === 0x43) continue;
        assert.deepEqual(frame.ack, frame.values.map((_, i) => Number(Boolean(address & 1) && i === frame.values.length - 1)));
    }
    for (const address of [0xa0, 0xa2]) {
        const write = frames.find(frame => frame.values[0] === address && frame.values.length === 3);
        const pointer = frames.find(frame => frame.values[0] === address && frame.values.length === 2);
        assert.ok(pointer.start - write.stop >= 5000, 'EEPROM read started before the write-cycle delay');
    }

    assert.equal(board.getDeviceState('expander').port, 0xfb);
    assert.ok(board.ledCurrents.get('expLed') > 0.0005);
    const lcd = board.getDeviceState('lcd');
    assert.equal(lcd.displayOn, true);
    assert.deepEqual(lcd.text.map(row => row.trimEnd()), ['CRISP', pico || pico2 ? 'OK' : '  OK']);
    assert.equal(board.getDeviceState('rtc').sec, 12);
    assert.equal(board.getDeviceState('dac').dacCode, 3072);
    assert.equal(board.getDeviceState('eeprom').mem[255], 195);
    assert.equal(board.getDeviceState('protected').mem[255], 255);

    function voltage(part, terminal) {
        const net = board.nets.find(net => net.terminals.some(pin => pin.part === part && pin.terminal === terminal));
        assert.ok(net, `${part}.${terminal}`);
        return board.nodeVoltage(net.id);
    }
    const dacVolts = voltage('dac', 'out');
    assert.ok(Math.abs(dacVolts - 3.75) < 0.02, `DAC output ${dacVolts} V`);
    if (z80) {
        for (const pin of pins) assert.ok(Math.abs(board.readAnalog(pin) - 5) < 0.02);
        const rises = trace.filter((edge, index) => edge.scl && !trace[index - 1]?.scl).map(edge => edge.time);
        for (const [index, frame] of frames.entries()) {
            const end = frame.stop ?? frames[index + 1].start;
            const clocks = rises.filter(time => time > frame.start && time < end).slice(0, frame.values.length * 9);
            assert.equal(clocks.length, frame.values.length * 9);
            for (let bit = 1; bit < clocks.length; bit++) {
                const period = clocks[bit] - clocks[bit - 1];
                assert.ok(period >= 10 && period <= 100, `Standard-mode clock period was ${period} µs`);
            }
        }
    } else if (avr) {
        for (const pin of pins) assert.ok(Math.abs(voltage(controller, pin.toLowerCase()) - 5) < 0.02);
    } else {
        for (const channel of [1, 2]) {
            assert.ok(Math.abs(voltage('level', `lv${channel}`) - 3.3) < 0.02);
            assert.ok(Math.abs(voltage('level', `hv${channel}`) - 5) < 0.02);
        }
    }
    return {frames: frames.length, repeatedStarts: repeated.length, dacVolts};
}

const coldBoots = option === '--faults' ? [] : [await replay()];
if (!option) coldBoots.push(await replay());
const held = [];
const recovered = [];
for (const pin of option === '--cold-boot' ? [] : pins) {
    held.push(await replay(pin));
    recovered.push(await replay(pin, true));
}
console.log(JSON.stringify({coldBoots, held, recovered}, null, 2));
