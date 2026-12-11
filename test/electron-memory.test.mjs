// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {ports} from '../scripts/probe-electron-basic-ii.mjs';
import {basicII} from '../scripts/lib/electron-basic-ii.mjs';
import {compact, monochrome} from '../scripts/lib/electron-basic-ii-compact.mjs';
import {basicTape} from '../scripts/lib/electron-basic-ii-tape.mjs';
import assert from 'node:assert/strict';
import {inventory, runPrompts} from '../scripts/probe-electron-memory.mjs';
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

test('thirty-six numbered BASIC II editions track the current slim sources in both languages', async () => {
    const editions = await ports();
    assert.equal(new Set(editions.map(({name}) => name)).size, 36);
    await Promise.all(editions.map(async ({name, id, lines}) => {
        const path = new URL('../examples/electron-basic-ii/' + name + '.bas', import.meta.url);
        assert.equal((await readFile(path, 'utf8')).replaceAll('\r\n', '\n'), lines.join('\n') + '\n');
        const mode = {piano: 4, planets: 4, gomoku: 4, patterns: 5, island: 5,
            greeter: 4, rivergame: 4, bugzap: 4, marslander: 4,
            sketch: 5, turtle: 5, solver: 4, keyboard: 6, dodgems: 4}[id] || 1;
        assert.ok(lines[1].startsWith('2MODE ' + mode + ':save%=@%:@%=0:'));
        assert.ok(lines[1].endsWith('@%=save%'));
        if (id !== 'biorhythms') assert.match(lines[1], /arrows%=.*PROCmain:A%=4:X%=arrows%:Y%=0:CALL &FFF4/);
        for (const [i, line] of lines.entries()) {
            assert.ok(line.length <= 255);
            assert.match(line, /^[0-9]+[ -~]+$/);
            assert.equal(Number(line.match(/^\d+/)[0]), i + 1);
            const code = line.replace(/^\d+/, '').replace(/"[^"]*"/g, '');
            assert.doesNotMatch(code, /\b(?:PRIVATE|SWAP|CIRCLE|RECTANGLE|WAIT|WHILE|ENDWHILE|CASE|ENDCASE|ENDIF|OFF|ON)\b|[-+*/]=|<<|FN[a-z]+\$/);
            for (const [, label] of code.matchAll(/\b(?:GOTO|THEN) (\d+)$/g)) {
                assert.ok(Number(label) > 0 && Number(label) <= lines.length, line);
            }
        }
        const source = lines.join('\n');
        if (id === 'island' || id === 'patterns') {
            assert.match(source, /VDU 22,4/);
            assert.match(source, /VDU 22,5/);
        }
        if (id === 'island') {
            assert.match(source, /DIM as% 199,at% 199,cj% 199/);
            assert.match(source, /as%\?\(g%\)=t%/);
        }
        if (id === 'gomoku') {
            assert.match(source, /DIM grid% 528/);
            assert.match(source, /\[OPT pass%/);
            assert.match(source, /CALL rank%/);
            assert.match(source, /CALL wins%/);
            assert.doesNotMatch(source, /\b(?:ba|bb|c)%\(/);
        }
        if (id === 'piano') {
            assert.match(source, /X%=arrows%:Y%=0:CALL &FFF4/);
            assert.match(source, /DIM p%\(95\),bm%\(95\)/);
        }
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

test('MODE 4 MARSLANDER DATA interleaves every original terrain coordinate', async () => {
    const [adapted, originals] = await Promise.all([ports('marslander'), starterEditions()]);
    for (const {id, language, lines} of adapted) {
        const {slim} = originals.find(item => item.id === id && item.language === language);
        const maps = [...slim.matchAll(/^q\(\)=([0-9,]+)\nty\(\)=([0-9,]+)$/gm)];
        const data = lines.filter(line => /^\d+DATA /.test(line));
        assert.equal(maps.length, 4);
        assert.equal(data.length, 4);
        for (const [i, line] of data.entries()) {
            const values = line.replace(/^\d+DATA /, '').split(',').map(Number);
            assert.equal(values.length, i === 0 ? 22 : 26);
            for (const axis of [0, 1]) {
                assert.deepEqual(values.filter((_, index) => index % 2 === axis), maps[i][1 + axis].split(',').map(Number));
            }
        }
    }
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

test('BASIC II lowers compound assignments, simple swaps and lines without modifying text', () => {
    assert.deepEqual(basicII({id: 'message', slim: [
        'b%(f%)+=1', 'k%*=2', 'SWAP a$,b$', 'LINE a,b,c,d:LINE e,f,g,h',
        'PRINT "OFF SWAP a,b LINE 1,2,3,4"'
    ].join('\n')}), [
        '1b%(f%)=b%(f%)+1', '2k%=k%*2', '3swaptmp$=a$:a$=b$:b$=swaptmp$',
        '4MOVE a,b:DRAW c,d:MOVE e,f:DRAW g,h', '5PRINT "OFF SWAP a,b LINE 1,2,3,4"'
    ]);
});

test('input validators cannot leave loop entries on the BASIC II control stack', async () => {
    for (const {id, lines} of await ports()) {
        const names = {clock: ['ai'], biorhythms: ['ap', 'at', 'bp']}[id];
        if (!names) continue;
        for (const name of names) {
            const start = lines.findIndex(line => line.includes('DEF FN' + name + '('));
            assert.ok(start >= 0, name);
            let end = start + 1;
            while (end < lines.length && !/^\d+DEF /.test(lines[end])) end++;
            assert.doesNotMatch(lines.slice(start, end).join('\n'), /\d+(?:FOR |REPEAT)/);
        }
    }
});

test('BASIC II tolerates repeated blank responses and malformed dates inside a calling loop',
    {skip: !process.env.ELKJS}, async () => {
        for (const {id, lines} of (await ports()).filter(({id}) => ['clock', 'biorhythms'].includes(id))) {
            const clock = id === 'clock';
            const blank = clock ? 'FNai("?",23)' : 'FNap(1,99,0,FALSE)';
            const checkValue = clock ? -2 : 99;
            function* commands () {
                yield 'MODE 6';
                const program = [...lines];
                program[1] = '2MODE 1:@%=0:PROCtest';
                const add = line => program.push((program.length + 1) + line);
                add('DEF PROCtest');
                add('FOR N%=1 TO 25');
                add('IF ' + blank + '<>' + checkValue + ' STOP');
                add('NEXT');
                if (!clock) {
                    add('FOR N%=1 TO 45');
                    add('IF FNbp("01/a9/2111")<>0 STOP');
                    add('NEXT');
                }
                add('PRINT "INPUT OK":ENDPROC');
                for (const line of program) assert.equal((yield line).output, '>', line);
                let response = yield 'RUN';
                for (let i = 0; i < 25; i++) {
                    assert.doesNotMatch(response.output, / at line \d+|>$/);
                    response = yield '';
                }
                assert.match(response.output, /INPUT OK\s*>$/);
            }
            await runPrompts(process.env.ELKJS, commands(), () => {
                throw Error('Unexpected key request in ' + id);
            });
        }
    });

test('UEF includes a carrier, a dummy byte, block numbers, final flag and both CRCs', () => {
    const input = Buffer.from([...Array.from({length: 256}, (_, i) => i), 13, 255]);
    const tape = basicTape('piano', input);
    assert.equal(tape.subarray(0, 10).toString('ascii'), 'UEF File!\0');
    assert.equal(tape.readUInt16LE(10), 10);
    const chunks = [];
    for (let offset = 12; offset < tape.length;) {
        const type = tape.readUInt16LE(offset);
        const size = tape.readUInt32LE(offset + 2);
        offset += 6;
        assert.ok(offset + size <= tape.length);
        chunks.push({type, data: tape.subarray(offset, offset + size)});
        offset += size;
    }
    assert.deepEqual(chunks.map(c => c.type), [0x110, 0x100, 0x110, 0x100, 0x110, 0x100, 0x110]);
    assert.deepEqual(chunks[1].data, Buffer.from([0xaa]));
    for (const [index, {data}] of [chunks[3], chunks[5]].entries()) {
        assert.equal(data.subarray(0, 7).toString('ascii'), '*PIANO\0');
        assert.equal(data.readUInt32LE(7), 0xffff0e00);
        assert.equal(data.readUInt32LE(11), 0xffff8023);
        assert.equal(data.readUInt16LE(15), index);
        assert.equal(data.readUInt16LE(17), index ? 2 : 256);
        assert.equal(data[19], index ? 128 : 0);
        // Independently computed with Python's binascii.crc_hqx(bytes, 0).
        assert.equal(data.readUInt16BE(24), index ? 0xa5aa : 0x491a);
        assert.deepEqual(data.subarray(26, -2), input.subarray(index * 256, (index + 1) * 256));
        assert.equal(data.readUInt16BE(data.length - 2), index ? 0x68ac : 0x7e55);
    }
    assert.throws(() => basicTape('de-piano', input), /name/);
    assert.throws(() => basicTape('piano', input.subarray(0, -1)), /tokenized/);
});

test('MODE 4 packing keeps literal text, conditional scope and numbered branch destinations', () => {
    const text = 'PRINT "COLOUR 3:GCOL 0,2 SOUND OFF IF (a) THEN 7"';
    assert.equal(monochrome('COLOUR 1\n' + text), text);
    const lines = compact(['REM pack', 'PROCmain', 'END', 'DEF PROCmain',
        'IF (n%)=0 THEN 7', 'x%=1', 'y%=2', 'IF (m%)=0 THEN 12', 'a%=1', 'a%=2', 'GOTO 13', text, 'ENDPROC']);
    assert.deepEqual(lines.slice(4), ['IFn% THEN x%=1', 'y%=2:IF(m%)=0 THEN 8',
        'a%=1:a%=2:GOTO 9', text, 'ENDPROC']);
    assert.throws(() => compact(['GOTO 3', 'END']), /Missing BASIC II target/);
});

// Exercise the actual procedures at the ROM prompt after the normal input
// sequence, without adding test procedures to the program's memory budget.
function* extendedTrials (edition) {
    const {id, lines, language} = edition;
    const de = language === 'de';
    yield 'MODE 6';
    for (const line of lines) assert.equal((yield line).output, '>', line);
    const end = yield 'RUN';
    assert.doesNotMatch(end.output, / at line \d+/);
    assert.match(end.output, />$/);
    function* expect (code, pattern = /^>$/) {
        const result = yield code;
        assert.match(result.output, pattern, id + ' ' + code + ' ' + result.output.slice(-150));
        assert.ok(result.free < result.himem);
    }
    yield* expect('@%=0');
    if (id === 'greeter') {
        yield* expect('FOR X%=0 TO 7:r$(X%)=STR$(X%)+STRING$(23,"V"):ad$(X%)=STRING$(34,"D"):NEXT');
        yield* expect('FOR X%=0 TO 31:an%?X%=4:$(ay%+35*X%)=STRING$(34,"M"):NEXT');
        yield* expect('FOR X%=0 TO 23:$(t%+35*X%)=STRING$(34,"A"):NEXT');
        yield* expect('e%=7:p%=8:k%=FALSE:w%(7)=1:PROCbl:PRINT az%(1)', /^36\s*>$/);
        yield* expect('PROCbx(2,1,1,-1,FALSE)', /A{34}/);
        yield* expect('PRINT FNcf(r$(4))', /^-1\s*>$/);
        yield* expect('PROCch:PRINT p%', /^7\s*>$/);
    }
    if (id === 'rivergame') {
        yield* expect('PROCg(1):FOR X%=1 TO 128:PROCbs(2):NEXT');
        yield* expect('PRINT j%;" ";an%;" ";FNs', /^128 128 0\s*>$/);
        yield* expect('PROCbs(2):PRINT j%;" ";an%;" ";FNs', /^128 129 5\s*>$/);
        yield* expect('PROCcw:PRINT j%;" ";an%;" ";FNs', /^127 128 0\s*>$/);
        yield* expect('PROCcj(0,5):PRINT ae%(15);" ";bb%(15);" ";av%(15)', /^7 2 1\s*>$/);
    }
    if (id === 'bugzap') {
        yield* expect('PROCeo');
        for (let leg = 1; leg <= 6; leg++) {
            yield* expect('PROCdf(100):PRINT h%;" ";n%', new RegExp('^4 ' + leg + '\\s*>$'));
            yield* expect('PROCfo(CHR$(13))');
        }
        yield* expect('PROCfu', de ? /STAFFELERGEBNIS/ : /RELAY RESULTS/);
        yield* expect('ca%=FALSE:PROCav:FOR N%=1 TO 25:PROCbn(N% MOD 3):NEXT');
        yield* expect('PROCfn(al%)', de ? /Letzte 24/ : /Last 24/);
    }
    if (id === 'marslander') {
        yield* expect('PROCbt:an%=TRUE:cc%=TRUE');
        // Accelerate only the redraws. Keep all 20 ms flight steps, including
        // thrust changes, touchdown interpolation, refuelling and takeoffs.
        for (let i = 0; i < 60; i++) yield* expect('FOR N%=1 TO 30:PROCfg:NEXT');
        yield* expect('PRINT aj%;" ";bu%;" ";de%', /^3 6783 0\s*>$/);
        yield* expect('PROCft(bi%)', de ? /Geliefert[\s\S]*Tank 65\.2 \+ 30/ : /Delivered[\s\S]*Fuel 65\.2 \+ 30/);
        yield* expect('PRINT @%', /^0\s*>$/);
        yield* expect('FOR X%=1 TO 12:e%=2:al%=7:PROCeu(1,j):NEXT');
        yield* expect('PROCft(bi%)', de ? /Neigung auf hoechstens 10 Grad/ : /Level the hull within 10 degrees/);
    }
}

for (const activity of ['greeter', 'rivergame', 'bugzap', 'marslander']) {
    test('BASIC II ' + activity + ' handles deep paths in both languages', {skip: !process.env.ELKJS}, async () => {
        for (const edition of await ports(activity)) {
            const keys = [...edition.input];
            await runPrompts(process.env.ELKJS, extendedTrials(edition), ({stack, free}) => {
                assert.ok(stack > free && keys.length > 0);
                return keys.shift().charCodeAt(0);
            });
            assert.equal(keys.length, 0);
        }
    });
}
