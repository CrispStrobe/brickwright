// SPDX-License-Identifier: BSD-3-Clause
// The Code IDE's view of a line-event run (a console worker with debug on;
// Python today): the adapter contract of code-ide-session.js. The execution
// session owns the program; this only reads its stops and forwards commands.
//
// The program is live while it runs, so Pause is offered (unlike the EM
// replay session). The runtime cannot say in advance which lines hold a
// statement, so a breakpoint is 'requested' until a stop lands on its line.
// Inspect lists the variables the stop carried: module globals at top level,
// the function's own locals inside a call.

import {LINE_EVENT_STEP_KINDS} from './line-event-core.js';

const MAX_BREAKPOINTS = 256;

/**
 * @param {object} options
 * @param {object} options.debug the execution session's debug controls
 *   ({stop(), resume(kind), pause(), setBreakpoints(lines)})
 * @param {string} options.source the editor text's identity (codeSourceDebugIdentity().id)
 * @param {Array<number>} [options.breakpoints] the lines the run started with
 * @param {string} [options.target]
 * @param {*} [options.route] the Code route's identity
 * @param {() => void} [options.onStop] Stop was pressed
 */
export function createLineEventIdeAdapter ({debug, source, breakpoints = [], target = 'skulpt',
    route = null, onStop = () => {}}) {
    if (!debug || typeof debug.resume !== 'function' || typeof source !== 'string') {
        throw new TypeError('the line-event IDE adapter needs debug controls and a source id');
    }
    const seen = new Set();
    let requested = [...new Set(breakpoints.filter(line => Number.isSafeInteger(line) && line > 0))];
    let ended = false;
    let stopId = 0;
    let lastStop = null;

    const current = () => {
        const stop = debug.stop();
        if (stop && stop !== lastStop) {
            lastStop = stop;
            stopId++;
            seen.add(stop.line);
        }
        return stop;
    };

    const bindings = () => Object.freeze(requested.map(line => Object.freeze({
        requested: line, line, status: seen.has(line) ? 'bound' : 'requested'
    })));

    return Object.freeze({
        target, route, source,
        controls: Object.freeze({pause: true, continue: true, stop: true}),
        /** The run finished or was stopped: the adapter reads idle from now on. */
        end () { ended = true; },
        read () {
            const stop = ended ? null : current();
            const snapshot = {
                phase: ended ? 'idle' : stop ? 'paused' : 'running',
                attached: !ended,
                capabilities: {schema: 1, steps: [...LINE_EVENT_STEP_KINDS]}
            };
            if (ended) return snapshot;
            return {...snapshot,
                ...(stop ? {location: {source, line: stop.line, exact: true}} : {}),
                sourceDebug: {source: {id: source}, steps: [...LINE_EVENT_STEP_KINDS], lines: [],
                    breakpoints: bindings(), stop: stop ? {id: stopId, reason: stop.reason} : null}};
        },
        setBreakpoints (lines) {
            requested = [...new Set((lines || []).filter(line => Number.isSafeInteger(line) && line > 0))]
                .slice(0, MAX_BREAKPOINTS);
            debug.setBreakpoints(requested);
            return bindings();
        },
        execute (command) {
            if (ended) return {accepted: false, code: 'stale-session', reason: 'the program has ended'};
            if (command === 'stop') {
                ended = true;
                onStop();
                return {accepted: true, stopped: true};
            }
            if (command === 'pause') return {accepted: debug.pause()};
            if (command === 'continue') return {accepted: debug.resume('continue')};
            if (command.startsWith('step:') && LINE_EVENT_STEP_KINDS.includes(command.slice(5))) {
                return {accepted: debug.resume(command.slice(5))};
            }
            return {accepted: false, code: 'unsupported-command', reason: `Python debugging has no ${command}`};
        },
        inspect () {
            const stop = current();
            if (!stop) return {variables: []};
            return {stopId, variables: stop.variables.map(({name, value}) => ({name, value}))};
        }
    });
}
