// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {solverMap} from '../scripts/lib/electron-basic-ii-solver.mjs';
import {ports} from '../scripts/probe-electron-basic-ii.mjs';
import {runPrompts} from '../scripts/probe-electron-memory.mjs';

const maps = Array.from({length: 11}, (_, i) => solverMap(i + 1));
const open = ({width, height, walls}, cell) => cell % 32 >= 1 && cell % 32 <= width &&
    cell >= 32 && cell < 32 * (height + 1) && !walls.has(cell);
function shortest (map) {
    const todo = [[map.start, 0]];
    const seen = new Set();
    for (const [p, depth] of todo) {
        if (seen.has(p)) continue;
        seen.add(p);
        if (p === map.end) return depth;
        for (const d of [1, 32, -1, -32]) if (open(map, p + d)) todo.push([p + d, depth + 1]);
    }
    return -1;
}
function robot (map, rule) {
    let pos = map.start;
    let heading = 0;
    const seen = new Set();
    while (pos !== map.end) {
        const key = pos * 4 + heading;
        if (seen.has(key)) return -1;
        seen.add(key);
        const step = [32, 1, -32, -1];
        heading = [...rule].map(c => (heading + 'FRBL'.indexOf(c)) % 4)
            .find(dir => open(map, pos + step[dir]));
        if (heading === undefined) return -1;
        pos += step[heading];
    }
    return seen.size;
}
const permutations = s => !s ? [''] :
    [...s].flatMap(c => permutations(s.replace(c, '')).map(tail => c + tail));
const rules = permutations('FRBL');

test('SOLVER retains 11 map choices, traversable endpoints and stable shortest routes', async () => {
    assert.equal(rules.length, 24);
    assert.deepEqual(maps.map(shortest), [78, 22, 22, 22, 30, 14, 22, 68, 112, 68, 48]);
    for (const {lines} of await ports('solver')) {
        const data = lines.filter(line => /^\d+DATA /.test(line));
        assert.equal(data.length, maps.length);
        for (const [i, map] of maps.entries()) {
            assert.ok(open(map, map.start) && open(map, map.end));
            const row = data[i].match(/DATA (\d+),(\d+),"([^"]+)"/);
            assert.equal(+row[1], map.start);
            assert.equal(+row[2], map.end);
            const stride = Math.ceil(map.width / 6);
            assert.equal(row[3].length, stride * map.height);
            for (let y = 1; y <= map.height; y++) {
                for (let x = 1; x <= map.width; x++) {
                    const code = row[3].charCodeAt((y - 1) * stride + Math.floor((x - 1) / 6)) - 48;
                    assert.equal(Boolean(code & (1 << ((x - 1) % 6))), map.walls.has(32 * y + x));
                }
            }
        }
    }
});

test('ROM search, 24 robot rules on every map, command validation, undo and no route',
    {skip: !process.env.ELKJS}, async () => {
        for (const {lines} of await ports('solver')) {
            function* commands () {
                yield 'MODE 6';
                for (const line of lines) assert.equal((yield line).output, '>');
                assert.doesNotMatch((yield 'RUN').output, / at line /);
                yield '@%=0';
                for (const [i, map] of maps.entries()) {
                    const state = yield 'PROCmap(' + (i + 1) + '):PROCwalk:PRINT best%';
                    assert.equal(state.output.replace(/\s*>$/, '').trim(), String(shortest(map)));
                    for (const rule of rules) {
                        const result = yield 'CALL wipe%:PROCbot("' + rule + '",s%,0,1):IF ?&78=255 THEN PRINT -1 ELSE PRINT !&76 AND 65535';
                        assert.equal(result.output.trim().replace(/\s*>$/, ''), String(robot(map, rule)), (i+1) + ' ' + rule);
                    }
                }
                const check = function* (line, expected) {
                    const result = yield line;
                    assert.equal(result.output.replace(/\s*>$/, '').trim(), expected, line + ' ' + result.output);
                };
                yield* check('PROCmap(2):PROCwalk:PROCrun("R 90:F 4:BAD"):PRINT steps%;",";angle%', '0,0');
                yield* check('PROCrun("PAINT X"):PROCrun("FOR I=1 TO 3:F I:NEXT"):PRINT steps%;",";w%?s%', '6,88');
                yield* check('PROCundo:PRINT steps%;",";m%', '5,193');
                yield* check('PROCrun("FREE"):PROCrun("PROCRIGHT(45):PROCFORWARD(1)"):PRINT m%', '226');
                yield* check('PROCrun("SAFE"):w%?34=128:w%?65=128:PROCbest:PRINT len%', '-1');
                yield* check('PROCmap(2):PROCwalk:PROCrun("RULE FRLB"):PROCrun("STEP"):PRINT m%', '65');
                yield* check('PROCrun("RULE BEST"):PROCrun("STEP"):PRINT m%', '66');
            }
            await runPrompts(process.env.ELKJS, commands(), () => 81);
        }
    });
