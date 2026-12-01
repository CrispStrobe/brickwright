// SPDX-License-Identifier: BSD-3-Clause
// The IDE is a second view of an execution owner, never a second simulator.
// Adapters publish capabilities and retain their own scheduler and teardown.

const STEP_KINDS = Object.freeze(['line', 'block', 'insn', 'cycle', 'over', 'out']);
const ACTIVE_PHASES = new Set(['running', 'stepping', 'paused']);
const refused = (code, reason) => ({accepted: false, code, reason});
const sessions = new WeakMap();
const sameArray = (a, b) => a.length === b.length && a.every((value, i) => value === b[i]);

const idle = generation => Object.freeze({
    generation, target: null, route: null, phase: 'idle', message: '',
    attached: false, pending: false, steps: Object.freeze([]),
    commands: Object.freeze([]), source: null, line: null, canInspect: false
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
        const steps = validSchema && Array.isArray(caps.steps)
            ? STEP_KINDS.filter(kind => caps.steps.includes(kind)) : [];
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
        notify(Object.freeze({
            generation: record.generation, target: record.adapter.target || 'debugger',
            route: record.adapter.route || null, phase,
            message: typeof raw.message === 'string' ? raw.message.slice(0, 2048) : '',
            attached, pending: record.pending, steps: Object.freeze(steps),
            commands: Object.freeze(commands), source, line,
            canInspect: paused && !record.pending && typeof record.adapter.inspect === 'function'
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
