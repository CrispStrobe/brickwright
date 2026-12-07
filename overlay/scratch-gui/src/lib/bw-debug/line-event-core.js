// SPDX-License-Identifier: BSD-3-Clause
// The step decisions of a source debugger fed by line events: a runtime that
// reports "about to run a statement on line L at call depth D" (Skulpt's
// per-statement debug hook today; the JavaScript and CrispBASIC probes of
// lanes/2026-12-06-source-debug-gaps.md later) asks this core whether to stop
// there and why. It has no imports and closes over nothing outside itself:
// the Python worker embeds its source text (createLineEventCore.toString()),
// so every decision is taken next to the interpreter, without a message per
// statement.
//
// Rules, matching the instruction-level stepper and the EM session:
//   breakpoint  any event on a breakpoint line;
//   statement   the next event;
//   line        the next event that does not continue the line stopped on
//               (same line, same depth, nothing else in between);
//   line-over   as line, but not deeper than the stop; returning to a
//               shallower frame always stops;
//   line-out    the first event shallower than the stop;
//   pause       the next event.
// Depth counts the user program's frames, 1 at module level.

export function createLineEventCore () {
    'use strict';
    var MAX_BREAKPOINTS = 256;
    var breakpoints = Object.create(null);
    var step = null;
    var pauseRequested = false;
    var continuing = null;
    function setBreakpoints (lines) {
        breakpoints = Object.create(null);
        var list = Array.isArray(lines) ? lines.slice(0, MAX_BREAKPOINTS) : [];
        for (var i = 0; i < list.length; i++) {
            if (Number.isSafeInteger(list[i]) && list[i] > 0) breakpoints[list[i]] = true;
        }
    }
    return {
        setBreakpoints: setBreakpoints,
        /** Run on to the next breakpoint. */
        resume: function (kind, from) {
            step = kind === 'statement' || kind === 'line' || kind === 'line-over' || kind === 'line-out' ?
                {kind: kind, line: from.line, depth: from.depth} : null;
            continuing = from ? {line: from.line, depth: from.depth} : null;
        },
        pause: function () { pauseRequested = true; },
        /** Must the runtime stop to ask on this line? (cheap; per statement) */
        wants: function (line) {
            return pauseRequested || step !== null || breakpoints[line] === true;
        },
        /** The reason to stop at this event, or null to run on. */
        decide: function (line, depth) {
            var continues = continuing !== null && continuing.line === line && continuing.depth === depth;
            if (!continues) continuing = null;
            var reason = null;
            if (pauseRequested) reason = 'pause';
            else if (breakpoints[line] === true) reason = 'breakpoint';
            else if (step !== null) {
                if (step.kind === 'statement') reason = 'step';
                else if (step.kind === 'line' && !continues) reason = 'step';
                else if (step.kind === 'line-over' && (depth < step.depth || depth === step.depth && !continues)) {
                    reason = 'step';
                } else if (step.kind === 'line-out' && depth < step.depth) reason = 'step';
            }
            if (reason !== null) {
                pauseRequested = false;
                step = null;
                continuing = null;
            }
            return reason;
        }
    };
}

export const LINE_EVENT_STEP_KINDS = Object.freeze(['statement', 'line', 'line-over', 'line-out']);
