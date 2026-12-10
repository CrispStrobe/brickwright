// SPDX-License-Identifier: BSD-3-Clause
import {encode6502, resolve6502Mode} from './bw-board/m6502-asm.js';
import {createNMOS6502Call} from './bw-board/nmos6502-guest.js';
import {instructionFromId, data} from './format.mjs';

// All arguments and results are WASM i32. No pointer in this ABI denotes
// WASM linear memory. RAM and the source map belong to one BASIC run.
export const guestArity = Object.freeze({alloc: 1, load: 3, store: 4, emit: 9, call: 6});
const start = 0x2000, end = 0x8000;
function address(n, size) {
    if (!Number.isInteger(n) || n < 0 || n + size > 65536)
        throw new RangeError('Address outside 6502 memory');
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

export function createGuest6502({onAssembly, onGuestStep, onGuestCall, maxInstructions, trace = false} = {}) {
    for (const fn of [onAssembly, onGuestStep, onGuestCall])
        if (fn !== undefined && typeof fn !== 'function') throw new TypeError('Expected a guest callback');
    const memory = new Uint8Array(65536);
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
    let top = start;

    function alloc(last) {
        if (!Number.isInteger(last) || last < 0 || last >= end - top)
            throw new RangeError('6502 DIM exceeds guest arena');
        const base = top;
        top += last + 1;
        allocations.push([base, top]);
        return base;
    }
    function load(base, offset, width) {
        const p = scalar(base + offset, width);
        return width === 1 ? memory[p] : view.getInt32(p, true);
    }
    function store(base, offset, width, value) {
        const p = scalar(base + offset, width);
        if (width === 1) memory[p] = value;
        else view.setInt32(p, value, true);
        return 0;
    }
    function emit(id, pc, dest, opt, value, deferred, line, basicLine, column) {
        try {
            if (opt < 0 || opt > 7) throw new RangeError('Expected OPT 0 to 7');
            let bytes;
            if (id < 0) bytes = directive(id, value);
            else {
                const form = {...instructionFromId(id), line, column, pc};
                if (form.mode !== 'imp' && form.mode !== 'acc') {
                    // A forward target can be unresolved on OPT 0/1. Retain
                    // the full width for direct addresses until pass two.
                    if (deferred && !(opt & 2)) {
                        form.mode = resolve6502Mode(form);
                        value = 0;
                    }
                    form.value = form.mode === 'rel' && !(opt & 2) ? (pc + 2) & 65535 : value;
                }
                bytes = encode6502(form);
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
    function startCall(pc, a, x, y, c, line) {
        if (pc < start || pc >= top) throw new RangeError('Guest entry outside DIM arena at line ' + line);
        return createNMOS6502Call({memory, pc, a, x, y, c, maxInstructions, executable: allocations});
    }
    function mapped(step, line) {
        const row = source.get(step.before.pc);
        const current = row && row.bytes.length === step.bytes.length &&
            row.bytes.every((v, i) => v === step.bytes[i]);
        return {...step, line, source: current ? {...row, bytes: row.bytes.slice()} : null};
    }
    function finish(result, pc, line) {
        onGuestCall?.({...result, entry: pc, line, memory: memory.slice()});
        return result.result;
    }
    function call(pc, a, x, y, c, line) {
        const cpu = startCall(pc, a, x, y, c, line);
        return finish(cpu.run(onGuestStep && (step => onGuestStep(mapped(step, line)))), pc, line);
    }
    // A source interpreter can suspend the caller and the actual CPU together.
    // The compiled host keeps its synchronous fast path.
    function* beginCall(pc, a, x, y, c, line) {
        const cpu = startCall(pc, a, x, y, c, line);
        for (;;) {
            const step = cpu.step(), done = step.after.done;
            yield mapped(step, line);
            if (done) return finish(cpu.snapshot(), pc, line);
        }
    }
    return {alloc, load, store, emit, call, beginCall, copyMemory: () => memory.slice()};
}
