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
assert.ok(path, 'Usage: node scripts/verify-crisplib-bmp-servo-firmware.mjs FIRMWARE.uf2');
const {image, base} = parseUF2(await readFile(path));
assert.equal(base, 0x10000000);
const fixture = JSON.parse(await readFile(new URL(
    '../overlay/scratch-gui/static/code-examples/crisplib-pico-bmp-servo-bench.json', import.meta.url), 'utf8'));
registerAllDevices();
setEngine({BoardImpl, inferNetlist, checkWiring, getDevice});

function replay() {
    const circuit = Circuit.fromJSON(structuredClone(fixture));
    assert.equal(circuit.netlistError, null);
    const {board} = circuit;
    const adapter = createRp2040jsAdapter();
    let output = '';
    let rise;
    let lowestAngle = 90, peakAngle = 90;
    const pulses = [], i2c = [];
    const wired = new Set(['GP4', 'GP5', 'GP9']);
    adapter.onSerial(byte => { output += String.fromCharCode(byte); });
    adapter.bootFromFlash(image);
    board.setPower(true);
    adapter.attachBoard({
        advanceTo(t) { board.advanceTo(t); },
        dueDeviceDeadline(t) { return board.dueDeviceDeadline(t); },
        readPin(pin) { return wired.has(pin) ? board.readPin(pin) : 0; },
        setPin(pin, mode, high) {
            if (!wired.has(pin)) return;
            if (pin !== 'GP9')
                assert.ok(mode !== 'pushpull' || !high, 'Firmware drove an I²C line high');
            board.setPin(pin, mode, high);
            const time = Number(board.getTime()) / 1000;
            if (pin === 'GP9') {
                const level = board.readPin(pin);
                if (level && rise === undefined) rise = time;
                if (!level && rise !== undefined) {
                    pulses.push({start: rise, width: time - rise});
                    rise = undefined;
                }
            } else {
                const scl = board.readPin('GP5'), sda = board.readPin('GP4');
                if (i2c.at(-1)?.scl !== scl || i2c.at(-1)?.sda !== sda)
                    i2c.push({scl, sda, time});
            }
        }
    });
    for (let ms = 0; ms < 500; ++ms) {
        adapter.advanceNs(1_000_000);
        const {actualAngle} = board.getDeviceState('servo');
        lowestAngle = Math.min(lowestAngle, actualAngle);
        peakAngle = Math.max(peakAngle, actualAngle);
        if (/(?:BUS[ -](?:OK|ERROR)|I2C INIT ERROR).*\n/.test(output)) break;
    }
    const lines = output.trim().split(/\r?\n/).filter(line => line && line !== 'exit 0' && line !== '\x04');
    if (lines.length !== 1 || !/^BUS[ -]OK$/.test(lines[0]))
        assert.fail(JSON.stringify({output, pulses, i2c: clockFrames(i2c, true)}));

    const bus = clockFrames(i2c);
    assert.deepEqual(bus.filter(frame => frame.ack[0]).map(frame => frame.values[0]), [236, 236]);
    assert.deepEqual(bus.filter(f => f.values[0] === 238).map(f => f.values.slice(1)),
        [[208], [244, 39], [136], [144], [152], [247]]);
    const reads = bus.filter(f => f.repeated);
    assert.deepEqual(reads.map(f => f.values.length - 1), [1, 8, 8, 8, 6]);
    assert.equal(reads[0].values[1], 0x58);
    const control = bus.find(f => f.values[0] === 238 && f.values[1] === 244);
    const trim = bus.find(f => f.values[0] === 238 && f.values[1] === 136);
    assert.ok(trim.start - control.stop >= 10000, 'Read began before BMP280 measurement wait');
    for (const f of reads)
        assert.deepEqual(f.ack, [...Array(f.values.length - 1).fill(0), 1]);

    assert.equal(pulses.length, 18);
    assert.equal(rise, undefined);
    assert.equal(board.readPin('GP9'), 0);
    for (const [i, pulse] of pulses.entries()) {
        assert.ok(Math.abs(pulse.width - (i < 6 ? 1000 : 2000)) < 8, JSON.stringify(pulse));
        if (i !== 0 && i !== 6)
            assert.ok(Math.abs(pulse.start - pulses[i - 1].start - 20000) < 8, JSON.stringify(pulse));
    }
    assert.ok(lowestAngle < 60 && peakAngle > 110, JSON.stringify({lowestAngle, peakAngle}));
    const {targetAngle} = board.getDeviceState('servo');
    assert.ok(targetAngle > 179);
    return {i2cFrames: bus.length, pulses: pulses.length, lowestAngle, peakAngle};
}

const first = replay(), second = replay();
assert.deepEqual(first, second);
console.log(JSON.stringify({coldBoots: [first, second]}, null, 2));
