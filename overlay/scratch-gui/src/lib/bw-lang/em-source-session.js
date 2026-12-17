// SPDX-License-Identifier: BSD-3-Clause
// Source-level debugging of an EM load image in ACK's full EM interpreter.
//
// em_int stops at source line events itself (one executed LIN or LNI, which
// the frontends emit for code compiled with `ack -NL`): request.lineStop of
// the EM runner (ACK wasm/em.mjs) names the events to skip, breakpoint lines
// and a step relative to a frame (the Local Base). A run is deterministic for
// its fixed input, so the session never keeps a paused interpreter alive:
// Continue and every step run the image again, skipping the events already
// seen. The replay reproduces the output up to the stop exactly, so the
// latest run's output is the whole console.
//
// Stops use the same shape as the instruction-level source debugger
// (bw-debug/source-debug-controller.js): a fresh id, a reason and a source
// location, so the Code tab shows them the same way.

export const EM_SOURCE_STEP_COMMANDS = Object.freeze({
    statement: 'into',
    line: 'into',
    'line-over': 'over',
    'line-out': 'out'
});

export const EM_SOURCE_STEP_KINDS = Object.freeze(Object.keys(EM_SOURCE_STEP_COMMANDS));

const MAX_BREAKPOINTS = 64;
const MAX_INSPECTION_VALUES = 8;
// Consecutive stops outside the authored text, or still inside the starting
// line, run on; past this many the stop is shown as it is rather than
// replaying without bound.
const MAX_FOREIGN_STOPS = 256;

/** Does a stop satisfy the step that was requested (rather than a breakpoint)? */
const stepSatisfied = (step, frame, stopFrame) => step === 'into' ||
    step === 'over' && stopFrame >= frame || step === 'out' && stopFrame > frame;

/**
 * @param {object} options
 * @param {(request: object) => Promise<object>} options.run an EM runner's run()
 * @param {Uint8Array} options.artifact EM load image compiled with line information
 * @param {string|Uint8Array} [options.stdin]
 * @param {string} options.file the authored file name the compiler recorded
 * @param {object} [options.source] {id, digest} of the editor text the image was built from
 * @param {object} [options.values] optional replay readers for the current Pascal frame
 * @param {() => void} [options.onChange]
 * @param {(stop: object) => boolean} [options.isAuthored] is a line stop on the
 *   editor's text (default: in `file`)
 */
export function createEmSourceSession ({run, artifact, stdin, file, source = null, onChange = () => {},
    isAuthored = at => at.file === file, values}) {
    if (typeof run !== 'function' || !(artifact instanceof Uint8Array) || typeof file !== 'string') {
        throw new TypeError('EM source debugging needs a runner, a load image and the authored file name');
    }
    let breakpoints = [];
    let stop = null;
    let replayStop = null;
    let finished = null;
    let output = {stdout: new Uint8Array(), stderr: new Uint8Array()};
    let busy = false;
    let reading = false;
    let stopSeq = 0;
    let disposed = false;
    let generation = 0;

    const location = at => {
        const authored = isAuthored(at);
        return Object.freeze({
            source: source?.id ?? null, digest: source?.digest ?? null, file: at.file,
            line: authored ? at.line : null, exact: authored, frame: at.frame,
            ...(authored ? {} : {unmapped: true})
        });
    };

    // A line event on the line a command started from, in the same frame and
    // further on in the code, is that line still running (ACK emits LIN per C
    // statement, and again after each call returns). Only a jump back to an
    // earlier address (a loop) or another frame starts the line anew, as in the
    // instruction-level stepper.
    const continuesLine = (at, from) => Boolean(from) && at.line === from.location.line &&
        at.frame === from.location.frame && at.nextPC > from.nextPC;

    const execute = async (lineStop, describe, {sameLine = true} = {}) => {
        const from = sameLine ? stop : null;
        if (disposed) return {unsupported: 'the debug session has ended'};
        if (busy) return {unsupported: 'the program is already running'};
        if (reading) return {unsupported: 'frame inspection is in progress'};
        const mine = ++generation;
        busy = true;
        stop = null;
        replayStop = null;
        onChange();
        try {
            let result = await run({artifact, ...(stdin === undefined ? {} : {stdin}),
                ...(lineStop ? {lineStop} : {})});
            // A line of another file (generated helpers, headers) is not a stop
            // the editor can show: run on from it with the same request.
            for (let skipped = 0; result.lineStop && (!isAuthored(result.lineStop) ||
                continuesLine(result.lineStop, from)) &&
                skipped < MAX_FOREIGN_STOPS; skipped++) {
                if (mine !== generation || disposed) return {stale: true};
                result = await run({artifact, ...(stdin === undefined ? {} : {stdin}),
                    lineStop: {...lineStop, after: result.lineStop.events}});
            }
            if (mine !== generation || disposed) return {stale: true};
            output = {stdout: result.stdout, stderr: result.stderr};
            const at = result.lineStop;
            if (at) {
                replayStop = at;
                stop = Object.freeze({id: ++stopSeq, reason: describe(at), events: at.events,
                    executed: at.instructionsExecuted, nextPC: at.nextPC, location: location(at)});
                finished = null;
            } else {
                finished = Object.freeze({exitCode: result.exitCode});
            }
            return stop || finished;
        } catch (error) {
            if (mine !== generation || disposed) return {stale: true};
            if (error?.stdout instanceof Uint8Array) {
                output = {stdout: error.stdout, stderr: error.stderr ?? new Uint8Array()};
            }
            finished = Object.freeze({error: Object.freeze({code: error?.code || 'HOST_ERROR',
                message: String(error?.message || error)})});
            return finished;
        } finally {
            if (mine === generation) {
                busy = false;
                onChange();
            }
        }
    };

    const breakpointRun = after => breakpoints.length ?
        {after, breakpoints: [...breakpoints]} : null;

    const inspect = read => async (current, ...args) => {
        if (disposed || !stop || current !== stop || !stop.location.exact || busy || reading) {
            throw Object.assign(new Error('Inspect a value at the current authored Pascal stop.'),
                {code: 'INVALID_DEBUG_STOP'});
        }
        reading = true;
        try {
            return await read(replayStop, ...args);
        } finally {
            reading = false;
        }
    };

    const inspectValues = async current => {
        const scope = values.scope(current);
        if (!scope) return null;
        const names = [
            ...scope.locals.map(({name}) => ({name, role: 'local', read: values.readLocal})),
            ...(scope.parameters ?? []).map(({name}) => ({name, role: 'parameter', read: values.readParameter}))
        ].filter(({read}) => typeof read === 'function');
        const variables = [];
        for (const {name, role, read} of names.slice(0, MAX_INSPECTION_VALUES)) {
            try {
                const {value} = await read(current, name);
                variables.push({name, role, value, uninitialized: role === 'local' && value === null});
            } catch (error) {
                if (error?.code !== 'UNAVAILABLE_DEBUG_PARAMETER') throw error;
                variables.push({name, role, value: null});
            }
        }
        return {function: scope.emName, variables, omitted: names.length - variables.length};
    };

    return {
        ...(values?.scope && {inspectValues: inspect(inspectValues)}),
        ...(typeof values?.readLocal === 'function' && {readLocal: inspect(values.readLocal)}),
        ...(typeof values?.readParameter === 'function' && {readParameter: inspect(values.readParameter)}),
        get busy () { return busy; },
        get stop () { return stop; },
        get finished () { return finished; },
        get output () { return output; },
        get breakpoints () { return breakpoints; },

        /** Editor breakpoint lines; every executable line binds, so none is refused here. */
        setBreakpoints (lines) {
            const unique = [...new Set((lines || []).filter(line => Number.isSafeInteger(line) && line > 0))]
                .sort((a, b) => a - b);
            if (unique.length > MAX_BREAKPOINTS) {
                return {unsupported: `at most ${MAX_BREAKPOINTS} breakpoints`};
            }
            breakpoints = Object.freeze(unique);
            onChange();
            return breakpoints;
        },

        /** Run from the start to the first breakpoint, or to the end. */
        start () {
            finished = null;
            return execute(breakpointRun(0), () => 'breakpoint');
        },

        /** From a stop, run to the next breakpoint or the end. */
        continue () {
            if (!stop) return Promise.resolve({unsupported: 'the program is not stopped'});
            return execute(breakpointRun(stop.events), () => 'breakpoint');
        },

        /** Run to `line` (a temporary breakpoint), stopping earlier at a breakpoint. */
        runTo (line) {
            if (!Number.isSafeInteger(line) || line < 1) {
                return Promise.resolve({unsupported: 'run to a line needs a line number'});
            }
            const lines = [...new Set([...breakpoints, line])];
            if (lines.length > MAX_BREAKPOINTS) return Promise.resolve({unsupported: `at most ${MAX_BREAKPOINTS} breakpoints`});
            return execute({after: stop?.events ?? 0, breakpoints: lines},
                at => at.line === line && !breakpoints.includes(line) ? 'run-to' : 'breakpoint');
        },

        /** Step into, over or out from the current stop (or from the start). */
        step (kind) {
            const step = EM_SOURCE_STEP_COMMANDS[kind];
            if (!step) return Promise.resolve({unsupported: `no source step named ${kind}`});
            if (!stop && step !== 'into') {
                return Promise.resolve({unsupported: 'step over and out need a stop'});
            }
            const after = stop?.events ?? 0;
            const frame = stop?.location.frame;
            const lineStop = {after, step, ...(step === 'into' ? {} : {frame}),
                ...(breakpoints.length ? {breakpoints: [...breakpoints]} : {})};
            return execute(lineStop, at => stepSatisfied(step, frame, at.frame) ? 'step' : 'breakpoint',
                {sameLine: kind !== 'statement'});
        },

        snapshot () {
            return Object.freeze({
                source, file, steps: EM_SOURCE_STEP_KINDS, breakpoints, busy,
                stop, finished, location: stop?.location ?? null
            });
        },

        dispose () {
            disposed = true;
            generation++;
            busy = false;
        }
    };
}
