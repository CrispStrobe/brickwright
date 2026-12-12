// SPDX-License-Identifier: BSD-3-Clause
// Source-level debugging for one attached image: breakpoint bindings, source
// steps, run to line, and the identity of each stop. The runner remains the
// execution owner; this object only asks its target for bounded work and
// tells the runner when the visible state changed.
//
// Every stop gets a new id. Code, the Debugger and any inspection taken at a
// stop can compare ids instead of guessing whether two views describe the same
// instant.

import {createSourceStep, SOURCE_STEP_COMMANDS, SOURCE_STEP_KINDS} from '../code-source-stepper.js';

const describeStop = (info, pc) => {
    const location = info.locate(pc);
    return location && location.origin === 'authored' ? location : null;
};

// Does live code memory still hold the bytes the map describes for this
// site? A program that rewrote its own code (or IAP flash writes) must not
// get a source arrow from a listing that no longer matches the machine.
const siteMatchesMemory = (target, site) => {
    if (!site?.bytes) return true;
    try {
        const live = target.readMem(target.kind === 'riscv32' ? 'mem' : 'code', site.start, site.bytes.length);
        return Boolean(live && site.bytes.every((value, i) => live[i] === value));
    } catch {
        return false;
    }
};

export function createSourceDebugController ({info, target, machine, schedule, onChange = () => {},
    budget = 4000, maxInstructions = 2_000_000}) {
    if (!info || !target || !machine) throw new TypeError('source debugging needs debug information, a target and a machine');
    const defer = typeof schedule === 'function' ? schedule : callback => setTimeout(callback, 0);
    let requested = [];
    let bindings = Object.freeze([]);
    let handles = [];
    let breakpointAddresses = new Set();
    let runTo = null;
    let active = null;
    let stopSeq = 0;
    let stop = null;
    let disposed = false;

    const clearHandles = list => list.forEach(handle => { try { target.clearBreakpoint(handle); } catch { /* detached */ } });

    const record = (reason, pc, extra = {}) => {
        stop = Object.freeze({id: ++stopSeq, reason, pc, ...extra});
        return stop;
    };

    const finishStep = result => {
        active = null;
        record(result.reason, result.pc, {executed: result.executed,
            ...(result.during ? {during: result.during} : {})});
        onChange();
        return result;
    };

    const pump = () => {
        if (!active || disposed) return;
        let result;
        try { result = active.engine.advance(budget); }
        catch (error) {
            active = null;
            record('error', machine.pc(), {message: String(error?.message || error)});
            onChange();
            return;
        }
        if (result.done) finishStep(result);
        else defer(pump);
    };

    return {
        info,
        get busy () { return Boolean(active); },
        get stop () { return stop; },

        /** Bind the editor's requested lines to code breakpoints on this image. */
        setBreakpoints (lines) {
            clearHandles(handles);
            handles = [];
            breakpointAddresses = new Set();
            requested = [...new Set((lines || []).filter(Number.isSafeInteger))].sort((a, b) => a - b);
            bindings = Object.freeze(requested.map(line => {
                const binding = info.resolveLine(line);
                if (!binding.sites.length) return Object.freeze({requested: line, status: binding.status, line: null, addresses: []});
                const addresses = [];
                for (const site of binding.sites) {
                    const handle = target.setBreakpoint({kind: 'code', addr: site.start});
                    if (typeof handle !== 'number') {
                        return Object.freeze({requested: line, status: 'refused', line: binding.line, addresses,
                            reason: handle?.unsupported || 'the machine refused the breakpoint'});
                    }
                    handles.push(handle);
                    breakpointAddresses.add(site.start);
                    addresses.push(site.start);
                }
                return Object.freeze({requested: line, status: binding.status, line: binding.line,
                    addresses: Object.freeze(addresses)});
            }));
            onChange();
            return bindings;
        },
        get breakpoints () { return bindings; },

        /** A halt the runner observed outside a source step. */
        noteHalt (why) {
            if (active) return null;
            const pc = Number.isSafeInteger(why?.pc) ? why.pc : machine.pc();
            if (runTo) {
                const reached = runTo.addresses.includes(pc);
                clearHandles(runTo.handles);
                const line = runTo.line;
                runTo = null;
                if (reached) return record('run-to', pc, {line});
            }
            const cause = why?.cause;
            const reason = cause === 'breakpoint' && breakpointAddresses.has(pc) ? 'breakpoint'
                : cause === 'user' ? 'pause' : cause || 'halt';
            return record(reason, pc);
        },
        /** Continue, Stop and restart end the current stop. */
        clearStop () { stop = null; },

        step (kind) {
            const spec = SOURCE_STEP_COMMANDS[kind];
            if (!spec) return {unsupported: `no source step named ${kind}`};
            if (active) return {unsupported: 'a source step is already in progress'};
            stop = null;
            active = {kind, engine: createSourceStep({info, machine, ...spec, maxInstructions})};
            defer(pump);
            return undefined;
        },
        /** Pause during a source step: stop searching and report where it is. */
        cancel () {
            if (!active) return null;
            return finishStep(active.engine.cancel());
        },

        /** Arm temporary breakpoints for a run to `line`; the caller resumes. */
        armRunTo (line) {
            const binding = info.resolveLine(line);
            if (!binding.sites.length) return {accepted: false, code: 'unbound-line', binding};
            if (runTo) clearHandles(runTo.handles);
            const armed = {line: binding.line, addresses: [], handles: []};
            for (const site of binding.sites) {
                const handle = target.setBreakpoint({kind: 'code', addr: site.start});
                if (typeof handle !== 'number') {
                    clearHandles(armed.handles);
                    return {accepted: false, code: 'breakpoint-refused', reason: handle?.unsupported};
                }
                armed.handles.push(handle);
                armed.addresses.push(site.start);
            }
            runTo = armed;
            stop = null;
            return {accepted: true, binding};
        },

        location () {
            const pc = machine.pc();
            const location = describeStop(info, pc);
            if (location && !siteMatchesMemory(target, location.site)) {
                return Object.freeze({source: info.source.id, digest: info.source.digest, line: null, exact: false,
                    pc, diverged: true});
            }
            return location ? Object.freeze({source: info.source.id, digest: info.source.digest, line: location.line,
                column: location.column, exact: location.exact, pc}) : Object.freeze({source: info.source.id,
                digest: info.source.digest, line: null, exact: false, pc, unmapped: true});
        },

        snapshot (paused) {
            return Object.freeze({
                source: info.source, image: info.image, producer: info.producer,
                steps: SOURCE_STEP_KINDS, lines: info.lines, breakpoints: bindings,
                busy: Boolean(active), stop: paused ? stop : null,
                location: paused && !active ? this.location() : null
            });
        },

        dispose () {
            disposed = true;
            active = null;
            clearHandles(handles);
            if (runTo) clearHandles(runTo.handles);
            handles = [];
            runTo = null;
        }
    };
}
