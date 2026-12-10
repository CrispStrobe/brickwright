// SPDX-License-Identifier: BSD-3-Clause
// Keep the editor, language service and worker on the same explicitly
// selected CPU. This module has no dependency on the optional assembler.
const cpus = new Map([
    ['bbc6502', Object.freeze({assembler: 'nmos6502', label: 'NMOS 6502'})],
    ['bbcw65c02', Object.freeze({assembler: 'w65c02', label: 'W65C02'})]
]);

export const basic6502Cpu = profile => cpus.get(profile);
