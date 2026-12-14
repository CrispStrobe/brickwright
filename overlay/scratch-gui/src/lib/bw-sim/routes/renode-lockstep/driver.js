// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors
//
// The lockstep client for an emulated SPIKE hub (docs/ROBOT-LAB-SPIKE-EMULATION.md
// §2.4): ONE exchange per physics step, begin/end around them, and the checks
// that keep the two clocks one clock (contract.js). It talks to a TRANSPORT —
// {call(operation, args) → Promise<reply>} — never to Tauri directly:
//
//   - capabilityTransport(capabilities) (below) is the desktop one: the broker
//     functions native-renode-capability.js builds, keyed by operation name;
//     it exists once the native owner adds the lockstep ops (brickwright-lite#1055);
//   - tests use an in-process fake that models a SPIKE firmware
//     (test/bw-sim-renode-lockstep-fake.mjs).
//
// One request in flight at a time; a failed or desynchronised step fails the
// driver for good (`failed`), so the next call refuses instead of guessing.

import {LOCKSTEP_OPS, QUANTA_US, LockstepContractError, LockstepDesyncError, LockstepUnsupportedError,
    advertisesLockstep, parseReply, readSnapshot, readStepFrame, frameIdentity, stepRequest} from './contract.js';

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

/**
 * A transport over the native broker's capability object
 * ({'renode.spike.lockstep.step': args => Promise, …}); null when it lacks the lockstep ops.
 */
export const capabilityTransport = capabilities => {
    if (!lockstepAvailable(capabilities)) return null;
    return {
        call (operation, args) {
            const handler = capabilities[operation];
            if (typeof handler !== 'function') return Promise.reject(new LockstepContractError(`the desktop runtime has no '${operation}'`));
            return handler(args);
        }
    };
};

/** Whether a native capability object can run lockstep at all (the pane's gate). */
export const lockstepAvailable = capabilities => Boolean(capabilities) &&
    [LOCKSTEP_OPS.begin, LOCKSTEP_OPS.step, LOCKSTEP_OPS.end].every(op => typeof capabilities[op] === 'function');

export class RenodeLockstepDriver {
    /**
     * @param {object} options
     * @param {{call: Function}} options.transport
     * @param {'nuttx'|'micropython'} [options.backend]
     * @param {'default'|'six-motors'|'dual-ultrasonic'} [options.topology]
     * @param {number} [options.quantumUs] 5000 (one physics step) or 10000
     * @param {boolean} [options.manageSession] start/close the Renode session around lockstep
     *        (the existing session.start/run/close ops); false when a caller already owns it
     *        (and has resumed the guest: begin refuses a debugger-halted hub)
     * @param {Function} [options.onEnd] called once when end() has finished (the route
     *        releases the hub's configurationOwner claim there)
     * @param {Function} [options.beforeLockstep] async, run once the guest runs and before
     *        lockstep.begin (the route uploads the program there: program packets wait for
     *        the firmware's reply in WALL time, so they need a free-running guest, plan §2.6)
     * @param {Function} [options.beforeEnd] async, run before lockstep.end while lockstep is
     *        still running (the route STOPs the program there); its failure is reported
     *        like end()'s own, after the session is closed
     */
    constructor ({transport, backend = 'nuttx', topology = 'default', quantumUs = 5000, manageSession = true, onEnd = null,
        beforeLockstep = null, beforeEnd = null}) {
        if (!transport || typeof transport.call !== 'function') throw new TypeError('a lockstep transport needs call(operation, args)');
        if (!QUANTA_US.includes(quantumUs)) throw new TypeError(`quantumUs must be one of ${QUANTA_US.join(', ')}`);
        this.transport = transport;
        this.backend = backend;
        this.topology = topology;
        this.quantumUs = quantumUs;
        this.manageSession = manageSession;
        this.onEnd = typeof onEnd === 'function' ? onEnd : null;
        this.beforeLockstep = typeof beforeLockstep === 'function' ? beforeLockstep : null;
        this.beforeEnd = typeof beforeEnd === 'function' ? beforeEnd : null;
        /** Called with every accepted snapshot (the begin frame, then each step's). */
        this.observers = [];
        /** The begin frame's clock: the emulator's virtual time at Lab time 0. */
        this.t0Ns = null;
        this.clockNs = null;
        this.seq = -1;
        this.identity = null;
        this.targetFrame = null;
        /** The last accepted snapshot. */
        this.frame = null;
        /** Ports of the emulated hub ([{id, attached, kind}], from the begin frame). */
        this.ports = [];
        this.state = 'idle';
        this.failed = null;
        this._busy = false;
        /** Exchanges done and the wall time they took (the real-time factor's denominator). */
        this.stats = {exchanges: 0, exchangeMs: 0, maxExchangeMs: 0};
    }

    get began () {
        return this.state === 'running';
    }

    async _call (operation, args) {
        return parseReply(await this.transport.call(operation, args));
    }

    /** Starts the session (if managed), pauses the machine into lockstep and records t0. */
    async begin () {
        if (this.state !== 'idle' || this.ending) throw new Error(`lockstep begin: the driver is ${this.ending ? 'closing' : this.state}`);
        this.state = 'beginning';
        this.beginning = Promise.resolve().then(() => this._begin());
        return this.beginning;
    }

    async _begin () {
        const checkOpen = () => {
            if (this.ending) throw new DOMException('Lockstep was closed during startup.', 'AbortError');
        };
        try {
            checkOpen();
            if (this.manageSession) {
                await this._call(LOCKSTEP_OPS.sessionStart, {backend: this.backend, ...(this.topology !== 'default' ? {topology: this.topology} : {})});
                this.sessionOpen = true;
                checkOpen();
            }
            // Gate on the running target, as the arena gates its ops on the first frame's
            // capabilities: an older runtime is "unsupported", never a failed lockstep.begin.
            const target = await this._call(LOCKSTEP_OPS.stateRead, {});
            checkOpen();
            if (!advertisesLockstep(target)) throw new LockstepUnsupportedError();
            /** The running target's state.read frame: what beforeLockstep may adapt to (capabilities). */
            this.targetFrame = target;
            if (this.manageSession) {
                // The session starts with the debugger holding the guest; lockstep.begin
                // stops a RUNNING emulation (renode-spike-prime#59), so resume it first.
                await this.transport.call(LOCKSTEP_OPS.run, {}); // replies 'running' (text, not a frame)
            }
            checkOpen();
            if (this.beforeLockstep) await this.beforeLockstep();
            checkOpen();
            const frame = readSnapshot(await this._call(LOCKSTEP_OPS.begin, {quantumUs: this.quantumUs}));
            this.frame = frame;
            this.t0Ns = this.clockNs = frame.clockNs;
            checkOpen();
            this.seq = frame.seq;
            this.identity = frameIdentity(frame);
            this.ports = frame.ports.map(p => ({...p}));
            this.state = 'running';
            this._notify(frame);
            return frame;
        } catch (error) {
            this.failed = error;
            this.state = 'failed';
            throw error;
        }
    }

    /**
     * One exchange: the inputs at t_k in, the emulator runs [t_k, t_k + quantum], the
     * drives over that quantum out.
     * @param {{shafts: object[], sensors: object[], hub?: object, motorPorts: string[]}} inputs
     * @returns {Promise<{clockNs, seq, drives, motors, frame}>}
     */
    async step ({shafts, sensors, hub, motorPorts}) {
        if (this.failed) throw this.failed;
        if (this.ending || this.state !== 'running') throw new Error(`lockstep step: the driver is ${this.ending ? 'closing' : this.state}`);
        if (this._busy) throw new Error('lockstep step: one exchange is already in flight');
        const expectClockNs = this.clockNs + this.quantumUs * 1000;
        const request = stepRequest({quantumUs: this.quantumUs, expectClockNs: this.clockNs, shafts, sensors, hub});
        this._busy = true;
        const started = now();
        try {
            const reply = await this._call(LOCKSTEP_OPS.step, request);
            if (this.ending || this.state !== 'running') throw new Error('lockstep step: the session ended during the exchange');
            const read = readStepFrame(reply, {expectClockNs, lastSeq: this.seq, identity: this.identity,
                quantumUs: this.quantumUs, motorPorts});
            this.clockNs = read.clockNs;
            this.seq = read.seq;
            this.frame = read.frame;
            const ms = now() - started;
            this.stats.exchanges++;
            this.stats.exchangeMs += ms;
            this.stats.maxExchangeMs = Math.max(this.stats.maxExchangeMs, ms);
            this._notify(read.frame);
            return read;
        } catch (error) {
            // Desync, contract breach, transport failure: the emulator's state is no longer
            // the Lab's. Fail closed (§2.7).
            if (!this.ending) {
                this.failed = error;
                this.state = 'failed';
            }
            throw error;
        } finally {
            this._busy = false;
        }
    }

    /** Adds an observer of every accepted snapshot; returns its removal. */
    observe (fn) {
        this.observers.push(fn);
        return () => { this.observers = this.observers.filter(o => o !== fn); };
    }

    _notify (frame) {
        // Observers record, never throw: one that does fails the step like a contract breach.
        for (const fn of this.observers) fn(frame);
    }

    /** Leaves lockstep and closes the session; every caller waits for the same cleanup. */
    end () {
        this.ending ??= Promise.resolve().then(() => this._end());
        return this.ending;
    }

    async _end () {
        await this.beginning?.catch(() => {});
        const stopProgram = this.state === 'running' ? this.beforeEnd : null;
        this.state = 'ending';
        this.beforeEnd = null;
        const errors = [];
        if (stopProgram) {
            try { await stopProgram(); } catch (error) { errors.push(error); }
        }
        if (this.t0Ns !== null) {
            try { await this._call(LOCKSTEP_OPS.end, {}); } catch (error) { errors.push(error); }
        }
        if (this.sessionOpen) {
            this.sessionOpen = false;
            try { await this._call(LOCKSTEP_OPS.sessionClose, {}); } catch (error) { errors.push(error); }
        }
        this.state = 'ended';
        if (this.onEnd) {
            const onEnd = this.onEnd;
            this.onEnd = null;
            try { onEnd(); } catch (error) { errors.push(error); }
        }
        if (errors.length) throw errors[0];
    }

}

export {LockstepContractError, LockstepDesyncError, LockstepUnsupportedError};
