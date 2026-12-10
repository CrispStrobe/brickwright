// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {inventory} from '../scripts/probe-electron-memory.mjs';
import {starterEditions} from '../scripts/probe-electron-profiles.mjs';

test('Electron memory probe inventories the same storage in both ASCII editions', async () => {
    const editions = await starterEditions();
    assert.equal(editions.length, 38);
    const records = new Map();
    for (const {id, language, numbered} of editions) {
        const {lines, mode, arrays, scalars, payload} = inventory(numbered);
        assert.ok(lines.every((line, i) => line.startsWith((i + 1) + ' ') && line.length <= 255));
        const summary = {mode, arrays, scalars, payload};
        if (language === 'en') records.set(id, summary);
        else assert.deepEqual(summary, records.get(id), id);
    }
    assert.equal(records.size, 19);
    assert.equal(records.get('keyboard').payload, 2680);
    assert.equal(records.get('solver').payload, 10820);
    assert.equal(records.get('sketch').payload, 16384);
    assert.equal(records.get('turtle').payload, 39352);
});

test('literal extents are inclusive, string contents are excluded and dimensions must be constant', () => {
    const input = [
        '1 REM DIM q%(999)',
        '2 PROCmain',
        '3 END',
        '4 DEF PROCmain',
        '5 LOCAL a%,b$',
        '6 MODE 1',
        '7 PRINT "DIM x(77)"',
        '8 DIM f(1,2),g$(5),j%(0)'
    ].join('\n');
    const item = inventory(input);
    assert.deepEqual(item.scalars, ['a%', 'b$']);
    assert.equal(item.payload, 6 * 5 + 6 * 4 + 4);
    assert.throws(() => inventory(input.replace('j%(0)', 'j%(a%)')), /literal slim array/);
});
