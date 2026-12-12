// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {tokenizeBasicII} from '../overlay/scratch-gui/src/lib/bw-basic/electron-basic-ii-tokenize.js';
import {motionEdition} from '../scripts/lib/electron-motion-6502.mjs';
import {ports} from '../scripts/probe-electron-basic-ii.mjs';
import {runPrompts} from '../scripts/probe-electron-memory.mjs';
import {benchmark} from '../scripts/probe-electron-motion-6502.mjs';

const base = (await ports()).filter(p => ['marslander', 'dodgems'].includes(p.id));
const literals = lines => lines.join('\n').match(/"[^"\n]*"/g);

test('Four optional 6502 trials keep all localized strings, jump destinations and gallery originals', () => {
    const originals = structuredClone(base);
    assert.equal(base.length, 4);
    for (const listing of base) {
        for (const control of [true, false]) {
            const {lines} = motionEdition(listing, control);
            const numbers = new Set(lines.map(line => parseInt(line, 10)));
            assert.equal(numbers.size, lines.length);
            assert.deepEqual(literals(lines), literals(listing.lines));
            for (const line of lines) {
                for (const [, target] of line.replace(/"[^"]*"/g, '').matchAll(/(?:THEN|GOTO) *(\d+)/g)) {
                    assert.ok(numbers.has(Number(target)), line);
                }
            }
            const program = tokenizeBasicII(lines.join('\n'), listing.mode);
            assert.ok(program.length <= (listing.id === 'marslander' ? 16100 : 13700));
            const code = lines.join('\n');
            assert.equal(code.includes(listing.id === 'marslander' ? 'USR(C%)' : 'CALL rec%'), !control);
            assert.ok(code.includes(listing.id === 'marslander' ? 'FNnear(ck,cl)' : 'CALL bfs%'));
        }
    }
    assert.deepEqual(base, originals);
});

test('Revisit the clearance and comparison assumptions if terrain, feet or traffic code changes', () => {
    const lander = base.find(p => p.id === 'marslander');
    const cars = base.find(p => p.id === 'dodgems');
    const edit = (p, from, to) => motionEdition({...p, lines: p.lines.map(line => line.replace(from, to))});
    assert.throws(() => edit(lander, '220,170', '245,170'));
    assert.throws(() => edit(lander, '320,440', '320,480'));
    assert.throws(() => edit(lander, 'cm=-10*cs', 'cm=-30*cs'));
    assert.throws(() => edit(lander, 'ac%=0', 'B%=0'), /Reserved flight variable/);
    assert.throws(() => edit(cars, 'DIMpaths% 203', 'DIMpaths% 199'));
    assert.throws(() => edit(cars, 'DEF PROCew', 'DEF PROCelsewhere'));
});

for (const original of base) {
    test(original.name + ' optional routines and UEF replay reproduce ROM output, video and results',
        {skip: !process.env.ELKJS}, async () => {
            const {report} = await benchmark(process.env.ELKJS, original);
            assert.ok(report.after.frames < report.before.frames);
            if (original.id === 'dodgems') {
                assert.ok(report.after.streets < report.packed.streets);
                assert.ok(report.after.rings < report.packed.rings);
            }
        });
}

test('BASIC II 6502 clearance rejects negative, mixed and boundary coordinates and disables the pad on survey maps',
    {skip: !process.env.ELKJS}, async () => {
        const {lines} = motionEdition(base.find(p => p.id === 'marslander'));
        function* commands () {
            yield 'MODE 6';
            for (const line of lines) assert.equal((yield line).output, '>', line);
            assert.doesNotMatch((yield 'RUN').output, / at line \d+/);
            yield '@%=0';
            const cases = [
                [32, 512, 1023.99, 939.99, 0], [315, 820, 315, 820, 0], [256, 256, 383.99, 511.99, 0],
                [31.99, 820, 315, 820, 1], [315, 820, 1024, 820, 1], [315, 940, 315, 820, 1],
                [315, 820, 315, 940, 1], [315, -820, 315, 820, 1], [315, 820, -315, 820, 1],
                [315, 511, 315, 512, 1], [315, 255.99, 315, 300, 1], [384, 300, 315, 300, 1],
                [315, 300, 255.99, 300, 1], [315, 300, 315, 300, 0]
            ];
            for (const [x, y, oldX, oldY, expected] of cases) {
                const line = 'x=' + x + ':y=' + y + ':ck=' + oldX + ':cl=' + oldY + ':PRINT USR(C%)AND1';
                assert.equal((yield line).output, expected + '\n\r>', line);
            }
            const survey = yield 'af%=1:PROCcw:x=315:y=300:ck=315:cl=300:PRINT USR(C%)AND1';
            assert.equal(survey.output, '1\n\r>');
        }
        await runPrompts(process.env.ELKJS, commands(), () => 81);
    });

test('German flight lab, three deliveries, survey redraw and flight log fit in one ROM session',
    {skip: !process.env.ELKJS}, async () => {
        const {lines} = motionEdition(base.find(p => p.name === 'de-marslander'));
        const keys = 'MZZZR2QQ';
        let i = 0;
        function* commands () {
            yield 'MODE 6';
            for (const line of lines) assert.equal((yield line).output, '>', line);
            assert.doesNotMatch((yield 'RUN').output, / at line \d+/);
            yield '@%=0:PROCbt:an%=TRUE:cc%=TRUE';
            let output;
            for (let n = 0; n < 28; n++) {
                output = (yield 'FOR N%=1 TO 100:PROCfg:NEXT:PRINT e%;" ";aj%;" ";bu%').output;
                assert.doesNotMatch(output, / at line \d+/);
                if (output.includes('3 6783')) break;
            }
            assert.match(output, /1 3 6783/);
            for (const line of ['PROCai', 'PROCbt:af%=1:PROCcw:x=1279',
                'FOR N%=1 TO 10:PROCfg:NEXT:PROCai:A%=GET:PRINT x,y,e%,al%', 'PROCbt:PROCai', 'PROCft(1)']) {
                output = (yield line).output;
                assert.doesNotMatch(output, / at line \d+|No room|No such/);
                assert.match(output, />$/);
            }
            assert.match(output, /Links aelter/);
        }
        await runPrompts(process.env.ELKJS, commands(), () => keys.charCodeAt(i++));
        assert.equal(i, keys.length);
    });
