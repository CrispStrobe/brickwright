// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import test from 'node:test';
import {join} from 'node:path';
import {capacityTape} from './helpers/electron-capacity.mjs';
import {editOnStage, fullPracticeArchive} from './helpers/electron-capacity-stage.mjs';
import {capacityEdit} from './helpers/electron-capacity-edits.mjs';
import {fixture as learnerFixture} from './helpers/electron-learner.mjs';
import * as api from '../packages/crisp-basic/examples/electron-starter/web/learning.mjs';
import {starterEditions} from '../scripts/probe-electron-profiles.mjs';
import {cpcListing} from '../scripts/lib/electron-cpc.mjs';
import {cpcMachine, cpcRuntime} from '../scripts/lib/electron-cpc-runtime.mjs';
import {cpcDisk} from '../overlay/scratch-gui/src/lib/bw-basic/electron-cpc.js';
import {cpcLearners} from '../overlay/scratch-gui/src/lib/bw-basic/electron-cpc-work.js';
import {z80Book} from '../overlay/scratch-gui/src/lib/bw-basic/z80-work.js';
import {tapeProjects, tapeExport, tapeImport} from '../overlay/scratch-gui/src/lib/bw-basic/electron-tape.js';
import {exportPreview, importPreview} from '../overlay/scratch-gui/src/lib/bw-basic/electron-archive.js';

const [editions, com, runtime] = await Promise.all([
    starterEditions(), readFile(new URL('../overlay/scratch-gui/static/roms/bbcbasic.com', import.meta.url)), cpcRuntime()
]);
const source = (id, language) => cpcListing(editions.find(e => e.id === id && e.language === language));
const base = 'https://gallery.invalid/';
function fixture (id, slot) {
    const data = new Map();
    const open = () => ({getItem: k => data.get(k), setItem: (k, v) => data.set(k, v), removeItem: k => data.delete(k)});
    const book = z80Book(open, api.progressBook(open));
    return {id, slot, api, book, open, data};
}

async function play (options, language, keys, limit = 12000) {
    const {id, slot, book} = options;
    let changes = 0;
    const learner = {slot, book, current: () => true, changed: () => changes++, today: new Date(2026, 11, 10)};
    const disk = await cpcDisk({id, language}, source(id, language), com, {base, learner});
    const m = await cpcMachine(runtime, disk);
    try {
        m.run(190);
        assert.deepEqual(m.loads, ['BOOT', (language + id).toUpperCase()]);
        m.type(keys + (id === 'turtle' ? 'Q\r' : 'Q'));
        assert.ok(m.run(limit, text => text.endsWith('\r\n>')), m.text().slice(-160));
        assert.ok(changes, 'No checkpoint on ' + id);
        assert.equal(book.results(id, '1'), null);
        return id === 'keyboard' ? book.progress.read(id, slot) : book.read(id, slot);
    } finally {
        m.stop();
    }
}

const actions = {
    piano: ['A', 'S'],
    sketch: ['\r', 'D\r'],
    dodgems: ['J', 'T7'],
    keyboard: ['1xa', '1a'],
    patterns: ['12S', '34'],
    turtle: ['F 8\r', 'GRID\rF 3\r'],
    solver: ['2D ', 'WD ']
};

// Continue each actual CPC tape on both recipients, in either order. Every
// hop gets a fresh book and must reproduce its input before the next edit.
const nextEdits = {
    piano: ['S', 'D', v => v['pianoScore%'], [321, 323, 323, 325]],
    sketch: ['D\r', 'W\r', v => v['sketchCount%'], 7],
    dodgems: ['T7', 'T8', v => [v['otherBest%'], v['speed%']], [6, 8]],
    keyboard: ['1a\t', '1a\t', v => v.slice(1, 3), [4, 1]],
    patterns: ['34', '56', v => [v['livePair%'], v['liveBookmark%']], [57, 13]],
    turtle: ['F 2\r', 'F 3\r', v => [v.turtleY, v['otherLines%']], [9, 1]],
    solver: ['WD ', 'SD ', v => v['maze%'][2], 1025]
};
async function continueTape (id, tape, engines) {
    const [first, second, select, expected] = nextEdits[id];
    let bytes = tape.bytes;
    for (const [index, engine] of [...engines, 'read'].entries()) {
        const target = learnerFixture();
        const context = () => target.context('1', id);
        const plan = await tapeImport(context(), bytes);
        assert.equal(target.data.size, 0);
        plan.apply([id]);
        const save = () => tapeExport(exportPreview(context()), id).bytes;
        assert.deepEqual(save(), bytes);
        if (engine === 'read') {
            const value = id === 'keyboard' ? target.reload().progress.read(id, '1') : target.read(id);
            assert.deepEqual(select(value), expected);
            return;
        }
        const keys = index ? second : first;
        if (engine === 'z80') await target.z80(id, keys);
        else await target.play(id, keys + (id === 'turtle' ? 'Q\r' : 'Q'), {language: 'de'});
        const edited = save();
        assert.notDeepEqual(edited, bytes);
        bytes = edited;
    }
}

test('CPC only grants verified standalone activities access to the seven shared records', async () => {
    assert.deepEqual([...cpcLearners].sort(), [...tapeProjects].sort());
    const entry = {id: 'piano', language: 'en'};
    const text = source('piano', 'en').replace('P I A N O', 'M Y T U N');
    const learner = {...fixture('piano', '2'), current: () => true};
    await assert.rejects(cpcDisk(entry, text, com, {base, learner}), /verification/);
    assert.equal((await cpcDisk(entry, text, com, {base})).poll, undefined);
    assert.equal(learner.data.size, 0);
});

for (const [id, [start, edit]] of Object.entries(actions)) {
    test(id + ' · English CPC → UEF → German CPC → Z80 and compact Wasm in both orders', async () => {
        const src = fixture(id, '2'), dst = fixture(id, '3');
        const first = await play(src, 'en', start);
        const tape = tapeExport(exportPreview(src), id);
        const plan = await tapeImport(dst, tape.bytes, true);
        assert.equal(dst.data.size, 0);
        plan.apply([id]);
        const next = await play(dst, 'de', edit);
        const updated = tapeExport(exportPreview(dst), id);
        assert.notDeepEqual(updated.bytes, tape.bytes);
        assert.deepEqual(tapeExport(exportPreview(src), id).bytes, tape.bytes);
        // Verify that the change is cumulative, not just a new file.
        switch (id) {
        case 'piano':
            assert.deepEqual(next['pianoScore%'], [321, 323]);
            break;
        case 'sketch':
            assert.equal(next['sketchCount%'], 3);
            assert.deepEqual(next['sketchLines%'].slice(0, 4), [640, 480, 640, 480]);
            assert.deepEqual(next['sketchLines%'].slice(8, 12), [640, 480, 656, 480]);
            break;
        case 'dodgems':
            assert.deepEqual(next, {'rings%': -1, 'best%': 0, 'otherBest%': 6, 'speed%': 7});
            break;
        case 'keyboard':
            assert.equal(next.length, 582);
            assert.deepEqual(next.slice(1, 3), [2, 1]);
            assert.equal(next[435], Date.UTC(2026, 11, 10) / 86400000);
            break;
        case 'patterns':
            assert.equal(next['livePair%'], 35);
            assert.equal(next['liveBookmark%'], 13);
            assert.equal(next['savedTurn%'], first['patternTurn%']);
            break;
        case 'turtle':
            assert.equal(next['turtleGrid%'], -1);
            assert.deepEqual(next['otherFrom%'], first['turtleFrom%']);
            assert.deepEqual(next['otherTo%'], first['turtleTo%']);
            assert.equal(next['turtleY'], 4);
            break;
        case 'solver':
            assert.equal(first['maze%'][2], 1027);
            assert.equal(next['maze%'][2], 1031);
            break;
        }
        await continueTape(id, updated, ['z80', 'wasm']);
        await continueTape(id, updated, ['wasm', 'z80']);
        if (process.env.CPC_TAPE_DIR) {
            await mkdir(process.env.CPC_TAPE_DIR, {recursive: true});
            await writeFile(join(process.env.CPC_TAPE_DIR, updated.filename), updated.bytes);
        }
    });
}

test('losing the learner, Escape or returning to BASIC permanently closes a CPC session’s saves', async () => {
    for (const reason of ['different learner', 'Escape', 'quit']) {
        const slot = fixture('piano', '2');
        let active = true;
        const learner = {...slot, current: () => active};
        const disk = await cpcDisk({id: 'piano', language: 'en'}, source('piano', 'en'), com, {base, learner});
        const m = await cpcMachine(runtime, disk);
        try {
            assert.ok(m.run(1800, text => text.includes('P I A N O')));
            if (reason === 'quit') {
                m.type('Q');
                assert.ok(m.run(2400, text => text.endsWith('\r\n>')));
                m.type('RUN\r');
                assert.ok(m.run(1800, text => text.split('P I A N O').length === 3));
            } else if (reason === 'Escape') disk.closeWork();
            else active = false;
            m.type('A');
            assert.ok(m.run(1800, text => text.includes('Note C4')));
            active = true;
            m.type('SQ');
            assert.ok(m.run(3600, text => text.endsWith('\r\n>')));
            assert.ok(m.text().includes('Note D4'), reason);
            assert.equal(slot.book.read('piano', '2'), null, reason);
        } finally {
            m.stop();
        }
    }
});

for (const language of ['en', 'de']) {
    test(language + ' CPC SKETCH fills bank 4, refuses a 513th mark and retains the last brush', async () => {
        const id = 'sketch';
        const lesson = fixture(id, '2');
        // Start with a nearly full picture. A bold dot in the last position
        // should write a nonzero brush into the last word of the 16 KiB bank.
        const lines = Array.from({length: 511}, (_, i) => {
            const x = 80 + (i % 64) * 16;
            const y = 224 + Math.floor(i / 64) * 16;
            return [x, y, x + 8, y, 1 + (i % 3), 0, 0, 0];
        }).flat();
        lesson.book.write(id, '2', {
            'sketchCount%': 511, 'sketchStored%': 511, 'sketchCleared%': 0,
            'sketchX%': 640, 'sketchY%': 480, 'sketchPen%': -1, 'sketchColour%': 2,
            'sketchMirror%': 0, 'sketchBrush%': 2, 'sketchStep%': 16, 'sketchLines%': lines
        });
        const learner = {...lesson, current: () => true};
        const disk = await cpcDisk({id, language}, source(id, language), com, {base, learner});
        const m = await cpcMachine(runtime, disk);
        const wait = anchor => assert.ok(m.run(40000, text => text.includes(anchor)), m.text().slice(-160));
        try {
            wait('511/512');
            m.type('\r\r');
            wait(language === 'en' ? 'Picture full' : 'Bild voll');
            const record = lesson.book.read(id, '2');
            assert.equal(record['sketchCount%'], 512);
            assert.deepEqual(record['sketchLines%'], [...lines, 640, 480, 640, 480, 2, 0, 0, 2]);
            m.type('CQ');
            assert.ok(m.run(2000, text => text.endsWith('\r\n>')), m.text().slice(-160));
            assert.equal(lesson.book.read(id, '2')['sketchCleared%'], 512);
        } finally {
            m.stop();
        }
    });
}

for (const id of tapeProjects) {
    test(id + ' at capacity · English CPC → German CPC → compact Wasm → live Z80', async () => {
        let bytes = await capacityTape(id);
        for (const [language, slot] of [['en', '2'], ['de', '3']]) {
            const work = fixture(id, slot);
            (await tapeImport(work, bytes)).apply([id]);
            const {keys, verify} = capacityEdit(id, bytes);
            await play(work, language, keys, 90000);
            const tape = tapeExport(exportPreview(work), id);
            bytes = tape.bytes;
            verify(bytes);
            if (process.env.CPC_TAPE_DIR) {
                const dir = join(process.env.CPC_TAPE_DIR, 'capacity', language);
                await mkdir(dir, {recursive: true});
                await writeFile(join(dir, tape.filename), bytes);
            }
        }
        await editOnStage(id, bytes, ['wasm', 'z80']);
    });
}

test('German CPC rolls a full calendar forward, preserving 729 earlier days in JSON and 27 on UEF', async () => {
    const id = 'keyboard';
    const work = fixture(id, '2');
    const archive = await fullPracticeArchive();
    importPreview(work, archive).apply([id]);
    const before = work.book.progress.days('2');
    assert.equal(before.length, 730);
    await play(work, 'de', '1xa');
    const latest = work.book.progress.days('2');
    assert.deepEqual(latest[0].slice(0, 3), [before[0][0] + 1, 1, 1]);
    assert.deepEqual(latest.slice(1), before.slice(0, 729));

    const snapshot = exportPreview(work);
    const copy = fixture(id, '1');
    importPreview(copy, snapshot.encode([id])).apply([id]);
    assert.deepEqual(copy.book.progress.days('1'), latest);
    const tape = fixture(id, '3');
    (await tapeImport(tape, tapeExport(snapshot, id).bytes)).apply([id]);
    assert.deepEqual(tape.book.progress.days('3'), latest.slice(0, 28));
    assert.deepEqual(tape.book.progress.read(id, '3'), work.book.progress.read(id, '2'));
});
