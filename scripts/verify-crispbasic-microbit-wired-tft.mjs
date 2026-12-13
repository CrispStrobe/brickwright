// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve, join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {BoardImpl} from 'bw-board/board.js';
import {registerAllDevices} from 'bw-board/register-all.js';
import {inferNetlist, checkWiring} from 'bw-board/infer-netlist.js';
import {getDevice} from 'bw-board/devices.js';
import {createDebugTarget} from 'bw-board/debug-target-factory.js';
import {Circuit} from 'bw-circuit-ui/model/circuit.js';
import {setEngine} from 'bw-circuit-ui/engine.js';
import {labwiredFirmwareImage} from '../overlay/scratch-gui/src/lib/bw-debug/labwired-firmware.js';
import {MICROBIT_TFT_PINS} from '../overlay/scratch-gui/src/lib/bw-debug/microbit-tft-board.js';

const [path, assetsPath = 'packages/scratch-gui/static/labwired'] = process.argv.slice(2);
assert.ok(path, 'Pass the wired BASIC Intel HEX and optionally the directory containing the pinned LabWired assets.');
const assets = resolve(assetsPath);
const wasm = await import(pathToFileURL(join(assets, 'labwired_wasm.js')).href);
wasm.initSync({module: await readFile(join(assets, 'labwired_wasm_bg.wasm'))});
const fixture = JSON.parse(await readFile(new URL('../overlay/scratch-gui/static/code-examples/microbit-tft-wired.json', import.meta.url)));
const pins = {cs: 'selectPin', rst: 'resetPin', dc: 'dataPin', sck: 'clockPin', mosi: 'mosiPin'};
for (const [terminal, pin] of Object.entries(pins)) {
    const wire = fixture.wires.find(item => item.id === terminal);
    assert.deepEqual(wire.from, {part: 'mcu', terminal: `p${MICROBIT_TFT_PINS[pin].edge}`});
    assert.deepEqual(wire.to, {part: 'tft', terminal});
}

registerAllDevices();
setEngine({BoardImpl, inferNetlist, checkWiring, getDevice});
const {image: firmware, extraSegments} = labwiredFirmwareImage({bytes: await readFile(path)}, 'microbit_v2');
for (const missing of [null, 'sck', 'power-edge']) {
    const data = structuredClone(fixture);
    if (missing === 'power-edge') data.wires = data.wires.filter(wire => !['power-edge', 'vcc'].includes(wire.id));
    else if (missing) data.wires = data.wires.filter(wire => wire.id !== missing);
    const circuit = Circuit.fromJSON(data);
    assert.equal(circuit.netlistError, null);
    const {board} = circuit;
    board.setPower(true);
    const {target, adapter, refusals} = await createDebugTarget('labwired', {
        wasm, board, firmware, extraSegments, firmwareAddress: 0, chipKind: 'microbit_v2'
    });
    try {
        assert.deepEqual(refusals, []);
        let serial = '';
        adapter.onSerial(byte => { serial += String.fromCharCode(byte); });
        for (let ms = 0; ms < 150 && !serial.includes('TFT READY'); ms++) adapter.advanceNs(1_000_000);
        assert.match(serial, /TFT READY/, `Firmware did not reach serial marker (missing wire: ${missing || 'none'}).`);
        const state = board.getDeviceState('tft');
        const colors = {magenta: 0, green: 0};
        for (const word of state.gram) {
            if (word === 0xf81f) colors.magenta++;
            if (word === 0x07e0) colors.green++;
        }
        assert.deepEqual(colors, missing ? {magenta: 0, green: 0} : {magenta: 128, green: 357});
        if (!missing) {
            assert.equal(state.displayOn, true);
            assert.equal(state.sleeping, false);
            assert.equal(state.gram[86 * 128 + 20], 0x07e0);
            assert.equal(state.gram[159 * 128], 0xf81f);
            assert.equal(state.gram[160 * 128 - 1], 0xf81f);
        } else assert.equal(state.writes, 0);
        console.log(JSON.stringify({missing, serial: 'TFT READY', ...colors}));
    } finally {
        target.destroy();
        adapter.sim.free();
    }
}
