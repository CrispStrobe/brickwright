#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {BoardImpl} from 'bw-board/board.js';
import {registerAllDevices} from 'bw-board/register-all.js';
import {inferNetlist, checkWiring} from 'bw-board/infer-netlist.js';
import {getDevice} from 'bw-board/devices.js';
import {createStm32F0Adapter, createStm32G0Adapter} from 'bw-board/stm32-adapter.js';
import {createRp2040jsAdapter} from 'bw-board/rp2040js-adapter.js';
import {parseUF2, FLASH_BASE} from 'bw-board/uf2.js';
import {setEngine} from 'bw-circuit-ui/engine.js';
import {Circuit} from 'bw-circuit-ui/model/circuit.js';
import {clockFrames} from './lib/crisplib-i2c-trace.mjs';
import {boardAtClockOrigin} from '../overlay/scratch-gui/src/lib/bw-debug/board-clock-origin.js';

const [path, device, firstRow = 'CRISPLIB'] = process.argv.slice(2);
const g030 = device === 'stm32g030';
const pico = device === 'pico';
assert.ok(path && (device === 'stm32f030' || g030 || pico),
    'Usage: node scripts/verify-crisplib-lcd20-firmware.mjs IMAGE.bin stm32f030|stm32g030 | IMAGE.uf2 pico [FIRST_ROW]');
assert.match(firstRow, /^[\x21-\x7e][\x20-\x7e]{0,19}$/);
const program = await readFile(path);
let flash;
if (pico) {
    const {image, base} = parseUF2(program);
    assert.equal(base, FLASH_BASE);
    flash = image;
} else {
    assert.ok(program.length > 8 && program.length <= (g030 ? 32 : 16) * 1024);
}
const platform = pico ? 'pico' : g030 ? 'stm32g030' : 'stm32';
const fixture = JSON.parse(await readFile(new URL(
    `../overlay/scratch-gui/native-examples/crisplib-${platform}-lcd20/circuit.json`, import.meta.url), 'utf8'));
const createAdapter = g030 ? createStm32G0Adapter : createStm32F0Adapter;
const pins = pico ? ['GP5', 'GP4'] : ['PA0', 'PA1'];
const lines = [[0x80, firstRow], [0xc2, 'READY'], [0x94, 'ROW-THREE'], [0xe3, 'EDGE!']];
const expected = [firstRow.trimEnd(), '  READY', 'ROW-THREE', '               EDGE!'];
registerAllDevices();
setEngine({BoardImpl, inferNetlist, checkWiring, getDevice});

function replay({failFirstCharacter = false, clockOrigin = 0n} = {}) {
    const {board, netlistError} = Circuit.fromJSON(structuredClone(fixture));
    assert.equal(netlistError, null);
    const adapter = pico ? createRp2040jsAdapter() : createAdapter({program});
    if (pico) adapter.bootFromFlash(flash);
    const trace = [];
    let output = '';
    adapter.onSerial(byte => {output += String.fromCharCode(byte);});
    board.setPower(true);
    if (clockOrigin) board.advanceTo(clockOrigin);
    let injected = false;
    if (failFirstCharacter) {
        const {handlers} = board.getDeviceState('backpack')._i2c;
        const write = handlers.onWriteByte;
        handlers.onWriteByte = value => {
            if (!injected && (value & 7) === 1) {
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
    adapter.attachBoard(boardAtClockOrigin({
        timeNs: board.timeNs,
        advanceTo(t) { board.advanceTo(t); },
        dueDeviceDeadline(t) { return board.dueDeviceDeadline(t); },
        readPin(pin) { return pins.includes(pin) ? board.readPin(pin) : 0; },
        setPin(pin, mode, high) {
            if (!pins.includes(pin)) return;
            assert.ok(mode !== 'pushpull' || !high, 'LCD firmware drove an I²C line high');
            board.setPin(pin, mode, high);
            sample();
        }
    }));
    for (let ms = 0; ms < (pico ? 1400 : 800); ms += 5) {
        adapter.advanceNs(5_000_000);
        if (/LCD[ -](OK|ERROR)\r?\n/.test(output)) break;
    }
    const lcd = board.getDeviceState('lcd');
    const frames = clockFrames(trace);
    const pinStates = board.getPinStates().filter(({pin}) => pins.includes(pin));
    assert.equal(pinStates.length, 2);
    assert.ok(pinStates.every(({mode}) => mode === 'input'));
    assert.ok(pins.every(pin => board.readPin(pin) === 1));
    if (failFirstCharacter) {
        assert.ok(injected);
        assert.match(output, /LCD[ -]ERROR\r?\n/, JSON.stringify({output, rows: lcd.text}));
        assert.doesNotMatch(output, /LCD[ -]OK/);
        assert.ok(lcd.text.every(row => row.trim() === ''));
        const rejected = frames.filter(frame => frame.ack.some(Boolean));
        assert.equal(rejected.length, 1);
        assert.deepEqual(rejected[0].values, [0x4e, (firstRow.charCodeAt(0) & 0xf0) | 9]);
        assert.deepEqual(rejected[0].ack, [0, 1]);
        assert.ok(rejected[0].stop !== undefined);
        return {decoded: 'first character write NACK', errorReported: true};
    }
    assert.match(output, /LCD[ -]OK\r?\n/, JSON.stringify({output, rows: lcd.text}));
    assert.equal(lcd.displayOn, true);
    assert.ok(lcd.contrast > 0);
    assert.deepEqual(lcd.text.map(row => row.trimEnd()), expected);

    for (const frame of frames) {
        assert.equal(frame.values[0], 0x4e);
        assert.equal(frame.values.length, 2);
        assert.deepEqual(frame.ack, [0, 0]);
        assert.ok(frame.stop !== undefined);
    }
    const enables = frames.map(({values}) => values[1]).filter(value => value & 4);
    assert.deepEqual(enables.splice(0, 4), [0x3c, 0x3c, 0x3c, 0x2c]);
    const written = [];
    for (let index = 0; index < enables.length; index += 2) {
        const [high, low] = enables.slice(index, index + 2);
        assert.equal(high & 15, low & 15);
        written.push([high & 1, (high & 0xf0) | (low >> 4)]);
    }
    const startup = [0x28, 8, 1, 6, 12, 1].map(command => [0, command]);
    const text = lines.flatMap(([seek, row]) => [[0, seek], ...Array.from(row, char => [1, char.charCodeAt(0)])]);
    assert.deepEqual(written, [...startup, ...text]);
    return {rows: lcd.text, frames: frames.length};
}

const first = replay(), second = replay();
assert.deepEqual(first, second);
const warmBench = pico ? replay({clockOrigin: 280_000_000n}) : null;
if (warmBench) assert.deepEqual(warmBench, first);
const fault = replay({failFirstCharacter: true});
console.log(JSON.stringify({coldBoots: [first, second], ...(warmBench && {warmBench}), fault}, null, 2));
