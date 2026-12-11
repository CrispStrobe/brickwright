// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {ports} from '../scripts/probe-electron-basic-ii.mjs';
import {runPrompts} from '../scripts/probe-electron-memory.mjs';

test('BASIC II keeps a packed drawing history, colour pages and 40-column text pages', async () => {
    const [sketches, turtles] = await Promise.all([ports('sketch'), ports('turtle')]);
    assert.equal(sketches.length, 2);
    assert.equal(turtles.length, 2);
    for (const {id, lines, mode} of [...sketches, ...turtles]) {
        assert.equal(mode, 5);
        const code = lines.join('\n');
        assert.match(code, /VDU 22,4/);
        assert.match(code, /VDU 22,5/);
        if (id === 'sketch') {
            assert.match(code, /DIMh% 3071/);
            assert.match(code, /CALL fill%/);
            assert.doesNotMatch(code, /h%\(|ELLIPSE|PLOT\s*133/);
        } else {
            assert.match(code, /DIMa%\(511\),ab\(31,3\)/);
            assert.match(code, /a%\(511-ag%\)=/);
            assert.doesNotMatch(code, /dp%\(|bv\(|cs%\(/);
        }
    }
});

// Ask the BASIC II interpreter about the drawing after the real keyboard
// journey. The checks are prompt commands, outside the resident program.
async function drawing (id, keys, exercise) {
    for (const {lines} of await ports(id)) {
        let key = 0;
        function* commands () {
            yield 'MODE 6';
            for (const line of lines) assert.equal((yield line).output, '>', line);
            const result = yield 'RUN';
            assert.doesNotMatch(result.output, / at line \d+/);
            assert.equal(key, keys.length);
            for (const [line, expected] of exercise) {
                const {output} = yield line;
                assert.equal(output.replace(/\s+|>$/g, ''), expected, line);
            }
        }
        await runPrompts(process.env.ELKJS, commands(), () => {
            assert.ok(key < keys.length);
            return keys.charCodeAt(key++);
        });
    }
}

test('SKETCH mirrors triangle buckets, clips the exterior, and distinguishes a row from a flood',
    {skip: !process.env.ELKJS}, async () => {
        await drawing('sketch', 'RRR++1TKKK\r8NN2G\rUYCUQ', [
            ['PRINT f%,POINT(704,544),POINT(576,416),POINT(704,416),POINT(576,544),POINT(1120,600)', '222220'],
            ['ink%=3:PROCax(0,0,1120,600,6,0):PRINT POINT(1120,600),POINT(1120,604)', '30'],
            ['ink%=1:PROCax(0,0,1120,604,7,0):PRINT POINT(1224,812),POINT(56,148),POINT(704,544),?&7E', '1120'],
            ['FOR N%=3 TO 512:PROCaw(64,160,0):NEXT:PRINT f%,h%?3066,h%?3067', '512840'],
            ['PROCby("K"):PRINT f%,b%,c%', '512704544']
        ]);
    });

test('TURTLE keeps page histories separate and restores a whole command on syntax or recipe failure',
    {skip: !process.env.ELKJS}, async () => {
        await drawing('turtle', 'grid\rpaint x\rFOR I=1 TO 4:PROCFORWARD(I):NEXT\rQ\r', [
            ['PRINT n,o,s,ag%,w%,a%(511) DIV 1024 MOD 128', '111904288'],
            ['PROCeo("FREE"):PROCeo("TO BOX REPEAT 4 [F N;R 90]"):PROCeo("DO BOX 80"):PRINT f%,n,o,s,ag%,w%', '-1640576041'],
            ['PROCeo("F 10;WRONG"):PRINT f%,n,ag%,w%', '064041'],
            ['PROCeo("IF 2+2=3 THEN F 100"):PRINT f%,n,ag%,w%', '-164041'],
            ['PROCeo("TO BOX DO BOX"):PRINT f%:PROCeo("DO BOX 90"):PRINT f%,ag%,w%', '0-182'],
            ['PROCeo("Z"):PROCeo("GRID"):PROCeo("Z"):PRINT n,o,s,as%,ag%,w%,fd%', '119088014'],
            ['PROCeo("FREE"):PRINT n,o,ag%,w%', '64057641'],
            ['PROCeo("Z"):PROCeo("I 3;F 50"):PRINT n,ag%,a%(0)<0', '6901-1'],
            ['ag%=511:PROCeo("F 10;F 10"):PRINT n,ag%,au%', '700512-1'],
            ['PROCeo("Z"):PRINT n,ag%', '690511']
        ]);
    });
