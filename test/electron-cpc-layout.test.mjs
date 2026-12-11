// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {inflateSync} from 'node:zlib';
import {screenPng} from '../scripts/lib/electron-cpc-screens.mjs';
import {starterEditions} from '../scripts/probe-electron-profiles.mjs';
import {cpcBoot, cpcListing} from '../scripts/lib/electron-cpc.mjs';
import {cpcRecords} from '../scripts/lib/electron-profile-cpc.mjs';
import {cpcMachine, cpcRuntime} from '../scripts/lib/electron-cpc-runtime.mjs';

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

test('screen probe waits past a heading and graphics for INKEY, GET and line input', async () => {
    const com = await readFile(new URL('../overlay/scratch-gui/static/roms/bbcbasic.com', import.meta.url));
    const control = [
        '1 PRINT "HEADER"', '2 FOR I%=0 TO 50', '3 VDU 25,4,0;I%;25,5,600;I%;', '4 NEXT',
        '5 PRINT "FIRST"', '6 A$=INKEY$(100)', '7 PRINT "SECOND"', '8 B$=GET$',
        '9 INPUT LINE "THIRD" C$', '10 PRINT "END";C$', '11 END'
    ].join('\n') + '\n';
    const machine = await cpcMachine(await cpcRuntime(), new Map([
        ['BOOT', cpcRecords(com, cpcBoot('entest'))], ['ENTEST', cpcRecords(com, control)]
    ]), {trackInput: true});
    const ready = label => machine.run(500, text => machine.inputAt() >= 0 &&
        text.slice(0, machine.inputAt()).includes(label));
    try {
        assert.ok(machine.run(200, text => text.includes('HEADER')));
        assert.equal(machine.inputAt(), -1);
        assert.ok(ready('FIRST'));
        machine.type('a');
        assert.ok(ready('SECOND'));
        machine.type('b');
        assert.ok(ready('THIRD'));
        machine.type('123\r');
        assert.ok(machine.run(100, text => text.includes('END123')));
    } finally {
        machine.stop();
    }
});

test('both languages reserve the calculated pad and board labels and keep the footer from scrolling', () => {
    const row = y => Math.floor(y * 25 / 32);
    for (const language of ['en', 'de']) {
        const source = id => programs.get(language + id);
        assert.match(source('piano'), /VDU 31,0,7:PRINT "C";h%/);
        assert.match(source('piano'), /VDU 31,0,8:PRINT n\$;/);
        assert.match(source('marslander'), /ab%=\(\(3\+p%\)\*32\+24\) DIV 25/);
        const pads = [1, 2, 3, 4].map(p => row(Math.floor(((3 + p) * 32 + 24) / 25)));
        assert.deepEqual([row(5), ...pads, row(11)], [3, 4, 5, 6, 7, 8]);
        assert.match(source('gomoku'), /VDU 31,FNaw\(x%\) DIV 32,6/);
        assert.match(source('gomoku'), /IF y% MOD 2=0 THEN\n\d+ VDU 31,6,/);
        const ranks = Array.from({length: 10}, (_, n) => 5 + Math.floor((16 + n * 64) * 25 / 1024));
        assert.equal(new Set([row(6), ...ranks, row(26)]).size, 12);
        assert.match(source('turtle'), /VDU 31,5\+bk%-LEN\(bv\$\),22:PRINT bv\$/);
        assert.match(source('turtle'), /VDU 31,0,24:PRINT .*m;",";n/);
        const labels = [20, 15, 10, 5, 1].map(y => row(22 - Math.ceil(y * 7 / 8)));
        assert.deepEqual([...labels, row(22), row(24)], [3, 6, 10, 13, 16, 17, 18]);
        for (const id of ['bugzap', 'dodgems', 'solver']) {
            const footer = source(id).split('\n').filter(line => /VDU 31,\d+,31:PRINT/.test(line));
            assert.ok(footer.length, id);
            for (const line of footer) assert.ok(line.endsWith(';'), line);
        }
    }
});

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
    // CLOCK updates the digital time in a separate procedure per language.
    assert.equal(groups, 208);
    assert.equal(positions, 1678);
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

test('KEYBOARD keeps the full workbook and frees at least 1,200 program bytes', async () => {
    const com = await readFile(new URL('../overlay/scratch-gui/static/roms/bbcbasic.com', import.meta.url));
    for (const [key, baseline] of [['enkeyboard', 21962], ['dekeyboard', 22077]]) {
        const source = programs.get(key);
        assert.match(source, /DIM b%\(581\),bd%\(80\),q%\(6\)/);
        assert.ok(cpcRecords(com, source).length <= baseline - 1200, key);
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
