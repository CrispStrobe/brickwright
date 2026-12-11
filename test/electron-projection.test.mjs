// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {ports} from '../scripts/probe-electron-basic-ii.mjs';
import {runPrompts} from '../scripts/probe-electron-memory.mjs';

test('Both BASIC II editions use the same integer wave and sphere lookups', async () => {
    const [planets, island] = await Promise.all([ports('planets'), ports('island')]);
    for (const [a, b] of [planets, island]) {
        const tables = a.id === 'planets' ? /\$\(?span%/ : /\$\(wave%/;
        const values = e => e.lines.filter(line => tables.test(line)).map(line => line.split('"')[1]);
        assert.deepEqual(values(a), values(b));
        assert.deepEqual(values(a).map(text => text.length), a.id === 'planets' ? [56, 38, 19] : Array(9).fill(65));
    }
});

async function inspect (id, verify, keys = 'Q') {
    const [{lines}] = await ports(id);
    const frames = [];
    function* commands () {
        yield 'MODE 6';
        for (const line of lines) assert.equal((yield line).output, '>', line);
        const {output} = yield 'RUN';
        assert.doesNotMatch(output, / at line \d+/);
        assert.equal(frames.length, keys.length);
        yield* verify(frames);
    }
    await runPrompts(process.env.ELKJS, commands(), ({frames: elapsed}) => {
        assert.ok(frames.length < keys.length);
        frames.push(elapsed);
        return keys.charCodeAt(frames.length - 1);
    });
}

test('PLANETS clears the occluded surface and preserves pixels outside every disc',
    {skip: !process.env.ELKJS}, async () => {
        await inspect('planets', function* (frames) {
            // Pause and speed should not repeat the globe projections.
            assert.ok(frames[1] < 30 && frames[2] < 30);
            for (const [cx, cy, r, index] of [[160, 123, 55, 0], [224, 148, 37, 56], [265, 97, 18, 94]]) {
                // A striped background checks both clearing and preservation.
                yield 'CLS:FOR N%=0 TO 319 STEP 3:MOVE N%*4,0:DRAW N%*4,1020:NEXT';
                const {memory, output} = yield '!&7A=' + cx + ':Y%=' + (255 - cy) +
                    ':A%=' + index + ':X%=' + r + ':CALL ball%';
                assert.equal(output, '>');
                for (let dy = -r - 1; dy <= r + 1; dy++) {
                    const half = y => y <= r ? Math.round(Math.sqrt(r * r - y * y)) : -1;
                    const width = half(Math.abs(dy));
                    const inner = Math.min(width - 1, half(Math.abs(dy) + 1));
                    const row = 255 - cy - dy;
                    for (let x = 0; x < 320; x++) {
                        const dx = Math.abs(x - cx);
                        const address = 0x5800 + 320 * (row >> 3) + (row & 7) + (x & ~7);
                        const pixel = Boolean(memory.readmem(address, true) & (128 >> (x & 7)));
                        assert.equal(pixel, dx > width ? x % 3 === 0 : dx > inner, [x, row, r].join(','));
                    }
                }
            }
        }, 'P+Q');
    });

test('ISLAND emits MODE 5 wave vertices within one pixel of a sine, including short waves and zero height',
    {skip: !process.env.ELKJS}, async () => {
        await inspect('island', function* () {
            for (const [amplitude, length, phase, dotted] of [
                [0, 480, 0, false], [12, 960, 0.23, false], [48, 480, 0.75, true],
                [72, 240, 0.999, false], [96, 160, 0.56, false]
            ]) {
                const increment = length < 320 ? 16 : 32;
                const {output} = yield 'PROCwave(' + [amplitude, length, phase, Number(dotted)].join(',') + ')';
                const bytes = Buffer.from(output, 'latin1');
                assert.equal(bytes.length, 6 * (1 + 1184 / increment) + 1);
                for (let x = 48, i = 0; x <= 1232; x += increment, i += 6) {
                    assert.equal(bytes[i], 25);
                    assert.equal(bytes[i + 1], i === 0 ? 4 : dotted ? 69 : 5);
                    assert.equal(bytes.readUInt16LE(i + 2), x);
                    const exact = 280 + amplitude * Math.sin(2 * Math.PI * ((x - 160) / length - phase));
                    const y = bytes.readUInt16LE(i + 4);
                    assert.ok(Math.abs(y - exact) < 4, [x, y, exact].join(','));
                }
            }
            // Both routes start east and take four steps. The current
            // carries a second eastward step to (2,3) on course 2.
            // That square is an impassable reef on course 3.
            for (const course of [2, 3]) {
                const {output} = yield 'PROCbo(' + course + '):PROCce:PRINT ce%,cw%,u%?41';
                assert.deepEqual(output.match(/\d+/g), ['1', '4', course === 2 ? '2' : '255']);
            }
        });
    });

test('MARSLANDER completes the first delivery in 45 redraw batches with the expected score',
    {skip: !process.env.ELKJS}, async () => {
        for (const {lines} of await ports('marslander')) {
            const elapsed = [];
            function* commands () {
                yield 'MODE 6';
                for (const line of lines) assert.equal((yield line).output, '>', line);
                const startup = yield 'RUN';
                assert.doesNotMatch(startup.output, / at line \d+/);
                assert.equal(elapsed.length, 1);
                elapsed.length = 0;
                yield '@%=0:PROCbt:an%=TRUE:cc%=TRUE';
                let final;
                for (let i = 0; i < 45; i++) {
                    const result = yield 'FOR N%=1 TO 10:PROCfg:NEXT:PROCai:A%=GET:PRINT INT(x);" ";INT(y);" ";e%;" ";aj%;" ";bu%';
                    assert.doesNotMatch(result.output, / at line \d+/);
                    final = result.output;
                }
                assert.match(final, /315 186 1 1 3192\s*>$/);
                assert.equal(elapsed.length, 45);
                assert.ok(Math.max(...elapsed) <= 200, 'Peak frame count ' + Math.max(...elapsed));
                assert.ok(elapsed.reduce((a, b) => a + b) < 6500);
            }
            await runPrompts(process.env.ELKJS, commands(), ({frames}) => {
                elapsed.push(frames);
                return 81;
            });
        }
    });
