// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';

export function recordSpi(read, select) {
    const frames = [];
    let priorClock, priorSelect, current;
    return {
        frames,
        sample(t) {
            const cs = read(select), clk = read('clk');
            if (priorSelect && !cs)
                current = {start: t, clockAtStart: clk, bits: [], read: [], edges: []};
            if (current && !cs && priorClock !== clk) current.edges.push(t);
            if (current && !cs && !priorClock && clk) {
                current.bits.push(read('din'));
                if (select === 'csb') current.read.push(read('dout'));
            }
            if (current && cs && !priorSelect) {
                // Initial pad setup can change CS while the clock is idle.
                if (current.bits.length) frames.push({...current, stop: t, clockAtStop: clk});
                current = undefined;
            }
            priorClock = clk;
            priorSelect = cs;
        }
    };
}

export function octets(bits) {
    assert.equal(bits.length % 8, 0);
    const values = [];
    for (let i = 0; i < bits.length; i += 8)
        values.push(bits.slice(i, i + 8).reduce((byte, bit) => byte * 2 + bit, 0));
    return values;
}
