// SPDX-License-Identifier: BSD-3-Clause
// LLVM-14, the linked ELF from one CrispLLVM -O0 -gdwarf-4 compilation.
// Clang names the editor unit relative to /src. Never map a runtime or
// #line file by suffix, or a stop before a function has established its frame.
import {firmwareLineDebugInfo, sourceDigest} from '../code-debug-info.js';
import {riscvImageText, riscvInstructionLength} from './riscv-source-machine.js';

const check = ok => {
    if (!ok) throw new Error('invalid or unsupported RV32 DWARF');
};
const utf8 = new TextDecoder('utf-8', {fatal: true});

// A reader owns one section or one length-delimited record. No DWARF
// offset can move a cursor into a different section of the ELF.
function cursor (bytes) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
    let at = 0;
    const number = size => {
        const value = size === 1 ? view.getUint8(at) : size === 2 ? view.getUint16(at, true) : view.getUint32(at, true);
        at += size;
        return value;
    };
    const take = n => {
        check(n >= 0 && at + n <= bytes.length);
        at += n;
        return bytes.subarray(at - n, at);
    };
    const string = () => {
        let n = 0;
        while (n <= 4096 && bytes[at + n] !== 0) n++;
        check(n <= 4096);
        return utf8.decode(take(n + 1).subarray(0, n));
    };
    const leb = (signed = false) => {
        let value = 0;
        for (let power = 1; power <= 0x10000000; power *= 128) {
            const b = number(1);
            value += (b & 127) * power;
            if (!(b & 128)) return signed && (b & 64) ? value - power * 128 : value;
        }
        throw new Error('oversize DWARF integer');
    };
    return {number, take, string, leb, get pos () { return at; }, get more () { return at < bytes.length; }};
}

// The image loader has already validated the ELF header and program headers.
// Only file-backed executable sections can own a stopping instruction.
function sections (elf) {
    const view = new DataView(elf.buffer, elf.byteOffset, elf.length);
    const start = view.getUint32(32, true);
    const count = view.getUint16(48, true);
    check(view.getUint16(46, true) === 40 && count <= 512 && start + 40 * count <= elf.length);
    const field = (i, off) => view.getUint32(start + i * 40 + off, true);
    const data = i => {
        const offset = field(i, 16);
        const end = offset + field(i, 20);
        check(i < count && end <= elf.length);
        return elf.subarray(offset, end);
    };
    const names = data(view.getUint16(50, true));
    const debug = new Map();
    const code = [];
    for (let i = 1; i < count; i++) {
        const name = cursor(names.subarray(field(i, 0))).string();
        if (name.startsWith('.debug_')) {
            check(!debug.has(name) && field(i, 20) <= 2 ** 20);
            debug.set(name, data(i));
        } else if (field(i, 4) === 1 && (field(i, 8) & 6) === 6) {
            code.push({address: field(i, 12), bytes: data(i)});
        }
    }
    return {debug, code};
}

const AT = {location: 2, name: 3, size: 11, lines: 16, pc: 17, length: 18, dir: 27,
    file: 58, line: 59, encoding: 62, frame: 64, type: 73};
const TAG = {param: 5, block: 11, unit: 17, alias: 22, scalar: 36, fn: 46, local: 52};
const widths = new Map([[1, 4], [5, 2], [6, 4], [11, 1], [12, 1], [19, 4], [23, 4]]);

function readUnit (debug) {
    const info = cursor(debug.get('.debug_info'));
    check(info.number(4) + 4 === debug.get('.debug_info').length && info.number(2) === 4);
    const defs = cursor(debug.get('.debug_abbrev').subarray(info.number(4)));
    check(info.number(1) === 4);
    const forms = new Map();
    for (let id = defs.leb(); id; id = defs.leb()) {
        check(!forms.has(id) && forms.size < 2048);
        const def = {tag: defs.leb(), children: defs.number(1), fields: []};
        for (;;) {
            const key = defs.leb();
            const form = defs.leb();
            if (!key && !form) break;
            check(def.fields.length < 64 && (key !== AT.length || form === 6));
            def.fields.push([key, form]);
        }
        forms.set(id, def);
    }
    const stringTable = debug.get('.debug_str');
    const value = form => {
        if (widths.has(form)) return info.number(widths.get(form));
        if (form === 14) return cursor(stringTable.subarray(info.number(4))).string();
        if (form === 24) return info.take(info.leb()); // DW_FORM_exprloc
        if (form === 25) return true;
        if (form === 15 || form === 13) return info.leb(form === 13);
        throw new Error('unsupported RV32 DWARF form ' + form);
    };
    const records = new Map();
    const stack = [];
    const functions = [];
    while (info.more) {
        const offset = info.pos;
        const id = info.leb();
        if (!id) { check(stack.length); stack.pop(); continue; }
        const def = forms.get(id);
        check(def && records.size < 32768 && stack.length < 64 && (!records.size || stack.length));
        const item = {tag: def.tag, parent: stack.at(-1)};
        for (const [key, form] of def.fields) item[key] = value(form);
        if (def.children) stack.push(item);
        if (item.tag === TAG.fn && Number.isInteger(item[AT.pc]) && item[AT.length] > 0) {
            item.locals = [];
            functions.push(item);
        }
        records.set(offset, item);
    }
    const unit = records.values().next().value;
    check(!stack.length && unit?.tag === TAG.unit && unit[AT.dir] === '/src' && unit[AT.name] === 'editor.c');
    for (const item of records.values()) {
        if (item.tag !== TAG.param && item.tag !== TAG.local) continue;
        let owner = item.parent;
        while (owner?.tag === TAG.block) owner = owner.parent;
        if (!owner?.locals || owner.locals.length >= 256 || !item[AT.name]) continue;
        let type = records.get(item[AT.type]);
        for (let n = 0; n < 8 && type?.tag === TAG.alias; n++) type = records.get(type[AT.type]);
        // Omit unsupported types and locations without losing the line table.
        if (type?.tag !== TAG.scalar || type[AT.encoding] !== 5 || type[AT.size] !== 4) continue;
        const expr = item[AT.location];
        if (!(expr instanceof Uint8Array) || expr.length < 2) continue;
        const frame = owner[AT.frame];
        const reg = expr[0] === 0x91 && frame?.length === 1 ? frame[0] - 0x50 : expr[0] - 0x70;
        if (reg !== 2 && reg !== 8) continue;
        const operand = cursor(expr.subarray(1));
        const offset = operand.leb(true);
        if (!operand.more) owner.locals.push({item, base: reg === 2 ? 'sp' : 's0', offset});
    }
    return {functions: functions.sort((a, b) => a[AT.pc] - b[AT.pc]), lineOffset: unit[AT.lines]};
}

function statements (debug, lineOffset, lineCount) {
    check(Number.isInteger(lineOffset));
    const section = cursor(debug.get('.debug_line').subarray(lineOffset));
    const program = cursor(section.take(section.number(4)));
    check(program.number(2) === 4);
    const head = cursor(program.take(program.number(4)));
    const minimum = head.number(1);
    check(minimum > 0 && head.number(1) === 1);
    const initial = Boolean(head.number(1));
    const base = (head.number(1) << 24) >> 24;
    const range = head.number(1);
    const first = head.number(1);
    check(first === 13 && range > 0);
    head.take(first - 1);
    const dirs = ['/src'];
    for (let dir = head.string(); dir; dir = head.string()) dirs.push(dir);
    const editor = new Set();
    for (let i = 1; ; i++) {
        const file = head.string();
        if (!file) break;
        const dir = dirs[head.leb()];
        if ((dir === '/src' && file === 'editor.c') || file === '/src/editor.c') editor.add(i);
        head.leb();
        head.leb();
    }
    const rows = [];
    const start = () => ({pc: 0, line: 1, file: 1, stmt: initial, ready: false});
    let state = start();
    const advance = delta => { state.pc += minimum * Math.floor(delta / range); };
    while (program.more) {
        const op = program.number(1);
        if (op === 0) {
            const extended = cursor(program.take(program.leb()));
            const kind = extended.number(1);
            if (kind === 1) {
                check(rows.length < 65536);
                rows.push({pc: state.pc, end: true});
                state = start();
            } else if (kind === 2) state.pc = extended.number(4);
            else check(kind === 4); // discriminator
        } else if (op === 1 || op >= first) {
            if (op !== 1) {
                advance(op - first);
                state.line += base + (op - first) % range;
            }
            check(rows.length < 65536);
            rows.push({...state, authored: editor.has(state.file) && state.line > 0 && state.line <= lineCount});
            state.ready = false;
        } else if (op === 2) state.pc += minimum * program.leb();
        else if (op === 3) state.line += program.leb(true);
        else if (op === 4) state.file = program.leb();
        else if (op === 5 || op === 12) program.leb(); // column or ISA
        else if (op === 6) state.stmt = !state.stmt;
        else if (op === 8) advance(255 - first);
        else if (op === 9) state.pc += program.number(2);
        else if (op === 10) state.ready = true;
    }
    return {rows: rows.sort((a, b) => a.pc - b.pc), editor};
}

const contains = (scope, pc) => scope[AT.pc] <= pc && pc < scope[AT.pc] + scope[AT.length];

function inspect (target, fn, row, editor) {
    if (target.state() !== 'halted') return null;
    const regs = target.regs();
    if (regs.pc !== row.pc || !(regs.sp > 0 && regs.sp <= regs.s0 && regs.s0 <= 0x80000)) return null;
    const variables = [];
    for (const {item, base, offset} of fn.locals) {
        if (!editor.has(item[AT.file]) || (item.tag === TAG.local && !(item[AT.line] < row.line))) continue;
        let scope = item.parent;
        while (scope !== fn && contains(scope, regs.pc)) scope = scope.parent;
        if (scope !== fn) continue;
        const addr = regs[base] + offset;
        if (addr % 4 || addr < regs.sp || addr + 4 > regs.s0) continue;
        const bytes = target.readMem('mem', addr, 4);
        if (!(bytes instanceof Uint8Array) || bytes.length !== 4) continue;
        variables.push({name: item[AT.name], home: 'stack',
            value: new DataView(bytes.buffer, bytes.byteOffset, 4).getInt32(0, true),
            where: 'stack 0x' + addr.toString(16)});
    }
    return {function: fn[AT.name], variables, frames: []};
}

/** Derive stopping sites from the linked executable, after RISC-V relaxation. */
export function riscvLlvmDebugInfo (elf, image, source, identity) {
    if (identity?.digest !== sourceDigest(source)) throw new Error('RV32 source changed during compilation');
    const {debug, code} = sections(elf);
    if (!debug.has('.debug_info')) return null;
    const {functions, lineOffset} = readUnit(debug);
    const {rows, editor} = statements(debug, lineOffset, source.split(/\r\n?|\n/).length);
    const sites = [];
    const stops = new Map();
    let index = 0;
    for (const [i, row] of rows.entries()) {
        const {pc, line} = row;
        if (!row.authored || pc === rows[i + 1]?.pc) continue;
        while (index + 1 < functions.length && functions[index + 1][AT.pc] <= pc) index++;
        const fn = functions[index];
        if (!fn || !contains(fn, pc) || pc % 2 || stops.has(pc)) continue;
        if (row.ready) fn.ready = true;
        // Step Into must recognise a call to an authored function at its
        // entry. Prologues and mid-expression rows are locations only.
        const entry = row.stmt && Boolean(fn.ready);
        const section = code.find(s => pc >= s.address && pc + 2 <= s.address + s.bytes.length);
        if (!section) continue;
        const offset = pc - section.address;
        // DWARF rows describe half-open ranges. Returning from a compressed
        // call can land inside a row, never a second stop at its start.
        const width = riscvInstructionLength(section.bytes[offset]);
        const span = Math.min(rows[i + 1]?.pc ?? pc + width, fn[AT.pc] + fn[AT.length]) - pc;
        if (span < width || span % 2) continue;
        const size = span <= 256 ? span : width;
        const bytes = Array.from(section.bytes.subarray(offset, offset + size));
        if (bytes.length !== size || !image.segments.some(s => pc >= s.addr &&
            bytes.every((b, i) => b === s.bytes[pc - s.addr + i]))) continue;
        sites.push({start: pc, end: pc + size, bytes, line, entry});
        if (entry) stops.set(pc, {fn, row});
    }
    if (!stops.size) return null;
    const info = firmwareLineDebugInfo(sites, {source: identity, imageText: riscvImageText(image),
        authoredFile: 'editor.c', architecture: 'riscv', producer: 'clang-dwarf', imageFormat: 'riscv-image'});
    return Object.freeze({...info, readLocals (target) {
        const stop = stops.get(target.regs().pc);
        return stop ? inspect(target, stop.fn, stop.row, editor) : null;
    }});
}
