// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {ports} from '../scripts/probe-electron-basic-ii.mjs';
import {runPrompts} from '../scripts/probe-electron-memory.mjs';
import {locals} from '../scripts/lib/electron-basic-ii-locals.mjs';

test('BASIC II can reuse LOCAL slots without shadowing a global or altering text', () => {
    const listing = locals('DEF PROCxx(letter$,count)\nLOCAL char$,pointer\n' +
        'a=1:a$="count":char$=letter$:pointer=count+a:PROCyy(pointer)\nENDPROC\n' +
        'DEF PROCyy(number)\nPRINT number+a;a$\nENDPROC');
    assert.equal(listing, 'DEF PROCxx(b$,b)\nLOCAL c$,c\n' +
        'a=1:a$="count":c$=b$:c=b+a:PROCyy(c)\nENDPROC\n' +
        'DEF PROCyy(b)\nPRINT b+a;a$\nENDPROC');
});

test('BASIC II trainer uses the full score card and advertises the physical menu shortcut', async () => {
    const editions = await ports('keyboard');
    assert.equal(editions.length, 2);
    for (const {lines, mode} of editions) {
        assert.equal(mode, 6);
        const code = lines.join('\n');
        assert.match(code, /DIMb%\(581\),bd% 80,q%\(6\)/);
        assert.match(code, /Ctrl-I/);
        assert.doesNotMatch(code, /GCOL|Browser|Tab |Tuerkis|teal/);
    }
});

// Execute normal input first. Interrogate the result through the ROM's
// immediate prompt without adding verification procedures to the listing.
async function interact (id, keys, verify) {
    for (const {lines, language} of await ports(id)) {
        let i = 0;
        function* commands () {
            yield 'MODE 6';
            for (const line of lines) assert.equal((yield line).output, '>', line);
            const {output} = yield 'RUN';
            assert.doesNotMatch(output, / at line \d+/);
            assert.equal(i, keys.length);
            yield* prompt('@%=0');
            yield* verify(language, output);
        }
        await runPrompts(process.env.ELKJS, commands(), () => {
            assert.ok(i < keys.length, id + ' asked for another key');
            return keys.charCodeAt(i++);
        });
    }
}

function* prompt (code, expected = '') {
    const result = yield code;
    const answer = result.output.replace(/\s*>$/, '');
    if (expected instanceof RegExp) assert.match(answer, expected, code);
    else assert.equal(answer, expected, code);
    return result;
}

const rom = {skip: !process.env.ELKJS};

test('KEYBOARD scores an editable Q, a miss, a clean retry and finger course progression', rom, async () => {
    await interact('keyboard', 'LL0Qf\rQxf\tD97\tQ', function* (language, output) {
        assert.ok(output.includes('DE QWERTZ'));
        assert.ok(output.includes(language === 'de' ? 'Faellig 2' : 'Due now 2'));
        yield* prompt('PRINT b%(0);b%(1);b%(2);b%(5);b%(7);b%(439)', '121021');
        // The miss on f leaves its review weight at three. One new
        // correct first attempt should reduce it by one.
        yield* prompt('PRINT b%(11)', '3');
        yield* prompt('PROCeo(8,0):PROCdw("f",10):PRINT b%(11)', '2');
        yield* prompt('FOR I%=2 TO LEN(aj$):PROCdw(MID$(aj$,I%,1),I%*10):NEXT');
        yield* prompt('PRINT b%(6);b%(5);b%(0);b%(435);b%(440)', '11232');
        yield* prompt('PROCeo(5,0):PRINT LEN(aj$);INSTR(aj$,"Q")', '120');
        yield* prompt('PROCeo(10,0):PROCdw("Q",10):PROCdw("f",20):PRINT b%(11)', '0');
    });
});

test('DODGEMS compares all three rivals, rehearses a trace and computes exact road distances', rom, async () => {
    await interact('dodgems', 'L0NVEQ', function* (language, output) {
        assert.ok(output.includes(language === 'de' ? 'Zug 1/16' : 'Step 1/16'));
        yield* prompt('PRINT bj;bq;ao;bs;bt', '1012-1');
        // Verify every cell of each distance field against a JS queue.
        // The opponent blocks one cell in the middle of the bottom road.
        for (let map = 1; map <= 4; map++) {
            const {output: addresses, memory} = yield* prompt(
                'af=' + map + ':z=(af=4):PROCcs:A%=0:X%=8:CALL bfs%:PRINT av%;" ";bh%;" ";bd', /^\d+ \d+ \d+$/);
            const [roads, distances, dots] = addresses.split(' ').map(s => parseInt(s, 10));
            assert.equal(dots, map === 4 ? 139 : 111);
            const board = Array.from({length: 247}, (_, i) => memory.readmem(roads + i, true) !== 0);
            assert.equal(board.filter(Boolean).length, dots + 1);
            const queue = [0];
            const steps = Array(247).fill(255);
            steps[0] = 0;
            for (const cell of queue) {
                for (const next of [cell - 19, cell - 1, cell + 1, cell + 19]) {
                    if (next === 8 || !board[next] || steps[next] !== 255 ||
                        Math.abs(next % 19 - cell % 19) > 1) continue;
                    steps[next] = steps[cell] + 1;
                    queue.push(next);
                }
            }
            assert.deepEqual(steps.map((_, i) => memory.readmem(distances + i, true)), steps);
        }
    });
});

test('BUGZAP forecast and cached flight match every terminal tick, position, score and outcome', rom, async () => {
    await interact('bugzap', 'Q', function* () {
        for (const [experiment, delay, offset] of [[1, 0, 0], [2, 0, 0], [2, 16, -80], [3, 0, 0], [3, 3, -120]]) {
            yield* prompt('PROCbt(' + experiment + '):PROCdf(' + delay + '):d=d+(' + offset + '):PROCfq');
            yield* prompt('T%=et%:PROCfo(" "):PROCdf(1):PROCfq:PRINT et%=T%-1', '-1');
            yield* prompt('PROCdf(100):PRINT h%=eu%;af%=T%+' + delay + ';b=fr;c=fs;FNap=ft%', '-1-1-1-1-1');
        }
    });
});
