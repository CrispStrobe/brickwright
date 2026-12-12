// SPDX-License-Identifier: BSD-3-Clause
// Keep the editor, language service and worker on the same explicitly
// selected CPU. This module has no dependency on the optional assembler.
const cpus = new Map([
    ['bbc6502', Object.freeze({assembler: 'nmos6502', label: 'NMOS 6502'})],
    ['electron6502', Object.freeze({assembler: 'nmos6502', machine: 'electron', label: 'Acorn Electron'})],
    ['bbcw65c02', Object.freeze({assembler: 'w65c02', label: 'W65C02'})],
    // The Z80 machine's 'bbc' route boots BBCBASIC.COM. This in-app profile
    // only executes isolated subroutines in the same worker as the 6502.
    ['bbcz80asm', Object.freeze({assembler: 'z80', label: 'Z80'})]
]);

export const basic6502Cpu = profile => cpus.get(profile);
