// SPDX-License-Identifier: BSD-3-Clause
import {BbcZ80Runner} from 'bw-board/bbc-z80-runner.js';

import {integerArgs} from './z80-call.js';
import {checkpoint} from './z80-checkpoint.js';
import {RECORD_SERVICE} from './z80-records.js';
import {enterActivity, menuService, nextActivity} from './live-electron-activities.js';
import {serviceSound, SOUND_SERVICE, withSound, z80Sound} from './z80-sound.js';

const QUEUE_LIMIT = 128;

/**
 * Frame-driven BBCBASIC.COM session. The pinned board runner still owns
 * the CPU, BDOS console, source loader and instruction budget. Extend its
 * console hooks here so batch callers (debugger, oracle) keep their API.
 *
 * Keep pumping while waiting. A key or the next clock tick resumes the
 * interpreter, which implements TIME, INKEY, GET and INPUT itself. Stop also
 * cancels any pending Web Audio notes.
 */
export class LiveBbcZ80Runner extends BbcZ80Runner {
    constructor ({com, onSound, audio = false, now = () => performance.now(), maxOutputBytes = 8 * 1024 * 1024}) {
        super({com});
        this._now = now;
        this.sound = z80Sound({now, onSound, audio});
        if (!Number.isSafeInteger(maxOutputBytes) || maxOutputBytes < 1) throw new RangeError('Invalid Z80 output limit');
        this._outputLimit = maxOutputBytes;
        this._pending = [];
        this._lastPoll = -Infinity;
    }

    start (program, options = {}) {
        if (this._started) throw new Error('Use a fresh Z80 session for each program');
        this._started = true;
        if (options.learner) this._record = checkpoint(options.learner);
        const intro = /^\d+ REM BW-INTRO (en|de)\r?$/m.exec(program);
        if (options.activity) {
            this.activity = options.activity;
            this._epoch = options.epoch;
            program = enterActivity(program, this.activity);
        } else if (intro) this.activity = {id: 'intro', language: intro[1]};
        super.start(withSound(program), options);
        this._maxSteps = this._budget;
        this.live = /^[ \t]*\d+[ \t]+REM BW-LIVE[ \t]*$/m.test(program);
        return this;
    }

    feedKey (byte) {
        if (!Number.isInteger(byte) || byte < 1 || byte > 255) throw new RangeError('Expected a key byte 1..255');
        if (this._result || this._pending.length >= QUEUE_LIMIT) return false;
        this._pending.push(byte);
        return true;
    }

    _emit (byte) {
        if (this._outputFull) return;
        const loading = this._runMark === -1;
        super._emit(byte);
        if (this.phase === 'boot' && this._tailPrompt) this._promptStack = this.cpu.sp;
        if (loading && this._runMark > 0 && this._epoch === undefined) this._epoch = this._now();
        // VDU parameters and strings can contain LF followed by '>'. A
        // PRINT ending in ';' can also leave the real prompt mid-line.
        if (this._runMark <= 0) return;
        this._tailPrompt = byte === 62 && this.cpu.sp === this._promptStack;
        if (!this._tailPrompt && this.raw.length - this._runMark > this._outputLimit) {
            this._outputFull = true;
            this.raw = this.raw.slice(0, -1);
            // Stop at the end of this BDOS instruction.
            this._budget = this._spent + 1;
        }
    }

    get programOutput () {
        if (this._runMark <= 0) return '';
        return this.raw.slice(this._runMark, this._atEnd || this._tailPrompt ? -1 : undefined);
    }

    _bdos () {
        const {cpu, mem} = this;
        if (cpu.c === RECORD_SERVICE && this._runMark > 0 && this._record) {
            this._record(cpu.a, mem, cpu.ix);
            return super._bdos();
        }
        if (cpu.c === menuService && this.activity && this._runMark > 0) {
            this.next = nextActivity(this.activity, integerArgs(mem, cpu.ix));
            this.next.epoch = this._epoch;
            this.sound.stop();
            return super._bdos();
        }
        if (cpu.c === SOUND_SERVICE && this._runMark > 0) {
            // Stay on this CALL while the four-slot BBC queue is full.
            // Retry on a later frame, without evaluating the arguments twice.
            if (!serviceSound(this.sound.scheduler, mem, cpu.ix)) return 'waiting';
            return super._bdos();
        }
        // BBCBASIC.COM reads a millisecond counter in DE:HL via BDOS 248.
        // The interpreter does the centisecond conversion and timeout math.
        if (cpu.c === 248) {
            super._bdos();
            const ms = this._runMark > 0 ? this._now() - this._epoch : 0;
            cpu.de = ms >>> 16;
            cpu.hl = ms & 65535;
            return null;
        }

        // Learn the BDOS 6 keyboard call site while entering source. Even
        // GOTO loops poll for Escape from a different call site. They must
        // neither steal keys nor be mistaken for an interactive prompt.
        const caller = mem[cpu.sp] | (mem[cpu.sp + 1] << 8);
        const poll = cpu.c === 6 && cpu.e === 255;
        if (this.phase === 'typing' && poll && this._readSite === undefined) this._readSite = caller;
        if (this._runMark > 0 && poll && caller === this._readSite && !this._keys.length) {
            if (this._pending.length) {
                this._lastPoll = -Infinity;
                this._keys.push(this._pending.shift());
                this._budget = this._spent + this._maxSteps;
            } else {
                // The shipped COM polls about 425 instructions apart during
                // a timed read and 840 during GET/INPUT. A separate BASIC
                // INKEY(0) call goes through the evaluator and takes longer.
                const retry = this._spent - this._lastPoll < 1000;
                this._lastPoll = this._spent;
                if (retry) return 'waiting'; // resume at the same BDOS call
            }
        } else this._lastPoll = -Infinity;
        const result = super._bdos();
        // Replace the batch dry-poll heuristic with the observed read site.
        this._dryPolls = 0;
        return result;
    }

    _finish (reason) {
        if (reason === 'input-exhausted') {
            this._pausedAt = Math.floor((this._now() - this._epoch) / 10);
            this._waiting = {phase: this.phase, done: false, output: this.programOutput, waiting: true};
            return this._waiting;
        }
        this._atEnd = reason === 'ok';
        if (this._atEnd && !this._outputFull) this.sound.release();
        else this.sound.stop();
        return super._finish(this._outputFull ? 'output-limit' : reason);
    }

    pump (steps = 500000) {
        if (this._pausedAt !== undefined) {
            const tick = Math.floor((this._now() - this._epoch) / 10);
            if (!this._pending.length && tick === this._pausedAt) return this._waiting;
            // The instruction budget bounds uninterrupted computation.
            // A pupil can keep typing as long as the program stays responsive.
            this._budget = this._spent + this._maxSteps;
            this._pausedAt = undefined;
            this._lastPoll = -Infinity;
        }
        const result = super.pump(steps);
        result.waiting = Boolean(result.waiting);
        result.live = this.live;
        return result;
    }

    runToCompletion (steps) {
        let result;
        do {
            result = this.pump(steps);
        } while (!result.done && !result.waiting);
        return result;
    }
}
