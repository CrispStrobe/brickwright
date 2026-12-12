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
import {setEngine} from 'bw-circuit-ui/engine.js';
import {Circuit} from 'bw-circuit-ui/model/circuit.js';

const [profile, path] = process.argv.slice(2);
const preset = {eater: EATER6502, gpascal: GPASCAL}[profile];
assert.ok(preset && path, 'Usage: node scripts/verify-crisplib-via-l293d.mjs eater|gpascal FIRMWARE.rom');
const rom = await readFile(path);
assert.equal(rom.length, 32768);
const fixture = JSON.parse(await readFile(new URL(
    '../overlay/scratch-gui/native-examples/crisplib-via-l293d/circuit.json', import.meta.url), 'utf8'));
registerAllDevices();
setEngine({BoardImpl, inferNetlist, checkWiring, getDevice});
const {ok, reasons, chips, regions} = extract6502Machine(fixture);
assert.ok(ok, reasons.join('; '));
assert.deepEqual(chips.find(chip => chip.kind === 'via'), {kind: 'via', name: 'via1', at: 0x6000, span: 0x2000});
assert.deepEqual(regions, [{kind: 'ram', start: 0, end: 0x3fff}, {kind: 'rom', start: 0x8000, end: 0xffff}]);
const config = {...preset, chips, regions};

function replay(injectTimerFault = false) {
    const circuit = Circuit.fromJSON(structuredClone(fixture));
    assert.equal(circuit.netlistError, null);
    const {board} = circuit;
    const adapter = createM6502Adapter({config, rom});
    const via = adapter.machine.chips.via1;
    const pins = ['via1.pb2', 'via1.pb1', 'via1.pb0'];
    const levels = () => pins.reduce((state, pin) => state * 2 + board.readPin(pin), 0);
    const edges = [], waits = [];
    let fault = false, output = '', fastest = 0, slowest = 0;
    const readRegister = via.read.bind(via);
    via.read = register => {
        const value = readRegister(register);
        return fault && register === 13 ? value & ~0x40 : value;
    };
    const writeRegister = via.write.bind(via);
    via.write = (register, value) => {
        writeRegister(register, value);
        if (register === 5) {
            assert.equal(via.t1l, 998);
            assert.equal(via.acr & 0xc0, 0x40);
            assert.equal(via.ier & 0x40, 0);
            waits.push({started: adapter.machine.cycles, ticks: 0});
        } else if (register === 13 && (value & 0x40)) {
            const wait = waits.at(-1);
            ++wait.ticks;
            const elapsed = adapter.machine.cycles - wait.started;
            assert.ok(elapsed >= wait.ticks * 1000 - 10 && elapsed < (wait.ticks + 1) * 1000,
                `VIA T1 tick ${wait.ticks} at cycle ${elapsed}`);
        }
    };
    adapter.onSerial(byte => { output += String.fromCharCode(byte); });
    board.setPower(true);
    assert.equal(levels(), 0, 'Enable must stay low before the VIA drives it');
    adapter.attachBoard({
        advanceTo: time => board.advanceTo(time),
        readPin: name => board.readPin(name),
        setPin(name, mode, high) {
            const pin = name.toLowerCase();
            if (!pins.includes(pin)) return;
            const before = levels();
            board.setPin(name, mode, high);
            const state = levels();
            if (state === before) return;
            if ((state ^ before) & 3)
                assert.equal(before & 4, 0, 'Direction changed while enable was high');
            edges.push([state, Number(board.getTime()) / 1e6]);
            if (state === 6 && injectTimerFault) fault = true;
        }
    });
    for (let ms = 0; ms < 3000; ++ms) {
        adapter.advanceNs(1_000_000);
        const speed = board.getDeviceState('motor').velocity;
        fastest = Math.max(fastest, speed);
        slowest = Math.min(slowest, speed);
        if (/^MOTOR[ -](?:OK|ERROR)\r?\n/m.test(output)) break;
    }

    const enabled = edges.filter(([state]) => state & 4);
    const observed = {output, edges, ticks: waits.map(wait => wait.ticks), fastest, slowest};
    const details = JSON.stringify(observed);
    assert.equal(levels(), 0, details);
    assert.equal(edges.at(-1)?.[0], 0, details);
    if (injectTimerFault) {
        assert.match(output, /^MOTOR[ -]ERROR\r?\n/m, details);
        assert.deepEqual(enabled.map(([state]) => state), [6], details);
        assert.deepEqual(observed.ticks, [40, 0], details);
        const releasedAt = edges[edges.indexOf(enabled[0]) + 1][1];
        assert.ok(releasedAt - enabled[0][1] < 50, details);
        return {...observed, releaseMs: releasedAt - enabled[0][1]};
    }
    assert.match(output, /^MOTOR[ -]OK\r?\n/m, details);
    assert.ok(fastest > 1 && slowest < -1, details);
    assert.deepEqual(enabled.map(([state]) => state), [6, 5, 4], details);
    assert.deepEqual(observed.ticks, [40, 250, 160, 260, 120], details);
    const driveMs = enabled.map(edge => edges[edges.indexOf(edge) + 1][1] - edge[1]);
    for (const [index, duration] of [250, 260, 120].entries())
        assert.ok(Math.abs(driveMs[index] - duration) < 35, details);
    return {...observed, driveMs};
}

const coldBoot = replay();
assert.deepEqual(replay(), coldBoot);
console.log(JSON.stringify({profile, coldBoot, timerFault: replay(true)}, null, 2));
