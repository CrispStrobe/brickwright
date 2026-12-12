#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {BoardImpl} from 'bw-board/board.js';
import {registerAllDevices} from 'bw-board/register-all.js';
import {inferNetlist, checkWiring} from 'bw-board/infer-netlist.js';
import {getDevice} from 'bw-board/devices.js';
import {createAvr8jsAdapter} from 'bw-board/avr8js-adapter.js';
import {parseIntelHex} from 'bw-board/intel-hex.js';
import {setEngine} from 'bw-circuit-ui/engine.js';
import {Circuit} from 'bw-circuit-ui/model/circuit.js';

const [profile, path] = process.argv.slice(2);
assert.ok(['uno', 'nano'].includes(profile) && path,
    'Usage: node scripts/verify-crisplib-avr-l293d.mjs uno|nano FIRMWARE.hex');
const program = parseIntelHex(await readFile(path, 'utf8'));
const fixture = JSON.parse(await readFile(new URL(
    `../overlay/scratch-gui/native-examples/crisplib-avr-l293d/${profile}.json`, import.meta.url), 'utf8'));
assert.equal(fixture.parts.find(part => part.id === 'avr').kind, `arduino_${profile}`);
registerAllDevices();
setEngine({BoardImpl, inferNetlist, checkWiring, getDevice});

function replay(stallTimer = false) {
    const model = Circuit.fromJSON(structuredClone(fixture));
    assert.equal(model.netlistError, null);
    const {board} = model;
    const adapter = createAvr8jsAdapter({chip: 'atmega328p', clockHz: 16000000, program});
    const pins = ['d9', 'd4', 'd5'];
    const readLevels = () => pins.reduce((levels, pin) => levels * 2 + board.readPin(pin), 0);
    const edges = [];
    let fault = false, output = '', fastest = 0, slowest = 0;
    for (const address of [0x84, 0x85]) {
        const read = adapter.cpu.readHooks[address];
        adapter.cpu.readHooks[address] = register => fault ? 0 : (read ?
            read(register) : adapter.cpu.data[register]);
    }
    adapter.onSerial(byte => { output += String.fromCharCode(byte); });
    board.setPower(true);
    assert.equal(readLevels(), 0, 'Enable must stay low until firmware configures it');
    adapter.attachBoard({
        advanceTo: time => board.advanceTo(time),
        readPin: pin => board.readPin(pin),
        setPin(name, mode, high) {
            const pin = name.toLowerCase();
            if (!pins.includes(pin)) return;
            const before = readLevels();
            board.setPin(pin, mode, high);
            const state = readLevels();
            if (state === before) return;
            if ((state ^ before) & 3)
                assert.equal(before & 4, 0, 'Directions changed while enable was high');
            edges.push([state, Number(board.getTime()) / 1e6]);
            if (state === 6 && stallTimer) fault = true;
        }
    });
    for (let ms = 0; ms < 1500; ++ms) {
        adapter.advanceNs(1_000_000);
        board.advanceTo(adapter.timeNs());
        const speed = board.getDeviceState('motor').velocity;
        fastest = Math.max(fastest, speed);
        slowest = Math.min(slowest, speed);
        if (/^MOTOR[ -](?:OK|ERROR)\r?\n/m.test(output)) break;
    }
    const enabled = edges.filter(([state]) => state & 4);
    const observed = {output, edges, fastest, slowest};
    const details = JSON.stringify(observed);
    assert.equal(readLevels(), 0, details);
    assert.equal(edges.at(-1)?.[0], 0, details);
    assert.deepEqual(enabled.map(([state]) => state), stallTimer ? [6] : [6, 5, 4], details);
    const driveMs = enabled.map(edge => edges[edges.indexOf(edge) + 1][1] - edge[1]);
    if (stallTimer) {
        assert.match(output, /^MOTOR[ -]ERROR\r?\n/m, details);
        assert.ok(driveMs[0] < 10, details);
        return {...observed, releaseMs: driveMs[0]};
    }
    assert.match(output, /^MOTOR[ -]OK\r?\n/m, details);
    assert.ok(fastest > 1 && slowest < -1, details);
    for (const [index, duration] of [250, 260, 120].entries())
        assert.ok(Math.abs(driveMs[index] - duration) < 2, details);
    return {...observed, driveMs};
}

const coldBoot = replay();
assert.deepEqual(replay(), coldBoot);
console.log(JSON.stringify({profile, coldBoot, timerFault: replay(true)}, null, 2));
