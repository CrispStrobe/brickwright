// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {BoardImpl, getDevice, registerAllDevices} from 'bw-board';
import {startKim1ExpansionTape} from '../overlay/scratch-gui/src/lib/bw-machines/kim1-expansion-tape.js';
import {libraryMedia, readKim1LibraryTape} from '../overlay/scratch-gui/src/lib/bw-machines/library-media.js';

const partId = 'kim1';
const expectedSector = Uint8Array.from({length: 16}, (_, index) => (102 + index * 37) & 255);

function checkRam (state) {
    for (const address of [0x2000, 0x4000, 0x6000]) assert.equal(state.backplane.type[address], 1);
    return 'the guest verified the three RAM modules and wrote the success marker';
}

function checkVideo (state) {
    const {address, data} = state.k1008;
    assert.equal(address, 0x2000);
    for (let row = 0; row < 200; row++) {
        for (let column = 0; column < 40; column++) {
            const expected = (row + column) % 2 === 0 ? 0xff : 0x00;
            assert.equal(data[address + row * 40 + column], expected, `video RAM row ${row}, byte ${column}`);
        }
    }
    return 'the CPU wrote the complete 320×200 checkerboard to video RAM';
}

function checkMemoryCard (state, board) {
    const {data, type} = state.memoryCard;
    assert.deepEqual([data[0x400], data[0xfff9], type[0xfffc], type[0xfffd]], [0x34, 0xa7, 0, 0]);
    for (const key of ['AD', '0', '4', '0', '0']) {
        assert.equal(board.setDeviceControl(partId, 'key', key), true);
    }
    const keypad = board.getDeviceState(partId);
    assert.equal(keypad.address, 0x400);
    assert.equal(keypad.display, '040034');
    return 'the keypad read the guest write through the card and the reset vector was left unmapped';
}

function checkStorage (state, device) {
    assert.equal(state[device].image.length, 2048);
    assert.equal(Number(Boolean(state.sdCard)) + Number(Boolean(state.corshamDisk)), 1);
    assert.deepEqual(state.ram.slice(0x310, 0x320), expectedSector);
    return 'the guest read all 16 expected bytes from block 1 through the selected interface';
}

const cases = {
    'ram-check': checkRam,
    video: checkVideo,
    'memory-map': checkMemoryCard,
    'sd-read': state => checkStorage(state, 'sdCard'),
    'corsham-read': state => checkStorage(state, 'corshamDisk')
};

async function runTape (preset) {
    const item = libraryMedia.find(entry => entry.kim1Tape?.preset === preset);
    assert.ok(item, `Missing Machines tape ${preset}.`);
    const tape = await readKim1LibraryTape(item, {signal: AbortSignal.timeout(30_000)});
    const board = new BoardImpl(5);
    board.setNetlist([{
        id: partId, kind: 'kim-1', terminals: [...getDevice('kim-1').terminals],
        params: {program: tape.program, clockHz: 1_000_000}
    }], []);
    board.setPower(true);
    startKim1ExpansionTape(board, partId, tape);

    let state = board.getDeviceState(partId);
    for (let tick = 1n; state.running && tick <= 200n; tick++) {
        board.advanceTo(tick * 10_000_000n);
        state = board.getDeviceState(partId);
    }
    assert.equal(state.running, false, 'Tape did not stop in two simulated seconds.');
    assert.match(state.lastStop, /^BRK/);
    if (preset !== 'video') assert.equal(state.ram[0x300], 0x5a, 'Guest success byte at $0300');
    return cases[preset](state, board);
}

const requested = process.argv.slice(2);
if (requested.some(preset => !Object.hasOwn(cases, preset))) {
    console.error(`Usage: node scripts/verify-kim1-expansions.mjs [${Object.keys(cases).join(' | ')}] …`);
    process.exitCode = 2;
} else {
    registerAllDevices();
    for (const preset of requested.length ? [...new Set(requested)] : Object.keys(cases)) {
        try {
            const result = await runTape(preset);
            console.log(`PASS ${preset}: ${result}`);
        } catch (error) {
            process.exitCode = 1;
            console.error(`FAIL ${preset}: ${error.stack || error}`);
        }
    }
}
