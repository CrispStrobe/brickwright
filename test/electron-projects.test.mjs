// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {ports} from '../scripts/probe-electron-basic-ii.mjs';
import {exchange, projectRun} from '../scripts/probe-electron-projects.mjs';
import {projectEdition, projectIds} from '../scripts/lib/electron-basic-ii-projects.mjs';
import {dataTape} from '../scripts/lib/electron-basic-ii-tape.mjs';

const elk = process.env.ELKJS;
const all = await ports();
const pair = id => ['en', 'de'].map(lang => projectEdition(all.find(e => e.id === id && e.language === lang)));

test('Six project editions have legal BASIC II branches and leave tour source untouched', () => {
    const original = structuredClone(all);
    const projects = projectIds.flatMap(pair);
    assert.deepEqual(projects.map(e => e.dataName), ['SCORE', 'SCORE', 'PICTURE', 'PICTURE', 'MAZE', 'MAZE']);
    for (const {lines} of projects) {
        assert.ok(lines.some(line => line.includes('OPENIN(')));
        assert.ok(lines.some(line => line.includes('OPENOUT(')));
        for (const [i, line] of lines.entries()) {
            assert.match(line, /^\d+[ -~]+$/);
            assert.equal(parseInt(line, 10), i + 1);
            assert.ok(line.length <= 255);
            for (const [, n] of line.replace(/"[^"]*"/g, '').matchAll(/(?:GOTO|THEN) (\d+)\b/g)) {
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
            const start = {piano: 'K', sketch: 'VJ', solver: '2D '}[id];
            const original = await projectRun(elk, de, start + '!S Q');
            assert.notDeepEqual(original.bytes, data);
            for (const error of ['sum', 'value', 'size']) {
                const bad = Buffer.from(data);
                if (error === 'sum') bad[bad.length - 1] ^= 1;
                // Bad tempo, out-of-bounds drawing or start cell in the border.
                if (error === 'value') {
                    bad[id === 'piano' ? 4 : 5] = 0;
                    sign(bad);
                }
                if (error === 'size') bad.writeUInt16LE(65535, 2);
                const after = await projectRun(elk, de, start + '!L !S Q', bad, true);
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
