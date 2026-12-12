// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtemp, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {tokenizeBasicII} from '../overlay/scratch-gui/src/lib/bw-basic/electron-basic-ii-tokenize.js';
import {ports} from '../scripts/probe-electron-basic-ii.mjs';
import {deck} from '../scripts/probe-electron-cassette.mjs';
import {compareFrames, displayGroups, keyboard, observations, rings, runEdition, workflowObservations}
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

test('SKETCH replay distinguishes a single row from the same sample count on two rows', async t => {
    const dir = await mkdtemp(join(tmpdir(), 'electron-sketch-'));
    t.after(() => rm(dir, {recursive: true, force: true}));
    const frame = Buffer.alloc(640 * 512 * 4);
    const replay = async name => {
        await writeFile(join(dir, name + '.rgba'), frame);
        await compareFrames({[name]: createHash('sha256').update(frame).digest('hex')}, dir);
    };
    await replay('sketch-fill-5');
    const paint = (x, y, green) => { frame[(640 * y + x) * 4 + 1] = green; };
    for (let x = 304; x < 320; x++) if (x < 312 || x >= 316) paint(x, 246, 255);
    await replay('sketch-fill-6');
    paint(319, 246, 0);
    paint(319, 247, 255);
    await assert.rejects(replay('sketch-fill-6'), assert.AssertionError);
});

test('The bundled English event logs match their pinned reports and aligned controls', async () => {
    const bundled = fileURLToPath(new URL('../packages/crisp-basic/', import.meta.url));
    const {rows, hashes} = await observations(process.env.ELECTRON_OBSERVATIONS || bundled);
    assert.equal(rows.length, 76);
    assert.deepEqual(displayGroups(hashes), {checkpoints: 280, distinct: 182,
        huntDistinctByCheckpoint: [1, 2, 1], burnDistinctByBand: [1, 2, 1, 1],
        blockDistinctByCheckpoint: [1, 1, 1, 1, 1, 2, 2, 2], pulseDistinctByCheckpoint: [1, 3, 3]});
    // Replace a frame with another known digest to test alignment, not just presence.
    for (const [key, substitute] of [
        ['hunt-error-3', 'hunt-error-2'],
        ['block-six-6', 'block-eleven-6'],
        ['piano-scroll-1', 'piano-scroll-2'],
        ['design-34-6', 'design-34-5'],
        ['load-by-hand-9', 'load-by-hand-8']
    ]) {
        assert.throws(() => displayGroups({...hashes, [key]: hashes[substitute]}), assert.AssertionError);
    }
});

test('The 33 original workflows align with 15 later checkpoints across 11 activities', async () => {
    const root = process.env.ELECTRON_OBSERVATIONS || fileURLToPath(new URL('../packages/crisp-basic/', import.meta.url));
    const {hashes} = await observations(root);
    assert.deepEqual(await workflowObservations(root, hashes),
        {trials: 33, checkpoints: 123, distinct: 110, alignments: 15, combinedDistinct: 276});
    await assert.rejects(workflowObservations(root, {...hashes, 'design-34-5': hashes['design-34-1']}), /patterns-3/);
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
