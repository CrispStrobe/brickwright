// SPDX-License-Identifier: BSD-3-Clause
// BBC BASIC (Z80) for the Acorn Z80 second processor (R.T. Russell, zlib;
// rtrussell/BBCZ80 bin/acorn/BBCBASIC.COM) over a small Acorn MOS shim.
//
// Why: the generic CP/M build (static/roms/bbcbasic.com, bw-board's
// BbcZ80Runner) has no graphics or sound. Its HOOK module answers CLG, COLOUR,
// DRAW, GCOL, MODE, MOVE, PLOT, SOUND, ENVELOPE, CIRCLE, RECTANGLE, FILL, ORIGIN,
// LINE, POINT and ADVAL with "Sorry" (BBCZ80 src/HOOK.Z80). That is the "Sorry
// at line 8" of the electron-starter programs: line 8 is their MODE 1. The
// Acorn build turns the same statements into VDU bytes (OSWRCH &FFEE), OSBYTE
// (&FFF4) and OSWORD (&FFF1) calls, the BBC MOS interface. This runner traps
// those entry points in JavaScript, so MODE, GCOL, PLOT, CIRCLE, … reach the
// raw output as VDU sequences the Controller's code-screen face renders.
//
// Same contract as BbcZ80Runner (start / pump / rawOutput / programOutput), so
// the Code tab can pick either; in addition the program is interactive: keys
// (sendKey), lines for INPUT (sendLine), negative INKEY (keyDown / keyUp) and
// Escape (escape). Files (*LOAD, OPENIN, …) are refused: the BDOS shim has no
// disk.
import {Z80} from 'bw-board/z80.js';

const BDOS = 0xfe00;
const BRKFLG = 0xff80;
const MOS = Object.freeze({OSRDCH: 0xffe0, OSWRCH: 0xffee, OSWORD: 0xfff1, OSBYTE: 0xfff4, OSCLI: 0xfff7});
const MOS_ENTRIES = new Set(Object.values(MOS));
// VDU codes and the number of parameter bytes that follow them.
const VDU_PARAMS = {1: 1, 17: 1, 18: 2, 19: 5, 22: 1, 23: 9, 24: 8, 25: 5, 28: 4, 29: 4, 31: 2};
const MODE_COLUMNS = [80, 40, 20, 80, 40, 20, 40, 40];
const MODE_ROWS = [32, 32, 32, 25, 32, 32, 25, 25];
// INKEY(-n) internal key numbers (BBC Micro) for browser key names.
const NEGATIVE_INKEY = {
    Shift: 1, Control: 2, Alt: 3, ArrowUp: 58, ArrowDown: 42, ArrowLeft: 26, ArrowRight: 122,
    Enter: 74, Escape: 113, ' ': 99, Tab: 97, Backspace: 90, Delete: 90,
    0: 40, 1: 49, 2: 50, 3: 18, 4: 19, 5: 20, 6: 53, 7: 37, 8: 22, 9: 39,
    a: 66, b: 101, c: 83, d: 51, e: 35, f: 68, g: 84, h: 85, i: 38, j: 70, k: 71, l: 87, m: 102,
    n: 86, o: 55, p: 56, q: 17, r: 52, s: 82, t: 36, u: 54, v: 100, w: 34, x: 67, y: 69, z: 98
};
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** The INKEY(-n) number of a browser key name, or null. */
export const bbcNegativeInkey = key => {
    const name = typeof key === 'string' && key.length === 1 ? key.toLowerCase() : key;
    return Object.prototype.hasOwnProperty.call(NEGATIVE_INKEY, name) ? NEGATIVE_INKEY[name] : null;
};

export class BbcAcornZ80Runner {
    /**
     * @param {object} opts
     * @param {Uint8Array} opts.com  BBCBASIC.COM of BBCZ80 bin/acorn (zlib)
     * @param {() => number} [opts.now]  milliseconds (TIME, INKEY timeouts)
     */
    constructor ({com, now = () => (globalThis.performance?.now?.() ?? Date.now())}) {
        if (!com || !com.length) throw new Error('BbcAcornZ80Runner: BBCBASIC.COM bytes required');
        this.mem = new Uint8Array(65536);
        this.mem.set(com, 0x0100);
        this.mem[0x0000] = 0x76;
        this.mem[0x0005] = 0xc3; this.mem[0x0006] = BDOS & 0xff; this.mem[0x0007] = BDOS >> 8;
        this.mem[BDOS] = 0xc9;
        for (const entry of MOS_ENTRIES) this.mem[entry] = 0xc9;
        this.cpu = new Z80({
            read: a => this.mem[a & 0xffff],
            write: (a, v) => { this.mem[a & 0xffff] = v & 0xff; }
        });
        this.cpu.pc = 0x0100;
        this.cpu.sp = 0xfdff;
        this.now = now;
        this.raw = '';
        this.sounds = [];
        this.onSound = null;
        this.phase = 'boot';
        this.inputMethod = null;
        this._keys = [];
        this._lines = [];
        this._typed = [];
        this._inputs = [];
        this._held = new Set();
        this._runMark = 0;
        this._budget = 0;
        this._spent = 0;
        this._result = null;
        this._interactive = false;
        this._clockBase = now();
        this._clockOffset = 0;
        this._inkeyDeadline = null;
        this._vdu = {pending: 0, code: 0, params: [], mode: 7, col: 0, row: 0, lastByte: 10, prevByte: 10};
    }

    /**
     * @param {string} program numbered BASIC lines
     * @param {object} [opts]
     * @param {number} [opts.maxSteps] instruction budget
     * @param {string[]} [opts.inputs] scripted INPUT answers
     * @param {boolean} [opts.interactive] wait for keys and lines instead of finishing
     */
    start (program, {maxSteps = 200_000_000, inputs = [], interactive = false} = {}) {
        if (this._result) throw new Error('runner is single-shot: make a new one per run');
        this._lines = String(program).split(/\r\n|\r|\n/).filter(line => line.trim() !== '');
        this._inputs = [...inputs];
        this._budget = maxSteps;
        this._interactive = interactive;
        return this;
    }

    get rawOutput () { return this.raw; }
    /** The VDU stream from RUN on: what the program drew, without the typed listing. */
    get programRaw () { return this._runMark > 0 ? this.raw.slice(this._runMark) : ''; }
    get programOutput () {
        if (this._runMark <= 0) return '';
        return this.raw.slice(this._runMark).replace(/\r?\n?>\s*$/, '').replace(/^[\r\n]+/, '');
    }

    /** Queue key bytes (GET, INKEY, INPUT as typed characters). */
    sendKey (bytes) {
        for (const ch of String(bytes)) {
            if (ch === '\x1b') this.escape();
            else this._keys.push(ch.charCodeAt(0) & 0xff);
        }
    }
    /** Answer an INPUT (or any OSWORD 0 line read) with a whole line. */
    sendLine (line) { this._typed.push(String(line)); }
    /** Held keys for INKEY(-n). */
    keyDown (key) { const n = bbcNegativeInkey(key); if (n !== null) this._held.add(n); }
    keyUp (key) { const n = bbcNegativeInkey(key); if (n !== null) this._held.delete(n); }
    escape () { this.mem[BRKFLG] = 0x80; }
    /** Centiseconds since start (TIME). */
    centiseconds () { return Math.floor((this.now() - this._clockBase + this._clockOffset) / 10); }

    pump (steps = 500_000) {
        if (this._result) return this._result;
        const cpu = this.cpu;
        let n = 0;
        while (n < steps && this._spent < this._budget) {
            const pc = cpu.pc;
            if (pc === BDOS) {
                if (this._bdos() === 'exit') return this._finish('exit');
                n++; this._spent++;
                continue;
            }
            if (MOS_ENTRIES.has(pc)) {
                const r = this._mos(pc);
                if (r === 'done') return this._finish('ok');
                if (r === 'input-exhausted') return this._finish('input-exhausted');
                if (r === 'no-ready-prompt') return this._finish('no-ready-prompt');
                if (r === 'waiting') return {phase: this.phase, done: false, waiting: this.inputMethod, output: this.programOutput};
                n++; this._spent++;
                continue;
            }
            if (pc === 0x0000) return this._finish('exit');
            cpu.step();
            n++; this._spent++;
        }
        if (this._spent >= this._budget) return this._finish('budget');
        return {phase: this.phase, done: false, output: this.programOutput};
    }

    runToCompletion (steps = 2_000_000) {
        let r;
        do { r = this.pump(steps); } while (!r.done);
        return r;
    }

    _ret () { this.cpu.pc = this.cpu._pop16(); }
    _setCarry (on) { this.cpu.f = on ? (this.cpu.f | 1) : (this.cpu.f & ~1); }

    _emit (byte) {
        this.raw += String.fromCharCode(byte & 0xff);
        const vdu = this._vdu;
        if (vdu.pending) {
            vdu.params.push(byte);
            if (--vdu.pending === 0) this._vduCommand(vdu.code, vdu.params);
            return;
        }
        vdu.prevByte = vdu.lastByte;
        vdu.lastByte = byte;
        if (VDU_PARAMS[byte]) {
            vdu.code = byte;
            vdu.params = [];
            vdu.pending = VDU_PARAMS[byte];
            return;
        }
        const columns = MODE_COLUMNS[vdu.mode];
        if (byte === 13) vdu.col = 0;
        else if (byte === 10) vdu.row = Math.min(vdu.row + 1, MODE_ROWS[vdu.mode] - 1);
        else if (byte === 8) vdu.col = Math.max(0, vdu.col - 1);
        else if (byte === 9) vdu.col = Math.min(columns - 1, vdu.col + 1);
        else if (byte === 11) vdu.row = Math.max(0, vdu.row - 1);
        else if (byte === 12 || byte === 30) { vdu.col = 0; vdu.row = 0; }
        else if (byte >= 32 && byte !== 127) {
            vdu.col++;
            if (vdu.col >= columns) {
                vdu.col = 0;
                vdu.row = Math.min(vdu.row + 1, MODE_ROWS[vdu.mode] - 1);
            }
        }
    }

    _vduCommand (code, params) {
        const vdu = this._vdu;
        if (code === 22) {
            vdu.mode = params[0] & 7;
            vdu.col = 0;
            vdu.row = 0;
        } else if (code === 31) {
            vdu.col = params[0];
            vdu.row = params[1];
        }
    }

    _atPrompt () {
        const vdu = this._vdu;
        return vdu.lastByte === 0x3e && (vdu.prevByte === 10 || vdu.prevByte === 13);
    }

    _fillLine (block, text, echo) {
        const mem = this.mem;
        const buffer = mem[block] | (mem[block + 1] << 8);
        const max = mem[block + 2];
        const bytes = Array.from(String(text), ch => ch.charCodeAt(0) & 0xff).slice(0, max);
        bytes.forEach((byte, i) => { mem[(buffer + i) & 0xffff] = byte; });
        mem[(buffer + bytes.length) & 0xffff] = 13;
        if (echo) {
            for (const byte of bytes) this._emit(byte);
            this._emit(13);
            this._emit(10);
        }
        const cpu = this.cpu;
        cpu.h = bytes.length;
        this._setCarry(false);
    }

    /** One MOS call; returns null (handled), 'waiting', 'done' or a finish reason. */
    _mos (pc) {
        const cpu = this.cpu;
        const mem = this.mem;
        if (pc === MOS.OSWRCH) {
            this._emit(cpu.a);
            this._ret();
            return null;
        }
        if (pc === MOS.OSCLI) {
            // *commands other than BASIC's own (AMOS.Z80) are ignored: no filing system.
            this._ret();
            return null;
        }
        if (pc === MOS.OSRDCH) {
            if (mem[BRKFLG] & 0x80) {
                cpu.a = 27;
                this._setCarry(true);
                this._ret();
                return null;
            }
            if (!this._keys.length) return this._wait('key');
            cpu.a = this._keys.shift();
            this._setCarry(false);
            this.inputMethod = null;
            this._ret();
            return null;
        }
        if (pc === MOS.OSBYTE) return this._osbyte();
        return this._osword();
    }

    _wait (method) {
        if (this.phase !== 'running') return 'no-ready-prompt';
        if (!this._interactive) {
            if (method === 'line' && this._inputs.length) return null;
            if (method === 'key' && this._inputs.length) {
                this.sendKey(`${this._inputs.shift()}\r`);
                return null;
            }
            return 'input-exhausted';
        }
        this.inputMethod = method;
        return 'waiting';
    }

    _osbyte () {
        const cpu = this.cpu;
        const mem = this.mem;
        const a = cpu.a;
        const x = cpu.l;
        const y = cpu.h;
        const done = (l = x, h = y) => {
            cpu.l = l & 0xff;
            cpu.h = h & 0xff;
            this._ret();
            return null;
        };
        switch (a) {
        case 0x7e: // acknowledge Escape
            mem[BRKFLG] = 0;
            this._keys.length = 0;
            return done(0xff, y);
        case 0x80: return done(0, 0); // ADVAL: no ADC, empty buffers
        case 0x81: { // INKEY
            if (y === 0xff) {
                if (x === 0) return done(0, 0); // OS version: BBC Micro OS 0.1-ish
                const number = (256 - x) & 0xff;
                const pressed = this._held.has(number) || (number === 113 && (mem[BRKFLG] & 0x80));
                return done(pressed ? 0xff : 0, pressed ? 0xff : 0);
            }
            if (mem[BRKFLG] & 0x80) { this._inkeyDeadline = null; return done(0, 0x1b); }
            if (this._keys.length) {
                this._inkeyDeadline = null;
                this.inputMethod = null;
                return done(this._keys.shift(), 0);
            }
            const timeout = (y << 8) | x;
            if (this._inkeyDeadline === null) this._inkeyDeadline = this.centiseconds() + timeout;
            if (this.centiseconds() >= this._inkeyDeadline) {
                this._inkeyDeadline = null;
                return done(0xff, 0xff);
            }
            if (!this._interactive) {
                // Nobody types into a scripted run: let the time pass at once.
                this._clockOffset += (this._inkeyDeadline - this.centiseconds()) * 10 + 10;
                this._inkeyDeadline = null;
                return done(0xff, 0xff);
            }
            this.inputMethod = 'key';
            return 'waiting';
        }
        case 0x86: return done(this._vdu.col, this._vdu.row); // POS, VPOS
        case 0x87: return done(0, this._vdu.mode); // character at the cursor, MODE
        case 0x84: return done(0x00, 0x80); // HIMEM of the screen mode (BBC MOS answer)
        default: return done(); // *FX settings and the rest: accepted, no effect
        }
    }

    _osword () {
        const cpu = this.cpu;
        const mem = this.mem;
        const block = cpu.hl;
        const at = i => (block + i) & 0xffff;
        const finish = () => { this._ret(); return null; };
        switch (cpu.a) {
        case 0: { // read a line
            if (mem[BRKFLG] & 0x80) {
                this._setCarry(true);
                return finish();
            }
            if (this.phase === 'boot' || this.phase === 'typing') {
                this.phase = 'typing';
                if (this._lines.length) {
                    this._fillLine(block, this._lines.shift(), false);
                } else {
                    this._fillLine(block, 'RUN', false);
                    this.phase = 'running';
                    this._runMark = this.raw.length;
                }
                return finish();
            }
            if (this._atPrompt()) return 'done';
            if (this._typed.length) {
                this.inputMethod = null;
                this._fillLine(block, this._typed.shift(), true);
                return finish();
            }
            if (!this._interactive && this._inputs.length) {
                this._fillLine(block, this._inputs.shift(), true);
                return finish();
            }
            return this._wait('line');
        }
        case 1: { // read the clock (TIME)
            let value = this.centiseconds();
            for (let i = 0; i < 5; i++) { mem[at(i)] = value & 0xff; value = Math.floor(value / 256); }
            return finish();
        }
        case 2: { // write the clock
            let value = 0;
            for (let i = 4; i >= 0; i--) value = value * 256 + mem[at(i)];
            this._clockOffset += value * 10 - (this.now() - this._clockBase + this._clockOffset);
            return finish();
        }
        case 7: { // SOUND
            const word = i => mem[at(i)] | (mem[at(i + 1)] << 8);
            const sound = {channel: word(0), amplitude: (word(2) << 16) >> 16, pitch: word(4), duration: word(6)};
            this.sounds.push(sound);
            if (this.sounds.length > 256) this.sounds.shift();
            this.onSound?.(sound);
            return finish();
        }
        case 9: // POINT: this runner keeps no framebuffer; report "off screen" (-1)
            mem[at(4)] = 0xff;
            return finish();
        case 10: // read a character definition
            for (let i = 1; i <= 8; i++) mem[at(i)] = 0;
            return finish();
        case 14: { // read the real-time clock as a string
            const date = new Date();
            const two = value => String(value).padStart(2, '0');
            const text = `${WEEKDAYS[date.getDay()]},${two(date.getDate())} ${MONTHS[date.getMonth()]} ` +
                `${date.getFullYear()}.${two(date.getHours())}:${two(date.getMinutes())}:${two(date.getSeconds())}`;
            Array.from(text).forEach((ch, i) => { mem[at(i)] = ch.charCodeAt(0); });
            mem[at(text.length)] = 13;
            return finish();
        }
        default: // ENVELOPE (8), set clock string (15), …: accepted
            return finish();
        }
    }

    /** CP/M BDOS for the Acorn build's file layer: no disk, console calls go to the screen. */
    _bdos () {
        const cpu = this.cpu;
        const setA = value => { cpu.a = value & 0xff; cpu.l = value & 0xff; };
        switch (cpu.c) {
        case 0: return 'exit';
        case 2: this._emit(cpu.e); break;
        case 12: cpu.hl = 0x0022; setA(0x22); break;
        case 15: case 16: case 17: case 18: case 19: case 20: case 21: case 22: case 23: case 33: case 34:
            setA(0xff); break; // open, close, search, delete, read, write, make, rename: no disk
        default: setA(0); break;
        }
        this._ret();
        return null;
    }

    _finish (reason) {
        const output = this._runMark > 0 ? this.programOutput : this.raw;
        this.phase = 'done';
        this.inputMethod = null;
        this._result = {phase: 'done', done: true, reason, output};
        return this._result;
    }
}

export default BbcAcornZ80Runner;
