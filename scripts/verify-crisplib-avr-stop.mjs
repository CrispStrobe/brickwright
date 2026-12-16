#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {BoardImpl} from 'bw-board/board.js';
import {registerAllDevices} from 'bw-board/register-all.js';
import {inferNetlist, checkWiring} from 'bw-board/infer-netlist.js';
import {getDevice} from 'bw-board/devices.js';
import {setEngine} from 'bw-circuit-ui/engine.js';
import {Circuit} from 'bw-circuit-ui/model/circuit.js';
import {createDebugRunner} from '../overlay/scratch-gui/src/lib/bw-debug/debug-runner.js';
import {clockFrames} from './lib/crisplib-i2c-trace.mjs';
import {octets, recordSpi} from './lib/crisplib-spi-trace.mjs';

const i2cMarkers = {
    pcf8574: [0x40, 251], ds3231: [0xd0, 0, 0x12], bh1750: [0xb8, 0x10],
    as5600: [0x6c, 0x0c], ssd1306: [0x78, 0x40, 165], bmp280: [0xee, 0xf7]
};
const [platform, part, language] = process.argv.slice(2);
const i2cMarker = i2cMarkers[part];
const spi = part === 'mcp3008';
const servo = part === 'servo';
assert.ok(['uno', 'nano'].includes(platform) && (i2cMarker || spi || servo) &&
    ['ack-basic', 'ack-pascal', 'crispbasic', 'cowgol', 'logo'].includes(language),
    'Usage: node scripts/verify-crisplib-avr-stop.mjs uno|nano DEVICE LANGUAGE');
const root = new URL('../overlay/scratch-gui/native-examples/', import.meta.url);
const catalog = JSON.parse(await readFile(new URL('index.json', root), 'utf8'));
const id = `crisplib-avr-${part}-stop-${language}`;
const entry = catalog.find(row => row.id === id);
assert.ok(entry, id);
const device = `arduino-${platform}`;
const file = entry.benches[device];
const data = JSON.parse(await readFile(new URL(file, root), 'utf8'));
const hex = await readFile(new URL(entry.files.rom, root), 'utf8');
registerAllDevices();
setEngine({BoardImpl, inferNetlist, checkWiring, getDevice});
const {board, netlistError} = Circuit.fromJSON(data);
assert.equal(netlistError, null);

globalThis.window = new EventTarget();
globalThis.document = {baseURI: 'http://localhost/'};
let frame;
globalThis.requestAnimationFrame = callback => { frame = callback; return 1; };
globalThis.cancelAnimationFrame = () => { frame = undefined; };
const runtime = {stc: {device, pins: []}, circuitBoard: board, targets: [], emit() {}};
const runner = createDebugRunner({vm: {runtime}, targetKind: 'avr8js'});
runner.setFirmware({name: entry.files.rom, text: hex, device: 'atmega328p', wiredBoard: board,
    restartCircuitOnStart: entry.restartCircuitOnStart});

const trace = [];
const pulses = [];
const makeAdcTrace = () => recordSpi(pin => board.readPin({clk: 'D13', din: 'D11', dout: 'D12', csb: 'D9'}[pin]), 'csb');
let adc = spi ? makeAdcTrace() : null;
const line = i2cMarker ? 'A5' : 'D9';
const observe = ({type, detail}) => {
    if (type !== 'pin') return;
    const time = Number(board.getTime()) / 1000;
    if (i2cMarker && ['A5', 'A4'].includes(detail.pin)) {
        const scl = board.readPin('A5');
        const sda = board.readPin('A4');
        const last = trace.at(-1);
        if (!last || scl !== last.scl || sda !== last.sda) trace.push({scl, sda, time});
    } else if (spi) {
        adc.sample(time);
    } else if (servo && detail.pin === 'D9') {
        const high = board.readPin('D9');
        if (pulses.at(-1)?.high !== high) pulses.push({time, high});
    }
};
function pump() {
    assert.ok(frame, JSON.stringify(runner.state().phase));
    const next = frame;
    frame = undefined;
    next();
}
function cycles() {
    if (i2cMarker) {
        return clockFrames(trace, true).filter(({values, ack}) =>
            values.length === i2cMarker.length && values.every((value, i) => value === i2cMarker[i]) &&
            ack.every(bit => bit === 0)).length;
    }
    if (spi) return adc.frames.filter(frame => octets(frame.bits).join() === '1,128,0').length;
    return pulses.filter(pulse => pulse.high).length;
}
try {
    await runner.start();
    assert.equal(runner.state().phase, 'running', runner.state().message);
    assert.equal(runtime.bwRunBoard, board);
    board.onChange(observe);
    adc?.sample(0);
    trace.push({scl: 1, sda: 1, time: 0});
    const minimum = servo ? 25 : 2;
    for (let frameNumber = 0; frameNumber < 50 && cycles() < minimum; frameNumber++) pump();
    assert.ok(cycles() >= minimum, `Continuous ${part} activity not found on ${id}/${platform}`);
    if (spi) {
        const [sample] = adc.frames.filter(frame => octets(frame.bits).join() === '1,128,0');
        const bytes = octets(sample.read);
        assert.equal((bytes[1] & 3) * 256 + bytes[2], 512);
    }
    if (servo) {
        const widths = pulses.slice(0, -1).flatMap(({time, high}, index) =>
            high ? [Math.round(pulses[index + 1].time - time)] : []);
        assert.ok(widths.some(us => us >= 990 && us <= 1010));
        assert.ok(widths.some(us => us >= 1990 && us <= 2010));
    }
    const display = board.getDeviceState('oled');
    if (part === 'ssd1306') assert.equal(display.fb[1023], 165);

    // Advance in short slices to stop while the clock, chip select, or
    // servo output is actively driven. The user stop occurs between pumps.
    const active = () => board.getPinStates().some(({pin, mode, driveHigh}) =>
        pin === line && mode !== 'input' && Boolean(driveHigh) === servo);
    runner.setSpeed(0.001);
    for (let slice = 0; slice < 13000 && !active(); slice++) pump();
    assert.ok(active(), `No active ${line} drive at Stop`);
    const time = board.getTime();
    runner.stop();
    assert.equal(runner.state().phase, 'idle');
    assert.equal(runtime.bwRunBoard, undefined);
    assert.equal(frame, undefined);
    assert.equal(board.getTime(), time);
    assert.ok(board.getPinStates().every(pin => pin.mode === 'input'), JSON.stringify(board.getPinStates()));
    // The standalone debugger hands back the still-powered bench. It
    // releases MCU pads and keeps the last image in OLED memory.
    if (part === 'ssd1306') assert.equal(display.fb[1023], 165);

    board.setPower(false);
    board.offChange(observe);
    runner.setSpeed(1);
    await runner.start();
    assert.equal(runner.state().phase, 'running', runner.state().message);
    assert.equal(board.powered, true);
    if (i2cMarker) assert.deepEqual(['A5', 'A4'].map(pin => board.readPin(pin)), [1, 1]);
    trace.length = 0;
    pulses.length = 0;
    if (i2cMarker) trace.push({scl: 1, sda: 1, time: 0});
    if (spi) {
        adc = makeAdcTrace();
        adc.sample(0);
    }
    board.onChange(observe);
    for (let slice = 0; slice < 20 && cycles() === 0; slice++) pump();
    assert.ok(cycles() > 0, 'The same lesson did not complete its operation again after restart');
    console.log(JSON.stringify({id, platform, stoppedAtUs: Number(time) / 1000, released: true, restarted: true}));
} finally {
    board.offChange(observe);
    runner.destroy();
}
