// SPDX-License-Identifier: BSD-3-Clause
/** Release the MCU drives owned by the stopped Blocks program, keeping bench power on. */
export function releaseCircuitProgramPins (board, program) {
    if (!board?.getPinStates || !program) return;
    const terminal = pin => {
        if (typeof pin === 'string') return pin;
        if (Array.isArray(pin)) return `P${pin[0]}.${pin[1]}`;
        if (pin?.port !== undefined && pin.bit !== undefined) return `P${pin.port}.${pin.bit}`;
        return pin?.where || pin?.pin;
    };
    const portTerminals = (program.ports || []).flatMap(port =>
        Number.isInteger(port.port) ? Array.from({length: 8}, (_, bit) => `P${port.port}.${bit}`) :
            port.pins || []);
    const declared = new Set([...(program.pins || []), ...portTerminals,
        ...(program.parts || []).flatMap(part => part.claims || [])].map(terminal).filter(Boolean)
        .map(pin => pin.toLowerCase()));
    for (const {pin, mode} of board.getPinStates()) {
        if (mode !== 'input' && declared.has(pin.toLowerCase())) board.setPin(pin, 'input', false);
    }
}
