#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {BoardImpl} from 'bw-board/board.js';
import {registerAllDevices} from 'bw-board/register-all.js';
import {inferNetlist, checkWiring} from 'bw-board/infer-netlist.js';
import {getDevice} from 'bw-board/devices.js';
import {createRp2040jsAdapter} from 'bw-board/rp2040js-adapter.js';
import {parseUF2} from 'bw-board/uf2.js';
import {setEngine} from 'bw-circuit-ui/engine.js';
import {Circuit} from 'bw-circuit-ui/model/circuit.js';
import {clockFrames} from './lib/crisplib-i2c-trace.mjs';

const [path] = process.argv.slice(2);
assert.ok(path, 'Usage: node scripts/verify-crisplib-spi-sensors-firmware.mjs FIRMWARE.uf2');
const {image, base} = parseUF2(await readFile(path));
assert.equal(base, 0x10000000);
const fixture = JSON.parse(await readFile(new URL(
    '../overlay/scratch-gui/static/code-examples/crisplib-pico-spi-sensors-bench.json', import.meta.url), 'utf8'));
registerAllDevices();
setEngine({BoardImpl, inferNetlist, checkWiring, getDevice});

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

function replay(disconnectMiso = false) {
    const data = structuredClone(fixture);
    if (disconnectMiso) {
        const misoWire = data.wires.find(w => w.from.part === 'pico' && w.from.terminal === 'gp16');
        assert.ok(misoWire);
        // Keep DOUT on a measurable net after disconnecting GP16.
        data.parts.push({id: 'doutProbe', kind: 'resistor', x: 0, y: 0,
            terminals: ['a', 'b'], params: {ohms: 100000}});
        misoWire.from = {part: 'doutProbe', terminal: 'a'};
        data.wires.push({id: 'dout-probe-ground', from: {part: 'doutProbe', terminal: 'b'},
            to: {part: 'GND', terminal: 'gnd'}});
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
    const matrixSignals = Object.fromEntries(['cs', 'clk', 'din'].map(p => [p, voltage('matrix', p)]));
    const adcSignals = Object.fromEntries(['csb', 'clk', 'din', 'dout'].map(p => [p, voltage('adc', p)]));
    const matrix = recordSpi(pin => Number(matrixSignals[pin]() > 3.5), 'cs');
    const adc = recordSpi(pin => Number(adcSignals[pin]() > 1.65), 'csb');
    const i2c = [];
    const wired = new Set(['GP4', 'GP5', 'GP16', 'GP17', 'GP18', 'GP19', 'GP20']);
    const adapter = createRp2040jsAdapter();
    let output = '';
    adapter.onSerial(byte => {output += String.fromCharCode(byte);});
    adapter.bootFromFlash(image);
    board.setPower(true);
    adapter.attachBoard({
        advanceTo(t) { board.advanceTo(t); },
        dueDeviceDeadline(t) { return board.dueDeviceDeadline(t); },
        readPin(pin) { return wired.has(pin) ? board.readPin(pin) : 0; },
        setPin(pin, mode, high) {
            if (!wired.has(pin)) return;
            if (pin === 'GP4' || pin === 'GP5')
                assert.ok(mode !== 'pushpull' || !high, 'Firmware drove an I²C line high');
            board.setPin(pin, mode, high);
            const time = Number(board.getTime()) / 1000;
            if (pin === 'GP4' || pin === 'GP5') {
                const scl = board.readPin('GP5'), sda = board.readPin('GP4');
                if (i2c.at(-1)?.scl !== scl || i2c.at(-1)?.sda !== sda)
                    i2c.push({scl, sda, time});
            } else {
                matrix.sample(time);
                adc.sample(time);
            }
        }
    });
    for (let ms = 0; ms < 300; ++ms) {
        adapter.advanceNs(1_000_000);
        if (/(?:BUS[ -](?:OK|ERROR)|I2C INIT ERROR).*\n/.test(output)) break;
    }
    const lines = output.trim().split(/\r?\n/).filter(line => line && line !== 'exit 0' && line !== '\x04');
    if (disconnectMiso) {
        assert.match(output, /^BUS[ -]ERROR/);
        assert.equal(adc.frames.length, 1, 'Expected failure on the first ADC measurement');
        assert.deepEqual(octets(adc.frames[0].bits), [1, 128, 0]);
        assert.deepEqual(octets(adc.frames[0].read).slice(1), [2, 0]);
        return {deviceCode: 512, programRejectedSample: true};
    }
    if (lines.length !== 1 || !/^BUS[ -]OK$/.test(lines[0]))
        assert.fail(JSON.stringify({output, matrixFrames: matrix.frames.length, adcFrames: adc.frames.length,
            i2c: clockFrames(i2c, true).slice(-10)}));

    assert.ok(Math.abs(matrixVcc() - 5) < 0.02);
    assert.ok(Math.abs(adcVcc() - 3.3) < 0.02);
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
            assert.ok(elapsed >= 1 && elapsed < 40, `Invalid SPI edge interval: ${elapsed} µs`);
            halfPeriods.push(elapsed);
        }
    }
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
    return {
        matrixFrames: matrix.frames.length, adcFrames: adc.frames.length, i2cFrames: frames.length,
        shortestSpiIntervalUs: Math.min(...halfPeriods), longestSpiIntervalUs: Math.max(...halfPeriods)
    };
}

const first = replay(), second = replay();
assert.deepEqual(first, second);
console.log(JSON.stringify({coldBoots: [first, second], disconnectedMiso: replay(true)}, null, 2));
