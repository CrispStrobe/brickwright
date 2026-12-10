// SPDX-License-Identifier: BSD-3-Clause
import {Z80_FORMS} from './bw-board/z80-asm.js';

// ABI 1 encodes three ASCII mnemonic bytes and an addressing-mode tag.
// ABI 2 uses the low nibble for the mode, the high nibble for bit number
// plus one (zero for ordinary mnemonics). Neither freezes the opcode before
// BASIC has evaluated the operand and the encoder has chosen its width.
export const modes = Object.freeze(['imp', 'acc', 'imm', 'mem', 'memx', 'memy', 'ind', 'izx', 'izy', 'rel']);
const cmosModes = Object.freeze([...modes, 'zpi', 'iax', 'zpr']);
export const data = Object.freeze({EQUB: -1, EQUW: -2, EQUD: -4, EQUS: -5});
export const guestModules = Object.freeze({
    nmos6502: 'crispbasic_6502', w65c02: 'crispbasic_w65c02_v2', z80: 'crispbasic_z80_v3'
});
export const guestVersions = Object.freeze({nmos6502: 1, w65c02: 2, z80: 3});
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

// ABI 3 identifies a Z80 template by its fixed opcode bytes in wire order.
// Omit operand bytes (even d in DD CB d op) and select variant zero for
// BIT, RES, SET, RST and IM. IDs do not depend on dictionary iteration order.
export function z80InstructionId({mnemonic, mode}) {
    const {bytes} = Z80_FORMS[mnemonic][mode];
    let id = 0;
    for (const part of bytes) {
        if (typeof part !== 'string') id = id << 8 | (Array.isArray(part) ? part[0] : part);
    }
    return id;
}

const templates = new Map();
for (const [mnemonic, forms] of Object.entries(Z80_FORMS)) {
    for (const [mode, {fields, bytes}] of Object.entries(forms)) {
        const id = z80InstructionId({mnemonic, mode});
        if (templates.has(id) || fields.length > 2) throw new Error('Invalid Z80 ABI template');
        templates.set(id, Object.freeze({mnemonic, mode, fields, size: bytes.length}));
    }
}
export function z80InstructionFromId(id) {
    if (!templates.has(id)) throw new RangeError('Unknown Z80 guest instruction template');
    return templates.get(id);
}
