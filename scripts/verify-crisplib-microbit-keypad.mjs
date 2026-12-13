#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {BoardImpl} from 'bw-board/board.js';
import {registerAllDevices} from 'bw-board/register-all.js';
import {inferNetlist, checkWiring} from 'bw-board/infer-netlist.js';
import {getDevice} from 'bw-board/devices.js';
import {createDebugTarget} from 'bw-board/debug-target-factory.js';
import {setEngine} from 'bw-circuit-ui/engine.js';
import {Circuit} from 'bw-circuit-ui/model/circuit.js';
import {labwiredFirmwareImage} from '../overlay/scratch-gui/src/lib/bw-debug/labwired-firmware.js';

const [path] = process.argv.slice(2);
assert.ok(path, 'Usage: node scripts/verify-crisplib-microbit-keypad.mjs FIRMWARE.hex');
const {image, address} = labwiredFirmwareImage({text: await readFile(path, 'utf8')}, 'microbit_v2');
assert.equal(address, 0);
assert.equal(new DataView(image.buffer, image.byteOffset).getUint32(0, true), 0x20020000);
const fixture = JSON.parse(await readFile(new URL(
    '../overlay/scratch-gui/native-examples/crisplib-microbit-v2-keypad/circuit.json', import.meta.url), 'utf8'));
const labwiredRoot = new URL('../packages/scratch-gui/static/labwired/', import.meta.url);
const wasm = await import(new URL('labwired_wasm.js', labwiredRoot));
wasm.initSync({module: await readFile(new URL('labwired_wasm_bg.wasm', labwiredRoot))});
registerAllDevices();
setEngine({BoardImpl, inferNetlist, checkWiring, getDevice});

const rows = ['p0', 'p1', 'p2', 'p8'];
const columns = ['p12', 'p13', 'p14', 'p16'];
const pad = name => name.toLowerCase().replace(/^mcu\./, '');
const rowStates = board => board.getPinStates().filter(({pin}) => rows.includes(pad(pin)));
const drive = ({mode}) => mode === 'pushpull' || mode === 'opendrain';

async function replay({release = false, extraKey = false} = {}) {
    const data = structuredClone(fixture);
    if (extraKey) {
        data.parts.push({id: 'secondContact', kind: 'resistor', x: 700, y: 200, params: {ohms: 1}});
        data.wires.push(
            {id: 'contact-row', from: {part: 'keypad', terminal: 'r0'}, to: {part: 'secondContact', terminal: 'a'}},
            {id: 'contact-column', from: {part: 'keypad', terminal: 'c0'}, to: {part: 'secondContact', terminal: 'b'}});
    }
    const circuit = Circuit.fromJSON(data);
    assert.equal(circuit.netlistError, null);
    const {board} = circuit;
    board.setPower(true);
    const {target, adapter, refusals} = await createDebugTarget('labwired', {
        wasm, board, firmware: image, firmwareAddress: 0, chipKind: 'microbit_v2'
    });
    let output = '', released = false;
    const scans = [], pulledUp = new Set(), active = new Set();
    const setPin = board.setPin.bind(board);
    board.setPin = (name, mode, high) => {
        setPin(name, mode, high);
        const pin = pad(name);
        if (columns.includes(pin)) {
            assert.ok(!drive({mode}), 'Keypad columns must never drive');
            if (mode === 'input-pullup') pulledUp.add(pin);
        }
        if (!rows.includes(pin)) return;
        if (drive({mode})) {
            assert.equal(high, false, 'Keypad rows may only drive low');
            if (!active.has(pin)) scans.push(pin);
            active.add(pin);
            assert.equal(active.size, 1, 'Only the selected row may drive');
        } else {
            active.delete(pin);
        }
    };
    try {
        assert.deepEqual(refusals, []);
        assert.ok(adapter.maxBatchCycles, 'The fixture needs bounded GPIO feedback');
        adapter.onSerial(byte => { output += String.fromCharCode(byte); });
        target.run();
        for (let ms = 0; ms < 300; ms += 2) {
            target.runFor(2_000_000);
            if (release && scans.length === 4 && !active.size && !released) {
                board.setPartParam('keypad', 'pressed', -1);
                released = true;
            }
            if (/(?:KEY[ -](?:HELD|RELEASED)|MULTIPLE[ -]KEYS|KEYPAD[ -]ERROR)\r?\n/.test(output)) break;
        }
        const wanted = extraKey ? /MULTIPLE[ -]KEYS/ : release ? /KEY[ -]RELEASED/ : /KEY[ -]HELD/;
        assert.match(output, wanted, JSON.stringify({output, scans, pulledUp: [...pulledUp]}));
        assert.deepEqual(scans, extraKey ? rows : [...rows, ...rows]);
        assert.deepEqual([...pulledUp].sort(), [...columns].sort());
        const idle = rowStates(board);
        assert.equal(idle.length, 4);
        assert.ok(idle.every(state => state.mode === 'input'));
        assert.equal(active.size, 0);
        return {output, scans, pulledUp: [...pulledUp], released};
    } finally {
        adapter.sim.free();
    }
}

const coldBoot = await replay({release: true});
assert.deepEqual(await replay({release: true}), coldBoot);
console.log(JSON.stringify({coldBoot, gallery: await replay(), multipleKeys: await replay({extraKey: true})}));
