// SPDX-License-Identifier: BSD-3-Clause
// The IDE is a second view of an execution owner, never a second simulator.
// Adapters publish capabilities and retain their own scheduler and teardown.

// Source units first: `statement` and `line` (with line-over/line-out as the
// source call policies) are distinct from instruction-level `over`/`out`,
// which step over or out of a machine CALL.
// `cp1` is one CP1 teaching command on the same 8049 that `insn` steps by
// one instruction: two valid meanings of Step on one machine, both kept.
const STEP_KINDS = Object.freeze(['statement', 'line', 'line-over', 'line-out', 'cp1', 'block', 'insn', 'cycle', 'over', 'out']);
const NO_LINES = Object.freeze([]);
const ACTIVE_PHASES = new Set(['running', 'stepping', 'paused']);
const refused = (code, reason) => ({accepted: false, code, reason});
const sessions = new WeakMap();
const sameArray = (a, b) => a.length === b.length && a.every((value, i) => value === b[i]);

const idle = generation => Object.freeze({
    generation, target: null, route: null, phase: 'idle', message: '',
    attached: false, pending: false, steps: Object.freeze([]),
    commands: Object.freeze([]), source: null, line: null, exact: false, stopId: null, stopReason: null,
    breakpoints: NO_LINES, executableLines: NO_LINES, canBreak: false, canRunToLine: false, canInspect: false,
    sourceText: null, stopBlock: null, diverged: false
});

/**
 * One replaceable debug adapter, scoped to one VM. `route` is the Code route's
 * identity, not a string guessed from the CPU. `read()` must be synchronous and
 * passive; `execute(command)` owns all real scheduling/cleanup. `inspect()` is
 * optional and is called only on an explicit paused-state request.
 *
 * A snapshot supplies phase, session (or attached:true), capabilities.steps and
 * optional controls {pause, continue, stop}. Controls default to false. A source
 * location additionally requires the adapter's captured source identity; no PC,
 * generated line or block ID is silently converted to an editor line.
 */
export function createCodeIdeSession () {
    let generation = 0;
    let current = null;
    let view = idle(generation);
    const listeners = new Set();

    const notify = next => {
        const equal = Object.keys(next).every(key => key === 'steps' || key === 'commands'
            ? sameArray(next[key], view[key]) : next[key] === view[key]);
        if (equal) return view;
        view = next;
        // A disappearing view cannot prevent another consumer from updating.
        for (const listener of [...listeners]) {
            try { listener(view); } catch (error) { /* isolate view lifetimes */ }
        }
        return view;
    };

    const publish = (record, snapshot) => {
        if (current !== record) return false;
        const raw = snapshot || {};
        const caps = raw.debugCapabilities || raw.capabilities || {};
        // Unknown negotiated schemas fail closed, including legacy fallbacks.
        const validSchema = caps.schema === undefined || caps.schema === 1;
        // A source map published for the adapter's own source adds its source
        // step kinds, whichever path (read or direct publish) delivered it.
        const sourceMap = record.adapter.source && raw.sourceDebug?.source?.id === record.adapter.source &&
            Array.isArray(raw.sourceDebug.steps) ? raw.sourceDebug.steps : [];
        const steps = validSchema && Array.isArray(caps.steps)
            ? STEP_KINDS.filter(kind => caps.steps.includes(kind) || sourceMap.includes(kind)) : [];
        const controls = raw.controls || record.adapter.controls || {};
        const attached = raw.attached === true || Boolean(raw.session);
        const phase = typeof raw.phase === 'string' ? raw.phase : 'idle';
        if (phase !== record.phase) record.stateRevision++;
        record.phase = phase;
        const paused = attached && phase === 'paused';
        const active = attached && ACTIVE_PHASES.has(phase);
        const commands = [];
        if (!record.pending) {
            if (active && !paused && controls.pause === true) commands.push('pause');
            if (paused && controls.continue === true) commands.push('continue');
            if (active && controls.stop === true) commands.push('stop');
            if (paused) steps.forEach(kind => commands.push(`step:${kind}`));
        }
        const source = record.adapter.source || null;
        const location = raw.location;
        const line = paused && source && location?.source === source &&
            Number.isSafeInteger(location.line) && location.line > 0 ? location.line : null;
        // Source debugging facts are published only for the adapter's own
        // captured source; a map for some other document is not shown here.
        const sourceDebug = source && raw.sourceDebug?.source?.id === source ? raw.sourceDebug : null;
        const stop = paused && sourceDebug?.stop ? sourceDebug.stop : null;
        notify(Object.freeze({
            generation: record.generation, target: record.adapter.target || 'debugger',
            route: record.adapter.route || null, phase,
            message: typeof raw.message === 'string' ? raw.message.slice(0, 2048) : '',
            attached, pending: record.pending, steps: Object.freeze(steps),
            commands: Object.freeze(commands), source, line,
            exact: line !== null && location.exact !== false,
            stopId: stop && Number.isSafeInteger(stop.id) ? stop.id : null,
            stopReason: stop && typeof stop.reason === 'string' ? stop.reason : null,
            breakpoints: Array.isArray(sourceDebug?.breakpoints) ? sourceDebug.breakpoints : NO_LINES,
            executableLines: Array.isArray(sourceDebug?.lines) ? sourceDebug.lines : NO_LINES,
            canBreak: Boolean(sourceDebug) && active && typeof record.adapter.setBreakpoints === 'function',
            canRunToLine: Boolean(sourceDebug) && paused && !record.pending && typeof record.adapter.runToLine === 'function',
            canInspect: paused && !record.pending && typeof record.adapter.inspect === 'function',
            // A GENERATED program's exact text, so Code can show where it
            // stopped without claiming the authored buffer is that program.
            sourceText: source && record.adapter.sourceKind === 'generated' &&
                typeof record.adapter.sourceText === 'string' ? record.adapter.sourceText : null,
            stopBlock: stop && typeof stop.block === 'string' ? stop.block : null,
            // Paused at a mapped address whose live code no longer matches.
            diverged: paused && Boolean(sourceDebug) && location?.source === source && location.diverged === true
        }));
        return true;
    };

    const refresh = record => {
        if (current !== record) return false;
        try { return publish(record, record.adapter.read()); }
        catch (error) {
            publish(record, {phase: 'error', message: String(error?.message || error)});
            return false;
        }
    };

    return Object.freeze({
        read: () => view,
        subscribe (listener) {
            if (typeof listener !== 'function') throw new TypeError('IDE subscriber must be a function');
            listeners.add(listener);
            listener(view);
            return () => listeners.delete(listener);
        },
        register (adapter) {
            if (!adapter || typeof adapter.read !== 'function' || typeof adapter.execute !== 'function') {
                throw new TypeError('IDE adapter requires read() and execute()');
            }
            const record = {adapter, generation: ++generation, pending: false, stateRevision: 0, released: false};
            current = record;
            refresh(record);
            return Object.freeze({
                generation: record.generation,
                publish: snapshot => publish(record, snapshot),
                isCurrent: () => current === record,
                release () {
                    if (current !== record) return false;
                    record.released = true;
                    current = null;
                    record.releaseGeneration = ++generation;
                    notify(idle(generation));
                    return true;
                }
            });
        },
        async command (expectedGeneration, command, expectedRoute) {
            const record = current;
            if (!record || record.generation !== expectedGeneration) {
                return refused('stale-session', 'This debug session has been replaced.');
            }
            if (expectedRoute !== undefined && record.adapter.route !== expectedRoute) {
                return refused('wrong-route', 'This debug session belongs to another Code route.');
            }
            if (!refresh(record) || !view.commands.includes(command)) {
                return refused('unavailable-command', 'This operation is unavailable in the current debug state.');
            }
            record.pending = true;
            record.stateRevision++;
            refresh(record);
            try {
                const result = await record.adapter.execute(command);
                if (!current && record.released && record.releaseGeneration === generation && command === 'stop' &&
                    result?.accepted === true && result.stopped === true) {
                    return {accepted: true};
                }
                if (current !== record) return refused('stale-session', 'This debug session has been replaced.');
                if (result?.accepted === false) return result;
                if (result?.unsupported) return refused('unsupported-command', String(result.unsupported));
                if (result === false) return refused('refused-command', 'The debug adapter refused this operation.');
                return {accepted: true};
            } catch (error) {
                return refused('command-error', String(error?.message || error));
            } finally {
                if (current === record) {
                    record.pending = false;
                    refresh(record);
                }
            }
        },
        /**
         * Bind editor breakpoints in the live image. Allowed while running or
         * paused; the reply lists each requested line's actual binding.
         */
        async setBreakpoints (expectedGeneration, lines, expectedSource) {
            const record = current;
            if (!record || record.generation !== expectedGeneration) {
                return refused('stale-session', 'This debug session has been replaced.');
            }
            if (!refresh(record) || !view.canBreak || (expectedSource !== undefined && view.source !== expectedSource)) {
                return refused('breakpoints-unavailable', 'This session cannot bind source breakpoints.');
            }
            try {
                const bindings = await record.adapter.setBreakpoints(lines);
                if (current !== record) return refused('stale-session', 'This debug session has been replaced.');
                refresh(record);
                if (bindings?.unsupported) return refused('breakpoints-unavailable', String(bindings.unsupported));
                return {accepted: true, value: bindings};
            } catch (error) {
                return refused('command-error', String(error?.message || error));
            }
        },
        /** Resume until execution reaches `line` in the captured source. */
        async runToLine (expectedGeneration, line, expectedSource) {
            const record = current;
            if (!record || record.generation !== expectedGeneration) {
                return refused('stale-session', 'This debug session has been replaced.');
            }
            if (!refresh(record) || !view.canRunToLine || (expectedSource !== undefined && view.source !== expectedSource)) {
                return refused('unavailable-command', 'Pause this session before running to a line.');
            }
            record.pending = true;
            record.stateRevision++;
            refresh(record);
            try {
                const result = await record.adapter.runToLine(line);
                if (current !== record) return refused('stale-session', 'This debug session has been replaced.');
                if (result?.accepted === false) return result;
                return {accepted: true, value: result?.binding || null};
            } catch (error) {
                return refused('command-error', String(error?.message || error));
            } finally {
                if (current === record) {
                    record.pending = false;
                    refresh(record);
                }
            }
        },
        async inspect (expectedGeneration) {
            const record = current;
            if (!record || record.generation !== expectedGeneration) {
                return refused('stale-session', 'This debug session has been replaced.');
            }
            if (!refresh(record) || !view.canInspect) {
                return refused('inspection-unavailable', 'Pause this session before inspecting it.');
            }
            const revision = record.stateRevision;
            try {
                const result = await record.adapter.inspect();
                if (current !== record || !refresh(record) || view.phase !== 'paused' || record.stateRevision !== revision) {
                    return refused('stale-inspection', 'The debug session changed while reading its state.');
                }
                return {accepted: true, value: result};
            } catch (error) {
                return refused('inspection-error', String(error?.message || error));
            }
        }
    });
}

export function codeIdeSessionFor (vm) {
    if (!vm || (typeof vm !== 'object' && typeof vm !== 'function')) {
        throw new TypeError('The IDE session requires its owning VM');
    }
    if (!sessions.has(vm)) sessions.set(vm, createCodeIdeSession());
    return sessions.get(vm);
}

/** A Code view may control only the route captured by the execution owner. */
export const codeIdeOwnsRoute = (snapshot, route) => Boolean(route && snapshot?.route === route);
