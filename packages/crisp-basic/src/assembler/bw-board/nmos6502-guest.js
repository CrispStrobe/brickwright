// SPDX-License-Identifier: MIT
/**
 * Run one guest subroutine on caller-owned RAM. The language host owns
 * allocation and source locations. This adapter owns the synthetic caller,
 * register transfer and per-call execution limit. See docs/NMOS6502-GUEST.md.
 */
import {NMOS6502, NMOS6502_OPCODES} from './nmos6502.js';
import {W65C02} from './w65c02.js';
import {W65C02_FORMS} from './m6502-asm.js';
import {disasm6502} from './w65c02-disasm.js';

const RETURN_PC = 0x0300;
const hex = (n, width = 4) => '$' + n.toString(16).toUpperCase().padStart(width, '0');

// Only documented instructions have a width. The full WDC machine also
// executes undefined encodings as NOPs. The bounded guest rejects them.
function instructionWidths(opcodes) {
  const widths = new Uint8Array(256);
  for (const op of opcodes) widths[op] = disasm6502(i => i ? 0 : op, 0).length;
  return widths;
}
const nmosWidths = instructionWidths(NMOS6502_OPCODES);
const cmosWidths = instructionWidths(Object.values(W65C02_FORMS).flatMap(row => Object.values(row)));

export class NMOS6502CallError extends Error {
  constructor(code, message, pc = null, steps = 0) {
    super(pc === null ? message : `${message} at ${hex(pc)} after ${steps} instructions`);
    this.name = 'NMOS6502CallError';
    this.code = code;
    this.pc = pc;
    this.steps = steps;
  }
}

export class W65C02CallError extends NMOS6502CallError {
  constructor(...args) {
    super(...args);
    this.name = 'W65C02CallError';
  }
}

// Snapshot the list of executable allocations independently of the live RAM.
// A fetch must fit in a single [start,end) range, including all operand bytes.
function codeBounds(executable, CallError, allowEmpty) {
  const invalid = () => new CallError('RANGES', 'Expected disjoint executable [start,end) address ranges');
  if (!Array.isArray(executable) || (!allowEmpty && !executable.length) || executable.length > 65536) throw invalid();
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
 *   executable?:number[][], maxInstructions?:number, services?:Map<number,{name:string,invoke:Function}>,
 *   machine?:ReturnType<typeof import('./electron.js').createElectron>, cooperative?:boolean}} options
 * @returns A live call with step(), run([onStep]) and snapshot(). Cooperative
 * Electron calls also provide renew() for the next batch of debugger steps.
 */
export function createNMOS6502Call(options = {}) {
  return createCall(options, NMOS6502, nmosWidths, NMOS6502CallError, 'NMOS 6502');
}

/** Same CALL contract, with WDC CMOS instructions and timing. No interrupt or reset source. */
export function createW65C02Call(options = {}) {
  return createCall(options, W65C02, cmosWidths, W65C02CallError, 'W65C02');
}

function createCall({
  memory, pc, a = 0, x = 0, y = 0, c = 0, executable = [[0x2000, 0x8000]], maxInstructions = 100000,
  services, machine, cooperative = false
}, CPU, widths, CallError, model) {
  if (!(memory instanceof Uint8Array) || memory.length !== 65536 ||
      (typeof SharedArrayBuffer !== 'undefined' && memory.buffer instanceof SharedArrayBuffer)) {
    throw new CallError('MEMORY', 'Expected a private 65536-byte Uint8Array for guest RAM');
  }
  if (!Number.isInteger(pc) || pc < 0 || pc > 65535) {
    throw new CallError('ENTRY', 'Expected a 16-bit entry address');
  }
  if (![a, x, y, c].every(Number.isSafeInteger)) {
    throw new CallError('REGISTER', 'Expected integer A, X, Y and carry inputs', pc);
  }
  if (!Number.isInteger(maxInstructions) || maxInstructions < 1 || maxInstructions > 1000000) {
    throw new CallError('BUDGET', 'Expected an instruction limit from 1 to 1000000', pc);
  }
  if (machine !== undefined && (CPU !== NMOS6502 || machine?.memory !== memory ||
      !['read', 'write', 'advance'].every(k => typeof machine[k] === 'function'))) {
    throw new CallError('MACHINE', 'Expected an NMOS machine sharing the guest memory');
  }
  if (typeof cooperative !== 'boolean' || (cooperative && !machine))
    throw new CallError('BUDGET', 'Cooperative stepping requires an Electron machine and a boolean option', pc);
  // A service replaces exactly one externally owned entry point. No byte in
  // that page becomes executable and no firmware is copied into guest RAM.
  if (services !== undefined && !(services instanceof Map))
    throw new CallError('SERVICES', 'Expected a map of service entries');
  const entries = new Map();
  const availableAt = codeBounds(executable, CallError, services?.size > 0);
  if (machine && executable.some(([, end]) => end > 0x8000))
    throw new CallError('RANGES', 'Machine code must fit in the lower 32 KiB');
  for (const [address, service] of services ?? []) {
    if (!Number.isInteger(address) || address < 0 || address > 65535 || availableAt(address) ||
        typeof service?.name !== 'string' || !service.name || typeof service.invoke !== 'function')
      throw new CallError('SERVICES', 'Invalid service entry or overlap with executable RAM');
    entries.set(address, {name: service.name, invoke: service.invoke});
  }
  if (!availableAt(pc) && !entries.has(pc)) throw new CallError('ENTRY', 'Entry outside executable guest RAM', pc);

  let steps = 0, done = false, writes = null;
  let stepLimit = maxInstructions, runDepth = 0;
  const read = machine ? address => machine.read(address) : address => memory[address];
  function write(address, value) {
    if (writes) writes.push({address, previous: memory[address], value});
    if (machine) machine.write(address, value);
    else memory[address] = value;
  }
  const cpu = new CPU({read, write});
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

  // A host can grant one fresh slice after yielding. Unused steps never
  // accumulate. The original absolute limit still applies throughout run(),
  // including any nested steps requested by its observer.
  function renew() {
    if (done) throw new CallError('RETURNED', 'Guest call already returned', cpu.pc, steps);
    if (runDepth) throw new CallError('BUDGET', 'Cannot renew during run()', cpu.pc, steps);
    stepLimit = Math.min(Number.MAX_SAFE_INTEGER, steps + maxInstructions);
  }

  function retire(trace) {
    const {pc, s} = cpu;
    const fault = (code, message) => new CallError(code, message, pc, steps);
    if (done) throw fault('RETURNED', 'Guest call already returned');
    if (steps >= (runDepth ? maxInstructions : stepLimit)) throw fault('LIMIT', 'Guest instruction limit reached');
    if (memory.length !== 65536) throw fault('MEMORY', 'Guest RAM changed size during the call');
    const service = entries.get(pc);
    const available = service ? 1 : availableAt(pc);
    if (!available) throw fault('FETCH', 'PC outside executable guest RAM');
    const cycles = cpu.cycles;
    if (machine?.irq && !(cpu.p & 4)) {
      // A hardware IRQ is itself one bounded debugger step. Its handler
      // must be executable guest code, never a synthetic RTS service.
      const vector = read(0xfffe) | (read(0xffff) << 8);
      if (!availableAt(vector)) throw fault('IRQ', 'IRQ vector outside executable guest RAM');
      if (s < 2 || s > 0xfd) throw fault('IRQ', 'Insufficient guest stack for interrupt');
      const before = trace && snapshot();
      writes = trace ? [] : null;
      cpu.irq();
      machine.advance(cpu.cycles - cycles);
      steps++;
      if (trace) return {text: 'IRQ', interrupt: 'IRQ', bytes: [], length: 0, before, after: snapshot(), writes};
      return;
    }
    const opcode = service ? 0x60 : read(pc);
    if (!widths[opcode]) throw fault('OPCODE', `Unsupported ${model} opcode ${hex(opcode, 2)}`);
    if (opcode === 0x00) throw fault('BRK', 'Guest BRK requires an interrupt handler');
    if (opcode === 0xcb) throw fault('WAI', 'Guest WAI requires an interrupt source');
    if (opcode === 0xdb) throw fault('STP', 'Guest STP requires a hardware reset');
    if (widths[opcode] > available) throw fault('FETCH', 'Instruction crosses the executable range boundary');
    const returning = opcode === 0x60 && s === 0xfd;
    if (opcode === 0x60 && (s > 0xfd || (returning && (read(0x1fe) | (read(0x1ff) << 8)) !== RETURN_PC - 1))) {
      throw fault('RETURN', 'Invalid guest RTS stack frame');
    }

    const before = trace && snapshot();
    const decoded = trace && (service ?
      {text: service.name, service: service.name, bytes: [], length: 0} : disasm6502(read, pc));
    writes = trace ? [] : null;
    if (service) {
      // A service retires as one synthetic RTS. Validate its entire reply
      // before installing writes. Only the CPU owns the stack and PC.
      const reply = service.invoke(snapshot(), read);
      const byte = n => Number.isInteger(n) && n >= 0 && n <= 255;
      if (!reply || typeof reply !== 'object' || typeof reply.then === 'function' ||
          Object.keys(reply).some(k => !['a', 'x', 'y', 'p', 'writes'].includes(k)))
        throw fault('SERVICE', 'Expected a synchronous service reply');
      const {a = cpu.a, x = cpu.x, y = cpu.y, p = cpu.p, writes: changes = []} = reply;
      if (![a, x, y, p].every(byte) || !Array.isArray(changes) || changes.length > 65536 ||
          !Array.from(changes).every(w => Number.isInteger(w?.address) && w.address >= 0 &&
            w.address < 65536 && w.address !== 0x101 + s && w.address !== 0x102 + s && byte(w.value)))
        throw fault('SERVICE', 'Invalid register or memory write in service reply');
      for (const change of changes) write(change.address, change.value);
      Object.assign(cpu, {a, x, y, p});
      cpu.pc = ((read(0x101 + s) | (read(0x102 + s) << 8)) + 1) & 0xffff;
      cpu.s += 2;
      cpu.cycles += 6;
    } else cpu.step();
    if (machine) machine.advance(cpu.cycles - cycles);
    steps++;
    done = returning && cpu.pc === RETURN_PC && cpu.s === 0xff;
    if (trace) return {...decoded, before, after: snapshot(), writes};
  }

  return {
    snapshot,
    ...(cooperative && {renew}),
    step: () => retire(true),
    run(onStep) {
      if (onStep !== undefined && typeof onStep !== 'function') throw new TypeError('Expected an onStep function');
      runDepth++;
      try {
        while (!done) {
          if (onStep) onStep(retire(true));
          else retire(false);
        }
        return snapshot();
      } finally {
        runDepth--;
      }
    }
  };
}
