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

import {pico2ReplayFactory} from './lib/crisplib-pico2-replay.mjs';

const [path, device] = process.argv.slice(2);
const g030 = device === 'stm32g030';
const pico = device === 'pico';
const pico2 = device === 'pico2';
const raspberry = pico || pico2;
assert.ok(path && (device === 'stm32f030' || g030 || raspberry),
    'Usage: node scripts/verify-crisplib-l293d-firmware.mjs IMAGE.bin stm32f030|stm32g030 | IMAGE.uf2 pico | IMAGE.elf pico2');
const program = await readFile(path);
let flash;
if (pico) {
    const {image, base} = parseUF2(program);
    assert.equal(base, FLASH_BASE);
    flash = image;
} else if (!pico2) {
    assert.ok(program.length > 8 && program.length <= (g030 ? 32 : 16) * 1024);
    assert.equal(program.readUInt32LE(0), g030 ? 0x20002000 : 0x20001000);
}
const platform = raspberry ? device : g030 ? 'stm32g030' : 'stm32';
const fixture = JSON.parse(await readFile(new URL(
    `../overlay/scratch-gui/native-examples/crisplib-${platform}-l293d/circuit.json`, import.meta.url), 'utf8'));
const createAdapter = g030 ? createStm32G0Adapter : createStm32F0Adapter;
const [enable, first, second] = raspberry ? ['GP9', 'GP4', 'GP5'] : ['PA6', 'PA4', 'PA5'];
const newPico2 = pico2 ? await pico2ReplayFactory(program) : null;
const newAdapter = () => {
    if (!pico) return createAdapter({program});
    const adapter = createRp2040jsAdapter();
    adapter.bootFromFlash(flash);
    return adapter;
};
const watchedPins = [enable, first, second];
registerAllDevices();
setEngine({BoardImpl, inferNetlist, checkWiring, getDevice});

async function replay(resetDuringForward = false) {
    const {board, netlistError} = Circuit.fromJSON(structuredClone(fixture));
    assert.equal(netlistError, null);
    const enableNet = board.nets.find(net => net.terminals.some(pin =>
        pin.part === 'bridge' && pin.terminal === 'en1')).id;
    const motorStates = [];
    let output = '';
    let fastest = 0, slowest = 0, enableVoltage;
    let resetting = false;
    board.setPower(true);

    async function attach(epoch) {
        const serial = byte => {output += String.fromCharCode(byte);};
        const pins = {
            advanceTo(t) { board.advanceTo(epoch + t); },
            dueDeviceDeadline(t) { return board.dueDeviceDeadline(epoch + t); },
            readPin(pin) { return watchedPins.includes(pin) ? board.readPin(pin) : 0; },
            setPin(pin, mode, high) {
                if (!watchedPins.includes(pin)) return;
                const previous = board.readPin(pin);
                const wasEnabled = board.readPin(enable);
                board.setPin(pin, mode, high);
                const level = board.readPin(pin);
                if (!resetting && pin !== enable && previous !== level)
                    assert.equal(wasEnabled, 0, 'Direction input changed while EN was high');
                if (pin === enable && level) enableVoltage ??= board.nodeVoltage(enableNet);
                const state = board.readPin(enable) * 4 + board.readPin(first) * 2 + board.readPin(second);
                if (motorStates.at(-1)?.[0] !== state)
                    motorStates.push([state, Number(board.getTime()) / 1e6]);
            }
        };
        if (pico2) return newPico2(board, pins, serial);
        const adapter = newAdapter();
        adapter.onSerial(serial);
        adapter.attachBoard(pins);
        return adapter;
    }

    const adapter = await attach(0n);
    try {
        for (let ms = 0; ms < 1400; ms += 2) {
            const halted = adapter.advanceNs(2_000_000);
            if (pico2 && halted && !/MOTOR[ -](OK|ERROR)/.test(output))
                assert.fail(halted + '\n' + output);
            const speed = board.getDeviceState('motor').velocity;
            fastest = Math.max(fastest, speed);
            slowest = Math.min(slowest, speed);
            if (resetDuringForward && speed > 1 && board.readPin(enable)) {
                resetting = true;
                const replacement = await attach(adapter.timeNs());
                resetting = false;
                try {
                    assert.equal(board.readPin(enable), 0);
                    replacement.advanceNs(5_000_000);
                    assert.equal(board.readPin(enable), 0);
                    return {enableReleasedOnReset: true};
                } finally {
                    if (pico2) replacement.free();
                }
            }
            if (/MOTOR[ -](OK|ERROR)\r?\n/.test(output)) break;
        }
    } finally {
        if (pico2) adapter.free();
    }
    assert.equal(resetDuringForward, false, 'Reset bench never observed forward motion');
    assert.match(output, /MOTOR[ -]OK\r?\n/, JSON.stringify({output, motorStates}));
    assert.deepEqual(motorStates.filter(([state]) => state >= 4).map(([state]) => state), [6, 5, 4]);
    assert.ok(fastest > 1 && slowest < -1, JSON.stringify({fastest, slowest}));
    assert.ok(Math.abs(enableVoltage - 3.3) < 0.05, JSON.stringify(enableVoltage));
    assert.equal(motorStates.at(-1)[0], 0);
    for (const [command, durationMs] of [[6, 250], [5, 260], [4, 120]]) {
        const at = motorStates.findIndex(([state]) => state === command);
        assert.ok(Math.abs(motorStates[at + 1][1] - motorStates[at][1] - durationMs) < 2,
            JSON.stringify(motorStates));
    }
    const forward = motorStates.findIndex(([state]) => state === 6);
    const reverse = motorStates.findIndex(([state]) => state === 5);
    assert.ok(motorStates[forward][1] >= 40);
    assert.ok(motorStates[reverse][1] - motorStates[forward + 1][1] >= 160);
    return {fastest, slowest, enableVoltage, motorStates};
}

const firstBoot = await replay(), secondBoot = await replay();
assert.deepEqual(firstBoot, secondBoot);
console.log(JSON.stringify({coldBoots: [firstBoot, secondBoot], reset: await replay(true)}, null, 2));
