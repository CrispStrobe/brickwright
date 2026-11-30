// SPDX-License-Identifier: BSD-2-Clause
/**
 * Execute a Cowgol COM file through bw-board's existing real CP/M system.
 *
 * The caller supplies the machine factory, Z80 class/configuration and OS/BIOS
 * bytes. This module implements no CPU, BDOS, loader or disk codec. It observes
 * the existing BIOS jump-table ABI to distinguish a completed guest warm boot
 * from output which merely looks like a command prompt.
 *
 * This is synchronous CPU work. Use a dedicated worker when the caller needs
 * responsiveness or cancellation. Every invocation constructs a fresh system.
 */

const BIOS_BASE = 0xfa00;
const CCP_BASE = 0xe400;
const SYSTEM_BYTES = 0x1600;
const TPA = 0x0100;
const DISK_BYTES = 77 * 26 * 128;
const BLOCK_BYTES = 1024;
const DISK_BLOCKS = 243; // bw-board BIOS DPB: DSM = 242, including directory
const DIRECTORY_BLOCKS = 2;
const DIRECTORY_ENTRIES = 64;
const DEFAULT_STEPS = 100_000_000;
const DEFAULT_OUTPUT = 16 * 1024 * 1024;
const MAX_STDIN = 1024 * 1024;
const BUILTINS = new Set(['DIR', 'ERA', 'REN', 'SAVE', 'TYPE', 'USER']);

export const MAX_COWGOL_CPM_BYTES = CCP_BASE - TPA;

/** An execution failure with the actual output and lifecycle observed so far. */
export class CowgolCpmRunError extends Error {
    constructor(reason, message, details) {
        super(message);
        this.name = 'CowgolCpmRunError';
        this.reason = reason;
        Object.assign(this, details);
    }
}

function copyBytes(value, label, text = false) {
    if (text && typeof value === 'string') return new TextEncoder().encode(value);
    if (value instanceof Uint8Array) return new Uint8Array(value);
    if (value instanceof ArrayBuffer) return new Uint8Array(value.slice(0));
    throw new TypeError(`${label} must be a Uint8Array or ArrayBuffer${text ? ' or string' : ''}`);
}

function positiveInteger(value, name) {
    if (!Number.isSafeInteger(value) || value < 1) {
        throw new RangeError(`${name} must be a positive safe integer`);
    }
    return value;
}

function fileName(value) {
    if (typeof value !== 'string' || !/^[\x21-\x7e]+$/.test(value)) {
        throw new TypeError('CP/M filenames must be nonempty ASCII 8.3 names');
    }
    const name = value.toUpperCase();
    if (!/^[A-Z0-9!#$%&'()@^_`{}~+\-]{1,8}(?:\.[A-Z0-9!#$%&'()@^_`{}~+\-]{1,3})?$/.test(name)) {
        throw new RangeError(`Invalid CP/M filename: ${value}`);
    }
    return name;
}

function snapshot(program, options) {
    const {createCpmSystem, Z80Machine, CPM64K} = options;
    if (typeof createCpmSystem !== 'function' || typeof Z80Machine !== 'function' ||
        !CPM64K || typeof CPM64K !== 'object') {
        throw new TypeError('Supply bw-board createCpmSystem, Z80Machine and CPM64K explicitly');
    }
    const com = copyBytes(program, 'program');
    if (com.length < 1 || com.length > MAX_COWGOL_CPM_BYTES) {
        throw new RangeError(`COM length must be 1..${MAX_COWGOL_CPM_BYTES} bytes`);
    }
    const ccpBdos = copyBytes(options.ccpBdos, 'ccpBdos');
    const bios = copyBytes(options.bios, 'bios');
    if (ccpBdos.length < SYSTEM_BYTES || bios.length < 51 || bios.length > 0x10000 - BIOS_BASE) {
        throw new RangeError('Expected the bw-board 64K CP/M system and BIOS images');
    }
    const jumpTarget = offset => {
        const target = bios[offset + 1] | (bios[offset + 2] << 8);
        if (bios[offset] !== 0xc3 || target < BIOS_BASE || target >= BIOS_BASE + bios.length) {
            throw new RangeError('Invalid bw-board BIOS jump table');
        }
        return target;
    };
    for (let offset = 0; offset < 51; offset += 3) jumpTarget(offset);
    const warmBoot = jumpTarget(3);
    const warmBootEnd = jumpTarget(6);
    const consoleRead = jumpTarget(9);
    const consoleReadEnd = jumpTarget(12);
    // In bw-board's BIOS, WBOOT and GOCPM precede BCONST, and BCONIN
    // precedes BCONOUT. These are executable bytes; track/DMA/DPB state
    // lives later and is deliberately not required to remain unchanged.
    if (warmBootEnd <= warmBoot || consoleReadEnd <= consoleRead) {
        throw new RangeError('Expected the bw-board BIOS warm-boot and console code layout');
    }
    const programName = fileName(options.programName ?? 'COWGOL.COM');
    if (!programName.endsWith('.COM') || BUILTINS.has(programName.slice(0, -4))) {
        throw new RangeError('programName must name a COM file other than a built-in CP/M command');
    }
    const argv = options.argv ?? [];
    if (!Array.isArray(argv) || argv.some(arg => typeof arg !== 'string' || !/^[\x20-\x7e]*$/.test(arg))) {
        throw new TypeError('argv must contain printable ASCII strings without line breaks');
    }
    const command = programName.slice(0, -4) + (argv.length ? ' ' + argv.join(' ') : '');
    // The CCP must read the whole command first. Its 127-byte input limit is
    // stricter than the separately representable 127-byte program tail.
    if (command.length > 127) throw new RangeError('CP/M command including program name exceeds 127 bytes');
    const stdin = copyBytes(options.stdin ?? '', 'stdin', true);
    if (stdin.length > MAX_STDIN) throw new RangeError(`stdin exceeds ${MAX_STDIN} bytes`);
    const maxSteps = positiveInteger(options.maxSteps ?? DEFAULT_STEPS, 'maxSteps');
    const maxOutputBytes = positiveInteger(options.maxOutputBytes ?? DEFAULT_OUTPUT, 'maxOutputBytes');
    const onOutput = options.onOutput;
    if (onOutput !== undefined && typeof onOutput !== 'function') throw new TypeError('onOutput must be a function');
    const entries = options.files instanceof Map ? [...options.files] :
        options.files === undefined ? [] : options.files && typeof options.files === 'object' &&
        !Array.isArray(options.files) ? Object.entries(options.files) : null;
    if (!entries) throw new TypeError('files must be a Map or object of CP/M filenames to bytes');
    const files = Object.create(null);
    files[programName] = com;
    for (const [inputName, value] of entries) {
        const name = fileName(inputName);
        if (Object.hasOwn(files, name)) throw new RangeError(`Duplicate CP/M filename: ${name}`);
        files[name] = copyBytes(value, `file ${name}`, true);
    }
    let blocks = DIRECTORY_BLOCKS;
    let directoryEntries = 0;
    for (const body of Object.values(files)) {
        // Match the existing builder's allocation of one block/extent for an
        // empty file. Reject before its unguarded writes can overrun the disk.
        const allocated = Math.max(1, Math.ceil(body.length / BLOCK_BYTES));
        blocks += allocated;
        directoryEntries += Math.ceil(allocated / 16);
    }
    if (blocks > DISK_BLOCKS || directoryEntries > DIRECTORY_ENTRIES) {
        throw new RangeError('Files exceed the bw-board CP/M disk allocation or directory capacity');
    }
    return {createCpmSystem, Z80Machine, CPM64K, ccpBdos, bios, files, programName,
        command, stdin, maxSteps, maxOutputBytes, onOutput,
        warmBoot, warmBootEnd, consoleRead, consoleReadEnd};
}

/**
 * @param {Uint8Array|ArrayBuffer} program freshly compiled COM bytes
 * @param {object} options explicit bw-board modules, ROMs and optional I/O
 * @returns {{completed:boolean, reason:string, guestStarted:boolean, warmBooted:boolean,
 *   stdout:Uint8Array, programStdout:Uint8Array, disk:Uint8Array,
 *   steps:number, guestSteps:number, inputConsumed:number, inputRemaining:number,
 *   command:string, commandTail:Uint8Array, programName:string}}
 *
 * stdout is the full console transcript. programStdout starts at the actual
 * guest entry and ends at its warm boot; it includes guest-requested input echo.
 * No numeric guest exit status is invented: CP/M 2.2 supplies no such contract.
 * The disk is a complete independent byte snapshot; its filesystem belongs to
 * the real guest OS. Input bytes are queued only after the loader enters the
 * guest, and leftover input is removed before the command processor resumes.
 */
export function runCowgolCpm(program, options = {}) {
    const spec = snapshot(program, options);
    let phase = 'boot';
    let steps = 0;
    let guestStartStep = 0;
    let guestEndStep = 0;
    let programStart = null;
    let programEnd = null;
    let ccpReentered = false;
    let inputConsumed = 0;
    let commandTail = new Uint8Array(0);
    const output = [];
    const programOutput = () => Uint8Array.from(programStart === null ? [] :
        output.slice(programStart, programEnd ?? output.length));
    const failure = (reason, message) => new CowgolCpmRunError(reason, message, {
        phase, steps, guestStarted: programStart !== null, warmBooted: ccpReentered,
        stdout: Uint8Array.from(output), programStdout: programOutput()
    });
    const emit = byte => {
        if (!Number.isInteger(byte) || byte < 0 || byte > 255) {
            throw failure('machine-contract', 'bw-board emitted an invalid console byte');
        }
        if (output.length >= spec.maxOutputBytes) {
            throw failure('output-limit', `CP/M console exceeded ${spec.maxOutputBytes} bytes`);
        }
        output.push(byte);
        if (spec.onOutput) {
            const observed = spec.onOutput(byte);
            if (observed !== null && (typeof observed === 'object' || typeof observed === 'function') &&
                typeof observed.then === 'function') {
                // Reject asynchronous observers without leaving their rejected
                // Promise as an unrelated unhandled rejection in the host.
                Promise.resolve(observed).catch(() => {});
                throw new TypeError('onOutput must be synchronous and must not return a thenable');
            }
        }
    };
    const sys = spec.createCpmSystem({ccpBdos: spec.ccpBdos, bios: spec.bios,
        files: spec.files, onSerial: emit, Z80Machine: spec.Z80Machine, CPM64K: spec.CPM64K});
    const cpu = sys?.cpu;
    const machine = sys?.machine;
    const acia = machine?.chips?.acia1;
    if (!cpu || cpu !== machine?.cpu || cpu.pc !== BIOS_BASE ||
        !(machine.mem instanceof Uint8Array) || machine.mem.length !== 65536 ||
        !(sys.disk instanceof Uint8Array) || sys.disk.length !== DISK_BYTES ||
        !acia || typeof acia.read !== 'function' || typeof sys.step !== 'function' ||
        typeof sys.consoleIdle !== 'function' || typeof sys.sendText !== 'function' ||
        typeof sys.sendKey !== 'function') {
        throw failure('machine-contract', 'Expected the bw-board real 64K CP/M system API');
    }
    const originalRead = acia.read;
    acia.read = function (rs) {
        const received = rs === 1 && this.rdrf;
        const value = originalRead.call(this, rs);
        if (received && phase === 'guest') inputConsumed++;
        return value;
    };
    const atConsoleInput = () => (cpu.pc === BIOS_BASE + 9 || cpu.pc === spec.consoleRead) && sys.consoleIdle();
    const checkBiosCode = (start, end) => {
        for (let address = start; address < end; address++) {
            if (machine.mem[address] !== spec.bios[address - BIOS_BASE]) {
                throw failure('bios-modified', 'Guest changed BIOS code required to verify CP/M completion');
            }
        }
    };
    try {
        for (;;) {
            if (phase === 'boot' && atConsoleInput()) {
                phase = 'load';
                sys.sendText(spec.command + '\r');
            } else if (phase === 'load' && cpu.pc === TPA) {
                if (!sys.consoleIdle()) throw failure('machine-contract', 'CCP entered the guest before consuming its command');
                phase = 'guest';
                programStart = output.length;
                guestStartStep = steps;
                const count = machine.mem[0x80];
                if (count > 127) throw failure('machine-contract', 'Invalid command tail from the CP/M loader');
                commandTail = machine.mem.slice(0x81, 0x81 + count);
                for (const byte of spec.stdin) sys.sendKey(byte);
            } else if (phase === 'load' && atConsoleInput()) {
                throw failure('program-not-started', 'CP/M returned to console input without entering the COM program');
            } else if (phase === 'guest' && (cpu.pc === BIOS_BASE + 3 || cpu.pc === spec.warmBoot)) {
                checkBiosCode(BIOS_BASE + 3, BIOS_BASE + 6);
                checkBiosCode(spec.warmBoot, spec.warmBootEnd);
                phase = 'warm-boot';
                programEnd = output.length;
                guestEndStep = steps;
                // Unconsumed guest input must not become the next CCP command.
                // Use the existing hardware read API, with counting disabled.
                let drained = 0;
                while (!sys.consoleIdle()) {
                    if (drained++ > spec.stdin.length) throw failure('machine-contract', 'Unexpected pending console input at warm boot');
                    acia.read(1);
                }
            } else if (phase === 'warm-boot' && !ccpReentered && cpu.pc === CCP_BASE) {
                // Observe reentry before the CCP executes or changes its data.
                // A call to a patched WBOOT followed by guest-owned CONIN is
                // not a warm boot, even if it has emitted a convincing prompt.
                for (let offset = 0; offset < SYSTEM_BYTES; offset++) {
                    if (machine.mem[CCP_BASE + offset] !== spec.ccpBdos[offset]) {
                        throw failure('system-modified', 'Warm boot did not restore the supplied CCP/BDOS image');
                    }
                }
                ccpReentered = true;
            } else if (phase === 'warm-boot' && atConsoleInput()) {
                const returnPc = machine.mem[cpu.sp] | (machine.mem[(cpu.sp + 1) & 0xffff] << 8);
                if (!ccpReentered || returnPc < CCP_BASE || returnPc >= BIOS_BASE) {
                    throw failure('incomplete-warm-boot', 'Console input was not reached from the resumed CCP/BDOS');
                }
                checkBiosCode(BIOS_BASE + 9, BIOS_BASE + 12);
                checkBiosCode(spec.consoleRead, spec.consoleReadEnd);
                return {completed: true, reason: 'warm-boot', guestStarted: true, warmBooted: true,
                    stdout: Uint8Array.from(output), programStdout: programOutput(),
                    disk: new Uint8Array(sys.disk), steps, guestSteps: guestEndStep - guestStartStep,
                    inputConsumed, inputRemaining: spec.stdin.length - inputConsumed,
                    command: spec.command, commandTail, programName: spec.programName};
            }
            if (cpu.halted) throw failure('cpu-halted', 'The Z80 halted before a completed CP/M warm boot');
            if (steps >= spec.maxSteps) throw failure('step-limit', `CP/M exceeded ${spec.maxSteps} CPU steps`);
            sys.step();
            steps++;
        }
    } finally {
        acia.read = originalRead;
    }
}
