// SPDX-License-Identifier: MIT
/**
 * Run one guest subroutine on caller-owned flat RAM. The language host owns
 * allocation and source locations. This adapter owns the synthetic caller,
 * register transfer and per-call execution limit. See docs/NMOS6502-GUEST.md.
 */
import {NMOS6502, NMOS6502_OPCODES} from './nmos6502.js';
import {disasm6502} from './w65c02-disasm.js';

const RETURN_PC = 0x0300;
const hex = (n, width = 4) => '$' + n.toString(16).toUpperCase().padStart(width, '0');

// Decode only the documented NMOS set. Fast runs only need the width to
// check the entire instruction before any of its effects take place.
const widths = new Uint8Array(256);
for (const op of NMOS6502_OPCODES) widths[op] = disasm6502(i => i ? 0 : op, 0).length;

export class NMOS6502CallError extends Error {
  constructor(code, message, pc = null, steps = 0) {
    super(pc === null ? message : `${message} at ${hex(pc)} after ${steps} instructions`);
    this.name = 'NMOS6502CallError';
    this.code = code;
    this.pc = pc;
    this.steps = steps;
  }
}

// Snapshot the list of executable allocations independently of the live RAM.
// A fetch must fit in a single [start,end) range, including all operand bytes.
function codeBounds(executable) {
  const invalid = () => new NMOS6502CallError('RANGES', 'Expected disjoint executable [start,end) address ranges');
  if (!Array.isArray(executable) || !executable.length || executable.length > 65536) throw invalid();
  const ranges = Array.from(executable, range => {
    if (!Array.isArray(range) || range.length !== 2) throw invalid();
    const [start, end] = range;
    if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end > 65536 || start >= end) throw invalid();
    return [start, end];
  }).sort((a, b) => a[0] - b[0]);
  if (ranges.some(([start], i) => i && ranges[i - 1][1] > start)) throw invalid();
  return address => {
    let low = 0, high = ranges.length;
    while (low < high) {
      const mid = (low + high) >>> 1;
      const [start, end] = ranges[mid];
      if (address < start) high = mid;
      else if (address >= end) low = mid + 1;
      else return end - address;
    }
    return 0;
  };
}

/**
 * @param {{memory:Uint8Array, pc:number, a?:number, x?:number, y?:number, c?:number,
 *   executable?:number[][], maxInstructions?:number}} options
 * @returns A live call with step(), run([onStep]) and snapshot().
 */
export function createNMOS6502Call({
  memory, pc, a = 0, x = 0, y = 0, c = 0, executable = [[0x2000, 0x8000]], maxInstructions = 100000
} = {}) {
  if (!(memory instanceof Uint8Array) || memory.length !== 65536 ||
      (typeof SharedArrayBuffer !== 'undefined' && memory.buffer instanceof SharedArrayBuffer)) {
    throw new NMOS6502CallError('MEMORY', 'Expected a private 65536-byte Uint8Array for guest RAM');
  }
  if (!Number.isInteger(pc) || pc < 0 || pc > 65535) {
    throw new NMOS6502CallError('ENTRY', 'Expected a 16-bit entry address');
  }
  if (![a, x, y, c].every(Number.isSafeInteger)) {
    throw new NMOS6502CallError('REGISTER', 'Expected integer A, X, Y and carry inputs', pc);
  }
  if (!Number.isInteger(maxInstructions) || maxInstructions < 1 || maxInstructions > 1000000) {
    throw new NMOS6502CallError('BUDGET', 'Expected an instruction limit from 1 to 1000000', pc);
  }
  const remaining = codeBounds(executable);
  if (!remaining(pc)) throw new NMOS6502CallError('ENTRY', 'Entry outside executable guest RAM', pc);

  let steps = 0, done = false, writes = null;
  const read = address => memory[address];
  const cpu = new NMOS6502({read, write(address, value) {
    if (writes) writes.push({address, previous: memory[address], value});
    memory[address] = value;
  }});
  // Model a JSR ending at $02FF. Its stack frame and all guest writes remain
  // in RAM, even on faults. Neither its cycles nor a hardware reset are counted.
  memory[0x1ff] = (RETURN_PC - 1) >>> 8;
  memory[0x1fe] = (RETURN_PC - 1) & 255;
  Object.assign(cpu, {pc, a: a & 255, x: x & 255, y: y & 255, p: 0x20 | (c & 1), s: 0xfd});

  function snapshot() {
    const {pc, a, x, y, p, s, cycles} = cpu;
    const result = done ? (p << 24) | (y << 16) | (x << 8) | a : null;
    return {pc, a, x, y, p, s, cycles, steps, done, result};
  }

  function retire(trace) {
    const {pc, s} = cpu;
    const fault = (code, message) => new NMOS6502CallError(code, message, pc, steps);
    if (done) throw fault('RETURNED', 'Guest call already returned');
    if (steps >= maxInstructions) throw fault('LIMIT', 'Guest instruction limit reached');
    if (memory.length !== 65536) throw fault('MEMORY', 'Guest RAM changed size during the call');
    const available = remaining(pc);
    if (!available) throw fault('FETCH', 'PC outside executable guest RAM');
    const opcode = read(pc);
    if (!widths[opcode]) throw fault('OPCODE', `Unsupported NMOS 6502 opcode ${hex(opcode, 2)}`);
    if (opcode === 0x00) throw fault('BRK', 'Guest BRK requires an interrupt handler');
    if (widths[opcode] > available) throw fault('FETCH', 'Instruction crosses the executable range boundary');
    const returning = opcode === 0x60 && s === 0xfd;
    if (opcode === 0x60 && (s > 0xfd || (returning && (read(0x1fe) | (read(0x1ff) << 8)) !== RETURN_PC - 1))) {
      throw fault('RETURN', 'Invalid guest RTS stack frame');
    }

    const before = trace && snapshot();
    const decoded = trace && disasm6502(read, pc);
    writes = trace ? [] : null;
    cpu.step();
    steps++;
    done = returning && cpu.pc === RETURN_PC && cpu.s === 0xff;
    if (trace) return {...decoded, before, after: snapshot(), writes};
  }

  return {
    snapshot,
    step: () => retire(true),
    run(onStep) {
      if (onStep !== undefined && typeof onStep !== 'function') throw new TypeError('Expected an onStep function');
      while (!done) {
        if (onStep) onStep(retire(true));
        else retire(false);
      }
      return snapshot();
    }
  };
}
