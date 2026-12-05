// SPDX-License-Identifier: BSD-3-Clause
// Shared, bounded protocol for compiled POSIX debug sessions.
import {SOURCE_LIMITS} from './source.mjs';

export const DEBUG_PROTOCOL_VERSION = 1;
export const MAX_DEBUG_BREAKPOINTS = 64;
export const MAX_DEBUG_LINE = 0x7fffffff;
export const MAX_DEBUG_COMMAND_BYTES = 2048;
export const DEBUG_COMMANDS = Object.freeze([
    'setBreakpoints', 'continue', 'step', 'next', 'stepOut', 'inspect', 'terminate', 'setBasicBreakpoints', 'pause'
]);

export function validateBreakpoints(lines, options = {}) {
    if (!options || typeof options !== 'object' || Array.isArray(options) ||
        Object.keys(options).some(key => key !== 'lineKind'))
        throw new TypeError('breakpoint options must contain only lineKind');
    const {lineKind = 'physical'} = options;
    if (lineKind !== 'physical' && lineKind !== 'basic')
        throw new TypeError('breakpoint lineKind must be physical or basic');
    const max = lineKind === 'basic' ? SOURCE_LIMITS.maxBasicLine : MAX_DEBUG_LINE;
    if (!Array.isArray(lines)) throw new TypeError('breakpoints must be an array of positive line numbers');
    if (lines.length > MAX_DEBUG_BREAKPOINTS)
        throw new RangeError(`at most ${MAX_DEBUG_BREAKPOINTS} breakpoints are supported`);
    for (const line of lines)
        if (!Number.isSafeInteger(line) || line < 1 || line > max)
            throw new TypeError(`invalid breakpoint line: ${line}`);
    return [...new Set(lines)];
}

export function encodeDebugCommand(cmd, payload = {}) {
    if (!DEBUG_COMMANDS.includes(cmd)) throw new TypeError(`unknown debug command: ${cmd}`);
    const breakpoints = cmd === 'setBreakpoints' || cmd === 'setBasicBreakpoints';
    if (!payload || typeof payload !== 'object' || Array.isArray(payload) ||
        Object.keys(payload).some(key => !breakpoints || key !== 'lines'))
        throw new TypeError('unexpected debug command payload');
    const command = breakpoints ? {cmd, lines: validateBreakpoints(payload.lines,
        {lineKind: cmd === 'setBasicBreakpoints' ? 'basic' : 'physical'})} : {cmd};
    return JSON.stringify(command) + '\n';
}

export function parseDebugEvent(line) {
    const event = JSON.parse(line);
    const object = value => value && typeof value === 'object' && !Array.isArray(value);
    const keys = (value, expected) => Object.keys(value).length === expected.length &&
        expected.every(key => Object.hasOwn(value, key));
    const integer = (value, min = 1) => Number.isSafeInteger(value) && value >= min && value <= MAX_DEBUG_LINE;
    let valid = object(event);
    if (valid && event.event === 'stopped') {
        valid = keys(event, ['event', 'reason', 'line', 'basicLine', 'depth']) &&
            ['entry', 'step', 'breakpoint', 'pause'].includes(event.reason) && integer(event.line) &&
            integer(event.basicLine, 0) && integer(event.depth, 0);
    } else if (valid && event.event === 'variables') {
        valid = keys(event, ['event', 'variables']) && Array.isArray(event.variables) &&
            event.variables.every(variable => object(variable) && keys(variable, ['name', 'kind', 'value']) &&
                typeof variable.name === 'string' && variable.name.length > 0 &&
                ['string', 'integer', 'real'].includes(variable.kind) && typeof variable.value === 'string' &&
                (variable.kind !== 'string' || !/[^\u0000-\u00ff]/u.test(variable.value)) &&
                (variable.kind !== 'integer' || (variable.value.length <= 20 &&
                    /^(?:0|-[1-9]\d*|[1-9]\d*)$/.test(variable.value) &&
                    BigInt(variable.value) >= -(1n << 63n) && BigInt(variable.value) < (1n << 63n))) &&
                (variable.kind !== 'real' || (variable.value.length <= 128 &&
                    /^-?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(variable.value))));
    } else valid = false;
    if (!valid) throw new Error('Malformed or unsupported debug event');
    return event;
}
