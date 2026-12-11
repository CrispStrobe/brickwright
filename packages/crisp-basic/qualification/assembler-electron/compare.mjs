// SPDX-License-Identifier: BSD-3-Clause
import {assemblyMachine} from '../../src/assembler/electron-vdu.mjs';
import {observeElectron} from '../../src/assembler/electron-monitor.mjs';
import {createNMOS6502Call} from '../../src/assembler/bw-board/nmos6502-guest.js';

export function measureLive(mode) {
    const machine = assemblyMachine('nmos6502', 'electron'), {memory} = machine;
    const monitor = observeElectron(machine);
    machine.setMode(mode);
    memory.set([0xa9,85,0x8d,0,0x60,0x4c,0,0x20], 0x2000);
    memory.set([0xa9,32,0x8d,5,0xfe,0x8d,1,0x60,0x40], 0x2100);
    memory.set([0,0x21], 0x204);
    machine.write(0xfe00, 8);
    const cpu = createNMOS6502Call({memory, machine, pc: 0x2000});
    let writes = 0, irqLine, ackLine;
    const counts = [];
    for (let row = 0; row < 104; row++) {
        while (machine.cycles < (row + 1) * 128) {
            const step = cpu.step();
            monitor.retire(step);
            for (const {address} of step.writes) {
                if (address === 0x6000) writes++;
                if (address === 0x6001) irqLine = row;
                if (address === 0xfe05) ackLine = row;
            }
        }
        if (row < 12 || row >= 98) counts.push(writes);
    }
    return {mode, counts, irqLine, ackLine};
}
