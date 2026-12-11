// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {starterEditions} from '../scripts/probe-electron-profiles.mjs';
import {cpcListing} from '../scripts/lib/electron-cpc.mjs';
import {cpcRecords} from '../scripts/lib/electron-profile-cpc.mjs';

const editions = await starterEditions();
const programs = new Map(editions.map(edition => [edition.language + edition.id, cpcListing(edition)]));

// Count distinct rows between definitions or a fresh screen. Several
// labels can share a row, as can alternate branches of the same prompt.
// Verify that the generator has retained every distinct row in the set.
test('38 CPC listings fit the fixed text rows and initial literal labels', () => {
    assert.equal(programs.size, 38);
    let groups = 0;
    let positions = 0;
    for (const [key, source] of programs) {
        const rows = new Map();
        const patterns = [/VDU 31,[^,:]+,(\d+)(?=:|$)/g];
        if (key.endsWith('island')) patterns.push(/PROCb\((\d+),/g);
        if (key.endsWith('gomoku')) patterns.push(/PROCcn\((\d+)\)/g);
        for (const record of source.trimEnd().split('\n')) {
            const command = record.replace(/^\d+ /, '');
            if (/^(?:DEF |VDU 12\b)/.test(command)) rows.clear();
            const code = command.replace(/"(?:[^"]|"")*"/g, '""');
            for (const pattern of patterns) {
                for (const [, y] of code.matchAll(pattern)) {
                    const physical = Math.floor(Number(y) * 25 / 32);
                    assert.ok(physical < 25, key + ' ' + record);
                    if (rows.has(physical)) {
                        assert.equal(rows.get(physical), y, key + ' row collision ' + record);
                    } else {
                        if (!rows.size) groups++;
                        positions++;
                        rows.set(physical, y);
                    }
                }
            }
            for (const [, x, label] of command.matchAll(/VDU 31,(\d+),[^:]+:PRINT "([^"]*)"/g)) {
                assert.ok(Number(x) + label.length <= 40, key + ' literal width ' + record);
            }
        }
    }
    assert.equal(groups, 206);
    assert.equal(positions, 1676);
});

test('four-ink lessons preserve paper for the eraser and cycle foreground inks', () => {
    for (const language of ['en', 'de']) {
        const sketch = programs.get(language + 'sketch');
        assert.match(sketch, /IF zi%=0 THEN =0/);
        assert.match(sketch, /VDU 18,0,FNzi\(FNzz\(/);
        assert.match(sketch, /VDU 17,1\+\(i%-1\) MOD 3/);
        assert.doesNotMatch(programs.get(language + 'patterns'), /VDU 18,0,[^:\n]+ MOD 6/);
        assert.match(programs.get(language + 'planets'), /VDU 18,0,1\+\(aa%-1\) MOD 3/);
    }
});

test('KEYBOARD keeps the full workbook and frees at least 650 program bytes', async () => {
    const com = await readFile(new URL('../overlay/scratch-gui/static/roms/bbcbasic.com', import.meta.url));
    for (const [key, baseline] of [['enkeyboard', 21962], ['dekeyboard', 22077]]) {
        const source = programs.get(key);
        assert.match(source, /DIM b%\(581\),bd%\(80\),q%\(6\)/);
        assert.ok(cpcRecords(com, source).length <= baseline - 650, key);
    }
});

test('SOLVER initializes both board sizes and caches cell state without discarding walker glyphs', () => {
    for (const language of ['en', 'de']) {
        const source = programs.get(language + 'solver');
        assert.ok(source.includes('IF bn% THEN\n') && source.includes(' AND -8192)'));
        assert.ok(source.includes('PROCzy(0,704)'));
        assert.ok(source.includes('zw%=0:IF ak% OR t%<>-1 zw%=FNzz('));
        assert.ok(source.includes('cn%(x%)=1 OR (1 << (am%+1))'));
        assert.ok(source.includes('cn%(0)=(1 << (am%+2))-1:cn%(an%+1)=cn%(0)'));
        const renderer = source.slice(source.indexOf('aq%=cd%+x%*s%:ar%=192+y%*s%'),
            source.indexOf('IF ak% THEN PROCgb:ENDPROC'));
        assert.equal(renderer.match(/FNzz\(/g)?.length, 1);
        for (const [width, height] of [[15, 9], [30, 20]]) {
            for (let x = 0; x <= width + 1; x++) {
                const outer = x === 0 || x === width + 1;
                const mask = outer ? (1 << (height + 2)) - 1 : 1 | (1 << (height + 1));
                for (let y = 0; y <= height + 1; y++) {
                    assert.equal(Boolean(mask & (1 << y)), outer || y === 0 || y === height + 1);
                }
            }
        }
    }
});
