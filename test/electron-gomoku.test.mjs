// SPDX-License-Identifier: BSD-3-Clause
// Differential check for the BASIC II ROM's inline assembler. The reference
// uses ordinary Cartesian coordinates like the upstream BASIC listing.
import test from 'node:test';
import assert from 'node:assert/strict';
import {check, ports} from '../scripts/probe-electron-basic-ii.mjs';
import {runPrompts} from '../scripts/probe-electron-memory.mjs';

function score (board, x, y, player) {
    let total = 0;
    let threats = 0;
    for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
        let length = 1;
        const ends = [];
        for (const direction of [-1, 1]) {
            let step = 1;
            const cell = () => board[y + step * dy * direction]?.[x + step * dx * direction];
            while (cell() === player) {
                length++;
                step++;
            }
            if (cell() !== 0) continue;
            let beyond = 0;
            step++;
            while (cell() === player) {
                beyond++;
                step++;
            }
            ends.push(beyond);
        }
        if (length >= 5) return 2000000;
        for (const beyond of ends) if (length + beyond >= 4) threats++;
        total += [0, 1, 3][ends.length] * [0, 1, 12, 95, 900][length];
    }
    return total + (threats > 1 ? 1000000 : threats * 100000);
}

const blank = () => Array.from({length: 19}, () => Array(19).fill(0));

function positions () {
    const edge = blank();
    for (const i of [0, 1, 3, 4]) {
        edge[0][i] = 1;
        edge[18 - i][i] = 2;
        edge[18][18 - i] = 1;
        edge[i][18] = 2;
    }
    const fork = blank();
    for (const i of [1, 3, 4]) fork[9][9 + i] = fork[9 + i][9] = 1;
    fork[9][14] = fork[14][9] = 2;
    let seed = 381;
    const dense = blank().map(row => row.map(() => {
        seed = seed * 16807 % 2147483647;
        return seed % 5 < 2 ? seed % 5 + 1 : 0;
    }));
    return [edge, fork, dense];
}

function expected (board) {
    const moves = [];
    for (let y = 0; y < 19; y++) {
        for (let x = 0; x < 19; x++) {
            if (board[y][x]) continue;
            if (!board.slice(Math.max(0, y - 2), y + 3).some(row =>
                row.slice(Math.max(0, x - 2), x + 3).some(Boolean))) continue;
            moves.push([x, y, score(board, x, y, 1), score(board, x, y, 2)]);
        }
    }
    return moves;
}

test('GOMOKU reference includes four edges, a fork and a dense board', () => {
    const [edge, fork, dense] = positions().map(expected);
    assert.equal(edge.filter(row => row.includes(2000000)).length, 4);
    assert.ok(fork.find(([x, y]) => x === 9 && y === 9)[2] >= 1000000);
    assert.ok(dense.length > 150);
});

test('ROM-assembled GOMOKU visits and ranks the same cells in the same order',
    {skip: !process.env.ELKJS}, async () => {
        const [{lines}] = await ports('gomoku');
        for (const board of positions()) {
            const moves = expected(board);
            // Keep all line numbers and data offsets. Replace only the entry
            // point, then append a driver to the exact exported program.
            const program = [...lines];
            program[1] = '2MODE 4:@%=0:PROCcn:PROCci:PROCtest';
            const add = line => program.push((program.length + 1) + line);
            add('DEF PROCtest');
            add('FOR Y%=0 TO 18:READ row$:FOR X%=0 TO 18');
            add('c%?(X%+23*Y%)=ASC(MID$(row$,X%+1,1))-48:NEXT:NEXT');
            add('VDU 21');
            for (const mode of [0, 1]) {
                add('!&70=c%-97');
                add('PROCnext(' + mode + ')');
                add('IF x%<0 THEN ' + (program.length + 5));
                add('PRINT "#";x%;",";y%;",";FNah(x%,y%,1);",";FNah(x%,y%,2);"#"');
                add('A%=GET');
                add('GOTO ' + (program.length - 3));
            }
            add('VDU 6:ENDPROC');
            for (const row of board) add('DATA "' + row.join('') + '"');
            function* commands () {
                yield 'MODE 6';
                for (const line of program) assert.equal((yield line).output, '>', line);
                const {output} = yield 'RUN';
                assert.doesNotMatch(output, / at line \d+/);
                return Array.from(output.matchAll(/#([\d,]+)#/g), match => match[1].split(',').map(Number));
            }
            const wanted = moves.concat(moves.filter(row => row.includes(2000000)));
            let polls = 0;
            const actual = await runPrompts(process.env.ELKJS, commands(), () => {
                assert.ok(++polls <= wanted.length);
                return 32;
            });
            assert.deepEqual(actual, wanted);
        }
    });

test('GOMOKU wins at the top edge, undoes the win and solves the fork against a reply',
    {skip: !process.env.ELKJS}, async () => {
        for (const edition of await ports('gomoku')) {
            const de = edition.language === 'de';
            const input = 'L1' + 'A'.repeat(9) + 'W'.repeat(9) + ' D D D D UFTTTH Q';
            const anchors = de ?
                ['GEWONNEN!', 'Zug zurueck.', 'Zwei Gewinnwege schaffen.', 'CPU: Sofortigen Sieg verhindern.'] :
                ['YOU WIN!', 'Move taken back.', 'Make two winning threats.', 'CPU: Block an immediate win.'];
            const {report} = await check(process.env.ELKJS, {...edition, input, anchors});
            assert.equal(report.sounds.filter(sound => sound[2] === 116).length, 5);
        }
    });
