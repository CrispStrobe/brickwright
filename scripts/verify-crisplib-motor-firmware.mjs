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

const [platform, firmwarePath] = process.argv.slice(2);
assert.ok(['pico', 'z80-latch'].includes(platform) && firmwarePath,
    'Usage: node scripts/verify-crisplib-motor-firmware.mjs pico|z80-latch FIRMWARE');
const pico = platform === 'pico';
const z80 = platform === 'z80-latch';
const firmware = await readFile(firmwarePath);
const fixture = await readFile(new URL('../overlay/scratch-gui/static/code-examples/crisplib-motor-bench.json',
    import.meta.url), 'utf8');
registerAllDevices();
setEngine({BoardImpl, inferNetlist, checkWiring, getDevice});

const makeAdapter = z80 ? await (async () => {
    const {createZ80Adapter} = await import('bw-board/z80-adapter.js');
    const {CPM64K} = await import('bw-board/z80-machine.js');
    return () => createZ80Adapter({config: {...CPM64K,
        ports: [...CPM64K.ports, {kind: 'latch', name: 'uno', at: 0x40}]},
        cpm: {com: new Uint8Array(firmware)}});
})() : await (async () => {
    const {createRp2040jsAdapter} = await import('bw-board/rp2040js-adapter.js');
    const {parseUF2} = await import('bw-board/uf2.js');
    const {image, base} = parseUF2(firmware);
    assert.equal(base, 0x10000000);
    return () => {
        const adapter = createRp2040jsAdapter({clockHz: 125000000});
        adapter.bootFromFlash(image);
        return adapter;
    };
})();

function coldBoot() {
    const data = JSON.parse(fixture);
    if (pico) {
        const controller = data.parts.find(part => part.id === 'uno');
        const remap = {d9: 'gp9', d4: 'gp4', d5: 'gp5', '5v': 'vbus', gnd2: 'gnd_1'};
        controller.kind = 'pi_pico';
        controller.terminals = Object.values(remap);
        for (const wire of data.wires) {
            for (const pin of [wire.from, wire.to]) {
                if (pin.part === controller.id) pin.terminal = remap[pin.terminal];
            }
        }
    }
    if (z80) {
        const latch = data.parts.find(part => part.id === 'uno');
        const remap = {d9: 'q2', d4: 'q1', d5: 'q0', '5v': 'vcc', gnd2: 'gnd'};
        latch.kind = '74hc374';
        latch.terminals = Object.values(remap);
        for (const wire of data.wires) {
            for (const pin of [wire.from, wire.to]) {
                if (pin.part === latch.id) pin.terminal = remap[pin.terminal];
            }
        }
    }
    const model = Circuit.fromJSON(data);
    assert.equal(model.netlistError, null);
    const {board} = model;
    const adapter = makeAdapter();
    let output = '';
    let completed = false;
    let fastest = 0, slowest = 0;
    const enable = z80 ? 'uno.q2' : 'gp9';
    const a = z80 ? 'uno.q1' : 'gp4';
    const b = z80 ? 'uno.q0' : 'gp5';
    const pins = new Map();
    const states = [];
    let clock = 0n;
    board.setPower(true);
    adapter.onSerial(byte => { output += String.fromCharCode(byte); });
    adapter.attachBoard({
        advanceTo(t) { clock = t; },
        readPin: name => board.readPin(name),
        setPin(name, mode, high) {
            const pin = name.toLowerCase();
            if (!z80 && pin === 'gp13' && mode === 'pushpull' && high) completed = true;
            if (![enable, a, b].includes(pin)) return;
            const active = mode === 'pushpull' && Boolean(high);
            const prior = pins.get(pin);
            if (prior === active) return;
            if (pin !== enable && prior !== undefined) assert.ok(!pins.get(enable), 'Input changes with EN high');
            pins.set(pin, active);
            board.advanceTo(clock);
            board.setPin(pin, mode, Boolean(high));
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
        if ((z80 ? output.includes('MOTOR OK') : completed) && ms >= 550) break;
    }
    if (z80) assert.equal(output.trim(), 'MOTOR OK', JSON.stringify({output, states}));
    else assert.ok(completed, JSON.stringify({output, states}));
    assert.ok(fastest > 1 && slowest < -1, JSON.stringify({fastest, slowest, states}));
    assert.deepEqual(states.filter(([state]) => state >= 4).map(([state]) => state), [6, 5, 4]);
    assert.equal(states.at(-1)[0], 0);
    for (const [command, duration] of [[6, 200], [5, 220], [4, 80]]) {
        const start = states.findIndex(([state]) => state === command);
        assert.ok(Math.abs(states[start + 1][1] - states[start][1] - duration) <= 1,
            `Incorrect timing for command ${command}: ${JSON.stringify(states)}`);
    }
    return {fastest, slowest, states};
}

console.log(JSON.stringify({platform, coldBoots: [coldBoot(), coldBoot()]}, null, 2));
