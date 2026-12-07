// SPDX-License-Identifier: BSD-3-Clause
// Keep panel-owned cleanup and the runner's scheduled step path intact.
import {SOURCE_STEP_KINDS} from './code-source-stepper.js';
//
// `source` is the authored-source identity captured with the image that the
// runner loaded (its debug map's source id), or null. Without it the runner's
// locations, source steps and breakpoints are not offered to Code.
export const createCodeDebugAdapter = ({runner, route = null, target, onStop, source = null, beforeCommand = () => {}}) => ({
    target,
    route,
    source,
    controls: {pause: true, continue: true, stop: true},
    read () {
        const state = runner.state();
        const map = source && state?.sourceDebug?.source?.id === source ? state.sourceDebug : null;
        if (!map) return state;
        const caps = state.debugCapabilities || state.capabilities || {};
        const steps = [...(Array.isArray(caps.steps) ? caps.steps : []), ...map.steps];
        return {...state, debugCapabilities: {...caps, steps}};
    },
    execute (command) {
        beforeCommand();
        if (command === 'pause') return runner.pause();
        if (command === 'continue') return runner.resume();
        if (command === 'stop') return onStop();
        // stepOver/stepOut bypass the runner's scheduling. All granularities
        // use step(kind); the bridge has already checked the live capabilities.
        // Source statement/line steps belong to the image's source map and
        // run through the runner's bounded source stepper.
        if (command.startsWith('step:')) {
            const kind = command.slice(5);
            if (source && SOURCE_STEP_KINDS.includes(kind) && typeof runner.stepSource === 'function') {
                return runner.stepSource(kind);
            }
            return runner.step(kind);
        }
        return {accepted: false, code: 'unknown-command'};
    },
    ...(source && typeof runner.setSourceBreakpoints === 'function' ? {
        setBreakpoints: lines => runner.setSourceBreakpoints(lines),
        runToLine (line) {
            beforeCommand();
            return runner.runToSourceLine(line);
        }
    } : {}),
    inspect () {
        const view = runner.inspect();
        const ports = view?.sfr && typeof view.sfr === 'object' && Object.keys(view.sfr).length ? view.sfr : null;
        const stop = source ? runner.state()?.sourceDebug?.stop : null;
        // The current C function's locals, only for the image's own source.
        const locals = source && typeof runner.locals === 'function' ? runner.locals() : null;
        return {registers: view?.regs || null,
            // Port latches and timer SFRs read at the same pause as the
            // registers; simulated time names that instant.
            ...(ports ? {ports} : {}),
            ...(view?.tNs !== undefined && view?.tNs !== null ? {timeNs: String(view.tNs)} : {}),
            ...(Number.isSafeInteger(stop?.id) ? {stopId: stop.id} : {}),
            ...(locals ? {locals} : {}),
            variables: runner.variables()};
    }
});
