// SPDX-License-Identifier: BSD-3-Clause
// ABI 1 encodes the three ASCII mnemonic bytes and an addressing-mode tag.
// The encoder still selects the opcode at runtime from the resolved operand.
export const modes = Object.freeze(['imp', 'acc', 'imm', 'mem', 'memx', 'memy', 'ind', 'izx', 'izy', 'rel']);
export const data = Object.freeze({EQUB: -1, EQUW: -2, EQUD: -4, EQUS: -5});
export function instructionId({mnemonic, mode}) {
    const index = modes.indexOf(mode);
    if (index < 0) throw new TypeError('Unknown instruction mode');
    return (mnemonic.charCodeAt(0) << 24) | (mnemonic.charCodeAt(1) << 16) |
        (mnemonic.charCodeAt(2) << 8) | index;
}
export function instructionFromId(id) {
    const mode = modes[id & 255];
    if (!mode) throw new RangeError('Unknown guest instruction mode');
    return {mnemonic: String.fromCharCode(id >>> 24, (id >>> 16) & 255, (id >>> 8) & 255), mode};
}
