// SPDX-License-Identifier: MIT
/**
 * Documented Z80 instructions, independent of any CPU or expression language.
 * Uppercase registers and conditions are literals. Lowercase fields in a mode
 * correspond one-to-one, in order, to the expressions supplied by the caller.
 */
const forms = Object.create(null);
const syntax = Object.create(null);

function form(mnemonic, mode, ...bytes) {
    const row = forms[mnemonic] ??= Object.create(null);
    const patterns = syntax[mnemonic] ??= Object.create(null);
    const pattern = mode.replace(/nn?|e|bit|im|v/g, '?');
    if (Object.hasOwn(patterns, pattern)) throw new Error('ambiguous Z80 form ' + mnemonic + ' ' + mode);
    patterns[pattern] = mode;
    const fields = Object.freeze(mode.match(/[a-z]+/g) || []);
    row[mode] = Object.freeze({fields, bytes: Object.freeze(bytes)});
}

const registers = ['B', 'C', 'D', 'E', 'H', 'L', '(HL)', 'A'];
const pairs = ['BC', 'DE', 'HL', 'SP'];
const conditions = ['NZ', 'Z', 'NC', 'C', 'PO', 'PE', 'P', 'M'];
const arithmetic = ['ADD A,', 'ADC A,', 'SUB ', 'SBC A,', 'AND ', 'XOR ', 'OR ', 'CP '];
const shifts = ['RLC', 'RRC', 'RL', 'RR', 'SLA', 'SRA', null, 'SRL'];

// For BIT, SET, RES, RST and IM the operand selects a byte of the opcode.
const variants = base => Object.freeze(Array.from({length: 8}, (_, i) => base + 8 * i));

for (const [name, op] of Object.entries({
    NOP: 0x00, RLCA: 0x07, RRCA: 0x0f, RLA: 0x17, RRA: 0x1f,
    DAA: 0x27, CPL: 0x2f, SCF: 0x37, CCF: 0x3f, HALT: 0x76,
    RET: 0xc9, EXX: 0xd9, DI: 0xf3, EI: 0xfb
})) form(name, '', op);

form('EX', "AF,AF'", 0x08);
form('EX', 'DE,HL', 0xeb);
form('EX', '(SP),HL', 0xe3);
form('LD', 'SP,HL', 0xf9);
form('LD', '(BC),A', 0x02);
form('LD', 'A,(BC)', 0x0a);
form('LD', '(DE),A', 0x12);
form('LD', 'A,(DE)', 0x1a);
form('LD', '(nn),A', 0x32, 'lo', 'hi');
form('LD', 'A,(nn)', 0x3a, 'lo', 'hi');
form('IN', 'A,(n)', 0xdb, 'n');
form('OUT', '(n),A', 0xd3, 'n');
form('JP', '(HL)', 0xe9);
form('JP', 'nn', 0xc3, 'lo', 'hi');
form('CALL', 'nn', 0xcd, 'lo', 'hi');
form('DJNZ', 'e', 0x10, 'e');
form('JR', 'e', 0x18, 'e');
form('RST', 'v', variants(0xc7));
for (const [i, condition] of conditions.entries()) {
    if (i < 4) form('JR', condition + ',e', 0x20 + 8 * i, 'e');
    form('RET', condition, 0xc0 + 8 * i);
    form('JP', condition + ',nn', 0xc2 + 8 * i, 'lo', 'hi');
    form('CALL', condition + ',nn', 0xc4 + 8 * i, 'lo', 'hi');
}

for (const [i, pair] of pairs.entries()) {
    const offset = 16 * i;
    form('LD', pair + ',nn', 0x01 + offset, 'lo', 'hi');
    form('INC', pair, 0x03 + offset);
    form('DEC', pair, 0x0b + offset);
    form('ADD', 'HL,' + pair, 0x09 + offset);
    form('PUSH', pair === 'SP' ? 'AF' : pair, 0xc5 + offset);
    form('POP', pair === 'SP' ? 'AF' : pair, 0xc1 + offset);
    form('SBC', 'HL,' + pair, 0xed, 0x42 + offset);
    form('ADC', 'HL,' + pair, 0xed, 0x4a + offset);
    // Always use the shorter base opcodes for the HL transfers.
    const store = pair === 'HL' ? [0x22] : [0xed, 0x43 + offset];
    const load = pair === 'HL' ? [0x2a] : [0xed, 0x4b + offset];
    form('LD', '(nn),' + pair, ...store, 'lo', 'hi');
    form('LD', pair + ',(nn)', ...load, 'lo', 'hi');
}

function alu(target, base, prefix = [], suffix = []) {
    for (const [i, operation] of arithmetic.entries()) {
        const [name, left] = operation.split(' ');
        form(name, left + target, ...prefix, base + 8 * i, ...suffix);
    }
}
function cb(target, code, prefix) {
    for (const [i, name] of shifts.entries()) {
        if (name) form(name, target, ...prefix, 8 * i + code);
    }
    for (const [i, name] of ['BIT', 'RES', 'SET'].entries()) {
        form(name, 'bit,' + target, ...prefix, variants((i + 1) * 0x40 + code));
    }
}
alu('n', 0xc6, [], ['n']);
for (const [i, reg] of registers.entries()) {
    form('INC', reg, 0x04 + 8 * i);
    form('DEC', reg, 0x05 + 8 * i);
    form('LD', reg + ',n', 0x06 + 8 * i, 'n');
    for (const [j, source] of registers.entries()) {
        if (i !== 6 || j !== 6) form('LD', reg + ',' + source, 0x40 + 8 * i + j);
    }
    if (i !== 6) {
        form('IN', reg + ',(C)', 0xed, 0x40 + 8 * i);
        form('OUT', '(C),' + reg, 0xed, 0x41 + 8 * i);
    }
    alu(reg, 0x80 + i);
    cb(reg, i, [0xcb]);
}

for (const [name, op] of Object.entries({
    NEG: 0x44, RETN: 0x45, RETI: 0x4d, RRD: 0x67, RLD: 0x6f,
    LDI: 0xa0, CPI: 0xa1, INI: 0xa2, OUTI: 0xa3,
    LDD: 0xa8, CPD: 0xa9, IND: 0xaa, OUTD: 0xab,
    LDIR: 0xb0, CPIR: 0xb1, INIR: 0xb2, OTIR: 0xb3,
    LDDR: 0xb8, CPDR: 0xb9, INDR: 0xba, OTDR: 0xbb
})) form(name, '', 0xed, op);
form('IM', 'im', 0xed, Object.freeze([0x46, 0x56, 0x5e]));
form('LD', 'I,A', 0xed, 0x47);
form('LD', 'R,A', 0xed, 0x4f);
form('LD', 'A,I', 0xed, 0x57);
form('LD', 'A,R', 0xed, 0x5f);

for (const [index, prefix] of [['IX', 0xdd], ['IY', 0xfd]]) {
    const mem = '(' + index + '+d)';
    form('LD', index + ',nn', prefix, 0x21, 'lo', 'hi');
    form('LD', '(nn),' + index, prefix, 0x22, 'lo', 'hi');
    form('LD', index + ',(nn)', prefix, 0x2a, 'lo', 'hi');
    form('INC', index, prefix, 0x23);
    form('DEC', index, prefix, 0x2b);
    form('INC', mem, prefix, 0x34, 'd');
    form('DEC', mem, prefix, 0x35, 'd');
    form('LD', mem + ',n', prefix, 0x36, 'd', 'n');
    for (const [i, pair] of pairs.entries()) {
        form('ADD', index + ',' + (pair === 'HL' ? index : pair), prefix, 0x09 + 16 * i);
    }
    for (const [i, reg] of registers.entries()) {
        if (i === 6) continue;
        form('LD', reg + ',' + mem, prefix, 0x46 + 8 * i, 'd');
        form('LD', mem + ',' + reg, prefix, 0x70 + i, 'd');
    }
    alu(mem, 0x86, [prefix], ['d']);
    cb(mem, 6, [prefix, 0xcb, 'd']);
    form('POP', index, prefix, 0xe1);
    form('EX', '(SP),' + index, prefix, 0xe3);
    form('PUSH', index, prefix, 0xe5);
    form('JP', '(' + index + ')', prefix, 0xe9);
    form('LD', 'SP,' + index, prefix, 0xf9);
}

for (const row of Object.values(forms)) Object.freeze(row);
export const Z80_FORMS = Object.freeze(forms);

export class AsmZ80Error extends Error {
    constructor(code, message, {line = 1, column = 1} = {}) {
        super(`line ${line}, column ${column}: ${message}`);
        this.name = 'AsmZ80Error';
        this.code = code;
        this.line = line;
        this.column = column;
    }
}

// Commas inside language expressions belong to the frontend. EX AF,AF'
// uses an apostrophe as part of a register, so only double quotes open strings.
function operands(text, loc) {
    if (!text) return [];
    let start = 0, depth = 0, quoted = false, firstClose = -1;
    const result = [];
    for (let i = 0; i <= text.length; i++) {
        const ch = text[i];
        if (ch === '"') quoted = !quoted;
        if (quoted) continue;
        if (ch === '(') depth++;
        if (ch === ')') {
            if (--depth < 0) throw new AsmZ80Error('ASM_OPERAND', 'unexpected )', loc);
            if (!depth && firstClose < 0) firstClose = i;
        }
        if (depth || (ch !== ',' && ch !== undefined)) continue;
        const arg = text.slice(start, i).trim();
        if (!arg) throw new AsmZ80Error('ASM_OPERAND', 'missing operand', loc);
        const indirect = arg.startsWith('(') && text.slice(start, firstClose + 1).trim() === arg;
        result.push({indirect, body: indirect ? arg.slice(1, -1).trim() : arg});
        start = i + 1;
        firstClose = -1;
    }
    if (depth || quoted) throw new AsmZ80Error('ASM_OPERAND', 'unterminated operand', loc);
    return result;
}

const reserved = new Set([...registers, ...pairs, ...conditions,
    'AF', "AF'", 'F', 'I', 'R', 'IX', 'IY', 'IXH', 'IXL', 'IYH', 'IYL']);

export function isZ80Reserved(name) {
    return reserved.has(name.toUpperCase());
}

/**
 * Parse an instruction after the frontend removes comments and labels.
 * The size is known before any expression is evaluated.
 */
export function parseZ80Instruction(text, {line = 1, column = 1} = {}) {
    const loc = {line, column: column + text.length - text.trimStart().length};
    const match = /^([a-z]+)(?:\s+(.+))?$/i.exec(text.trim());
    const mnemonic = match?.[1].toUpperCase();
    if (!mnemonic) throw new AsmZ80Error('ASM_MNEMONIC', 'expected a Z80 instruction', loc);
    if (!syntax[mnemonic]) throw new AsmZ80Error('ASM_MNEMONIC', 'unknown Z80 mnemonic ' + mnemonic, loc);
    const expressions = [];
    const pattern = operands(match[2], loc).map(({body, indirect}) => {
        if (!body || body.startsWith('#')) throw new AsmZ80Error('ASM_OPERAND', 'expected expression', loc);
        if (indirect) {
            const indexed = /^(IX|IY)(?:\s*([+-])\s*(.*))?$/i.exec(body);
            if (indexed && mnemonic !== 'JP') {
                const [, reg, sign, offset] = indexed;
                if (sign && !offset) throw new AsmZ80Error('ASM_OPERAND', 'missing index displacement', loc);
                expressions.push(sign === '-' ? '-' + offset : offset ?? '0');
                return '(' + reg.toUpperCase() + '+d)';
            }
        }
        if (isZ80Reserved(body)) return indirect ? '(' + body.toUpperCase() + ')' : body.toUpperCase();
        if (/^(?:BC|DE|HL|SP|IX|IY)\s*[-+]/i.test(body)) {
            throw new AsmZ80Error('ASM_MODE', 'invalid register displacement', loc);
        }
        expressions.push(body);
        return indirect ? '(?)' : '?';
    }).join(',');
    const mode = syntax[mnemonic][pattern];
    if (mode === undefined) throw new AsmZ80Error('ASM_MODE', 'unsupported ' + mnemonic + ' operands', loc);
    return {mnemonic, mode, expressions, size: forms[mnemonic][mode].bytes.length, ...loc};
}

const limits = {n: 255, nn: 65535, e: 65535, d: 127, im: 2, bit: 7, v: 56};

/**
 * Encode resolved values in expression order. Relative operands are absolute
 * destination addresses. Only the branch base may wrap over the 64 KiB edge.
 * @returns {Uint8Array}
 */
export function encodeZ80(instruction) {
    const {mnemonic, mode, values = [], pc = 0} = instruction;
    if (!forms[mnemonic]) throw new AsmZ80Error('ASM_MNEMONIC', 'unknown Z80 mnemonic', instruction);
    const encoding = forms[mnemonic][mode];
    if (!encoding) throw new AsmZ80Error('ASM_MODE', 'unsupported ' + mnemonic + ' mode', instruction);
    const {fields, bytes} = encoding;
    if (!Number.isInteger(pc) || pc < 0 || pc + bytes.length > 0x10000) {
        throw new AsmZ80Error('ASM_PC', 'instruction outside 64 KiB address space', instruction);
    }
    if (!Array.isArray(values) || values.length !== fields.length) {
        throw new AsmZ80Error('ASM_OPERAND', 'expected ' + fields.length + ' resolved values', instruction);
    }
    const resolved = {};
    let selector;
    for (const [i, field] of fields.entries()) {
        const value = values[i];
        const limit = limits[field];
        const min = field === 'd' ? -128 : 0;
        if (!Number.isInteger(value) || value < min || value > limit) {
            throw new AsmZ80Error('ASM_RANGE', `${field} needs an integer in ${min}..${limit}`, instruction);
        }
        if (field === 'nn') {
            resolved.lo = value & 255;
            resolved.hi = value >> 8;
        } else if (field === 'e') {
            const delta = (value - pc - bytes.length) << 16 >> 16;
            if (delta < -128 || delta > 127) {
                throw new AsmZ80Error('ASM_BRANCH', `branch offset ${delta} outside -128..127`, instruction);
            }
            resolved.e = delta & 255;
        } else if (field === 'v') {
            if (value % 8) throw new AsmZ80Error('ASM_RANGE', 'RST vector must be a multiple of 8', instruction);
            selector = value / 8;
        } else if (field === 'im' || field === 'bit') {
            selector = value;
        } else resolved[field] = value & 255;
    }
    return Uint8Array.from(bytes, part => Array.isArray(part) ? part[selector] :
        typeof part === 'number' ? part : resolved[part]);
}
