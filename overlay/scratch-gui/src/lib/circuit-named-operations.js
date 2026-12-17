// SPDX-License-Identifier: BSD-3-Clause
import {CRISP_CIRCUIT_API} from './crisplib-circuit-api.js';

const byName = new Map(Object.values(CRISP_CIRCUIT_API).flat().map(operation => [operation.name, operation]));

export const circuitOperation = (name, args) => ({...byName.get(name), values: args});

// Convert a qualified recipe into named calls. The old numeric dispatch is
// used for deliberate invalid-selector checks without an equivalent name.
export function namedCircuitOperation (device, service, input) {
    const key = {pwm: 'led-pwm', motor: 'l293d', 'bus-held': 'pcf8574', 'max7219-chain': 'max7219'}[device] || device;
    const local = CRISP_CIRCUIT_API[key] || [];
    const dependencies = key === 'tmp36' ? CRISP_CIRCUIT_API.mcp3008 : [];
    const candidates = [...local, ...dependencies, ...CRISP_CIRCUIT_API.gpio]
        .sort((a, b) => b.args.filter(arg => typeof arg === 'number').length -
            a.args.filter(arg => typeof arg === 'number').length);
    for (const fn of candidates) {
        if (fn.service !== service) continue;
        const values = {};
        const match = input.every((value, index) => {
            const expression = fn.args[index] ?? 0;
            if (typeof expression === 'number') return value === expression;
            const packed = /^(\w+) \* 128 \+ (\w+)$/.exec(expression);
            if (packed) {
                values[packed[1]] = Math.floor(value / 128);
                values[packed[2]] = value % 128;
            } else if (expression === 'row + 1') {
                if (value < 1 || value > 8) return false;
                values.row = value - 1;
            } else {
                values[expression] = value;
            }
            return true;
        });
        if (match) return {...fn, values: fn.params.map(param => values[param])};
    }
    return null;
}
