// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {inflateSync} from 'node:zlib';
import {screenPng} from '../scripts/lib/electron-cpc-screens.mjs';
import {starterEditions} from '../scripts/probe-electron-profiles.mjs';
import {cpcListing} from '../scripts/lib/electron-cpc.mjs';
import {cpcRecords} from '../scripts/lib/electron-profile-cpc.mjs';

test('CPC captures preserve RGBA order, pixel width and doubled scanlines', () => {
    const pixels = Uint8Array.of(1, 2, 3, 255, 4, 5, 6, 255);
    const png = screenPng({width: 1, height: 2, pixels});
    assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    assert.equal(png.readUInt32BE(16), 1);
    assert.equal(png.readUInt32BE(20), 4);
    const idat = png.indexOf('IDAT');
    const data = inflateSync(png.subarray(idat + 4, idat + 4 + png.readUInt32BE(idat - 4)));
    assert.deepEqual([...data], [0, 1, 2, 3, 255, 0, 1, 2, 3, 255, 0, 4, 5, 6, 255, 0, 4, 5, 6, 255]);
});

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

test('the two INTRO index headings and all fourteen cassette visits have their own rows', () => {
    for (const language of ['en', 'de']) {
        const source = programs.get(language + 'intro');
        const table = source.slice(source.indexOf('DEF PROCt(f%)'), source.indexOf('DEF PROCaf(n%)'));
        assert.match(table, /r%=2\+i%-f%\n\d+ IF f%=1 AND i%>=9 r%\+=1\n\d+ r%=\(r%\*32\+24\) DIV 25/);
        const physical = y => Math.floor(25 * y / 32);
        const fixed = new Set([...table.matchAll(/VDU 31,\d+,(\d+):/g)].map(m => physical(Number(m[1]))));
        assert.ok(fixed.has(0) && fixed.has(1) && fixed.has(10));
        const occupied = new Set(fixed);
        for (let i = 1; i <= 14; i++) {
            const row = 2 + i - 1 + Number(i >= 9);
            const mapped = physical(Math.floor((row * 32 + 24) / 25));
            assert.equal(mapped, row);
            assert.ok(!occupied.has(mapped), language + ' visit ' + i);
            occupied.add(mapped);
        }
        assert.equal(occupied.size, 23);
    }
});
