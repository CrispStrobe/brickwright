// SPDX-License-Identifier: BSD-3-Clause
// The Code IDE's view of an EM source session (em-source-session.js): the
// adapter contract of code-ide-session.js. The session is the execution
// owner; this only reads it and forwards commands.
//
// em_int cannot say in advance which lines carry code, so a breakpoint is
// reported 'requested' (a plain marker) until a stop lands on its line,
// after which it is 'bound'. Pause is not offered: a run between stops is a
// bounded replay, not a live machine.

import {EM_SOURCE_STEP_KINDS} from './em-source-session.js';

export function createEmIdeAdapter ({session, source, route = null, target = 'ack-em-interpreter',
    onStopped = () => {}}) {
    if (!session || typeof source !== 'string') throw new TypeError('the EM IDE adapter needs a session and a source id');
    const seen = new Set();
    let stopped = false;

    const bindings = () => Object.freeze(session.breakpoints.map(line => Object.freeze({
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
            sourceDebug: {source: {id: source}, steps: [...EM_SOURCE_STEP_KINDS], lines: [],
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
        setBreakpoints (lines) {
            const result = session.setBreakpoints(lines);
            return result?.unsupported ? result : bindings();
        },
        async runToLine (line) {
            const result = settle(await session.runTo(line));
            return result.accepted ? {accepted: true, binding: {line}} : result;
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
