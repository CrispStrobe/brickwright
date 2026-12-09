// SPDX-License-Identifier: BSD-3-Clause
// Shared, bounded protocol for compiled POSIX debug sessions.
import {SOURCE_LIMITS} from './source.mjs';

const ordinaryArrayName = /^[A-Za-z_`][A-Za-z0-9_`]*(?:%%|[%$#&])?$/;
const structureName = /^[A-Za-z_`][A-Za-z0-9_`]*$/;
const structureField = /^[A-Za-z0-9_`]+(?:%%|[%$#&])?$/;

export const DEBUG_PROTOCOL_VERSION = 1;
export const MAX_DEBUG_BREAKPOINTS = 64;
export const MAX_DEBUG_LINE = 0x7fffffff;
export const MAX_DEBUG_COMMAND_BYTES = 2048;
export const DEBUG_COMMANDS = Object.freeze([
    'setBreakpoints', 'continue', 'step', 'next', 'stepOut', 'inspect', 'terminate', 'setBasicBreakpoints', 'pause',
    'inspectElement', 'inspectArray', 'listArrays', 'inspectField'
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
    const length = lines.length;
    if (!Number.isInteger(length) || length < 0 || length > MAX_DEBUG_BREAKPOINTS)
        throw new RangeError(`at most ${MAX_DEBUG_BREAKPOINTS} breakpoints are supported`);
    const selected = new Set();
    for (let index = 0; index < length; index++) {
        const line = lines[index];
        if (!Number.isSafeInteger(line) || line < 1 || line > max)
            throw new TypeError(`invalid breakpoint line: ${line}`);
        selected.add(line);
    }
    return [...selected];
}

export function validateDebugArrayIndices(indices) {
    const rank = Array.isArray(indices) ? indices.length : 0;
    if (!Number.isInteger(rank) || rank < 1 || rank > 32)
        throw new RangeError('array inspection requires 1 to 32 indices');
    const result = [];
    for (let axis = 0; axis < rank; axis++) {
        const index = indices[axis];
        if (!Number.isSafeInteger(index) || index < 0 || index > MAX_DEBUG_LINE)
            throw new RangeError('array indices must be integers from 0 to 2147483647');
        result.push(index);
    }
    return result;
}

export function encodeDebugCommand(cmd, payload = {}) {
    if (!DEBUG_COMMANDS.includes(cmd)) throw new TypeError(`unknown debug command: ${cmd}`);
    if (!payload || typeof payload !== 'object' || Array.isArray(payload))
        throw new TypeError('unexpected debug command payload');
    let command = {cmd};
    if (cmd === 'inspectField') {
        if (!Object.hasOwn(payload, 'name') || !Object.hasOwn(payload, 'field') || Object.keys(payload).length !== 2)
            throw new TypeError('structure inspection requires a structure name and field');
        const {name, field} = payload;
        if (typeof name !== 'string' || name.length >= MAX_DEBUG_COMMAND_BYTES || !structureName.test(name))
            throw new TypeError('expected an unsuffixed BASIC structure name');
        if (typeof field !== 'string' || field.length >= MAX_DEBUG_COMMAND_BYTES || !structureField.test(field))
            throw new TypeError('expected one BASIC structure field name');
        command = {cmd, name, field};
    } else if (cmd === 'inspectArray' || cmd === 'inspectElement') {
        const {name} = payload;
        if (!Object.hasOwn(payload, 'name') ||
            typeof name !== 'string' || name.length >= MAX_DEBUG_COMMAND_BYTES || !ordinaryArrayName.test(name))
            throw new TypeError('expected an ordinary BASIC array name');
        command = {cmd, name};
        if (cmd === 'inspectElement') {
            if (Object.keys(payload).length !== 2 || !Object.hasOwn(payload, 'indices'))
                throw new TypeError('expected an ordinary BASIC array name and indices');
            command.indices = validateDebugArrayIndices(payload.indices);
        } else if (Object.keys(payload).length !== 1) {
            throw new TypeError('array dimensions require only the array name');
        }
    } else {
        const breakpoints = cmd === 'setBreakpoints' || cmd === 'setBasicBreakpoints';
        if (Object.keys(payload).some(key => !breakpoints || key !== 'lines'))
            throw new TypeError('unexpected debug command payload');
        if (breakpoints) command.lines = validateBreakpoints(payload.lines,
            {lineKind: cmd === 'setBasicBreakpoints' ? 'basic' : 'physical'});
    }
    // The validated grammar is ASCII, so string length is also the wire byte count.
    const wire = JSON.stringify(command) + '\n';
    if (wire.length >= MAX_DEBUG_COMMAND_BYTES) throw new RangeError('inspection exceeds debug command limit');
    return wire;
}

export function parseDebugEvent(line) {
    const event = JSON.parse(line);
    const object = value => value && typeof value === 'object' && !Array.isArray(value);
    const keys = (value, expected) => Object.keys(value).length === expected.length &&
        expected.every(key => Object.hasOwn(value, key));
    const integer = (value, min = 1) => Number.isSafeInteger(value) && value >= min && value <= MAX_DEBUG_LINE;
    function validValue({kind, value}) {
        if (typeof value !== 'string') return false;
        if (kind === 'string') return !/[^\u0000-\u00ff]/u.test(value);
        if (kind === 'integer') return value.length <= 20 && /^(?:0|-?[1-9]\d*)$/.test(value) &&
            BigInt(value) >= -(1n << 63n) && BigInt(value) < (1n << 63n);
        return kind === 'real' && value.length <= 128 &&
            /^-?(?:inf|(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)$/.test(value);
    }
    let valid = object(event);
    if (valid && event.event === 'stopped') {
        valid = keys(event, ['event', 'reason', 'line', 'basicLine', 'depth']) &&
            ['entry', 'step', 'breakpoint', 'pause'].includes(event.reason) && integer(event.line) &&
            integer(event.basicLine, 0) && integer(event.depth, 0);
    } else if (valid && event.event === 'variables') {
        valid = keys(event, ['event', 'variables']) && Array.isArray(event.variables) &&
            event.variables.every(variable => object(variable) && keys(variable, ['name', 'kind', 'value']) &&
                typeof variable.name === 'string' && variable.name.length > 0 &&
                validValue(variable));
    } else if (valid && event.event === 'arrays') {
        const names = event.names;
        valid = keys(event, ['event', 'names']) && Array.isArray(names) &&
            names.every((name, index) => typeof name === 'string' && ordinaryArrayName.test(name) &&
                (index === 0 || names[index - 1] < name));
    } else if (valid && (event.event === 'arrayElement' || event.event === 'structField')) {
        valid = keys(event, ['event', 'value']) && (event.value === null ||
            (object(event.value) && keys(event.value, ['kind', 'value']) && validValue(event.value)));
    } else if (valid && event.event === 'array') {
        const bounds = event.upperBounds;
        valid = keys(event, ['event', 'upperBounds']) && (bounds === null ||
            (Array.isArray(bounds) && bounds.length >= 1 && bounds.length <= 32 &&
                bounds.every(bound => integer(bound, 0) && bound <= 0x7ffffffe)));
    } else valid = false;
    if (!valid) throw new Error('Malformed or unsupported debug event');
    return event;
}
