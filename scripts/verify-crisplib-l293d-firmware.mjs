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

const [path, device] = process.argv.slice(2);
const g030 = device === 'stm32g030';
const pico = device === 'pico';
assert.ok(path && (device === 'stm32f030' || g030 || pico),
    'Usage: node scripts/verify-crisplib-l293d-firmware.mjs IMAGE.bin stm32f030|stm32g030 | IMAGE.uf2 pico');
const program = await readFile(path);
let flash;
if (pico) {
    const {image, base} = parseUF2(program);
    assert.equal(base, FLASH_BASE);
    flash = image;
} else {
    assert.ok(program.length > 8 && program.length <= (g030 ? 32 : 16) * 1024);
    assert.equal(program.readUInt32LE(0), g030 ? 0x20002000 : 0x20001000);
}
const platform = pico ? 'pico' : g030 ? 'stm32g030' : 'stm32';
const fixture = JSON.parse(await readFile(new URL(
    `../overlay/scratch-gui/native-examples/crisplib-${platform}-l293d/circuit.json`, import.meta.url), 'utf8'));
const createAdapter = g030 ? createStm32G0Adapter : createStm32F0Adapter;
const [enable, first, second] = pico ? ['GP9', 'GP4', 'GP5'] : ['PA6', 'PA4', 'PA5'];
const newAdapter = () => {
    if (!pico) return createAdapter({program});
    const adapter = createRp2040jsAdapter();
    adapter.bootFromFlash(flash);
    return adapter;
};
const pins = [enable, first, second];
registerAllDevices();
setEngine({BoardImpl, inferNetlist, checkWiring, getDevice});

function replay(resetDuringForward = false) {
    const {board, netlistError} = Circuit.fromJSON(structuredClone(fixture));
    assert.equal(netlistError, null);
    const enableNet = board.nets.find(net => net.terminals.some(pin =>
        pin.part === 'bridge' && pin.terminal === 'en1')).id;
    const motorStates = [];
    let output = '';
    let fastest = 0, slowest = 0, enableVoltage;
    let resetting = false;
    board.setPower(true);

    function attach(adapter, epoch) {
        adapter.onSerial(byte => {output += String.fromCharCode(byte);});
        adapter.attachBoard({
            advanceTo(t) { board.advanceTo(epoch + t); },
            dueDeviceDeadline(t) { return board.dueDeviceDeadline(epoch + t); },
            readPin(pin) { return pins.includes(pin) ? board.readPin(pin) : 0; },
            setPin(pin, mode, high) {
                if (!pins.includes(pin)) return;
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
        });
    }

    const adapter = newAdapter();
    attach(adapter, 0n);
    for (let ms = 0; ms < 1400; ms += 2) {
        adapter.advanceNs(2_000_000);
        const speed = board.getDeviceState('motor').velocity;
        fastest = Math.max(fastest, speed);
        slowest = Math.min(slowest, speed);
        if (resetDuringForward && speed > 1 && board.readPin(enable)) {
            const replacement = newAdapter();
            resetting = true;
            attach(replacement, adapter.timeNs());
            resetting = false;
            assert.equal(board.readPin(enable), 0);
            replacement.advanceNs(5_000_000);
            assert.equal(board.readPin(enable), 0);
            return {enableReleasedOnReset: true};
        }
        if (/MOTOR[ -](OK|ERROR)\r?\n/.test(output)) break;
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

const firstBoot = replay(), secondBoot = replay();
assert.deepEqual(firstBoot, secondBoot);
console.log(JSON.stringify({coldBoots: [firstBoot, secondBoot], reset: replay(true)}, null, 2));
