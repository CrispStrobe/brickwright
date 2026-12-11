// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtemp, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {tokenizeBasicII} from '../overlay/scratch-gui/src/lib/bw-basic/electron-basic-ii-tokenize.js';
import {ports} from '../scripts/probe-electron-basic-ii.mjs';
import {deck} from '../scripts/probe-electron-cassette.mjs';
import {compareFrames, displayGroups, keyboard, observations, rings, runEdition}
    from '../scripts/probe-electron-historical.mjs';

test('Standalone and visitor MARSLANDER retain the combined flight workspace in both languages', async () => {
    const editions = await ports();
    for (const language of ['en', 'de']) {
        const {visits} = deck(editions, language);
        const {edition, lines} = visits.find(v => v.edition.id === 'marslander');
        // Requalify the full lab, log and practice journey on the ROM
        // before increasing these sizes. TOP alone does not measure the heap.
        const size = language === 'de' ? 15772 : 15710;
        assert.ok(tokenizeBasicII(edition.lines.join('\n'), 4).length <= size);
        assert.ok(tokenizeBasicII(lines.join('\n'), 4).length <= size + 64);
    }
});

test('Hunt checks a visible new target and rejects skipping a missed target on Space', () => {
    const play = keyboard(false);
    assert.equal(play.next().value, '5');
    assert.equal(play.next('Find    E\n').value, 'W');
    assert.equal(play.next('W typed. Try E').value, ' ');
    assert.throws(() => play.next('Find    R\n'), assert.AssertionError);
});

test('Each campaign board has thirteen valid ring decisions', () => {
    assert.equal(rings.length, 8);
    for (const board of rings) assert.match(board, /^[KIOio]{13}$/);
});

test('A replay checks the actual pixel file even if the reported digest is unchanged', async t => {
    const dir = await mkdtemp(join(tmpdir(), 'electron-frames-'));
    t.after(() => rm(dir, {recursive: true, force: true}));
    const frame = Buffer.alloc(640 * 512 * 4);
    const hashes = {sample: createHash('sha256').update(frame).digest('hex')};
    await writeFile(join(dir, 'sample.rgba'), frame);
    await compareFrames(hashes, dir);
    frame[0]++;
    await writeFile(join(dir, 'sample.rgba'), frame);
    await assert.rejects(compareFrames(hashes, dir), /sample/);
});

const supplier = process.env.ELECTRON_OBSERVATIONS;
test('Recorded English workflows distinguish feedback, board transition and touchdown bands',
    {skip: !supplier}, async () => {
        const {rows, hashes} = await observations(supplier);
        assert.equal(rows.length, 51);
        assert.deepEqual(displayGroups(hashes), {checkpoints: 104, distinct: 59,
            huntDistinctByCheckpoint: [1, 2, 1], burnDistinctByBand: [1, 2, 1, 1]});
        hashes['hunt-error-3'] = hashes['hunt-error-2'];
        assert.throws(() => displayGroups(hashes), assert.AssertionError);
    });

for (const id of ['keyboard', 'dodgems', 'marslander']) {
    test('BASIC II ' + id + ' follows the complete bilingual comparison route',
        {skip: !process.env.ELKJS}, async t => {
            for (const language of ['en', 'de']) {
                const result = await runEdition(process.env.ELKJS, id, language);
                assert.equal(result.keys, {keyboard: 13, dodgems: 314, marslander: 28}[id]);
                t.diagnostic(JSON.stringify(result));
            }
        });
}
