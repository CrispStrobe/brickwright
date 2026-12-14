// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors
//
// ONE CLOCK for the Robot Lab: the program's time and the simulated time are
// the same clock on every machine (docs/SIM-LAB-PLAN.md §4.9, "One clock").
//
// THE BUG THIS REMOVES. The physics runs in a worker that advances at most
// MAX_BATCH_STEPS (100 ms) of simulated time per round trip and used to drop the
// wall time it could not keep up with, while the Scratch VM and the spikeprime
// extension ran on WALL time: `wait 5 seconds`, the `timer` reporter, `move for
// 2 seconds`, the extension's estimated and stall waits. On a slow machine the
// world fell behind the program's clock, so a timed block ended early in
// simulated time: the same program drove a shorter distance on a slow
// Chromebook than on a fast Mac.
//
// THE RULE. Program time advances only by VM steps, a step only runs when the
// world has caught up with it, and each step buys exactly its nominal
// `runtime.currentStepTime` of simulated time (the SPIKE arena's VmStepClock,
// spike-arena/arena-clock.js, counts the steps; here it also holds them back):
//
//   step k        the VM runs at program time T (runtime.currentMSecs = epoch + T);
//                 its commands reach the hub in that step's promise continuations
//   flush         a macrotask later (after those continuations): session.tick(stepMs)
//   applied       the batch has reached the hub (session.idle()): program time is
//                 T + stepMs = the session's simulated time; the extension's timers
//                 due by then fire, and their continuations run
//   step k + 1    only now may the VM step again: the VM's interval tick that came
//                 while the world was busy was held back and runs as soon as it is applied
//
// If the physics cannot keep up, the whole program slows down — the real-time
// factor drops below 1 — and never runs ahead of the world. This is the order
// the headless runs have always used (test/helpers/spike-arena-vm.mjs: timers,
// VM step, world tick, in fake time), now in the browser too.
//
// WHAT IS ON THIS CLOCK while installed:
//   - the VM's own: control_wait and every stack timer, and the `timer`
//     reporter, read `runtime.currentMSecs`, which _step refreshes through
//     `runtime.updateCurrentMSecs()` — replaced on the instance while installed;
//   - the CrispStrobe extensions' timers: the adapter
//     (scratch-vm extensions/crispstrobe/adapter.js) hands each extension a
//     setTimeout/setInterval/clearTimeout/clearInterval/Date that use
//     `runtime.bwProgramClock` (this object) while it is set, the browser's
//     otherwise — `move for N seconds`, `_waitForMovement`'s fallback and stall
//     timers, the send rate limiter, the hub timer;
//   - NOT the VM's stepping interval itself (wall time: it is the pace a fast
//     machine keeps), and not the virtual hub's transports, which deliver at
//     once (spike-prime-peripheral.js notifies on every hubState.changed()).
//
// On uninstall (Pause, a new model, the pane closing) timers still pending move
// to the wall clock with the time they had left, so nothing waits forever.

import {VmStepClock} from '../spike-arena/arena-clock.js';

/** The window the real-time factor is measured over (wall ms). */
export const RTF_WINDOW_MS = 2000;

/** A macrotask: runs after every promise continuation the current task queued. */
const macrotask = fn => setTimeout(fn, 0);
const wallNow = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

/** Reports an error thrown by a program-clock timer as a real timer's would be: uncaught, not swallowed. */
const rethrow = error => { setTimeout(() => { throw error; }, 0); };

/** A pause longer than this (Pause, a hidden tab) starts slow motion's pacing afresh instead of catching up. */
export const SLOW_MOTION_GAP_MS = 250;

/**
 * Slow motion's wait before a step counts as done. Simulated time is paced against the wall clock
 * from where slow motion (or this scale) began: simulated ms `simMs` is due at
 * `start.wall + (simMs - start.sim) / scale`. Waiting a fixed `ms * (1 / scale - 1)` after every
 * step instead ran too fast, because each wait came on top of the step's own time and the VM's
 * frame cadence (½× measured 0.72 of real time).
 * @param {{scale: number, wall: number, sim: number, last: number}|null} pace the pacing so far, or null
 * @param {{scale: number, simMs: number, nowMs: number}} now
 * @returns {{ms: number, pace: object}} how long to wait, and the pacing to keep
 */
export const slowMotionWait = (pace, {scale, simMs, nowMs}) => {
    const fresh = !pace || pace.scale !== scale || nowMs - pace.last > SLOW_MOTION_GAP_MS + (simMs - pace.lastSim) / scale;
    const base = fresh ? {scale, wall: nowMs, sim: simMs, last: nowMs, lastSim: simMs} : pace;
    const due = base.wall + (simMs - base.sim) / scale;
    const ms = Math.max(0, due - nowMs);
    return {ms, pace: {...base, last: nowMs + ms, lastSim: simMs}};
};

export class SimLabClock {
    /**
     * @param {object} [options]
     * @param {function(function): void} [options.defer] schedules a macrotask (default setTimeout 0)
     * @param {function(): number} [options.wallNow] wall ms for the real-time factor
     * @param {boolean} [options.paceNominal] let browser deadlines pace exactly 1×
     */
    constructor ({defer = macrotask, wallNow: now = wallNow, paceNominal = false} = {}) {
        this.defer = defer;
        this.wallNow = now;
        this.paceNominal = paceNominal;
        this.steps = new VmStepClock({beforeStep: () => this._beforeStep(), afterStep: ms => this._afterStep(ms)});
        this.runtime = null;
        this.session = null;
        this._scale = 1;
        this._reset();
    }

    /** Requested simulated time per wall time; hardware may run slower. */
    get timeScale () { return this._scale; }

    set timeScale (scale) {
        if (this._scale === scale) return;
        this._workBudget?.scaledNow.now();
        this._scale = scale;
        this._pace = null;
        this._finishPace?.();
    }

    _reset () {
        this._pace = null;
        /** Program ms since install: the VM's steps the world has caught up with. */
        this.programMs = 0;
        /** Simulated ms a step has bought that the world has not yet applied. */
        this.owedMs = 0;
        this.epoch = 0;
        this.simStart = 0;
        this.deferred = false;
        this._timers = new Map();
        this._nextTimer = 1;
        this._samples = [];
        this._generation = (this._generation || 0) + 1;
        /** VM steps run, steps held back until the world caught up, the largest program-vs-simulated gap seen when a step began. */
        this.stats = {steps: 0, heldBack: 0, maxSkewMs: 0};
    }

    /** True while this clock drives a runtime. */
    get installed () { return this.runtime !== null; }

    /**
     * Put `runtime` (a scratch-vm Runtime) and `session` (a SimSession) on one clock.
     * Installing again on the same runtime keeps program time and its timers.
     * A replacement session only advances from steps taken on that session.
     */
    install (runtime, session) {
        if (!runtime || typeof runtime._step !== 'function') return false;
        if (this.runtime === runtime) {
            if (this.session !== session) {
                this._generation++;
                this._finishPace?.();
                this._pace = null;
                this.owedMs = 0;
                this.deferred = false;
                this.session = session;
                this._alignSession();
            }
            return false;
        }
        if (this.runtime) this.uninstall();
        if (!this.steps.install(runtime)) return false;
        this._reset();
        this.runtime = runtime;
        this.session = session;
        // Continuous with the wall clock at install: a wait already running does not jump.
        this.epoch = Date.now();
        this._alignSession();
        this._ownUpdate = Object.getOwnPropertyDescriptor(runtime, 'updateCurrentMSecs');
        this._ownClock = Object.getOwnPropertyDescriptor(runtime, 'bwProgramClock');
        try {
            const originalUpdate = runtime.updateCurrentMSecs;
            const update = (...args) => {
                if (this.runtime === runtime && this._update === update) runtime.currentMSecs = this.now();
                else return originalUpdate?.apply(runtime, args);
            };
            this._update = update;
            runtime.updateCurrentMSecs = update;
            runtime.bwProgramClock = this;
            this._installWorkBudget(runtime);
            this._sample();
            update();
        } catch (error) {
            this.uninstall();
            throw error;
        }
        return true;
    }

    _alignSession () {
        this._rebasePhysics = this.session?.physicsPending === true;
        this.simStart = this.session ? this.session.time - this.programMs : 0;
    }

    /**
     * Fast forward's share of a VM step's wall-clock work budget.
     *
     * scratch-vm's sequencer keeps re-running yielding threads inside one step until 75 % of
     * `currentStepTime` (25 ms) of WALL time has passed (sequencer.js stepThreads, WORK_TIME). On
     * this clock that spin buys nothing: program time and the world only advance between steps,
     * so a `wait until`, a `broadcast and wait` or a polling `repeat until` re-reads the same state
     * for 25 ms. Every step then cost at least 25 ms of wall time, and 4× fast forward could not
     * pass about 1×: Atlas Six, six motors joined by broadcast-and-wait, ran at 0.6 of real time
     * when asked for 4× (measured locally 2026-12-10; 46 % of the page's CPU in garbage
     * collection from the spin), and its CI intake took 8 minutes. So while the clock is
     * installed, the sequencer's timer runs `timeScale` times faster above 1×: a step's work
     * budget is the wall time that step stands for (8.3 ms at 4×). Measured with the same
     * scaling on Atlas Six: 0.6 → 1.5 of real time. 1× and slow motion keep the VM's own budget.
     * @param {object} runtime the scratch-vm Runtime being installed
     */
    _installWorkBudget (runtime) {
        const timer = runtime.sequencer && runtime.sequencer.timer;
        if (!timer || !timer.nowObj || typeof timer.nowObj.now !== 'function') return;
        const base = timer.nowObj;
        let lastRaw = base.now();
        let scaled = lastRaw;
        const scaledNow = {now: () => {
            const raw = base.now();
            scaled += (raw - lastRaw) * Math.max(1, this.timeScale || 1);
            lastRaw = raw;
            return scaled;
        }};
        timer.nowObj = scaledNow;
        this._workBudget = {timer, base, scaledNow};
    }

    _uninstallWorkBudget () {
        const budget = this._workBudget;
        this._workBudget = null;
        if (budget && budget.timer.nowObj === budget.scaledNow) budget.timer.nowObj = budget.base;
    }

    /** Back to wall time: the VM steps freely again, pending timers move to the wall clock. */
    uninstall () {
        const runtime = this.runtime;
        if (!runtime) return false;
        this.steps.uninstall();
        this._uninstallWorkBudget();
        if (this._update && Object.getOwnPropertyDescriptor(runtime, 'updateCurrentMSecs')?.value === this._update) {
            if (this._ownUpdate) Object.defineProperty(runtime, 'updateCurrentMSecs', this._ownUpdate);
            else delete runtime.updateCurrentMSecs;
        }
        this._update = null;
        if (Object.getOwnPropertyDescriptor(runtime, 'bwProgramClock')?.value === this) {
            if (this._ownClock) Object.defineProperty(runtime, 'bwProgramClock', this._ownClock);
            else delete runtime.bwProgramClock;
        }
        this.runtime = null;
        this.session = null;
        const pending = [...this._timers.values()];
        this._timers.clear();
        // Bumping the generation drops a flush or an application still on its way.
        this._generation += 1;
        this._finishPace?.();
        for (const timer of pending) this._toWall(timer);
        return true;
    }

    /** The program's Date.now(): continuous with the wall clock at install, then simulated time. */
    now () { return this.epoch + this.programMs; }

    /** Simulated ms the session has applied since install (equals programMs whenever a step may run). */
    get simulatedMs () {
        return this.session && !this._rebasePhysics ? this.session.time - this.simStart : this.programMs;
    }

    /** True when the step hook is installed but the runtime steps around it (arena-clock.js isInert). */
    get inert () { return this.steps.isInert(); }

    /** Called once per animation frame by the pane: the inertness check counts frames. */
    noteFrame () { this.steps.take(); }

    /** Program ms per wall ms over the last RTF_WINDOW_MS (null until measured). */
    get realTimeFactor () {
        const s = this._samples;
        if (s.length < 2) return null;
        const wall = s[s.length - 1][0] - s[0][0];
        if (wall < RTF_WINDOW_MS / 4) return null;
        return (s[s.length - 1][1] - s[0][1]) / wall;
    }

    _sample () {
        const wall = this.wallNow();
        this._samples.push([wall, this.programMs]);
        while (this._samples.length > 2 && wall - this._samples[1][0] >= RTF_WINDOW_MS) this._samples.shift();
    }

    // ---- the step gate (VmStepClock hooks) --------------------------------------------------

    _beforeStep () {
        if (this.session?.failed || this.session?._disposed) return false;
        const earlierPhysics = this.owedMs === 0 && this.session?.physicsPending;
        if (earlierPhysics) this._rebasePhysics = true;
        if (this.owedMs > 0 || earlierPhysics) {
            // After Pause or a manual tick, the shared session can still owe
            // physics from outside this run. Wait before the VM reads the world.
            if (!this.deferred) this.stats.heldBack += 1;
            this.deferred = true;
            return false;
        }
        if (this._rebasePhysics) {
            this._alignSession();
            this._pace = null;
            this._samples = [];
            this._sample();
        }
        this.deferred = false;
        this._stepGeneration = this._generation;
        this.stats.steps += 1;
        this.stats.maxSkewMs = Math.max(this.stats.maxSkewMs, Math.abs(this.simulatedMs - this.programMs));
        return true;
    }

    _afterStep (ms) {
        if (this._stepGeneration !== this._generation) return;
        this.owedMs += ms;
        const generation = this._generation;
        this.defer(() => { if (generation === this._generation) this._flush(generation); });
    }

    _flush (generation) {
        const ms = this.owedMs;
        if (ms <= 0) return;
        const session = this.session;
        const current = () => generation === this._generation && !session?.failed && !session?._disposed;
        if (!current()) return;
        if (!session) { this._applied(ms); return; }
        session.tick(ms);
        if (!current()) return;

        // Pace against wall time after physics acknowledges this step. Pending
        // delays belong to this session and speed and may be released early.
        session.idle().then(() => {
            if (!current()) return null;
            if (this.timeScale <= 0 || (this.timeScale === 1 && !this.paceNominal)) {
                this._pace = null;
                return null;
            }
            const wait = slowMotionWait(this._pace,
                {scale: this.timeScale, simMs: this.programMs + ms, nowMs: this.wallNow()});
            this._pace = wait.pace;
            if (wait.ms <= 0) return null;
            return new Promise(resolve => {
                const finish = () => {
                    if (this._finishPace !== finish) return;
                    this._finishPace = null;
                    clearTimeout(timer);
                    resolve();
                };
                const timer = setTimeout(finish, wait.ms);
                this._finishPace = finish;
            });
        }).then(() => {
            if (current()) this._applied(ms);
        }, () => {
            // A rejected physics batch did not advance simulated time. The
            // session reports the error and the outstanding debt gates the VM.
        });
    }

    _selfPaced () {
        return this.timeScale > 1 || (this.paceNominal && this.timeScale === 1);
    }

    _applied (ms) {
        const generation = this._generation;
        const runtime = this.runtime;
        this.owedMs = Math.max(0, this.owedMs - ms);
        this.programMs += ms;
        this._sample();
        this._runTimers();
        // A due program timer may stop or replace this clock synchronously.
        // Only the runtime/generation that completed the step may continue it.
        if (generation !== this._generation || !runtime || this.runtime !== runtime) return;
        if (this.deferred || this._selfPaced()) {
            // Deadline-paced runs request the next VM step after physics and
            // timer continuations finish, without waiting for a rounded VM tick.
            // A macrotask, so the timers' continuations (a resolved wait, a rate-limited send) come first.
            this.defer(() => {
                if (generation !== this._generation || this.runtime !== runtime || (!this.deferred && !this._selfPaced()) || this.owedMs > 0) return;
                runtime._step();
            });
        }
    }

    // ---- timers on program time (the adapter's setTimeout & co.) -------------------------

    _add (fn, ms, args, repeat) {
        const delay = Math.max(0, Number(ms) || 0);
        const timer = {bwProgramTimer: true, clock: this, id: this._nextTimer++, fn, args,
            due: this.programMs + delay, every: repeat ? Math.max(1, delay) : 0, wall: null, wallRepeat: false};
        this._timers.set(timer.id, timer);
        return timer;
    }

    setTimeout (fn, ms, ...args) { return this._add(fn, ms, args, false); }

    setInterval (fn, ms, ...args) { return this._add(fn, ms, args, true); }

    /** Cancels a timer this clock made, whether it still runs on program time or moved to the wall. */
    clearTimer (timer) {
        if (!timer || timer.clock !== this) return;
        timer.cancelled = true;
        if (this._timers.get(timer.id) === timer) this._timers.delete(timer.id);
        if (timer.wall !== null) {
            if (timer.wallRepeat) clearInterval(timer.wall);
            else clearTimeout(timer.wall);
            timer.wall = null;
        }
    }

    clearTimeout (timer) { this.clearTimer(timer); }

    clearInterval (timer) { this.clearTimer(timer); }

    /** Fires every timer due by programMs, in due order; an interval fires at most once per call. */
    _runTimers () {
        const generation = this._generation;
        const due = [...this._timers.values()].filter(timer => timer.due <= this.programMs)
            .sort((a, b) => a.due - b.due || a.id - b.id);
        for (const timer of due) {
            if (generation !== this._generation) return;
            if (this._timers.get(timer.id) !== timer) continue;
            if (timer.every) {
                const elapsed = this.programMs - timer.due;
                timer.due += (Math.floor(elapsed / timer.every) + 1) * timer.every;
            } else this._timers.delete(timer.id);
            try { timer.fn(...timer.args); } catch (error) { rethrow(error); }
        }
    }

    _toWall (timer) {
        if (timer.cancelled) return;
        const remaining = Math.max(0, timer.due - this.programMs);
        const run = () => { try { timer.fn(...timer.args); } catch (error) { rethrow(error); } };
        if (!timer.every) {
            timer.wall = setTimeout(() => { timer.wall = null; run(); }, remaining);
            return;
        }
        timer.wall = setTimeout(() => {
            run();
            if (timer.cancelled) return;
            timer.wall = setInterval(run, timer.every);
            timer.wallRepeat = true;
        }, remaining);
    }
}
