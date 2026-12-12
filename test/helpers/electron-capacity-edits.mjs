// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {dataTape, readDataTape} from '../../overlay/scratch-gui/src/lib/bw-basic/uef.js';

// Predict a learner edit from the documented cassette layout, independently
// of the book codecs. Every other byte must survive, including the last slot.
// Commands omit Q so callers can test either a live save or a normal exit.
const edits = {
    piano (p) {
        // Try adding a rest at position 97, then change only the tempo.
        assert.equal(p.length, 3 + 96 * 2);
        const faster = p[0] < 240;
        p[0] += faster ? 10 : -10;
        return faster ? ' +' : ' -';
    },
    sketch (p) {
        assert.equal(p.length, 1 + 512 * 6);
        // Undo mark 512. At its start point place a white dot in a different
        // brush size. The tape resets the brush to zero on every load.
        const [x, y] = p.slice(-6);
        const brush = (p.at(-1) >> 2) === 1 ? 2 : 1;
        p.set([x, y, x, y, 3, 4 * brush], p.length - 6);
        return 'U7' + 'E'.repeat(brush) + '\r';
    },
    solver (p) {
        assert.equal(p.length, 6 + 20 * 32);
        assert.equal(p.readUInt16LE(1), 33); // start (1,1)
        p[6 + 2] ^= 128; // toggle the cell one step to the right
        return 'D ';
    },
    patterns (p) {
        assert.equal(p.length, 26);
        const live = Buffer.from(p.subarray(0, 13));
        p.copyWithin(0, 13);
        p.set(live, 13);
        return 'B';
    },
    turtle (p) {
        assert.equal(p.length, 36 + 512 * 4);
        assert.equal(p.readUInt16LE(2) + p.readUInt16LE(19), 512);
        p[0] ^= 1; // active page only, strokes always travel FREE then GRID
        return p[0] ? 'GRID\r' : 'FREE\r';
    },
    keyboard (p) {
        assert.equal(p.length, 4 + 582 * 4);
        for (let i = 435; i < 575; i += 5) assert.ok(p.readUInt32LE(4 + i * 4) > 0);
        const layout = 4 + 7 * 4;
        p.writeUInt32LE((p.readUInt32LE(layout) + 1) % 3, layout);
        return 'L';
    },
    dodgems (p) {
        assert.equal(p.length, 10);
        p[0] ^= 1;
        const best = p.readUInt32LE(2);
        p.writeUInt32LE(p.readUInt32LE(6), 2);
        p.writeUInt32LE(best, 6);
        return 'T';
    }
};

function repack (name, file) {
    const sum = file.subarray(0, -2).reduce((n, b) => (33 * n + b) & 65535, 0);
    file.writeUInt16LE(sum, file.length - 2);
    return dataTape(name.toLowerCase(), file);
}

// None of these seven full fixtures admits 255 in its final payload byte.
// Regenerate both checksum layers to exercise validation of that last field.
export function invalidTail (bytes) {
    const {name, data} = readDataTape(bytes);
    const file = Buffer.from(data);
    assert.notEqual(file.at(-3), 255);
    file[file.length - 3] = 255;
    return repack(name, file);
}

export function capacityEdit (id, bytes) {
    const {name, data} = readDataTape(bytes);
    const file = Buffer.from(data);
    const keys = edits[id](file.subarray(4, -2));
    assert.notDeepEqual(file, Buffer.from(data), id + ' needs a visible change');
    const expected = repack(name, file);
    return {keys, expected, verify: output => assert.deepEqual(output, expected, id + ' full cassette after ' + JSON.stringify(keys))};
}
