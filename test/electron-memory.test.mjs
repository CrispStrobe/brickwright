// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {ports} from '../scripts/probe-electron-basic-ii.mjs';
import {basicII} from '../scripts/lib/electron-basic-ii.mjs';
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

test('eight numbered BASIC II editions track the current slim sources in both languages', async () => {
    const editions = await ports();
    assert.equal(new Set(editions.map(({name}) => name)).size, 8);
    await Promise.all(editions.map(async ({name, id, lines}) => {
        const path = new URL('../examples/electron-basic-ii/' + name + '.bas', import.meta.url);
        assert.equal((await readFile(path, 'utf8')).replaceAll('\r\n', '\n'), lines.join('\n') + '\n');
        assert.equal(lines[1], '2MODE 1:save%=@%:@%=0:PROCmain:@%=save%');
        for (const [i, line] of lines.entries()) {
            assert.ok(line.length <= 255);
            assert.match(line, /^[0-9]+[ -~]+$/);
            assert.equal(Number(line.match(/^\d+/)[0]), i + 1);
            const code = line.replace(/^\d+/, '').replace(/"[^"]*"/g, '');
            assert.doesNotMatch(code, /\b(?:CIRCLE|RECTANGLE|WAIT|WHILE|ENDWHILE|CASE|ENDCASE|ENDIF|OFF|ON)\b|[-+]=|<<|FN[a-z]+\$/);
            for (const [, label] of code.matchAll(/\b(?:GOTO|THEN) (\d+)$/g)) {
                assert.ok(Number(label) > 0 && Number(label) <= lines.length, line);
            }
        }
        const source = lines.join('\n');
        if (id === 'clock') {
            assert.match(source, /DEF PROCrefresh/);
            assert.match(source, /GCOL 3,3/);
            assert.equal(lines.filter(line => /^\d+DATA /.test(line)).length, 3);
        }
        if (id === 'biorhythms') {
            const cycles = Array.from(source.matchAll(/wave\$="(\d+)"/g), entry => entry[1].length / 3);
            assert.deepEqual(cycles, [23, 28, 33]);
        }
    }));
    assert.throws(() => basicII({id: 'intro', slim: ''}), /No BASIC II adapter/);
});

test('BASIC II resolves nested branches and leaves learner text alone', () => {
    const slim = [
        'IF a% THEN', 'CASE b$ OF', 'WHEN "Q","q":PRINT "ON += 1"', 'OTHERWISE',
        'c%+=1', 'ENDCASE', 'ELSE', 'OFF', 'ENDIF', 'END'
    ].join('\n');
    assert.deepEqual(basicII({id: 'bye', slim}), [
        '1IF (a%)=0 THEN 7', '2IF (b$="Q" OR b$="q")=0 THEN 5',
        '3PRINT "ON += 1"', '4GOTO 6', '5c%=c%+1', '6GOTO 8', '7VDU 23,1,0;0;0;0;', '8END'
    ]);
    assert.throws(() => basicII({id: 'bye', slim: 'IF a% THEN'}), /Unclosed/);
});
