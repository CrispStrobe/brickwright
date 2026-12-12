// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {ports} from '../scripts/probe-electron-basic-ii.mjs';
import {runPrompts} from '../scripts/probe-electron-memory.mjs';
import {tokenizeBasicII} from '../overlay/scratch-gui/src/lib/bw-basic/electron-basic-ii-tokenize.js';
import {basicTape} from '../scripts/lib/electron-basic-ii-tape.mjs';
import {waveEdition, benchmark} from '../scripts/probe-electron-wave-6502.mjs';

const base = await ports('biorhythms');

test('Standalone 6502 benchmark encodes all 84 original heights and preserves the shared gallery listings', () => {
    const before = structuredClone(base);
    for (const original of base) {
        const {lines} = waveEdition(original);
        const tables = lines.filter(line => line.includes('$row%="'));
        assert.equal(tables.length, 3);
        for (const [index, line] of tables.entries()) {
            const pairs = line.split('"')[1];
            assert.equal(pairs.length, 2 * (23 + 5 * index));
            assert.match(pairs, /^[@-_]+$/);
            const heights = pairs.match(/../g).map(s => 32 * (s.charCodeAt(0) - 64) + s.charCodeAt(1) - 64);
            const expected = original.lines.find(l => l.includes('aa%=' + (index + 1) + ' wave$='));
            assert.equal(heights.join(''), expected.split('"')[1]);
        }
        assert.ok(lines.some(line => line.includes('CALL code%')));
        assert.ok(lines.every((line, i) => line.length <= 255 && parseInt(line, 10) === i + 1));
    }
    assert.deepEqual(base, before);
});

for (const original of base) {
    test(original.name + ' 6502 and tape replay match the full VDU stream at three zoom levels and both date limits',
        {skip: !process.env.ELKJS}, async () => {
            const {report, tape, edition} = await benchmark(process.env.ELKJS, original);
            assert.deepEqual(basicTape(edition.id, tokenizeBasicII(edition.lines.join('\n'), edition.mode)), tape);
            assert.ok(report.after.freeAtKey > 0);
            assert.equal(report.replay.bytes, report.after.bytes);
        });
}

test('6502 assembly leaves room for repeated blank and malformed date responses', {skip: !process.env.ELKJS}, async () => {
    for (const baseEdition of base) {
        const {lines} = waveEdition(baseEdition);
        function* commands () {
            yield 'MODE 6';
            for (const line of lines) assert.equal((yield line).output, '>', line);
            const startup = yield 'RUN';
            assert.doesNotMatch(startup.output, / at line \d+|>$/);
            let response = startup;
            for (let i = 0; i < 45; i++) {
                response = yield '01/a9/2111';
                assert.doesNotMatch(response.output, / at line \d+|>$/);
            }
            assert.match((yield 'Q').output, /^\s*>$/);
            response = yield '@%=0:FOR N%=1 TO 25:IF FNap(1,99,0,FALSE)=99 THEN NEXT:PRINT "OK"';
            for (let i = 0; i < 25; i++) {
                assert.doesNotMatch(response.output, / at line \d+|>$/);
                response = yield '';
            }
            assert.match(response.output, /OK\s*>$/);
        }
        await runPrompts(process.env.ELKJS, commands(), () => assert.fail('Unexpected key request'));
    }
});
