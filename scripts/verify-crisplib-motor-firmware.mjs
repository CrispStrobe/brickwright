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
import {extractMachine} from 'bw-circuit-ui/model/machine-extract.js';

const [platform, firmwarePath, z80Consumer] = process.argv.slice(2);
assert.ok(['pico', 'pico-sram', 'arduino-uno', 'z80-latch', 'z80-gallery', 'eater6502'].includes(platform) && firmwarePath,
    'Usage: node scripts/verify-crisplib-motor-firmware.mjs pico|pico-sram|arduino-uno|z80-latch|z80-gallery|eater6502 FIRMWARE [Z80_CONSUMER]');
const picoSram = platform === 'pico-sram';
const pico = platform === 'pico' || picoSram;
const z80Gallery = platform === 'z80-gallery';
const z80 = platform === 'z80-latch' || z80Gallery;
const eater = platform === 'eater6502';
const serialCompletion = z80 || eater || picoSram;
// The language wrappers and checked expressions add time around the board's wait.
const z80TolerancesMs = new Map([
    ['pascal', 1], ['ack-basic', 2], ['crispbasic', 3], ['logo', z80Gallery ? 20 : 16], ['cowgol', 1]
]);
assert.ok(z80Consumer === undefined || (z80 && z80TolerancesMs.has(z80Consumer)),
    'Z80_CONSUMER must be pascal, ack-basic, crispbasic, logo, or cowgol and requires a Z80 profile');
const timingToleranceMs = z80 ? z80TolerancesMs.get(z80Consumer ?? 'pascal') :
    ({'arduino-uno': 6, eater6502: 2}[platform] ?? 1);
const firmware = await readFile(firmwarePath);
const fixturePath = z80Gallery ? 'native-examples/crisplib-z80-l293d/circuit.json' :
    'static/code-examples/crisplib-motor-bench.json';
const fixture = await readFile(new URL(`../overlay/scratch-gui/${fixturePath}`,
    import.meta.url), 'utf8');
registerAllDevices();
setEngine({BoardImpl, inferNetlist, checkWiring, getDevice});

async function firmwareAdapter() {
    if (z80) {
        const {createZ80Adapter} = await import('bw-board/z80-adapter.js');
        const {CPM64K} = await import('bw-board/z80-machine.js');
        let config = {...CPM64K, ports: [...CPM64K.ports, {kind: 'latch', name: 'uno', at: 0x40}]};
        if (z80Gallery) {
            const {extractZ80Machine} = await import('bw-board/z80-extract.js');
            const extracted = extractMachine(JSON.parse(fixture), {extractZ80Machine});
            assert.ok(extracted.ok, extracted.reasons.join('; '));
            assert.deepEqual(extracted.ports, [{kind: 'latch', name: 'latch', at: 0x40}]);
            assert.deepEqual(extracted.regions,
                [{kind: 'ram', start: 0, end: 0x7fff}, {kind: 'ram', start: 0x8000, end: 0xffff}]);
            config = {...CPM64K, ports: extracted.ports, regions: extracted.regions};
        }
        return () => createZ80Adapter({config,
            cpm: {com: new Uint8Array(firmware)}});
    }
    if (eater) {
        const {createM6502Adapter} = await import('bw-board/m6502-adapter.js');
        assert.equal(firmware.length, 32768, 'Eater ROM must occupy $8000–$FFFF');
        return () => createM6502Adapter({rom: new Uint8Array(firmware)});
    }
    if (pico) {
        const {createRp2040jsAdapter} = await import('bw-board/rp2040js-adapter.js');
        if (picoSram) {
            assert.ok(firmware.length >= 192 && firmware.length <= 0x3dff0, 'Invalid SRAM image size');
            assert.equal(firmware.readUInt32LE(0), 0x20042000, 'Invalid SRAM stack pointer');
            assert.equal(firmware.readUInt32LE(4), 0x200000c1, 'Invalid SRAM Thumb entry');
            return () => {
                const adapter = createRp2040jsAdapter({clockHz: 12000000});
                adapter.rp2040.sram.fill(0xa5);
                adapter.rp2040.sram.set(firmware);
                adapter.core.SP = firmware.readUInt32LE(0);
                adapter.core.PC = firmware.readUInt32LE(4) & ~1;
                return adapter;
            };
        }
        const {parseUF2} = await import('bw-board/uf2.js');
        const {image, base} = parseUF2(firmware);
        assert.equal(base, 0x10000000);
        return () => {
            const adapter = createRp2040jsAdapter({clockHz: 125000000});
            adapter.bootFromFlash(image);
            return adapter;
        };
    }
    const {createAvr8jsAdapter} = await import('bw-board/avr8js-adapter.js');
    const {parseIntelHex} = await import('bw-board/intel-hex.js');
    const program = parseIntelHex(firmware.toString('utf8'));
    return () => createAvr8jsAdapter({chip: 'atmega328p', clockHz: 16000000, program});
}

const makeAdapter = await firmwareAdapter();

function coldBoot({stallViaTimer = false} = {}) {
    const data = JSON.parse(fixture);
    const controller = data.parts.find(part => part.id === 'uno');
    const remap = pico ? {d9: 'gp9', d4: 'gp4', d5: 'gp5', '5v': 'vbus', gnd2: 'gnd_1'} :
        z80 ? {d9: 'q2', d4: 'q1', d5: 'q0', '5v': 'vcc', gnd2: 'gnd'} :
        eater ? {d9: 'pb2', d4: 'pb1', d5: 'pb0', '5v': 'vdd', gnd2: 'vss'} : null;
    if (pico) {
        data.vcc = 3.3;
        data.parts.find(part => part.id === 'VCC').params.volts = 5;
    }
    if (remap && !z80Gallery) {
        controller.kind = pico ? 'pi_pico' : z80 ? '74hc374' : 'w65c22';
        if (eater) controller.id = 'via1';
        controller.terminals = Object.values(remap);
        for (const wire of data.wires) {
            for (const pin of [wire.from, wire.to]) {
                if (pin.part !== 'uno') continue;
                pin.part = controller.id;
                pin.terminal = remap[pin.terminal];
            }
        }
    }
    const model = Circuit.fromJSON(data);
    assert.equal(model.netlistError, null);
    const {board} = model;
    const adapter = makeAdapter();
    if (stallViaTimer) {
        const via = adapter.machine.chips.via1;
        const read = via.read.bind(via);
        // Keep T1's interrupt flag low so firmware must take its timeout path.
        via.read = register => register === 0x0d ? read(register) & ~0x40 : read(register);
    }
    const successOutput = z80Consumer === 'logo' ? 'MOTOR-OK' : 'MOTOR OK';
    const expectedOutput = stallViaTimer ? 'MOTOR ERROR' : successOutput;
    let output = '';
    let completed = false;
    let fastest = 0, slowest = 0;
    const bank = pico ? 'gp' : 'd';
    const [enable, a, b] = z80Gallery ? ['latch.q2', 'latch.q1', 'latch.q0'] : z80 || eater ?
        [remap.d9, remap.d4, remap.d5].map(pin => controller.id + '.' + pin) :
        [9, 4, 5].map(pin => bank + pin);
    const pins = new Map();
    const states = [];
    const enableNet = board.nets.find(net => net.terminals.some(pin =>
        pin.part === 'bridge' && pin.terminal === 'en1')).id;
    let highVoltage;
    let clock = 0n;
    board.setPower(true);
    adapter.onSerial(byte => { output += String.fromCharCode(byte); });
    adapter.attachBoard({
        advanceTo(t) { clock = t; },
        readPin: name => board.readPin(name),
        setPin(name, mode, high) {
            const pin = name.toLowerCase();
            if (!serialCompletion && pin === bank + '13' && mode === 'pushpull' && high) completed = true;
            if (![enable, a, b].includes(pin)) return;
            const active = mode === 'pushpull' && Boolean(high);
            const prior = pins.get(pin);
            if (prior === active) return;
            if (pin !== enable && prior !== undefined) assert.ok(!pins.get(enable), 'Input changes with EN high');
            pins.set(pin, active);
            board.advanceTo(clock);
            board.setPin(pin, mode, Boolean(high));
            if (pin === enable && active) highVoltage ??= board.nodeVoltage(enableNet);
            if (pins.size === 3) {
                const state = Number(!!pins.get(enable)) * 4 + Number(!!pins.get(a)) * 2 + Number(!!pins.get(b));
                if (states.at(-1)?.[0] !== state) states.push([state, Number(clock) / 1e6]);
            }
        }
    });
    for (let ms = 0; ms < 1500; ms++) {
        adapter.advanceNs(1000000);
        board.advanceTo(clock);
        const speed = board.getDeviceState('motor').velocity;
        fastest = Math.max(fastest, speed);
        slowest = Math.min(slowest, speed);
        if ((serialCompletion ? output.includes(expectedOutput) : completed) && ms >= 550 &&
            (!picoSram || adapter.core.waiting)) break;
    }
    if (serialCompletion) assert.equal(output.trim(), expectedOutput, JSON.stringify({output, states}));
    else assert.ok(completed, JSON.stringify({output, states}));
    if (picoSram) {
        assert.ok(adapter.core.waiting, 'Cowgol firmware did not halt');
        assert.equal(adapter.rp2040.readUint32(0x2003dff0), 0x4357474c, 'Completion mailbox missing');
        assert.equal(adapter.rp2040.readUint32(0x2003dff4), 0, 'Nonzero completion status');
        assert.equal(adapter.rp2040.readUint32(0x2003dff8), 0xffffffff, 'Invalid status complement');
    }
    const drivenStates = states.filter(([state]) => state >= 4);
    assert.deepEqual(drivenStates.map(([state]) => state), stallViaTimer ? [6] : [6, 5, 4]);
    assert.equal(states.at(-1)[0], 0);
    assert.ok(Math.abs(highVoltage - (pico ? 3.3 : 5)) < 0.05, `Unexpected enable voltage ${highVoltage}`);
    if (stallViaTimer) {
        const releaseMs = states.at(-1)[1] - drivenStates[0][1];
        assert.ok(releaseMs < 50, `Motor remained enabled for ${releaseMs} ms after timer failure`);
        return {releaseMs, output: output.trim(), states};
    }
    assert.ok(fastest > 1 && slowest < -1, JSON.stringify({fastest, slowest, states}));
    const durations = z80Gallery ? [250, 260, 120] : [200, 220, 80];
    for (const [index, command] of [6, 5, 4].entries()) {
        const start = states.findIndex(([state]) => state === command);
        assert.ok(Math.abs(states[start + 1][1] - states[start][1] - durations[index]) <= timingToleranceMs,
            `Incorrect timing for command ${command}: ${JSON.stringify(states)}`);
    }
    return {fastest, slowest, states, highVoltage};
}

const result = {platform, ...(z80 && {consumer: z80Consumer ?? 'pascal'}), coldBoots: [coldBoot(), coldBoot()]};
if (eater) result.timerFault = coldBoot({stallViaTimer: true});
console.log(JSON.stringify(result, null, 2));
