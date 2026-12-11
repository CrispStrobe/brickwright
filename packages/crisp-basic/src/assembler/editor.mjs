// SPDX-License-Identifier: BSD-3-Clause
// Lex incomplete records without asking the compiler to accept the whole file.
// All offsets are zero-based UTF-16 positions in the physical editor buffer.
import {NMOS6502_FORMS, W65C02_FORMS} from './bw-board/m6502-asm.js';
import {isZ80Reserved, parseZ80Instruction, Z80_FORMS} from './bw-board/z80-asm.js';
import {Z80} from './bw-board/z80.js';
import {NMOS6502} from './bw-board/nmos6502.js';
import {W65C02} from './bw-board/w65c02.js';

const directives = ['OPT', 'EQUB', 'EQUW', 'EQUD', 'EQUS'];
// These instructions can be encoded, but a bounded CALL/USR guest has no
// source of interrupts or resets to wake it. Keep help for explicit uses.
const unavailableInGuest = new Set(['WAI', 'STP']);
const unavailableZ80 = new Set(['RST', 'HALT', 'RETI', 'RETN', 'IN', 'OUT', 'INI', 'IND', 'INIR', 'INDR',
    'OUTI', 'OUTD', 'OTIR', 'OTDR']);
function profile(forms, CPU, unavailable = unavailableInGuest) {
    const opcodes = [...Object.keys(forms), ...directives].sort();
    return {forms, CPU, opcodes, completions: opcodes.filter(name => !unavailable.has(name)), timings: new Map()};
}
const nmos = profile(NMOS6502_FORMS, NMOS6502);
const cmos = profile(W65C02_FORMS, W65C02);
const z80 = profile(Z80_FORMS, Z80, unavailableZ80);
const select = options => options?.assembler === 'z80' ? z80 : options?.assembler === 'w65c02' ? cmos : nmos;

const keywords = new Set('MODE VDU CLS CLG COLOUR GCOL MOVE DRAW PLOT ORIGIN TIME POINT GET GET$ INKEY INKEY$ POS VPOS TAB DIM PRINT INPUT FOR TO STEP NEXT REM END LET AND OR EOR NOT DIV MOD CALL USR IF THEN ELSE LEN ASC CHR$'.split(' '));
const pattern = /"(?:[^"\n]|"")*"?|\.?[a-z_]\w*[%$]?|&[\da-f]+|\d+|\s+|./gi;
const syntax = {imp: 'implied', acc: 'A', imm: '#n', zp: '&nn', zpx: '&nn,X', zpy: '&nn,Y',
    abs: '&nnnn', abx: '&nnnn,X', aby: '&nnnn,Y', ind: '(&nnnn)', izx: '(&nn,X)', izy: '(&nn),Y', rel: 'label',
    iax: '(&nnnn,X)', zpi: '(&nn)', zpr: '&nn,label'};

export function scanAssembly(source, options = {}) {
    const target = select(options);
    let assembly = false, offset = 0;
    const labels = new Map();
    const rows = source.split('\n').map((record, index) => {
        const tokens = [], inside = assembly;
        let head = true;
        for (const match of record.matchAll(pattern)) {
            let [text] = match;
            const name = text.toUpperCase(), start = offset + match.index;
            let kind = '';
            if (/^\s/.test(text)) continue;
            if ((assembly && text === ';') || (!assembly && head && text.startsWith('REM'))) {
                tokens.push({kind: 'comment', text: record.slice(match.index), start});
                break;
            }
            if (text === '[' || text === ']') {
                assembly = text === '[';
                kind = 'bracket';
            } else if (text.startsWith('"')) kind = 'string';
            else if (/^[0-9&]/.test(text)) kind = 'number';
            else if (assembly && head && text.startsWith('.')) {
                kind = 'label';
                labels.set(text.slice(1), index + 1);
            } else if (assembly && head && target.opcodes.includes(name)) kind = 'opcode';
            else if (assembly && target === z80 && !head && isZ80Reserved(text)) kind = 'register';
            else if (!assembly && keywords.has(name)) kind = 'keyword';
            else if (/^[a-z_]/i.test(text)) kind = 'name';
            tokens.push({text, start, kind});
            head = text === ':' || kind === 'bracket' || kind === 'label' ||
                (tokens.length === 1 && kind === 'number');
        }
        const row = {inside, tokens, offset, record};
        offset += record.length + 1;
        return row;
    });
    return target === nmos ? {rows, labels} : {rows, labels, assembler: options.assembler};
}

export function assemblyContext(scan, position) {
    const {rows, labels} = scan;
    const {forms, completions} = select(scan);
    const row = rows.find(r => position <= r.offset + r.record.length);
    if (!row) return null;
    let active = row.inside, opcode, prefix = '', start = position, end = position;
    for (const token of row.tokens) {
        if (token.start >= position) break;
        const upper = token.text.toUpperCase();
        const edge = token.start + token.text.length;
        if (token.kind === 'comment' || (token.kind === 'string' && position <= edge)) return null;
        if (token.kind === 'bracket') active = token.text === '[';
        if (!active || token.text === ':' || token.kind === 'bracket') opcode = undefined;
        if (token.kind === 'opcode') opcode = upper;
        if (position <= edge && ['name', 'opcode'].includes(token.kind)) {
            start = token.start;
            end = edge;
            prefix = upper.slice(0, position - start);
            if (token.kind === 'opcode') opcode = undefined;
        }
    }
    if (!active) return null;
    const candidates = opcode ? [...labels.keys()] : completions;
    return {start, end, opcode: opcode ?? (Object.hasOwn(forms, prefix) ? prefix : undefined),
        items: candidates.filter(name => name.toUpperCase().startsWith(prefix))};
}

// Probe the selected core, varying the status flags (including decimal),
// the tested zero-page bits and whether indexing or branching crosses a page.
function cycles({CPU, timings}, op, mode) {
    if (!timings.has(op)) {
        const costs = [];
        const bitBranch = mode === 'zpr';
        for (const p of [0, 0xcb]) for (const index of [0, 1]) {
            // A taken branch with offset +1 crosses only when the PC after
            // fetching the entire instruction (three bytes for BBR/BBS) ends in FF.
            const pc = index ? (bitBranch ? 0x20fc : 0x20fd) : 0x2000;
            const cpu = new CPU({
                read(a) {
                    if (a === pc) return op;
                    if (a === pc + 1) return mode === 'rel' ? 1 : 255;
                    if (a === pc + 2 && bitBranch) return 1;
                    if (a === 255) return bitBranch && !p ? 0 : 255;
                    return 0;
                },
                write() {}
            });
            Object.assign(cpu, {pc, p, x: index, y: index, cycles: 0});
            cpu.step();
            costs.push(cpu.cycles);
        }
        const min = Math.min(...costs), max = Math.max(...costs);
        timings.set(op, min === max ? String(min) : min + '–' + max);
    }
    return timings.get(op);
}
// Each probe retires one instruction. Vary every condition code, B for
// DJNZ, and BC and the comparison byte for both block-repeat paths.
function z80Cycles(bytes) {
    const key = bytes.join(',');
    if (!z80.timings.has(key)) {
        const costs = [];
        for (const [bc, f, a] of [[1, 0, 0], [0x100, 255, 0], [0x200, 0, 1]]) {
            const cpu = new Z80({read: addr => bytes[addr - 0x2000] ?? 0, write() {}});
            Object.assign(cpu, {pc: 0x2000, bc, f, a, sp: 0xfffc});
            costs.push(cpu.step());
        }
        const min = Math.min(...costs), max = Math.max(...costs);
        z80.timings.set(key, min === max ? String(min) : min + '–' + max);
    }
    return z80.timings.get(key);
}

function z80Help(name, instruction) {
    let selected;
    if (instruction) {
        // Still show the alternatives while the user is typing an operand.
        try { selected = parseZ80Instruction(instruction); } catch { /* incomplete */ }
        if (selected?.mnemonic !== name) selected = undefined;
    }
    const result = [];
    for (const [mode, {bytes, fields}] of Object.entries(Z80_FORMS[name])) {
        if (selected && mode !== selected.mode) continue;
        const variants = bytes.find(Array.isArray);
        const field = fields.find(key => ['bit', 'im', 'v'].includes(key));
        const selector = selected?.expressions[fields.indexOf(field)];
        const number = selector && /^(?:&[0-9a-f]+|[0-9]+)$/i.test(selector)
            ? Number(selector.replace('&', '0x')) : null;
        for (let i = 0; i < (variants?.length ?? 1); i++) {
            const variant = field === 'v' ? i * 8 : i;
            if (variants && number !== null && variant !== number) continue;
            const form = bytes.map(part => Array.isArray(part) ? part[i] : part);
            const encoding = form.map(part => typeof part === 'string' ? part :
                part.toString(16).toUpperCase().padStart(2, '0')).join(' ');
            const syntax = variants ? mode.replace(field, variant) : mode || 'implied';
            result.push({syntax, encoding, cycles: z80Cycles(form.map(part => typeof part === 'number' ? part : 0)),
                ...(unavailableZ80.has(name) && {guest: false})});
        }
    }
    return result;
}

export function instructionHelp(name, options = {}) {
    const target = select(options);
    if (!Object.hasOwn(target.forms, name)) return [];
    if (target === z80) return z80Help(name, options.instruction);
    return Object.entries(target.forms[name]).map(([mode, opcode]) => ({
        syntax: syntax[mode], opcode, cycles: cycles(target, opcode, mode),
        ...(unavailableInGuest.has(name) && {guest: false})
    }));
}
