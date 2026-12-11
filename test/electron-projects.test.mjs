// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {ports} from '../scripts/probe-electron-basic-ii.mjs';
import {exchange, fileKeys, projectRun} from '../scripts/probe-electron-projects.mjs';
import {projectEdition, projectIds} from '../scripts/lib/electron-basic-ii-projects.mjs';
import {dataTape} from '../scripts/lib/electron-basic-ii-tape.mjs';

const elk = process.env.ELKJS;
const all = await ports();
const pair = id => ['en', 'de'].map(lang => projectEdition(all.find(e => e.id === id && e.language === lang)));

test('Fourteen project editions have legal BASIC II branches and leave tour source untouched', () => {
    const original = structuredClone(all);
    const projects = projectIds.flatMap(pair);
    const names = ['SCORE', 'PICTURE', 'MAZE', 'DESIGN', 'PATHS', 'TYPING', 'BEST'];
    assert.deepEqual(projects.map(e => e.dataName), names.flatMap(name => [name, name]));
    for (const {lines} of projects) {
        assert.ok(lines.some(line => line.includes('OPENIN(')));
        assert.ok(lines.some(line => line.includes('OPENOUT(')));
        for (const [i, line] of lines.entries()) {
            assert.match(line, /^\d+[ -~]+$/);
            assert.equal(parseInt(line, 10), i + 1);
            assert.ok(line.length <= 255);
            for (const [, n] of line.replace(/"[^"]*"/g, '').matchAll(/(?:GOTO|THEN) *(\d+)\b/g)) {
                assert.ok(Number(n) > 0 && Number(n) <= lines.length, line);
            }
        }
    }
    assert.deepEqual(all, original);
    assert.throws(() => dataTape('', Buffer.from([1])));
    assert.throws(() => dataTape('score', Buffer.alloc(0)));
});

function sign (bytes) {
    const end = bytes.length - 2;
    bytes.writeUInt16LE(bytes.subarray(0, end).reduce((s, x) => (33 * s + x) & 65535, 0), end);
    return bytes;
}

for (const id of projectIds) {
    test(id + ' exchanges files both ways and rejects corrupt data without replacing work',
        {skip: !elk}, async () => {
            const [en, de] = pair(id);
            const {data} = await exchange(elk, en, de);
            const start = {piano: 'K', sketch: 'VJ', solver: '2D ', patterns: '12DS',
                turtle: 'F 1\r', keyboard: 'L', dodgems: '7'}[id];
            const original = await projectRun(elk, de, start + fileKeys(id));
            assert.notDeepEqual(original.bytes, data);
            for (const error of ['sum', 'value', 'size']) {
                const bad = Buffer.from(data);
                if (error === 'sum') bad[bad.length - 1] ^= 1;
                // Correct checksum but an invalid tempo, point, border cell,
                // second design, marked stroke, goal or speed.
                if (error === 'value') {
                    if (id === 'turtle') {
                        const at = 40 + bad.readUInt16LE(6) * 4;
                        const stroke = bad.readUInt32LE(at);
                        bad.writeUInt32LE(stroke + 131072, at); // slope 3:1, invalid for PAINT
                    } else {
                        bad[{piano: 4, sketch: 5, solver: 5, patterns: 17, keyboard: 2332, dodgems: 5}[id]] = 0;
                    }
                    sign(bad);
                }
                if (error === 'size') bad.writeUInt16LE(65535, 2);
                const after = await projectRun(elk, de, start + fileKeys(id, true), bad, true);
                assert.deepEqual(after.bytes, original.bytes, id + ' ' + error);
            }
        });
}

test('The project SOLVER parses 120 characters, then runs all 24 rules', {skip: !elk}, async () => {
    const action = 'PROCRIGHT(90):' + 'PROCPENUP:'.repeat(9) + 'PROCFORWARD(009)';
    assert.equal(action.length, 120);
    for (const edition of pair('solver')) {
        await projectRun(elk, edition, '4!S \r' + action + '\rLAB\r Q\r');
    }
});

test('Maximum sizes round-trip with 96 score positions and 512 marks', {skip: !elk}, async () => {
    for (const id of ['piano', 'sketch']) {
        const [, de] = pair(id);
        const record = id === 'piano' ? [65, 1] : [80, 120, 80, 120, 1, 0];
        const payload = id === 'piano' ? [150, 4, 0] : [1];
        for (let i = 0; i < (id === 'piano' ? 96 : 512); ++i) payload.push(...record);
        const data = sign(Buffer.from([id === 'piano' ? 1 : 2, 1, payload.length & 255,
            payload.length >> 8, ...payload, 0, 0]));
        assert.deepEqual((await projectRun(elk, de, '!L !S Q', data)).bytes, data);
    }
});

test('TURTLE project keeps a user-defined square and handles its full two-page capacity', {skip: !elk}, async () => {
    const [en, de] = pair('turtle');
    const command = 'TO BOX REPEAT 4 [F N;R 90]\rDO BOX 80\rGRID\rPAINT X;F 2\r';
    const {bytes} = await projectRun(elk, en, command + fileKeys('turtle'));
    assert.equal(bytes.readUInt16LE(6), 4);
    assert.equal(bytes.readUInt16LE(23), 1);
    const full = Buffer.alloc(40 + 512 * 4 + 2);
    bytes.copy(full, 0, 0, 40);
    full.writeUInt16LE(full.length - 6, 2);
    full.writeUInt16LE(511, 6);
    for (let i = 0; i < 511; i++) full.writeUInt32LE(bytes.readUInt32LE(40 + i % 4 * 4), 40 + 4 * i);
    full.writeUInt32LE(bytes.readUInt32LE(56), 40 + 4 * 511);
    sign(full);
    assert.deepEqual((await projectRun(elk, de, fileKeys('turtle', true), full)).bytes, full);
});

test('KEYBOARD refuses an out-of-order practice history before it reaches the coach', {skip: !elk}, async () => {
    const [, de] = pair('keyboard');
    const {bytes} = await projectRun(elk, de, '6aAAAa\tD6aAAAa\t' + fileKeys('keyboard'));
    assert.equal(bytes.readUInt32LE(1748), 3);
    assert.equal(bytes.readUInt32LE(1768), 2);
    bytes.writeUInt32LE(3, 1768);
    const restored = await projectRun(elk, de, 'L' + fileKeys('keyboard', true), sign(bytes), true);
    assert.equal(restored.bytes.readUInt32LE(36), 1);
    assert.equal(restored.bytes.readUInt32LE(1748), 0);
});
