// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {CIRCUIT_LIBRARY_MACHINES, libraryCircuitPrograms} from
    '../overlay/scratch-gui/src/lib/bw-machines/library-circuits.js';

const rom = {circuit: 'bench/circuit.json', rom: 'bench/program.bin'};

test('Machines lists the five shipped native SPI and I²C ROMs under 6502', () => {
    const index = JSON.parse(readFileSync(new URL('../overlay/scratch-gui/native-examples/index.json', import.meta.url)));
    const lessons = index.filter(row => row.id.startsWith('crisplib-via-spi-sensors-'));
    assert.equal(lessons.length, 5);
    assert.ok(CIRCUIT_LIBRARY_MACHINES.includes('eater6502'));
    assert.deepEqual(libraryCircuitPrograms(index).filter(row => row.id.startsWith('crisplib-via-spi-sensors-')),
        lessons.map(({id, title}) => ({id, title, machine: 'eater6502'})));
});

test('the declared CPU groups a circuit ROM independently of its name', () => {
    const rows = libraryCircuitPrograms([
        {id: 'scope-display', authored: ' W65C02 ', files: rom},
        {id: 'serial-tools', device: 'Z80', files: rom},
        {id: 'eater6502-sound', authored: 'i8088', files: rom},
        {id: 'unknown-rom', authored: 'arduino-uno', files: rom},
        {id: 'virtual-only', authored: 'eater6502', files: {rom: rom.rom}},
        {id: 'blank-board', authored: 'eater6502', files: {circuit: rom.circuit}}
    ]);
    assert.deepEqual(rows.map(({id, machine}) => [id, machine]), [
        ['scope-display', 'eater6502'], ['serial-tools', 'z80'], ['eater6502-sound', 'i8086']
    ]);
});

test('legacy names, trainer sources and explicit wired lessons retain their groups', () => {
    const rows = libraryCircuitPrograms([
        {id: 'aurora65-workstation', files: rom},
        {id: 'z80-rom-demo', files: rom},
        {id: 'i8086-blink', files: {circuit: rom.circuit}},
        {id: 'cp1-first-display', files: {circuit: rom.circuit, cp1: 'cp1.txt'}},
        {id: 'cardiac-echo', files: {cardiac: 'cardiac.txt'}}
    ]);
    assert.deepEqual(rows.map(({id, machine}) => [id, machine]), [
        ['aurora65-workstation', 'eater6502'], ['z80-rom-demo', 'z80'], ['i8086-blink', 'i8086'],
        ['cp1-first-display', 'cp1'], ['cardiac-echo', 'cardiac']
    ]);
    assert.equal(rows.at(-1).codeOnly, true);
});
