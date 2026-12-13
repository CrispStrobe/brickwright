#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {BoardImpl} from 'bw-board/board.js';
import {registerAllDevices} from 'bw-board/register-all.js';
import {inferNetlist, checkWiring} from 'bw-board/infer-netlist.js';
import {getDevice} from 'bw-board/devices.js';
import {createM6502Adapter} from 'bw-board/m6502-adapter.js';
import {EATER6502, GPASCAL} from 'bw-board/m6502-machine.js';
import {extract6502Machine} from 'bw-board/m6502-extract.js';
import {createAvr8jsAdapter} from 'bw-board/avr8js-adapter.js';
import {parseIntelHex} from 'bw-board/intel-hex.js';
import {createStm32F0Adapter, createStm32G0Adapter} from 'bw-board/stm32-adapter.js';
import {createZ80Adapter} from 'bw-board/z80-adapter.js';
import {CPM64K} from 'bw-board/z80-machine.js';
import {extractZ80Machine} from 'bw-board/z80-extract.js';
import {extractMachine} from 'bw-circuit-ui/model/machine-extract.js';
import {createRp2040jsAdapter} from 'bw-board/rp2040js-adapter.js';
import {parseUF2} from 'bw-board/uf2.js';
import {setEngine} from 'bw-circuit-ui/engine.js';
import {Circuit} from 'bw-circuit-ui/model/circuit.js';
import {clockFrames} from './lib/crisplib-i2c-trace.mjs';
import {createDebugTarget} from 'bw-board/debug-target-factory.js';
import {labwiredFirmwareImage} from '../overlay/scratch-gui/src/lib/bw-debug/labwired-firmware.js';

const [path, profile, option] = process.argv.slice(2);
const preset = {eater: EATER6502, gpascal: GPASCAL}[profile];
const avr = profile === 'uno' || profile === 'nano';
const z80 = profile === 'z80';
const microbit = profile === 'microbit-v2';
const stm32g0 = profile === 'stm32g030';
const stm32 = profile === 'stm32f030' || stm32g0;
const stm32Fixture = stm32g0 ? 'stm32g030' : 'stm32';
const createStm32Adapter = stm32g0 ? createStm32G0Adapter : createStm32F0Adapter;
const gallery = option === '--gallery';
const viaGallery = Boolean(preset) && gallery;
assert.ok(path && (!profile || preset || avr || z80 || stm32 || microbit) && (!option || (gallery && (preset || avr))),
    'Usage: verify-crisplib-spi-sensors-firmware.mjs FIRMWARE.uf2 | FIRMWARE.rom eater|gpascal [--gallery] | FIRMWARE.hex uno|nano [--gallery] | FIRMWARE.com z80 | FIRMWARE.bin stm32f030|stm32g030 | FIRMWARE.hex microbit-v2');
const firmware = await readFile(path);
let image;
if (z80 || stm32) {
    assert.ok(firmware.length > 0 && firmware.length <= (stm32 ? (stm32g0 ? 32 : 16) * 1024 : 0xff00));
} else if (preset) {
    assert.equal(firmware.length, 32768);
} else if (microbit) {
    image = labwiredFirmwareImage({bytes: firmware}, 'microbit_v2').image;
    assert.ok(image.length > 8 && image.length <= 512 * 1024);
} else if (avr) {
    image = parseIntelHex(firmware.toString('utf8'));
} else {
    const uf2 = parseUF2(firmware);
    assert.equal(uf2.base, 0x10000000);
    image = uf2.image;
}
const platform = preset ? 'via' : avr ? 'atmega328p' : 'pico';
const nativeFixture = microbit ? 'microbit-v2' : stm32 ? stm32Fixture : z80 ? 'z80' : viaGallery ? 'via' : null;
const fixturePath = avr && gallery ? `native-examples/crisplib-avr-spi-sensors/${profile}.json` :
    nativeFixture ? `native-examples/crisplib-${nativeFixture}-spi-sensors/circuit.json` :
        `static/code-examples/crisplib-${platform}-spi-sensors-bench.json`;
const fixture = JSON.parse(await readFile(new URL(`../overlay/scratch-gui/${fixturePath}`, import.meta.url), 'utf8'));
const pins = preset ? {
    part: 'via1', miso: 'pb4', scl: 'via1.PB6', sda: 'via1.PB7',
    spi: ['via1.PB0', 'via1.PB1', 'via1.PB2', 'via1.PB3', 'via1.PB4']
} : z80 ? {
    part: 'buffer', miso: '1a2', scl: 'buffer.1a1', sda: 'buffer.1a0',
    spi: ['latch.Q0', 'latch.Q1', 'latch.Q2', 'latch.Q3']
} : avr ? {
    part: 'avr', miso: 'd12', scl: 'A5', sda: 'A4', spi: ['D9', 'D10', 'D11', 'D12', 'D13']
} : microbit ? {
    part: 'mcu', miso: 'p14', scl: 'p0', sda: 'p1', spi: ['p12', 'p13', 'p14', 'p15', 'p16']
} : stm32 ? {
    part: 'stm32', miso: 'pa4', scl: 'PA0', sda: 'PA1',
    spi: ['PA2', 'PA3', 'PA4', 'PA5', 'PA6']
} : {
    part: 'pico', miso: 'gp16', scl: 'GP5', sda: 'GP4',
    spi: ['GP16', 'GP17', 'GP18', 'GP19', 'GP20']
};
const i2cDrivers = new Set(z80 ? ['latch.Q4', 'latch.Q5'] : [pins.scl, pins.sda]);
const wired = new Set([...i2cDrivers, ...pins.spi]);
const readable = new Set([...wired, pins.scl, pins.sda, `${pins.part}.${pins.miso}`]);
const labwiredRoot = new URL('../packages/scratch-gui/static/labwired/', import.meta.url);
const wasm = microbit ? await import(new URL('labwired_wasm.js', labwiredRoot)) : null;
if (wasm) wasm.initSync({module: await readFile(new URL('labwired_wasm_bg.wasm', labwiredRoot))});
registerAllDevices();
setEngine({BoardImpl, inferNetlist, checkWiring, getDevice});
let config = preset;
let z80Config;
if (z80) {
    const extracted = extractMachine(fixture, {extractZ80Machine});
    assert.ok(extracted.ok, extracted.reasons.join('; '));
    assert.deepEqual(extracted.ports, [{kind: 'latch', name: 'latch', at: 0x40}, {kind: 'buffer', name: 'buffer', at: 0x41}]);
    assert.deepEqual(extracted.regions, [{kind: 'ram', start: 0, end: 0x7fff}, {kind: 'ram', start: 0x8000, end: 0xffff}]);
    z80Config = {...CPM64K, regions: extracted.regions, ports: extracted.ports};
}
if (viaGallery) {
    const extracted = extract6502Machine(fixture);
    assert.ok(extracted.ok, extracted.reasons.join('; '));
    const via = extracted.chips.find(chip => chip.kind === 'via');
    assert.deepEqual([via.name, via.at, via.span], ['via1', 0x6000, 0x2000]);
    // ACK firmware reports through VIA PA1 on the same extracted bus.
    config = {...preset, chips: extracted.chips, regions: extracted.regions};
}

function recordSpi(read, select) {
    const frames = [];
    let priorClock, priorSelect, current;
    return {
        frames,
        sample(t) {
            const cs = read(select), clk = read('clk');
            if (priorSelect && !cs)
                current = {start: t, clockAtStart: clk, bits: [], read: [], edges: []};
            if (current && !cs && priorClock !== clk) current.edges.push(t);
            if (current && !cs && !priorClock && clk) {
                current.bits.push(read('din'));
                if (select === 'csb') current.read.push(read('dout'));
            }
            if (current && cs && !priorSelect) {
                // Initial pad setup can change CS while the clock is idle.
                if (current.bits.length) frames.push({...current, stop: t, clockAtStop: clk});
                current = undefined;
            }
            priorClock = clk;
            priorSelect = cs;
        }
    };
}

function octets(bits) {
    assert.equal(bits.length % 8, 0);
    const values = [];
    for (let i = 0; i < bits.length; i += 8)
        values.push(bits.slice(i, i + 8).reduce((byte, bit) => byte * 2 + bit, 0));
    return values;
}

async function replay(disconnectMiso = false, hold, release = false) {
    const data = structuredClone(fixture);
    if (profile === 'nano' && !gallery) data.parts.find(part => part.id === 'avr').kind = 'arduino_nano';
    if (disconnectMiso) {
        const misoWire = data.wires.find(w => viaGallery ? w.from === pins.part && w.fromTerminal === pins.miso :
            w.from.part === pins.part && w.from.terminal === pins.miso);
        assert.ok(misoWire);
        // Keep DOUT on a measurable net and define the detached input low.
        data.parts.push({id: 'doutProbe', kind: 'resistor', x: 0, y: 0,
            terminals: ['a', 'b'], params: {ohms: 100000}});
        if (viaGallery) {
            Object.assign(misoWire, {from: 'doutProbe', fromTerminal: 'a'});
            data.wires.push(
                {from: 'doutProbe', fromTerminal: 'b', to: 'gnd1', toTerminal: 'gnd'},
                {from: pins.part, fromTerminal: pins.miso, to: 'gnd1', toTerminal: 'gnd'}
            );
        } else {
            misoWire.from = {part: 'doutProbe', terminal: 'a'};
            const ground = {part: 'GND', terminal: 'gnd'};
            data.wires.push(
                {id: 'dout-probe-ground', from: {part: 'doutProbe', terminal: 'b'}, to: ground},
                {id: 'disconnected-miso-ground', from: {part: pins.part, terminal: pins.miso}, to: ground}
            );
        }
    }
    if (hold) {
        data.parts.push({id: 'hold', kind: 'switch', x: 10, y: 120, params: {}});
        data.wires.push(
            {id: 'hold-ground', from: {part: 'GND', terminal: 'gnd'}, to: {part: 'hold', terminal: 'a'}},
            {id: 'hold-line', from: {part: pins.part, terminal: hold}, to: {part: 'hold', terminal: 'b'}}
        );
    }
    const circuit = Circuit.fromJSON(data);
    assert.equal(circuit.netlistError, null);
    const {board} = circuit;
    function voltage(part, terminal) {
        const net = board.nets.find(n => n.terminals.some(p => p.part === part && p.terminal === terminal));
        assert.ok(net, `${part}.${terminal}`);
        return () => board.nodeVoltage(net.id);
    }
    const matrixVcc = voltage('matrix', 'vcc');
    const adcVcc = voltage('adc', 'vcc');
    const fiveVoltAdc = avr || z80;
    const adcHigh = fiveVoltAdc ? 2.5 : 1.65;
    const matrixSignals = Object.fromEntries(['cs', 'clk', 'din'].map(p => [p, voltage('matrix', p)]));
    const adcSignals = Object.fromEntries(['csb', 'clk', 'din', 'dout'].map(p => [p, voltage('adc', p)]));
    const matrix = recordSpi(pin => Number(matrixSignals[pin]() > 3.5), 'cs');
    const adc = recordSpi(pin => Number(adcSignals[pin]() > adcHigh), 'csb');
    const i2c = [];
    const labwired = microbit ? await createDebugTarget('labwired', {
        wasm, board, firmware: image, firmwareAddress: 0, chipKind: 'microbit_v2', clockHz: 64_000_000
    }) : null;
    if (labwired) assert.deepEqual(labwired.refusals, []);
    const adapter = labwired?.adapter ?? (stm32 ? createStm32Adapter({program: new Uint8Array(firmware)}) :
        config ? createM6502Adapter({config, rom: firmware}) :
        avr ? createAvr8jsAdapter({chip: 'atmega328p', clockHz: 16000000, program: image}) :
            z80 ? createZ80Adapter({config: z80Config,
                cpm: {com: new Uint8Array(firmware)}}) :
            createRp2040jsAdapter());
    let output = '';
    adapter.onSerial(byte => {output += String.fromCharCode(byte);});
    if (!config && !avr && !z80 && !stm32 && !microbit) adapter.bootFromFlash(image);
    board.setPower(true);
    if (hold) board.setControl('hold', 1);
    function sampleI2c(time) {
        const scl = board.readPin(pins.scl), sda = board.readPin(pins.sda);
        if (i2c.at(-1)?.scl !== scl || i2c.at(-1)?.sda !== sda)
            i2c.push({scl, sda, time});
    }
    sampleI2c(0);
    const setBoardPin = board.setPin.bind(board);
    const circuitPins = {
        advanceTo(t) { board.advanceTo(t); },
        dueDeviceDeadline(t) { return board.dueDeviceDeadline(t); },
        readPin(pin) { return readable.has(pin) ? board.readPin(pin) : 0; },
        setPin(pin, mode, high) {
            if (!wired.has(pin)) return;
            if (!z80 && i2cDrivers.has(pin))
                assert.ok(mode !== 'pushpull' || !high, 'Firmware drove an I²C line high');
            setBoardPin(pin, mode, high);
            const time = Number(board.getTime()) / 1000;
            if (i2cDrivers.has(pin)) {
                if (config || avr || (z80 && mode === 'pushpull' && high))
                    assert.ok(matrixSignals.cs() > 3.5 && adcSignals.csb() > adcHigh,
                        'An I²C edge asserted an SPI chip select');
                sampleI2c(time);
            } else {
                matrix.sample(time);
                adc.sample(time);
            }
        }
    };
    if (labwired) {
        assert.ok(adapter.maxBatchCycles, 'The fixture needs bounded GPIO feedback');
        board.setPin = circuitPins.setPin;
        labwired.target.run();
    } else adapter.attachBoard(circuitPins);
    try {
        // Restore the line before the program reaches the first I²C command.
        if (release) {
            labwired.target.runFor(1_000_000);
            board.setControl('hold', 0);
            sampleI2c(Number(board.getTime()) / 1000);
        }
        const deadlineMs = z80 ? 3500 : microbit ? 400 : config || avr || stm32 ? 2500 : 300;
        for (let ms = 0; ms < deadlineMs; ms += 5) {
            if (labwired) labwired.target.runFor(5_000_000);
            else adapter.advanceNs(5_000_000);
            if (/(?:BUS[ -](?:OK|ERROR)|I2C (?:OK|ERROR|INIT ERROR))[^\r\n]*\r?\n/.test(output)) break;
        }
    } finally {
        if (labwired) adapter.sim.free();
    }
    const lines = output.trim().split(/\r?\n/).filter(line => line && line !== 'exit 0' && line !== '\x04');
    if (hold && !release) {
        assert.match(output, /^BUS[ -]ERROR/);
        assert.equal(adc.frames.length, 7, 'The SPI checks must complete before the I²C fault');
        assert.equal(board.getDeviceState('oled').displayOn, false);
        assert.equal(board.readPin(hold), 0);
        return {held: hold, spiConversions: adc.frames.length};
    }
    if (disconnectMiso) {
        assert.match(output, /^(?:BUS[ -]|I2C )ERROR/);
        assert.equal(adc.frames.length, 1, 'Expected failure on the first ADC measurement');
        assert.deepEqual(octets(adc.frames[0].bits), [1, 128, 0]);
        assert.deepEqual(octets(adc.frames[0].read).slice(1), [2, 0]);
        return {deviceCode: 512, programRejectedSample: true};
    }
    if (lines.length !== 1 || !/^(?:BUS[ -]|I2C )OK$/.test(lines[0]))
        assert.fail(JSON.stringify({output, matrixFrames: matrix.frames.length, adcFrames: adc.frames.length,
            lastAdcFrame: adc.frames.length ? {out: octets(adc.frames.at(-1).bits), in: octets(adc.frames.at(-1).read)} : null,
            i2c: clockFrames(i2c, true).slice(-10)}));

    assert.ok(Math.abs(matrixVcc() - 5) < 0.02);
    assert.ok(Math.abs(adcVcc() - (fiveVoltAdc ? 5 : 3.3)) < 0.02);
    if (fiveVoltAdc) assert.ok(Math.abs(voltage('light', 'vcc')() - 3.3) < 0.02);
    const rows = [129, 66, 36, 24, 24, 36, 66, 129];
    assert.deepEqual(matrix.frames.map(f => octets(f.bits)), [
        [12, 0], [15, 0], [9, 0], [11, 7], [10, 7], ...rows.map((_, i) => [i + 1, 0]), [12, 1],
        [15, 1], [15, 0], ...rows.map((value, i) => [i + 1, value])
    ]);
    assert.deepEqual(adc.frames.map(f => octets(f.bits)), [128, 144, 160, 176, 240, 0, 16].map(c => [1, c, 0]));
    assert.deepEqual(adc.frames.map(f => {
        const bytes = octets(f.read);
        return (bytes[1] & 3) * 256 + bytes[2];
    }), [512, 0, 1023, 767, 1023, 512, 0]);
    const halfPeriods = [];
    for (const f of [...matrix.frames, ...adc.frames]) {
        assert.equal(f.clockAtStart, 0);
        assert.equal(f.clockAtStop, 0);
        assert.equal(f.edges.length, 2 * f.bits.length);
        const timing = [f.start, ...f.edges, f.stop];
        for (let i = 1; i < timing.length; ++i) {
            const elapsed = timing[i] - timing[i - 1];
            assert.ok(elapsed >= 1 && elapsed < (config ? 100 : 40), `Invalid SPI edge interval: ${elapsed} µs`);
            halfPeriods.push(elapsed);
        }
    }
    // At 1 MHz the slow end of the ADC timing budget is significant.
    // Include the gaps across byte boundaries in the conversion.
    // The sample ends on falling edge 11 of the three-byte command.
    // The tenth result bit is in place by the final falling edge.
    const conversions = adc.frames.map(f => f.edges.at(-1) - f.edges[21]);
    assert.ok(conversions.every(elapsed => elapsed <= 1200), 'MCP3008 conversion exceeded 1.2 ms');
    const display = board.getDeviceState('matrix');
    assert.deepEqual(display.digits, rows);
    assert.equal(display.shutdown, false);
    assert.equal(display.displayTest, false);
    assert.equal(display.decodeMode, 0);
    assert.equal(display.intensity, 7);
    assert.equal(display.scanLimit, 7);
    const oled = board.getDeviceState('oled');
    assert.equal(oled.displayOn, true);
    assert.deepEqual(Array.from(oled.fb.slice(380, 384)), [24, 36, 66, 129]);
    assert.equal(oled.fb[1023], 165);

    const frames = clockFrames(i2c);
    const lightStart = frames.find(f => f.values[0] === 184);
    const lightRead = frames.find(f => f.values[0] === 185);
    assert.deepEqual(lightStart.values, [184, 16]);
    assert.deepEqual(lightRead.values, [185, 187, 128]); // 48000 raw counts
    assert.ok(lightRead.start - lightStart.stop >= 180000);
    assert.deepEqual(frames.filter(f => f.values[0] === 108).map(f => f.values.slice(1)),
        [[12], [14], [11], [26], [27]]);
    assert.deepEqual(frames.filter(f => f.repeated).map(f => f.values),
        [[109, 12, 0], [109, 12, 0], [109, 32], [109, 128], [109, 11, 184]]);
    assert.deepEqual(frames.filter(f => f.ack[0]).map(f => f.values[0]), [70, 71, 122]);
    for (const f of frames) {
        const address = f.values[0];
        if (address === 70 || address === 71 || address === 122) {
            assert.deepEqual(f.ack, [1]);
        } else if (address & 1) {
            assert.deepEqual(f.ack, [...Array(f.values.length - 1).fill(0), 1]);
        } else {
            assert.ok(f.ack.every(bit => bit === 0), JSON.stringify(f));
        }
    }
    if (config) assert.equal(adapter.machine.chips.via1.ddrb, 0x0f);
    if (config || avr || z80 || microbit) {
        assert.equal(board.readPin(pins.sda), 1);
        assert.equal(board.readPin(pins.scl), 1);
        assert.ok(matrixSignals.cs() > 3.5 && adcSignals.csb() > adcHigh);
    }
    if ((avr || z80 || stm32 || microbit) && !release) {
        let lastEdge;
        for (const edge of i2c) {
            if (edge.scl === lastEdge?.scl) continue;
            if (lastEdge) assert.ok(edge.time - lastEdge.time >= (lastEdge.scl ? 4 : 4.7));
            lastEdge = edge;
        }
    }
    return {
        matrixFrames: matrix.frames.length, adcFrames: adc.frames.length, i2cFrames: frames.length,
        longestAdcConversionUs: Math.max(...conversions),
        shortestSpiIntervalUs: Math.min(...halfPeriods), longestSpiIntervalUs: Math.max(...halfPeriods)
    };
}

const first = await replay(), second = await replay();
assert.deepEqual(first, second);
const disconnectedMiso = await replay(true);
const held = microbit ? [await replay(false, pins.scl), await replay(false, pins.sda)] : undefined;
const restoredClock = microbit ? await replay(false, pins.scl, true) : undefined;
const restoredData = microbit ? await replay(false, pins.sda, true) : undefined;
console.log(JSON.stringify({coldBoots: [first, second], disconnectedMiso, held, restoredClock, restoredData}, null, 2));
