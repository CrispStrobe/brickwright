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
assert.ok(path, 'Usage: node scripts/verify-crisplib-sensor-firmware.mjs FIRMWARE.uf2');
const {image, base} = parseUF2(await readFile(path));
assert.equal(base, 0x10000000);
const fixture = JSON.parse(await readFile(new URL(
    '../overlay/scratch-gui/static/code-examples/crisplib-pico-sensor-snapshots-bench.json', import.meta.url), 'utf8'));
registerAllDevices();
setEngine({BoardImpl, inferNetlist, checkWiring, getDevice});

function replay() {
    const circuit = Circuit.fromJSON(structuredClone(fixture));
    assert.equal(circuit.netlistError, null);
    const {board} = circuit;
    const adapter = createRp2040jsAdapter();
    let output = '';
    const edges = [];
    const wired = new Set(['GP4', 'GP5']);
    adapter.onSerial(byte => { output += String.fromCharCode(byte); });
    adapter.bootFromFlash(image);
    board.setPower(true);
    adapter.attachBoard({
        advanceTo(t) { board.advanceTo(t); },
        dueDeviceDeadline(t) { return board.dueDeviceDeadline(t); },
        readPin(pin) { return wired.has(pin) ? board.readPin(pin) : 0; },
        setPin(pin, mode, high) {
            if (!wired.has(pin)) return;
            assert.ok(mode !== 'pushpull' || !high, 'Firmware drove an I²C line high');
            board.setPin(pin, mode, high);
            const scl = board.readPin('GP5'), sda = board.readPin('GP4');
            if (edges.at(-1)?.scl !== scl || edges.at(-1)?.sda !== sda)
                edges.push({scl, sda, time: Number(board.getTime()) / 1000});
        }
    });
    for (let ms = 0; ms < 850; ++ms) {
        adapter.advanceNs(1_000_000);
        if (/(?:SENSOR[ -](?:OK|ERROR)|I2C INIT ERROR).*\n/.test(output)) break;
    }

    const lines = output.trim().split(/\r?\n/).filter(line => line && line !== 'exit 0' && line !== '\x04');
    assert.ok(lines.length === 1 && /^SENSOR[ -]OK$/.test(lines[0]),
        JSON.stringify({output, frames: clockFrames(edges, true)}));
    const frames = clockFrames(edges);
    const transfer = (address, register) => {
        const index = frames.findIndex(frame => frame.values[0] === 2 * address && frame.values[1] === register);
        assert.ok(index >= 0);
        const write = frames[index], read = frames[index + 1];
        assert.equal(read.values[0], 2 * address + 1);
        assert.equal(read.repeated, true);
        assert.deepEqual(read.ack, [...Array(read.values.length - 1).fill(0), 1]);
        return {write, read};
    };

    const color = transfer(0x29, 0xb4);
    assert.deepEqual(color.read.values.slice(1), [80, 195, 0, 1, 11, 118, 255, 255]);
    assert.deepEqual(transfer(0x40, 1).read.values.slice(1), [0xfb, 0x1e]);
    assert.deepEqual(transfer(0x40, 2).read.values.slice(1), [0x25, 0x82]);
    const motion = transfer(0x68, 0x3b);
    assert.deepEqual(motion.read.values.slice(1), [0x10, 0, 0xe0, 0, 0x40, 0, 0x4f, 0xb0, 0xf5, 0xc4, 0x19, 0x96, 0, 0]);
    assert.deepEqual(transfer(0x10, 4).read.values.slice(1), [0x40, 0x9c]);
    assert.deepEqual(transfer(0x10, 5).read.values.slice(1), [0, 0x64]);

    const gasWrite = frames.findIndex(frame => frame.values[0] === 0xb0);
    assert.ok(gasWrite >= 0);
    const command = frames[gasWrite], gasRead = frames[gasWrite + 1];
    assert.deepEqual(command.values, [0xb0, 0x20, 0x50]);
    assert.equal(gasRead.repeated, false);
    assert.ok(gasRead.start - command.stop >= 25000);
    assert.deepEqual(gasRead.values.filter((_, index) => ![3, 6].includes(index)), [0xb1, 0x26, 0, 0x1a, 0]);
    assert.deepEqual(gasRead.ack, [0, 0, 0, 0, 0, 0, 1]);
    assert.deepEqual(frames.filter(frame => frame.ack[0]).map(frame => frame.values[0]), [0xd2]);
    assert.equal(board.readPin('GP4'), 1);
    assert.equal(board.readPin('GP5'), 1);
    return {frames: frames.length, repeatedStarts: frames.filter(frame => frame.repeated).length,
        gasWaitUs: gasRead.start - command.stop};
}

const first = replay(), second = replay();
assert.deepEqual(first, second);
console.log(JSON.stringify({coldBoots: [first, second]}, null, 2));
