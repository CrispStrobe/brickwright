// SPDX-License-Identifier: BSD-3-Clause
import {parseCompilerSource, CompileError} from '../compiler/index.mjs';
import {data, instructionFromId} from './format.mjs';
import {encode6502, encodeW65C02, resolve6502Mode, resolveW65C02Mode} from './bw-board/m6502-asm.js';
import {readObject, writeObject} from './ack-6502.mjs';

const reserved = name => name === 'P%' || name === 'O%';
const identifier = name => typeof name === 'string' && /^[A-Za-z_][A-Za-z0-9_]*%?$/.test(name) && !reserved(name);

/** Assemble a static BASIC unit. The result is an ACK relocatable object, not
 * a WASM guest. No source expressions are evaluated by executing BASIC. */
export function assembleStatic6502(source, {filename = 'main.bas', assembler = 'nmos6502', imports = []} = {}) {
    if (assembler !== 'nmos6502' && assembler !== 'w65c02') throw new TypeError('Expected nmos6502 or w65c02');
    const cmos = assembler === 'w65c02';
    const encode = cmos ? encodeW65C02 : encode6502;
    const resolve = cmos ? resolveW65C02Mode : resolve6502Mode;
    const {main, prepared} = parseCompilerSource(source, {filename, assembler});
    const fail = (at, message, code = 'asm-static-dynamic') => {
        throw new CompileError(message, at, filename, code);
    };
    if (!Array.isArray(imports) || !imports.every(name => identifier(name) && !prepared.assemblyLabels.has(name)) ||
        new Set(imports).size !== imports.length) throw new TypeError('Invalid or conflicting 6502 import');
    const declared = new Set(imports), used = new Set(), constants = new Map(), labels = new Map();
    const text = [], branches = [], relocations = [];
    const integer = (value, t) => {
        if (!Number.isInteger(value) || value < -2147483648 || value > 2147483647)
            fail(t, 'Static arithmetic needs signed 32-bit integers', 'asm-static-range');
        return {value};
    };
    // The only symbolic form is symbol + constant. A reference to an
    // undeclared BASIC variable must never silently become a linker import.
    function fold(e) {
        const {t} = e;
        if (e.kind === 'number') return integer(Number(e.value), t);
        if (e.kind === 'variable' && !e.indices) {
            if (constants.has(e.name)) return integer(constants.get(e.name), t);
            if (prepared.assemblyLabels.has(e.name) || declared.has(e.name)) return {symbol: e.name, value: 0};
        }
        if (e.kind === 'unary' && (e.op === '-' || e.op === '+')) {
            const term = fold(e.value);
            if (e.op === '+') return term;
            if (!term.symbol) return integer(-term.value, t);
        }
        if (e.kind === 'binary') {
            const left = fold(e.left), right = fold(e.right);
            if (!left.symbol && !right.symbol) {
                if (e.op === '+') return integer(left.value + right.value, t);
                if (e.op === '-') return integer(left.value - right.value, t);
                if (e.op === '*') return integer(left.value * right.value, t);
            }
            if (e.op === '+' && !!left.symbol !== !!right.symbol)
                return {symbol: left.symbol || right.symbol, ...integer(left.value + right.value, t)};
        }
        fail(t, 'Static assembly needs an integer constant or declared label plus offset');
    }
    function absolute(e) {
        const term = fold(e);
        if (term.symbol) fail(e.t, 'Expected an integer constant');
        return term.value;
    }
    function fixup(term, offset, t) {
        if (!term.symbol) return;
        if (term.value < 0 || term.value > 65535) fail(t, 'Expected a 16-bit addend', 'asm-static-range');
        if (declared.has(term.symbol)) used.add(term.symbol);
        relocations.push({symbol: term.symbol, offset});
    }
    function checkedEncode(form, t) {
        try { return encode(form); }
        catch (error) { fail(t, error.message, error.code); }
    }
    function emit({t, value, branchTarget}) {
        if (t.id === data.EQUS) {
            if (value.kind !== 'string' || /[^\x00-\xff]/.test(value.value)) fail(t, 'EQUS needs a byte string literal');
            for (const ch of value.value) text.push(ch.charCodeAt(0));
            return;
        }
        const operand = value ? fold(value) : {};
        if (t.id < 0) {
            if (operand.symbol && t.id !== data.EQUW) fail(t, 'Only EQUW accepts an address', 'asm-static-width');
            const width = -t.id;
            if (width < 4 && (operand.value < 0 || operand.value >= 2 ** (8 * width)))
                fail(t, 'Data value out of range', 'asm-static-range');
            fixup(operand, text.length, t);
            for (let i = 0; i < width; ++i) text.push(operand.value >>> (8 * i) & 255);
            return;
        }
        const pc = text.length;
        const form = {...instructionFromId(t.id, cmos), pc, line: t.line, column: t.column};
        const relative = form.mode === 'rel', bit = form.mode === 'zpr';
        if (relative || bit) {
            const target = bit ? fold(branchTarget) : operand;
            if (!target.symbol || declared.has(target.symbol)) fail(t, 'Branch requires a local label', 'asm-static-branch');
            branches.push({form, target, t});
            if (bit) form.target = (pc + 3) & 65535;
        }
        if (!relative && operand.symbol) {
            // Pick the wide opcode before assigning the addend, even if the
            // section happens to link in zero page.
            form.mode = resolve(form);
            if (!['abs', 'abx', 'aby', 'ind', 'iax'].includes(form.mode))
                fail(t, 'A relocatable operand needs a 16-bit address', 'asm-static-width');
            fixup(operand, pc + 1, t);
        }
        form.value = relative ? (pc + 2) & 65535 : operand.value;
        text.push(...checkedEncode(form, t));
    }
    let started = false;
    for (const row of main) {
        const {t, kind, variable} = row;
        if (kind === 'noop' && t.kind === 'eol') continue;
        if (!started && kind === 'assign' && row.op === '=' && !variable.indices &&
            identifier(variable.name) && variable.name.endsWith('%') &&
            !declared.has(variable.name) && !prepared.assemblyLabels.has(variable.name) && !constants.has(variable.name)) {
            constants.set(variable.name, absolute(row.value));
            continue;
        }
        if (kind !== 'guest-asm') fail(t, 'Static units accept leading integer constants and assembly blocks only');
        started = true;
        if (t.action === 'label') {
            if (reserved(t.label)) fail(t, 'P% and O% are reserved', 'asm-static-label');
            labels.set(t.label, text.length);
        }
        if (t.action === 'opt' && absolute(row.value) !== 2) fail(t, 'Only checked OPT 2 is available in static units');
        if (t.action === 'emit') emit(row);
        if (text.length > 65536) fail(t, 'Static section exceeds 64 KiB', 'asm-static-range');
    }
    if (!text.length || [...labels.values()].some(offset => offset >= text.length))
        fail(main.at(-1)?.t, 'Empty section or label past the last byte', 'asm-static-label');
    for (const {form, target, t} of branches) {
        const address = labels.get(target.symbol) + target.value;
        if (!(address >= 0 && address < text.length)) fail(t, 'Branch leaves section', 'asm-static-branch');
        const key = form.mode === 'rel' ? 'value' : 'target';
        const bytes = checkedEncode({...form, [key]: address}, t);
        text[form.pc + bytes.length - 1] = bytes.at(-1);
    }
    return writeObject(assembler, text, labels, used, relocations);
}

/** Link the ACK subset emitted above at a requested address. */
export function linkStatic6502(objects, {origin = 0x8000} = {}) {
    if (!Array.isArray(objects) || !objects.length) throw new TypeError('Expected at least one 6502 object');
    if (!Number.isInteger(origin) || origin < 0 || origin > 65535) throw new RangeError('Invalid 6502 origin');
    const modules = objects.map(readObject), assembler = modules[0].assembler, symbols = new Map();
    let end = origin;
    for (const module of modules) {
        if (module.assembler !== assembler) throw new TypeError('Cannot mix 6502 profiles');
        for (const [name, offset] of module.labels) {
            if (symbols.has(name)) throw new Error('Duplicate 6502 symbol ' + name);
            symbols.set(name, end + offset);
        }
        end += module.text.length;
        if (end > 65536) throw new RangeError('Linked text exceeds 64 KiB');
    }
    const bytes = new Uint8Array(end - origin), view = new DataView(bytes.buffer);
    let start = 0;
    for (const module of modules) {
        bytes.set(module.text, start);
        for (const name of module.imports) if (!symbols.has(name)) throw new Error('Undefined 6502 symbol ' + name);
        for (const {offset, symbol, addend} of module.relocations) {
            const address = symbols.get(symbol) + addend;
            if (address > 65535) throw new RangeError('6502 relocation overflow for ' + symbol);
            view.setUint16(start + offset, address, true);
        }
        start += module.text.length;
    }
    return {assembler, origin, symbols, bytes};
}

/** Fixed Eater ROM layout. Reset calls the exported entry, then spins.
 * Supply machine code only, with no dependency on a BASIC runtime. */
export function buildEater6502Rom(objects, {entry = 'entry'} = {}) {
    if (!identifier(entry)) throw new TypeError('Invalid 6502 entry name');
    const {assembler} = readObject(objects[0]);
    const startup = assembleStatic6502(`[OPT 2
.cb_reset SEI:CLD:LDX #255:TXS
JSR ${entry}
.cb_exit JMP cb_exit
.cb_irq RTI
]`, {assembler, imports: [entry], filename: 'startup.bas'});
    const {bytes, symbols} = linkStatic6502([startup, ...objects]);
    if (bytes.length > 0x7ffa) throw new RangeError('Eater ROM overlaps interrupt vectors');
    const rom = new Uint8Array(32768).fill(255);
    rom.set(bytes);
    const view = new DataView(rom.buffer);
    for (const offset of [0x7ffa, 0x7ffc, 0x7ffe])
        view.setUint16(offset, symbols.get(offset === 0x7ffc ? 'cb_reset' : 'cb_irq'), true);
    const startupBytes = readObject(startup).text.length;
    return {assembler, rom, symbols, startup, resources: {
        routineBytes: bytes.length - startupBytes, startupBytes, vectorBytes: 6,
        usedRomBytes: bytes.length + 6, imageBytes: rom.length
    }};
}
