// SPDX-License-Identifier: BSD-3-Clause
// ABI 1 encodes three ASCII mnemonic bytes and an addressing-mode tag.
// ABI 2 uses the low nibble for the mode, the high nibble for bit number
// plus one (zero for ordinary mnemonics). Neither freezes the opcode before
// BASIC has evaluated the operand and the encoder has chosen its width.
export const modes = Object.freeze(['imp', 'acc', 'imm', 'mem', 'memx', 'memy', 'ind', 'izx', 'izy', 'rel']);
const cmosModes = Object.freeze([...modes, 'zpi', 'iax', 'zpr']);
export const data = Object.freeze({EQUB: -1, EQUW: -2, EQUD: -4, EQUS: -5});
export const guestModules = Object.freeze({nmos6502: 'crispbasic_6502', w65c02: 'crispbasic_w65c02_v2'});
export function instructionId({mnemonic, mode}, cmos = false) {
    const index = (cmos ? cmosModes : modes).indexOf(mode);
    if (index < 0) throw new TypeError('Unknown instruction mode');
    const bit = mnemonic.length === 3 ? 0 : Number(mnemonic[3]) + 1;
    if (mnemonic.length !== 3 && !(cmos && /^(BBR|BBS|RMB|SMB)[0-7]$/.test(mnemonic)))
        throw new TypeError('Invalid guest mnemonic');
    return (mnemonic.charCodeAt(0) << 24) | (mnemonic.charCodeAt(1) << 16) |
        (mnemonic.charCodeAt(2) << 8) | (bit << 4) | index;
}
export function instructionFromId(id, cmos = false) {
    const mode = cmos ? cmosModes[id & 15] : modes[id & 255];
    if (!mode) throw new RangeError('Unknown guest instruction mode');
    let mnemonic = String.fromCharCode(id >>> 24, (id >>> 16) & 255, (id >>> 8) & 255);
    const bit = (id >>> 4) & 15;
    if (bit > 8) throw new RangeError('Invalid guest bit number');
    if (bit) mnemonic += String(bit - 1);
    return {mnemonic, mode};
}
