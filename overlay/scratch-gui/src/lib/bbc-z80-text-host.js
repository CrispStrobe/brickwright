// SPDX-License-Identifier: BSD-3-Clause
// A text-console OS layer for BBC BASIC (Z80) on the Z80 bench.
//
// The generic CP/M BBCBASIC.COM (rtrussell/BBCZ80, Zlib) routes every screen
// statement it has no driver for (MODE, COLOUR, GCOL, CLG, MOVE, DRAW, PLOT,
// SOUND, ENVELOPE, CIRCLE, ELLIPSE, FILL, ORIGIN, RECTANGLE, LINE, TINT, WAIT,
// ON/OFF, MOUSE) to one shared stub that raises "Sorry". Its CP/M patch area
// (the jump table at &100) also leaves CLS and PRINT TAB(x,y) as RET, reads
// time through a RunCPM-only BDOS call, and busy-waits INKEY$(n) on that
// clock. Programs written for a BBC screen therefore stop at their first MODE.
//
// This layer keeps the unmodified interpreter and services those entry points
// from the runner's per-instruction loop, the same way the runner services
// BDOS:
// - a screen statement at statement level is skipped, after emitting its VDU
//   equivalent when every argument is a plain number (MODE 1 -> VDU 22,1),
//   so the bench VDU terminal clears and colours as the program intends;
// - CLS and TAB(x,y) emit VDU 12 and VDU 31,x,y;
// - TIME, INKEY$(n) and WAIT n use a centisecond clock: the wall clock in the
//   app, or (in tests) a simulated clock driven by executed instructions;
// - in an interactive run, keys pushed to runner._keys reach INKEY$, GET and
//   INPUT, and the run waits for them instead of ending 'input-exhausted'.
// Functions that need a screen (POINT, ADVAL, TINT, MODE as a value) still
// report "Sorry". Nothing in the interpreter image is patched.

const JUMP = Object.freeze({clrscn: 0x103, putcsr: 0x106, putime: 0x10c, getime: 0x10f, getkey: 0x112});
const SORRY = [0xaf, 0xcd, -1, -1, 0x53, 0x6f, 0x72, 0x72, 0x79, 0x00]; // XOR A; CALL EXTERR; "Sorry",0
// Statement tokens whose CMDTAB entries name the shared stub (index from TCMD).
const STUB_INDEXES = [20, 26, 31, 34, 38]; // SOUND, CLG, DRAW, ENVELOPE, GCOL
const ENDCASE_INDEX = 11;
const ENDIF_INDEX = 13;
const NAMES = {0xd4: 'SOUND', 0xda: 'CLG', 0xdf: 'DRAW', 0xe2: 'ENVELOPE', 0xe6: 'GCOL', 0xeb: 'MODE',
    0xec: 'MOVE', 0xf0: 'PLOT', 0xfb: 'COLOUR', 0x87: 'OFF', 0xee: 'ON', 0x86: 'LINE',
    // BBC BASIC (Z80) 5 numbers its later statements from 1 (CMDTAB wraps past &FF).
    0x01: 'CIRCLE', 0x02: 'ELLIPSE', 0x03: 'FILL', 0x04: 'MOUSE', 0x05: 'ORIGIN', 0x07: 'RECTANGLE',
    0x0a: 'TINT', 0x0b: 'WAIT'};
const INSTRUCTIONS_PER_CENTISECOND = 10_000; // ~4 MHz Z80 at ~4 T-states per instruction

const word = (mem, at) => mem[at] | (mem[at + 1] << 8);

function findStub (mem) {
    outer: for (let at = 0x100; at < 0x10000 - SORRY.length; at++) {
        for (let i = 0; i < SORRY.length; i++) if (SORRY[i] >= 0 && mem[at + i] !== SORRY[i]) continue outer;
        return at;
    }
    return -1;
}

function findDispatch (mem, stub) {
    for (let at = 0x100; at < 0x10000 - 80; at++) {
        if (word(mem, at + 2 * ENDCASE_INDEX) !== word(mem, at + 2 * ENDIF_INDEX)) continue;
        if (STUB_INDEXES.every(index => word(mem, at + 2 * index) === stub)) return word(mem, at + 2 * ENDIF_INDEX);
    }
    return -1;
}

/** Plain numeric arguments of the statement text, or null when any is an expression. */
function literalArguments (text) {
    const trimmed = text.trim();
    if (!trimmed) return [];
    const parts = trimmed.split(',').map(part => part.trim());
    if (!parts.every(part => /^-?\d+$/.test(part))) return null;
    return parts.map(Number);
}

const s16 = value => [value & 0xff, (value >> 8) & 0xff];

function vduFor (name, args) {
    if (!args) return null;
    switch (name) {
    case 'MODE': return args.length === 1 ? [22, args[0] & 0xff] : null;
    case 'CLG': return args.length === 0 ? [16] : null;
    case 'COLOUR': return args.length === 1 ? [17, args[0] & 0xff] : null; // COLOUR l,r,g,b is a palette change
    case 'GCOL': return args.length === 1 ? [18, 0, args[0] & 0xff] : args.length === 2 ? [18, args[0] & 0xff, args[1] & 0xff] : null;
    case 'MOVE': return args.length === 2 ? [25, 4, ...s16(args[0]), ...s16(args[1])] : null;
    case 'DRAW': return args.length === 2 ? [25, 5, ...s16(args[0]), ...s16(args[1])] : null;
    case 'PLOT': return args.length === 3 ? [25, args[0] & 0xff, ...s16(args[1]), ...s16(args[2])] : null;
    default: return null;
    }
}

/**
 * Install the text host on a BbcZ80Runner before start(). Returns the runner.
 * runner.bbcTextHost.ignored lists the statements that ran as no-ops or VDU
 * equivalents; runner.bbcTextHost.active is false for an unrecognised image
 * (then the interpreter behaves exactly as before).
 * A scripted run keeps the runner's contract: after 1000 key polls with no
 * output, INKEY$ falls back to the interpreter's own BDOS polling, so the
 * runner types the next scripted INPUT answer or ends 'input-exhausted'.
 * An interactive run (keys pushed to runner._keys while it runs) instead
 * waits: INPUT and GET block until a whole line or a key has arrived, and an
 * idle program is never ended for want of input. Stop or the step budget end it.
 * clock (centiseconds, e.g. () => performance.now() / 10) makes TIME and
 * INKEY$(n) follow the wall clock, as on a real machine; without it both use
 * a simulated clock of executed instructions, so tests are deterministic.
 */
export function bbcTextHost (runner, {interactive = false, clock = null} = {}) {
    const endOnIdle = !interactive;
    const {cpu, mem} = runner;
    const stub = findStub(mem);
    const xeq = stub < 0 ? -1 : findDispatch(mem, stub);
    const tableIntact = [JUMP.clrscn, JUMP.putcsr, JUMP.putime, JUMP.getime, JUMP.getkey].every(at => mem[at] === 0xc3);
    const state = {active: stub >= 0 && xeq >= 0 && tableIntact, ignored: [], offset: 0};
    runner.bbcTextHost = state;
    if (!state.active) return runner;
    const ignored = new Set();
    let statementSp = -1;
    const ret = () => { cpu.pc = cpu._pop16(); };
    // VDU sequences are not text: keep the runner's "'>' at line start"
    // prompt detection keyed to the interpreter's own last character.
    const emit = bytes => {
        const previous = runner._prevCh;
        for (const value of bytes) runner._emit(value);
        runner._prevCh = previous;
        runner._tailPrompt = false;
    };
    const ticks = () => Math.floor(clock ? clock() : runner._spent / INSTRUCTIONS_PER_CENTISECOND);
    const now = () => ticks() + state.offset;
    let keyDeadline = null;
    let waitUntil = null;
    const statementEnd = from => {
        let at = from;
        let quoted = false;
        for (let guard = 0; guard < 256; guard++, at++) {
            const value = mem[at & 0xffff];
            if (value === 0x22) quoted = !quoted;
            else if (!quoted && (value === 0x3a || value === 0x0d || value === 0x8b)) return at & 0xffff;
        }
        return -1;
    };
    const skipStatement = () => {
        const end = statementEnd(cpu.iy);
        if (end < 0) return false;
        let tokenAt = cpu.iy - 1;
        while (tokenAt > 0 && mem[tokenAt] === 0x20) tokenAt--;
        const name = NAMES[mem[tokenAt]] || 'screen statement';
        const text = String.fromCharCode(...mem.subarray(cpu.iy, end));
        // ON/OFF carry no arguments; anything after ON is ON GOTO/ON ERROR, not the stub.
        const args = literalArguments(text);
        const vdu = vduFor(name, args);
        if (vdu) emit(vdu);
        // WAIT n passes n centiseconds on the simulated clock.
        if (name === 'WAIT' && args?.length === 1 && args[0] > 0) {
            if (clock) waitUntil = ticks() + args[0];
            else state.offset += args[0];
        }
        if (!ignored.has(name)) {
            ignored.add(name);
            state.ignored.push(name);
        }
        cpu.iy = end;
        cpu.pc = xeq;
        return true;
    };
    if (interactive) {
        const bdos = runner._bdos.bind(runner);
        runner._bdos = () => {
            if (runner.phase === 'running') {
                const keys = runner._keys;
                // Retry the same call next instruction until its input exists.
                // The runner's line read restarts on a partial line, so wait for Enter.
                if ((cpu.c === 10 && !keys.includes(13)) || (cpu.c === 1 && !keys.length) ||
                    (cpu.c === 6 && cpu.e === 0xfd && !keys.length)) return null;
            }
            const result = bdos();
            if (runner.phase === 'running') runner._dryPolls = 0;
            return result;
        };
    }
    const step = cpu.step.bind(cpu);
    cpu.step = () => {
        switch (cpu.pc) {
        case xeq:
            if (waitUntil !== null) {
                if (ticks() < waitUntil) return;
                waitUntil = null;
            }
            statementSp = cpu.sp;
            break;
        case stub:
            // Statement handlers are entered by a jump with the statement's
            // stack; a function stub is called from inside an expression.
            if (cpu.sp === statementSp && skipStatement()) return;
            break;
        case JUMP.clrscn:
            emit([12]);
            ret();
            return;
        case JUMP.putcsr:
            emit([31, cpu.de & 0xff, cpu.hl & 0xff]);
            ret();
            return;
        case JUMP.getime: {
            const time = now() >>> 0;
            cpu.d = (time >>> 24) & 0xff; cpu.e = (time >>> 16) & 0xff;
            cpu.h = (time >>> 8) & 0xff; cpu.l = time & 0xff;
            ret();
            return;
        }
        case JUMP.putime: {
            const wanted = ((cpu.de << 16) | cpu.hl) >>> 0;
            state.offset = wanted - ticks();
            ret();
            return;
        }
        case JUMP.getkey:
            if (runner._keys.length) {
                cpu.a = runner._keys.shift();
                cpu.f |= 1;
                runner._dryPolls = 0;
                keyDeadline = null;
            } else if (endOnIdle && runner.phase === 'running' && (runner._dryPolls || 0) > 1000) {
                break;
            } else if (clock) {
                // Wall clock: stay at the entry until a key or the deadline.
                keyDeadline ??= ticks() + cpu.hl;
                if (ticks() < keyDeadline) return;
                keyDeadline = null;
                cpu.f &= ~1;
            } else {
                // Timed out: the wait passes on the simulated clock.
                if (endOnIdle) runner._dryPolls = (runner._dryPolls || 0) + 1;
                state.offset += cpu.hl;
                cpu.f &= ~1;
            }
            ret();
            return;
        }
        step();
    };
    return runner;
}
