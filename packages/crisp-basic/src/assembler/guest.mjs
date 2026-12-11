// SPDX-License-Identifier: BSD-3-Clause
import {encode6502, resolve6502Mode, encodeW65C02, resolveW65C02Mode} from './bw-board/m6502-asm.js';
import {createNMOS6502Call, createW65C02Call} from './bw-board/nmos6502-guest.js';
import {createZ80Call} from './bw-board/z80-guest.js';
import {encodeZ80} from './bw-board/z80-asm.js';
import {CALL_TABLE} from './arguments.mjs';
import {instructionFromId, z80InstructionFromId, data, guestModules} from './format.mjs';

// All arguments and results are WASM i32. No pointer in this ABI denotes
// WASM linear memory. RAM and the source map belong to one BASIC run.
export const guestArity = Object.freeze({alloc: 1, load: 3, store: 4, emit: 9, call: 6});
const cmosArity = Object.freeze({...guestArity, emit: 10});
export function guestImportArity({module, name}) {
    const table = module === guestModules.nmos6502 || module === guestModules.z80 ? guestArity :
        module === guestModules.w65c02 ? cmosArity : null;
    return table && Object.hasOwn(table, name) ? table[name] : undefined;
}
const start = 0x2000;
function address(n, size) {
    if (!Number.isInteger(n) || n < 0 || n + size > 65536)
        throw new RangeError('Address outside guest memory');
    return n;
}
function scalar(n, width) {
    if (width !== 1 && width !== 4) throw new RangeError('Expected a byte or a 32-bit word');
    return address(n, width);
}
function directive(id, n) {
    if (id === data.EQUB && n >= 0 && n <= 255) return Uint8Array.of(n);
    if (id === data.EQUW && n >= 0 && n <= 65535) return Uint8Array.of(n, n >>> 8);
    if (id === data.EQUD) return Uint8Array.of(n, n >>> 8, n >>> 16, n >>> 24);
    throw new RangeError('Data directive or operand out of range');
}

export function createGuest6502({assembler = 'nmos6502', mos, machine, onAssembly, onGuestStep, onGuestCall, maxInstructions, trace = false} = {}) {
    if (assembler !== 'nmos6502' && assembler !== 'w65c02') throw new TypeError('Unknown assembler profile');
    const cmos = assembler === 'w65c02';
    const startCPU = cmos ? createW65C02Call : createNMOS6502Call;
    const encode = cmos ? encodeW65C02 : encode6502;
    const resolve = cmos ? resolveW65C02Mode : resolve6502Mode;
    function instruction(id, pc, opt, value, deferred, line, column, target) {
        const form = {...instructionFromId(id, cmos), line, column, pc};
        if (form.mode === 'zpr') form.target = opt & 2 ? target : (pc + 3) & 65535;
        if (form.mode !== 'imp' && form.mode !== 'acc') {
            // A forward target can be unresolved on OPT 0/1. Retain
            // the full width for direct addresses until pass two.
            if (deferred && !(opt & 2)) {
                form.mode = resolve(form);
                value = 0;
            }
            form.value = form.mode === 'rel' && !(opt & 2) ? (pc + 2) & 65535 : value;
        }
        return encode(form);
    }
    const guest = createGuestRuntime({startCPU, instruction, mos, machine, retainId: !cmos,
        onAssembly, onGuestStep, onGuestCall, maxInstructions, trace});
    const {beginCall, call, ...memory} = guest;
    // Preserve the fixed register order on the 6502 API and both WASM ABIs.
    return {...memory,
        call: (pc, a, x, y, c, line) => call(pc, {a, x, y, c}, line),
        beginCall: (pc, a, x, y, c, line) => beginCall(pc, {a, x, y, c}, line)};
}

// Z80 ABI 3 uses the fifth and sixth emit arguments for the two
// independently resolved operands. Relative jumps always use logical P%.
export function createCompiledGuest(options) {
    if (options.assembler !== 'z80') return createGuest6502(options);
    function instruction(id, pc, opt, first, second, line, column) {
        const form = z80InstructionFromId(id);
        const values = [first, second].slice(0, form.fields.length);
        if (!(opt & 2) && form.fields[0] === 'e') values[0] = (pc + form.size) & 65535;
        return encodeZ80({...form, pc, line, column, values});
    }
    const {call, alloc, load, store, emit} = createGuestRuntime({
        ...options, startCPU: createZ80Call, instruction, retainId: false
    });
    return {alloc, load, store, emit,
        call: (pc, af, bc, de, hl, line) => call(pc, {af, bc, de, hl, ix: CALL_TABLE, iy: pc}, line)};
}

// The CPU owns instruction encoding and execution. Every profile gets the
// same DIM, guest memory, source map and suspend/resume semantics.
export function createGuestRuntime({startCPU, instruction, mos, machine, retainId = false,
    onAssembly, onGuestStep, onGuestCall, maxInstructions, trace = false}) {
    for (const fn of [onAssembly, onGuestStep, onGuestCall])
        if (fn !== undefined && typeof fn !== 'function') throw new TypeError('Expected a guest callback');
    // Reserve the maximum video aperture in every Electron mode. Changing
    // mode while a program runs must never invalidate a DIM allocation.
    const end = machine ? 0x3000 : 0x8000;
    const memory = machine?.memory ?? new Uint8Array(65536);
    const view = new DataView(memory.buffer);
    const source = new Map();
    const allocations = [];
    // Allocations are contiguous and ascend. An instruction or directive
    // must fit entirely inside its destination block.
    function allocation(p) {
        let lo = 0, hi = allocations.length;
        while (lo < hi) {
            const mid = (lo + hi) >>> 1;
            if (allocations[mid][1] <= p) lo = mid + 1;
            else hi = mid;
        }
        return p >= start ? allocations[lo] : undefined;
    }
    let top = start, activeCPU;

    function alloc(last) {
        if (!Number.isInteger(last) || last < 0 || last >= end - top)
            throw new RangeError('DIM exceeds guest arena');
        const base = top;
        top += last + 1;
        allocations.push([base, top]);
        return base;
    }
    function load(base, offset, width) {
        const p = scalar(base + offset, width);
        if (p === 0xfc00 && width === 4 && machine?.starter) return machine.starter.read();
        if (machine && p + width > 0x8000) {
            let result = 0;
            for (let i = 0; i < width; i++) result |= machine.read(p + i) << (i * 8);
            return result;
        }
        return width === 1 ? memory[p] : view.getInt32(p, true);
    }
    function store(base, offset, width, value) {
        const p = scalar(base + offset, width);
        if (p === 0xfc00 && width === 4 && machine?.starter) return machine.starter.write(value);
        if (machine && p + width > 0x3000) {
            for (let i = 0; i < width; i++) machine.write(p + i, (value >>> (i * 8)) & 255);
        } else if (width === 1) memory[p] = value;
        else view.setInt32(p, value, true);
        return 0;
    }
    function emit(id, pc, dest, opt, value, deferred, line, basicLine, column, target) {
        try {
            if (opt < 0 || opt > 7) throw new RangeError('Expected OPT 0 to 7');
            let bytes;
            if (typeof id === 'number' && id < 0) bytes = directive(id, value);
            else {
                bytes = instruction(id, pc, opt, value, deferred, line, column, target);
                if (!retainId) id = bytes[0];
            }
            address(pc, bytes.length);
            address(dest, bytes.length);
            const block = allocation(dest);
            if (!block || dest + bytes.length > block[1])
                throw new RangeError('Assembler output outside DIM arena');
            memory.set(bytes, dest);
            const row = {pc, dest, opt, line, basicLine, column, bytes, id};
            if (trace || onGuestStep) source.set(dest, row);
            onAssembly?.({...row, bytes: bytes.slice()});
            return bytes.length;
        } catch (error) {
            throw Object.assign(new Error('Assembly at line ' + line + ':' + column +
                ' (BASIC ' + basicLine + '): ' + error.message),
            {line, basicLine, column, code: error.code ?? 'asm-output'});
        }
    }
    function startCall(pc, registers, line) {
        if ((pc < start || pc >= top) && !mos?.services.has(pc)) throw new RangeError('Guest entry outside DIM arena at line ' + line);
        return startCPU({...registers, memory, machine, pc, maxInstructions, executable: allocations,
            cooperative: !!mos?.beforeService, services: mos?.services});
    }
    function mapped(step, line) {
        const row = source.get(step.before.pc);
        const current = row && row.bytes.length === step.bytes.length &&
            row.bytes.every((v, i) => v === step.bytes[i]);
        return {...step, line, source: current ? {...row, bytes: row.bytes.slice()} : null};
    }
    function finish(result, pc, line) {
        mos?.advance(result.cycles);
        onGuestCall?.({...result, entry: pc, line, memory: memory.slice()});
        return result.result;
    }
    function call(pc, registers, line) {
        const cpu = startCall(pc, registers, line);
        return finish(cpu.run(onGuestStep && (step => onGuestStep(mapped(step, line)))), pc, line);
    }
    // A source interpreter can suspend the caller and the actual CPU together.
    // The compiled host keeps its synchronous fast path.
    function* beginCall(pc, registers, line) {
        const cpu = startCall(pc, registers, line);
        activeCPU = cpu;
        for (;;) {
            if (mos?.beforeService) {
                const here = cpu.snapshot();
                if (mos.services.has(here.pc) && !(machine.irq && !(here.p & 4)))
                    yield* mos.beforeService(here);
            }
            const step = cpu.step(), done = step.after.done;
            if (done) activeCPU = undefined;
            yield mapped(step, line);
            if (done) return finish(cpu.snapshot(), pc, line);
        }
    }
    // The caller validates source syntax. Verify every target against the
    // actual emitted bytes before changing even the first operand.
    function patchImmediates(changes) {
        const pending = [];
        for (const {line, id, before, value} of changes) {
            const matches = [...source.values()].filter(row => row.line === line);
            if (matches.length !== 1) throw new Error('Expected one assembled instruction on line ' + line);
            const [row] = matches;
            if (row.id !== id || row.bytes.length !== 2 || row.bytes[1] !== before ||
                !row.bytes.every((byte, i) => memory[row.dest + i] === byte))
                throw new Error('Assembly has changed in memory on line ' + line);
            pending.push({row, value});
        }
        for (const {row, value} of pending) {
            row.bytes[1] = memory[row.dest + 1] = value;
            onAssembly?.({...row, bytes: row.bytes.slice()});
        }
    }
    return {alloc, load, store, emit, call, beginCall, patchImmediates, renew: () => activeCPU?.renew?.(), copyMemory() {
        const copy = memory.slice();
        // Inspect bus reads except in the ULA page, where we retain the last write.
        if (machine) for (let p = 0x8000; p < 65536; p++) {
            if ((p >> 8) !== 0xfe) copy[p] = machine.read(p);
        }
        return copy;
    }};
}
