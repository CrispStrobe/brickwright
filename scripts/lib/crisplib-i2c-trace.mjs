// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';

export function clockFrames(trace, completedOnly = false) {
    const transactions = [];
    let frame;
    let previous;
    for (const edge of trace) {
        if (previous?.scl && edge.scl && previous.sda !== edge.sda) {
            if (!edge.sda) {
                frame = {start: edge.time, repeated: Boolean(frame), bits: []};
                transactions.push(frame);
            } else if (frame) {
                frame.stop = edge.time;
                frame = undefined;
            }
        } else if (frame && previous && !previous.scl && edge.scl) {
            frame.bits.push(edge.sda);
        }
        previous = edge;
    }
    if (completedOnly && frame) transactions.pop();
    // Pad setup can pulse SDA before the first transaction is clocked.
    while (transactions[0]?.stop !== undefined && transactions[0].bits.length === 0)
        transactions.shift();
    return transactions.map(({bits, ...record}) => {
        assert.ok(bits.length % 9 <= 1, JSON.stringify(record));
        const values = [];
        const ack = [];
        for (let i = 0; i + 8 < bits.length; i += 9) {
            values.push(bits.slice(i, i + 8).reduce((byte, bit) => byte * 2 + bit, 0));
            ack.push(bits[i + 8]);
        }
        return {...record, values, ack};
    });
}
