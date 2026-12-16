// SPDX-License-Identifier: BSD-3-Clause
// The Code IDE's view of an EM source session (em-source-session.js): the
// adapter contract of code-ide-session.js. The session is the execution
// owner; this only reads it and forwards commands.
//
// When the compiler's lines with code are known (`codeLines`, e.g. the lin
// instructions of Cowgol's readable EM), breakpoints bind as a native
// debugger's do: a line with code is 'bound', a line without binds to the
// next line with code within ADJUST_LIMIT ('adjusted'), else 'unbound'.
// Otherwise em_int cannot say in advance which lines carry code, so a
// breakpoint is 'requested' (a plain marker) until a stop lands on its line,
// after which it is 'bound'. Pause is not offered: a run between stops is a
// bounded replay, not a live machine.

import {EM_SOURCE_STEP_KINDS} from './em-source-session.js';

const ADJUST_LIMIT = 16;

/** Lines with code in a readable EM module: the operands of its `lin` instructions. */
export function emModuleCodeLines (text) {
    const lines = new Set([...String(text).matchAll(/^[ \t]+lin[ \t]+(\d+)[ \t]*$/gm)].map(match => Number(match[1])));
    return [...lines].sort((a, b) => a - b);
}

export function createEmIdeAdapter ({session, source, route = null, target = 'ack-em-interpreter',
    onStopped = () => {}, codeLines = null}) {
    if (!session || typeof source !== 'string') throw new TypeError('the EM IDE adapter needs a session and a source id');
    const known = Array.isArray(codeLines) ? Object.freeze([...new Set(codeLines)].sort((a, b) => a - b)) : null;
    const seen = new Set();
    let stopped = false;
    // Requested editor lines, in order; with known code lines each maps to the
    // line em_int stops on.
    let requested = [];

    const resolve = line => {
        if (known.includes(line)) return Object.freeze({requested: line, status: 'bound', line});
        const next = known.find(candidate => candidate > line && candidate - line <= ADJUST_LIMIT);
        return Object.freeze(next === undefined ? {requested: line, status: 'unbound', line: null} :
            {requested: line, status: 'adjusted', line: next});
    };

    const bindings = () => Object.freeze(known ? requested.map(resolve) : session.breakpoints.map(line => Object.freeze({
        requested: line, line, status: seen.has(line) ? 'bound' : 'requested'
    })));

    const read = () => {
        const stop = session.stop;
        if (stop?.location.line) seen.add(stop.location.line);
        const live = !stopped && (session.busy || Boolean(stop));
        const snapshot = {
            phase: !live ? 'idle' : session.busy ? 'running' : 'paused',
            attached: live,
            capabilities: {schema: 1, steps: [...EM_SOURCE_STEP_KINDS]}
        };
        if (!live) return snapshot;
        return {...snapshot,
            ...(stop ? {location: {source, line: stop.location.line, exact: stop.location.exact}} : {}),
            sourceDebug: {source: {id: source}, steps: [...EM_SOURCE_STEP_KINDS], lines: known ? [...known] : [],
                breakpoints: bindings(), stop: stop ? {id: stop.id, reason: stop.reason} : null}};
    };

    const settle = result => {
        if (result?.unsupported) return {accepted: false, code: 'unsupported-command', reason: result.unsupported};
        if (!session.stop) onStopped(session.finished);
        return {accepted: true};
    };

    return Object.freeze({
        target, route, source,
        controls: Object.freeze({pause: false, continue: true, stop: true}),
        read,
        ...(session.inspectValues && {
            async inspect () {
                return {locals: await session.inspectValues(session.stop)};
            }
        }),
        setBreakpoints (lines) {
            const wanted = [...new Set((lines || []).filter(line => Number.isSafeInteger(line) && line > 0))];
            const result = session.setBreakpoints(known ?
                wanted.map(resolve).filter(binding => binding.line !== null).map(binding => binding.line) : wanted);
            if (result?.unsupported) return result;
            requested = wanted;
            return bindings();
        },
        async runToLine (line) {
            const binding = known ? resolve(line) : null;
            if (binding && binding.line === null) {
                return {accepted: false, code: 'unbound-line', reason: `line ${line} has no code nearby`};
            }
            const target = binding ? binding.line : line;
            const result = settle(await session.runTo(target));
            return result.accepted ? {accepted: true, binding: binding || {line}} : result;
        },
        async execute (command) {
            if (command === 'stop') {
                stopped = true;
                session.dispose();
                onStopped(null);
                return {accepted: true, stopped: true};
            }
            if (command === 'continue') return settle(await session.continue());
            if (command.startsWith('step:')) return settle(await session.step(command.slice(5)));
            return {accepted: false, code: 'unsupported-command', reason: `EM debugging has no ${command}`};
        }
    });
}
