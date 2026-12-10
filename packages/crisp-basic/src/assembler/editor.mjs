// SPDX-License-Identifier: BSD-3-Clause
// Lex incomplete records without asking the compiler to accept the whole file.
// All offsets are zero-based UTF-16 positions in the physical editor buffer.
import {NMOS6502_FORMS} from './bw-board/m6502-asm.js';
import {NMOS6502} from './bw-board/nmos6502.js';

const directives = ['OPT', 'EQUB', 'EQUW', 'EQUD', 'EQUS'];
const opcodes = [...Object.keys(NMOS6502_FORMS), ...directives].sort();
const keywords = new Set('DIM PRINT INPUT FOR TO STEP NEXT REM END LET AND OR EOR NOT DIV MOD CALL USR IF THEN ELSE LEN ASC CHR$'.split(' '));
const pattern = /"(?:[^"\n]|"")*"?|\.?[a-z_]\w*[%$]?|&[\da-f]+|\d+|\s+|./gi;
const syntax = {imp: 'implied', acc: 'A', imm: '#n', zp: '&nn', zpx: '&nn,X', zpy: '&nn,Y',
    abs: '&nnnn', abx: '&nnnn,X', aby: '&nnnn,Y', ind: '(&nnnn)', izx: '(&nn,X)', izy: '(&nn),Y', rel: 'label'};

export function scanAssembly(source) {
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
            } else if (assembly && head && opcodes.includes(name)) kind = 'opcode';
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
    return {rows, labels};
}

export function assemblyContext({rows, labels}, position) {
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
    const candidates = opcode ? [...labels.keys()] : opcodes;
    return {start, end, opcode: opcode ?? (Object.hasOwn(NMOS6502_FORMS, prefix) ? prefix : undefined),
        items: candidates.filter(name => name.toUpperCase().startsWith(prefix))};
}

// Measure instruction costs against the pinned CPU. Vary branch conditions
// and the indexed address to exercise both sides of a page crossing.
const timings = new Map();
function cycles(op) {
    if (!timings.has(op)) {
        const costs = [];
        for (const p of [0, 0xc3]) for (const index of [0, 1]) {
            const pc = index ? 0x20fd : 0x2000;
            const cpu = new NMOS6502({read: a => a === pc ? op : a === pc + 1 ? (op % 32 === 16 ? 1 : 255) :
                a === 255 ? 255 : 0, write() {}});
            Object.assign(cpu, {pc, p, x: index, y: index, cycles: 0});
            cpu.step();
            costs.push(cpu.cycles);
        }
        const min = Math.min(...costs), max = Math.max(...costs);
        timings.set(op, min === max ? String(min) : min + '–' + max);
    }
    return timings.get(op);
}
export function instructionHelp(name) {
    if (!Object.hasOwn(NMOS6502_FORMS, name)) return [];
    return Object.entries(NMOS6502_FORMS[name]).map(([mode, opcode]) => ({
        syntax: syntax[mode], opcode, cycles: cycles(opcode)
    }));
}
