#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {basename} from 'node:path';
import {BoardImpl} from 'bw-board/board.js';
import {registerAllDevices} from 'bw-board/register-all.js';
import {inferNetlist, checkWiring} from 'bw-board/infer-netlist.js';
import {getDevice} from 'bw-board/devices.js';
import {createStm32F0Adapter, createStm32G0Adapter} from 'bw-board/stm32-adapter.js';
import {setEngine} from 'bw-circuit-ui/engine.js';
import {Circuit} from 'bw-circuit-ui/model/circuit.js';
import {clockFrames} from './lib/crisplib-i2c-trace.mjs';
import {expectedOledFrame} from './lib/crisplib-oled-frame.mjs';

const [path, device, model] = process.argv.slice(2);
const g030 = device === 'stm32g030';
const sh1106 = model === '--sh1106';
assert.ok((!model || sh1106) && path && (device === 'stm32f030' || g030),
    'Usage: node scripts/verify-crisplib-stm32-ssd1306.mjs IMAGE.bin stm32f030|stm32g030 [--sh1106]');
const program = await readFile(path);
const stackTop = g030 ? 8192 : 4096;
assert.equal(program.readUInt32LE(0), 0x20000000 + stackTop);
const ack = ['ack-basic.bin', 'pascal.bin'].includes(basename(path));
const stackFloor = ack ? 2176 + 1104 : stackTop - 1024;
const bench = sh1106 ? 'sh1106-text' : 'oled-text';
const platform = g030 ? 'stm32g030' : 'stm32';
const fixture = JSON.parse(await readFile(new URL(
    `../overlay/scratch-gui/native-examples/crisplib-${platform}-${bench}/circuit.json`, import.meta.url), 'utf8'));
const createAdapter = g030 ? createStm32G0Adapter : createStm32F0Adapter;
const pins = ['PA0', 'PA1'];
const expected = expectedOledFrame(sh1106);
const offset = sh1106 ? 2 : 0;
registerAllDevices();
setEngine({BoardImpl, inferNetlist, checkWiring, getDevice});

function replay(injectNack = false) {
    const {board, netlistError} = Circuit.fromJSON(structuredClone(fixture));
    assert.equal(netlistError, null);
    const adapter = createAdapter({program});
    const {sram} = adapter.machine;
    const powerOnRam = sram.slice();
    const trace = [];
    let output = '';
    adapter.onSerial(byte => {output += String.fromCharCode(byte);});
    board.setPower(true);
    const oled = board.getDeviceState('oled');
    let injected = false;
    if (injectNack) {
        const {i2cHandlers} = oled;
        const write = i2cHandlers.onWriteByte;
        i2cHandlers.onWriteByte = value => {
            if (!injected && oled._dataStream) {
                injected = true;
                return false;
            }
            return write(value);
        };
    }
    function sample() {
        const [scl, sda] = pins.map(pin => board.readPin(pin));
        if (trace.at(-1)?.scl !== scl || trace.at(-1)?.sda !== sda)
            trace.push({scl, sda, time: Number(board.getTime()) / 1000});
    }
    sample();
    adapter.attachBoard({
        advanceTo(t) { board.advanceTo(t); },
        dueDeviceDeadline(t) { return board.dueDeviceDeadline(t); },
        readPin(pin) { return pins.includes(pin) ? board.readPin(pin) : 0; },
        setPin(pin, mode, high) {
            if (!pins.includes(pin)) return;
            assert.ok(mode !== 'pushpull' || !high, 'Firmware drove an I²C line high');
            board.setPin(pin, mode, high);
            sample();
        }
    });
    for (let ms = 0; ms < 1600; ms += 5) {
        adapter.advanceNs(5_000_000);
        if (/OLED[ -](OK|ERROR)\r?\n/.test(output)) break;
    }
    assert.ok(pins.every(pin => board.readPin(pin) === 1), JSON.stringify({output, pins: pins.map(pin => board.readPin(pin)), time: Number(board.getTime()), trace: trace.slice(-5)}));
    const frames = clockFrames(trace);
    const data = frames.filter(({values}) => values[1] === 0x40);
    for (const frame of frames) {
        assert.equal(frame.values[0], 0x78);
        assert.ok(frame.stop !== undefined);
    }
    const firstStackWrite = sram.findIndex((value, i) => i >= stackFloor && value !== powerOnRam[i]);
    assert.ok(firstStackWrite >= stackFloor + 128, `Stack margin under 128 bytes at ${firstStackWrite}`);
    const stack = {usedBytes: stackTop - firstStackWrite, marginBytes: firstStackWrite - stackFloor};
    if (injectNack) {
        assert.ok(injected);
        assert.match(output, /OLED[ -]ERROR\r?\n/, output);
        assert.doesNotMatch(output, /OLED[ -]OK/);
        assert.ok(oled.fb.every(pixel => !pixel));
        assert.equal(data.length, 1);
        assert.deepEqual(data[0].values, [0x78, 0x40, expected[0]]);
        assert.deepEqual(data[0].ack, [0, 0, 1]);
        return {releasedAfterNack: true, stack};
    }
    assert.match(output, /OLED[ -]OK\r?\n/, output);
    assert.ok(oled.displayOn && !oled.inverted);
    if (sh1106) {
        assert.ok(oled.chargePump && oled.ram.length === 8 * 132);
        const commands = frames.filter(({values}) => values[1] === 0).map(({values}) => values[2]);
        assert.deepEqual(commands.slice(0, 3), [0xae, 0xad, 0x8b]);
        assert.ok(!commands.slice(0, commands.indexOf(0xaf)).some(command => command === 0x20 || command === 0x8d));
        for (let page = 0; page < 8; page++) {
            const start = page * 132;
            assert.deepEqual(Array.from(oled.ram.slice(start, start + 132)),
                [0, 0, ...expected.slice(page * 128, (page + 1) * 128), 0, 0]);
        }
    }
    assert.deepEqual(Array.from(oled.fb), expected);
    assert.equal(data.length, 8);
    assert.ok(frames.every(frame => frame.ack.every(bit => bit === 0)));
    for (const [page, frame] of data.entries()) {
        const index = frames.indexOf(frame);
        assert.deepEqual(frames.slice(index - 3, index).map(({values}) => values[2]), [0xb0 + page, offset, 0x10]);
        assert.deepEqual(frame.values.slice(2), expected.slice(page * 128, (page + 1) * 128));
    }
    return {pagesWritten: data.length, stack};
}

const first = replay(), second = replay();
assert.deepEqual(first, second);
console.log(JSON.stringify({coldBoots: [first, second], fault: replay(true)}, null, 2));
