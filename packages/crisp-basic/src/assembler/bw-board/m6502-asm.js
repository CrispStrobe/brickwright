// SPDX-License-Identifier: MIT
/**
 * Instruction codecs for the documented NMOS 6502 and W65C02. A language frontend owns
 * expression evaluation, symbols and passes. The codec works with one
 * instruction at a time and has no dependency on a CPU, host or parser.
 *
 * Mode names match w65c02-disasm. BRK emits just its opcode. The CPU also
 * fetches the following signature byte, which belongs to the caller.
 */
const forms = {
    ADC: {imm: 0x69, zp: 0x65, zpx: 0x75, abs: 0x6d, abx: 0x7d, aby: 0x79, izx: 0x61, izy: 0x71},
    AND: {imm: 0x29, zp: 0x25, zpx: 0x35, abs: 0x2d, abx: 0x3d, aby: 0x39, izx: 0x21, izy: 0x31},
    ASL: {acc: 0x0a, zp: 0x06, zpx: 0x16, abs: 0x0e, abx: 0x1e},
    BCC: {rel: 0x90}, BCS: {rel: 0xb0}, BEQ: {rel: 0xf0},
    BIT: {zp: 0x24, abs: 0x2c},
    BMI: {rel: 0x30}, BNE: {rel: 0xd0}, BPL: {rel: 0x10},
    BRK: {imp: 0x00}, BVC: {rel: 0x50}, BVS: {rel: 0x70},
    CLC: {imp: 0x18}, CLD: {imp: 0xd8}, CLI: {imp: 0x58}, CLV: {imp: 0xb8},
    CMP: {imm: 0xc9, zp: 0xc5, zpx: 0xd5, abs: 0xcd, abx: 0xdd, aby: 0xd9, izx: 0xc1, izy: 0xd1},
    CPX: {imm: 0xe0, zp: 0xe4, abs: 0xec},
    CPY: {imm: 0xc0, zp: 0xc4, abs: 0xcc},
    DEC: {zp: 0xc6, zpx: 0xd6, abs: 0xce, abx: 0xde},
    DEX: {imp: 0xca}, DEY: {imp: 0x88},
    EOR: {imm: 0x49, zp: 0x45, zpx: 0x55, abs: 0x4d, abx: 0x5d, aby: 0x59, izx: 0x41, izy: 0x51},
    INC: {zp: 0xe6, zpx: 0xf6, abs: 0xee, abx: 0xfe},
    INX: {imp: 0xe8}, INY: {imp: 0xc8},
    JMP: {abs: 0x4c, ind: 0x6c}, JSR: {abs: 0x20},
    LDA: {imm: 0xa9, zp: 0xa5, zpx: 0xb5, abs: 0xad, abx: 0xbd, aby: 0xb9, izx: 0xa1, izy: 0xb1},
    LDX: {imm: 0xa2, zp: 0xa6, zpy: 0xb6, abs: 0xae, aby: 0xbe},
    LDY: {imm: 0xa0, zp: 0xa4, zpx: 0xb4, abs: 0xac, abx: 0xbc},
    LSR: {acc: 0x4a, zp: 0x46, zpx: 0x56, abs: 0x4e, abx: 0x5e},
    NOP: {imp: 0xea},
    ORA: {imm: 0x09, zp: 0x05, zpx: 0x15, abs: 0x0d, abx: 0x1d, aby: 0x19, izx: 0x01, izy: 0x11},
    PHA: {imp: 0x48}, PHP: {imp: 0x08}, PLA: {imp: 0x68}, PLP: {imp: 0x28},
    ROL: {acc: 0x2a, zp: 0x26, zpx: 0x36, abs: 0x2e, abx: 0x3e},
    ROR: {acc: 0x6a, zp: 0x66, zpx: 0x76, abs: 0x6e, abx: 0x7e},
    RTI: {imp: 0x40}, RTS: {imp: 0x60},
    SBC: {imm: 0xe9, zp: 0xe5, zpx: 0xf5, abs: 0xed, abx: 0xfd, aby: 0xf9, izx: 0xe1, izy: 0xf1},
    SEC: {imp: 0x38}, SED: {imp: 0xf8}, SEI: {imp: 0x78},
    STA: {zp: 0x85, zpx: 0x95, abs: 0x8d, abx: 0x9d, aby: 0x99, izx: 0x81, izy: 0x91},
    STX: {zp: 0x86, zpy: 0x96, abs: 0x8e},
    STY: {zp: 0x84, zpx: 0x94, abs: 0x8c},
    TAX: {imp: 0xaa}, TAY: {imp: 0xa8}, TSX: {imp: 0xba},
    TXA: {imp: 0x8a}, TXS: {imp: 0x9a}, TYA: {imp: 0x98}
};
for (const row of Object.values(forms)) Object.freeze(row);
export const NMOS6502_FORMS = Object.freeze(forms);

// A separate table keeps CMOS modes out of the NMOS parser and its callers.
// Only changed rows are copied. Both tables and every row are immutable.
const cmos = {...forms};
function extend(name, modes) {
    cmos[name] = Object.freeze({...forms[name], ...modes});
}
extend('BRA', {rel: 0x80});
extend('BIT', {imm: 0x89, zpx: 0x34, abx: 0x3c});
extend('STZ', {zp: 0x64, zpx: 0x74, abs: 0x9c, abx: 0x9e});
extend('TSB', {zp: 0x04, abs: 0x0c});
extend('TRB', {zp: 0x14, abs: 0x1c});
extend('JMP', {iax: 0x7c});
extend('INC', {acc: 0x1a});
extend('DEC', {acc: 0x3a});
for (const [name, imp] of Object.entries({PHX: 0xda, PLX: 0xfa, PHY: 0x5a, PLY: 0x7a, WAI: 0xcb, STP: 0xdb})) {
    extend(name, {imp});
}
for (const [i, name] of ['ORA', 'AND', 'EOR', 'ADC', 'STA', 'LDA', 'CMP', 'SBC'].entries()) {
    extend(name, {zpi: 0x12 + i * 0x20});
    extend('RMB' + i, {zp: 0x07 + i * 0x10});
    extend('SMB' + i, {zp: 0x87 + i * 0x10});
    extend('BBR' + i, {zpr: 0x0f + i * 0x10});
    extend('BBS' + i, {zpr: 0x8f + i * 0x10});
}
export const W65C02_FORMS = Object.freeze(cmos);
const nmosProfile = {name: 'NMOS 6502', forms};
const wdcProfile = {name: 'W65C02', forms: cmos};

export class Asm6502Error extends Error {
    constructor(code, message, {line = 1, column = 1} = {}) {
        super(`line ${line}, column ${column}: ${message}`);
        this.name = 'Asm6502Error';
        this.code = code;
        this.line = line;
        this.column = column;
    }
}

const direct = {mem: ['zp', 'abs'], memx: ['zpx', 'abx'], memy: ['zpy', 'aby']};
const wide = new Set(['abs', 'abx', 'aby', 'ind', 'iax', 'zpr']);

function rowFor(profile, mnemonic, loc) {
    if (!Object.hasOwn(profile.forms, mnemonic)) {
        throw new Asm6502Error('ASM_MNEMONIC', `unknown ${profile.name} mnemonic "${mnemonic}"`, loc);
    }
    return profile.forms[mnemonic];
}

// A symbol whose address is unknown during layout takes its long form when
// available. A caller can retain that exact mode on subsequent passes.
export const resolve6502Mode = instruction => resolveMode(nmosProfile, instruction);
export const resolveW65C02Mode = instruction => resolveMode(wdcProfile, instruction);

function resolveMode(profile, {mnemonic, mode, value, ...loc}) {
    const row = rowFor(profile, mnemonic, loc);
    if (Object.hasOwn(direct, mode)) {
        const [small, large] = direct[mode];
        if (Object.hasOwn(row, small) && (value <= 255 || !Object.hasOwn(row, large))) return small;
        if (Object.hasOwn(row, large)) return large;
    } else if (Object.hasOwn(row, mode)) return mode;
    throw new Asm6502Error('ASM_MODE', `${mnemonic} has no ${mode} addressing mode on ${profile.name}`, loc);
}

// Locate an index separator without splitting a nested BASIC function or
// array access. A pair of double quotes inside a string toggles twice.
function separator(text, loc) {
    let depth = 0, quoted = false, comma = -1, close = -1;
    for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (ch === '"') quoted = !quoted;
        if (quoted) continue;
        if (ch === '(') depth++;
        else if (ch === ')') {
            if (--depth < 0) throw new Asm6502Error('ASM_OPERAND', 'unexpected )', loc);
            if (depth === 0 && close === -1) close = i;
        } else if (ch === ',' && depth === 0) {
            comma = i;
            break;
        }
    }
    if (quoted || depth) throw new Asm6502Error('ASM_OPERAND', 'unterminated operand', loc);
    return {comma, close};
}

function splitIndex(text, loc) {
    const {comma, close} = separator(text, loc);
    const body = comma < 0 ? text : text.slice(0, comma).trimEnd();
    const index = comma < 0 ? '' : text.slice(comma + 1).trim().toUpperCase();
    if (!body || (comma >= 0 && index !== 'X' && index !== 'Y')) {
        throw new Asm6502Error('ASM_OPERAND', 'expected expression and optional ,X or ,Y', loc);
    }
    return {body, index, enclosed: body.startsWith('(') && close === body.length - 1};
}

/**
 * Parse a single instruction, after removal of comments and labels by the
 * frontend. The trimmed expression is opaque to the codec. Supply the
 * 1-based line and column of the start of text for source diagnostics.
 */
export const parse6502Instruction = (text, loc) => parseInstruction(nmosProfile, text, loc);
export const parseW65C02Instruction = (text, loc) => parseInstruction(wdcProfile, text, loc);

function parseInstruction(profile, text, {line = 1, column = 1} = {}) {
    const loc = {line, column: column + text.length - text.trimStart().length};
    const match = /^([a-z]{3}[0-7]?)(?=$|[\s#(])(.*)$/i.exec(text.trim());
    if (!match) throw new Asm6502Error('ASM_MNEMONIC', `expected one ${profile.name} instruction`, loc);
    const mnemonic = match[1].toUpperCase();
    const row = rowFor(profile, mnemonic, loc);
    const arg = match[2].trim();
    const result = (mode, expression = '') => {
        const instruction = {mnemonic, mode, expression, ...loc};
        resolveMode(profile, instruction);
        return instruction;
    };
    if (row.zpr !== undefined) {
        // The first expression is a zero-page address. The second is an
        // absolute branch destination. Both may contain nested commas.
        const {comma} = separator(arg, loc);
        const expression = comma < 0 ? '' : arg.slice(0, comma).trim();
        const targetExpression = arg.slice(comma + 1).trim();
        if (!expression || !targetExpression || separator(targetExpression, loc).comma !== -1 ||
            expression.startsWith('#') || targetExpression.startsWith('#')) {
            throw new Asm6502Error('ASM_OPERAND', 'expected zero-page address and branch destination', loc);
        }
        return {...result('zpr', expression), targetExpression};
    }
    if (row.acc !== undefined && (!arg || /^a$/i.test(arg))) return result('acc');
    if (!arg) return result('imp');
    const immediate = arg.startsWith('#');
    const {body, index, enclosed} = splitIndex(immediate ? arg.slice(1).trim() : arg, loc);
    if (immediate) {
        if (index) throw new Asm6502Error('ASM_MODE', 'immediate operands cannot be indexed', loc);
        return result('imm', body);
    }
    if (row.rel !== undefined && !index) return result('rel', body);
    if (enclosed) {
        const pointer = splitIndex(body.slice(1, -1).trim(), loc);
        if (pointer.index === 'Y' || index === 'X' || (pointer.index && index)) {
            throw new Asm6502Error('ASM_MODE', 'expected (expr,X), (expr),Y or JMP (expr)', loc);
        }
        if (pointer.index && row.iax !== undefined) return result('iax', pointer.body);
        if (!pointer.index && !index && row.zpi !== undefined) return result('zpi', pointer.body);
        return result(pointer.index ? 'izx' : index ? 'izy' : 'ind', pointer.body);
    }
    return result(index ? 'mem' + index.toLowerCase() : 'mem', body);
}

/**
 * Emit an instruction with a resolved integer operand. For branch instructions
 * value is the absolute destination and pc the address of the opcode. The
 * CPU wraps the branch base at 16 bits. Images must fit in memory contiguously.
 * @returns {Uint8Array}
 */
export const encode6502 = instruction => encode(nmosProfile, instruction);
export const encodeW65C02 = instruction => encode(wdcProfile, instruction);

function encode(profile, instruction) {
    const {mnemonic, value, pc = 0} = instruction;
    const mode = resolveMode(profile, instruction);
    const op = profile.forms[mnemonic][mode];
    const size = (mode === 'imp' || mode === 'acc') ? 1 : wide.has(mode) ? 3 : 2;
    if (!Number.isInteger(pc) || pc < 0 || pc + size > 0x10000) {
        throw new Asm6502Error('ASM_PC', 'instruction outside 64 KiB address space', instruction);
    }
    if (size === 1) {
        if (value !== undefined) throw new Asm6502Error('ASM_OPERAND', `${mnemonic} takes no value`, instruction);
        return Uint8Array.of(op);
    }
    const max = mode === 'zpr' ? 255 : size === 3 || mode === 'rel' ? 65535 : 255;
    if (!Number.isInteger(value) || value < 0 || value > max) {
        throw new Asm6502Error('ASM_RANGE', `${mnemonic} ${mode} needs an integer in 0..${max}`, instruction);
    }
    if (mode === 'rel' || mode === 'zpr') {
        const target = mode === 'zpr' ? instruction.target : value;
        if (!Number.isInteger(target) || target < 0 || target > 65535) {
            throw new Asm6502Error('ASM_RANGE', 'branch target must be an integer in 0..65535', instruction);
        }
        const delta = ((target - pc - size) << 16) >> 16;
        if (delta < -128 || delta > 127) {
            throw new Asm6502Error('ASM_BRANCH', `branch offset ${delta} outside -128..127`, instruction);
        }
        return mode === 'zpr' ? Uint8Array.of(op, value, delta & 0xff) : Uint8Array.of(op, delta & 0xff);
    }
    return size === 2 ? Uint8Array.of(op, value) : Uint8Array.of(op, value & 0xff, value >>> 8);
}
