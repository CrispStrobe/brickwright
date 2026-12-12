// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {gzipSync, gunzipSync} from 'node:zlib';
import * as api from '../packages/crisp-basic/examples/electron-starter/web/learning.mjs';
import {runCompiledWasm} from '../packages/crisp-basic/src/compiled-wasm.mjs';
import {graphicsOperation, GRAPHICS_OPERATIONS as op} from '../packages/crisp-basic/src/graphics-protocol.mjs';
import {z80Book} from '../overlay/scratch-gui/src/lib/bw-basic/z80-work.js';
import {makeWasmRecords} from '../overlay/scratch-gui/src/lib/bw-basic/electron-wasm-records.js';
import {archiveLimit, exportPreview} from '../overlay/scratch-gui/src/lib/bw-basic/electron-archive.js';
import {tapeExport, tapeImport, tapeProjects} from '../overlay/scratch-gui/src/lib/bw-basic/electron-tape.js';
import {basicTape, dataTape, readDataTape} from '../overlay/scratch-gui/src/lib/bw-basic/uef.js';
import {projectEdition, projectIds} from '../scripts/lib/electron-basic-ii-projects.mjs';
import {ports} from '../scripts/probe-electron-basic-ii.mjs';
import {fileKeys, projectRun} from '../scripts/probe-electron-projects.mjs';

const elk = process.env.ELKJS;
function fixture (id = 'intro', slot = '1') {
    const data = new Map();
    const open = () => ({getItem: k => data.get(k), setItem: (k, v) => data.set(k, v), removeItem: k => data.delete(k)});
    const book = z80Book(open, api.progressBook(open));
    return {book, open, data, api, id, slot};
}

async function play ({book, slot}, id, keys, language = 'en') {
    const url = new URL('../overlay/scratch-gui/static/electron-wasm/' + id + '-' + language + '.wasm.bin', import.meta.url);
    const {workspace, commit} = makeWasmRecords({id, book, slot, today: new Date(2026, 11, 10)});
    let index = 0;
    const result = await runCompiledWasm(gunzipSync(await readFile(url)), {workspace, onGraphics (operation) {
        if (operation === op.INKEY || operation === op.GET) {
            assert.ok(index < keys.length, 'Extra key in ' + id);
            return [keys.charCodeAt(index++)];
        }
        return Array(graphicsOperation(operation).resultsCount).fill(0);
    }});
    assert.equal(result.exitCode, 0, Buffer.from(result.stderr).toString());
    assert.equal(index, keys.length);
    commit(result.workspace);
}

const samples = {
    piano: 'ASD GFDSA+Q', sketch: 'V2RRR++BKKKK\r3EJJMMUQ', solver: '9D Q',
    patterns: '00S12  Q', turtle: 'F 0.75\rF 24\rGRID\rPAINT X; F 3\rINK 3; R 90; F 5\rQ\r',
    keyboard: '1xa\t9Q', dodgems: 'JTN9Q'
};
const save = (options, id) => tapeExport(exportPreview(options), id);

test('UEF writer retains the pre-migration CLI bytes and all project tapes have a mapping', () => {
    const data = Uint8Array.from({length: 3079}, (_, i) => i);
    const tape = dataTape('picture', data);
    assert.equal(createHash('sha256').update(tape).digest('hex'),
        'fe8da06c448c9d3078d239a19b14bc005748b1f8d456e0e517bea18c3b7b405c');
    assert.deepEqual(readDataTape(tape), {name: 'PICTURE', data});
    assert.deepEqual([...tapeProjects].sort(), [...projectIds].sort());
    assert.throws(() => save(fixture(), 'visitors'));
});

for (const [id, keys] of Object.entries(samples)) {
    test(id + ' shared learner → UEF → German learner in a different browser', async () => {
        const original = fixture();
        await play(original, id, keys);
        const {bytes, filename, notice} = save(original, id);
        assert.ok(notice);
        const {name} = readDataTape(bytes);
        assert.equal(name.toLowerCase() + '.uef', filename);
        const other = fixture(id, '3');
        const plan = await tapeImport(other, gzipSync(bytes), true);
        assert.notEqual(plan.notice, notice);
        assert.deepEqual(plan.rows.map(r => r.name), [id]);
        assert.equal(other.data.size, 0);
        plan.apply([id]);
        assert.equal(other.book.results(id, '1'), null);
        assert.deepEqual(save(other, id).bytes, bytes);
        await play(other, id, id === 'turtle' ? 'Q\r' : 'Q', 'de');
        assert.ok(other.book.results(id, '3'));
    });

    test(id + ' shared learner → German BASIC II ROM → separate learner', {skip: !elk}, async () => {
        const original = fixture();
        await play(original, id, keys);
        const {bytes} = save(original, id);
        const {name, data} = readDataTape(bytes);
        const program = projectEdition((await ports(id)).find(e => e.language === 'de'));
        assert.equal(name, program.dataName);
        const command = fileKeys(id, true);
        const {bytes: recorded} = await projectRun(elk, program, command, Buffer.from(data));
        assert.deepEqual(recorded, Buffer.from(data));
        const other = fixture();
        const plan = await tapeImport(other, dataTape(name.toLowerCase(), recorded));
        plan.apply([id]);
        assert.deepEqual(save(other, id).bytes, bytes);
    });
}

test('Edit a composition on the Electron and continue the returned score in the learner book', {skip: !elk}, async () => {
    const src = fixture();
    await play(src, 'piano', samples.piano);
    const {data} = readDataTape(save(src, 'piano').bytes);
    const piano = projectEdition((await ports('piano')).find(e => e.language === 'en'));
    const {bytes} = await projectRun(elk, piano, '!L 4A+!S Q', Buffer.from(data));
    const dst = fixture('piano', '2');
    (await tapeImport(dst, dataTape('score', bytes))).apply(['piano']);
    await play(dst, 'piano', 'SQ', 'de');
    const score = dst.book.read('piano', '2');
    assert.equal(score['pianoTempo%'], 170);
    assert.deepEqual(score['pianoScore%'].slice(-2), [577, 323]);
    assert.equal(score['pianoTotal%'], 11);
});

test('The last wide key at octave seven stores the high C sharp, and invalid pitches are rejected', async () => {
    const src = fixture();
    await play(src, 'piano', '\t]]]:Q');
    const saved = src.book.read('piano', '1');
    assert.deepEqual(saved['pianoScore%'], [386]);
    const dst = fixture();
    (await tapeImport(dst, save(src, 'piano').bytes.buffer)).apply(['piano']);
    assert.deepEqual(dst.book.read('piano', '1'), saved);
    saved['pianoScore%'][0]++;
    assert.throws(() => src.book.write('piano', '1', saved));
});

function replacePayload (tape, edit) {
    const {name, data: raw} = readDataTape(tape);
    const data = Buffer.from(raw);
    edit(data);
    const crc = data.subarray(0, -2).reduce((n, b) => (33 * n + b) & 65535, 0);
    data.set([crc & 255, crc >>> 8], data.length - 2);
    return dataTape(name.toLowerCase(), data);
}

test('Refuse invalid tapes before any learner write, including CRC, size, type and payload failures', async () => {
    const source = fixture();
    await play(source, 'piano', samples.piano);
    const {bytes} = save(source, 'piano');
    const {data} = readDataTape(bytes);
    const corrupt = offset => {
        const copy = bytes.slice();
        copy[offset] ^= 1;
        return copy;
    };
    const target = fixture();
    await play(target, 'sketch', samples.sketch);
    const before = new Map(target.data);
    const checksum = data.slice();
    checksum[checksum.length - 1] ^= 1;
    for (const invalid of [
        bytes.slice(0, 14), bytes.slice(0, -1), corrupt(0), corrupt(14), corrupt(43),
        corrupt(bytes.length - 11), corrupt(bytes.length - 9),
        basicTape('score', Uint8Array.of(13, 255)), dataTape('maze', data), dataTape('score', checksum),
        replacePayload(bytes, b => b[0]++), replacePayload(bytes, b => b[1]++),
        replacePayload(bytes, b => b[2]--), replacePayload(bytes, b => { b[6] = 2; }),
        replacePayload(bytes, b => { b[4] = 39; }), replacePayload(bytes, b => { b[7] = 255; }),
        Uint8Array.of(...bytes, ...bytes.subarray(12)), gzipSync(bytes).subarray(0, -4),
        gzipSync(new Uint8Array(archiveLimit + 1)), new Uint8Array(archiveLimit + 1)
    ]) {
        await assert.rejects(tapeImport(target, invalid));
        assert.deepEqual(target.data, before);
    }
});

test('Import respects scope, replacement confirmation and edits made in another tab after preview', async () => {
    const source = fixture();
    await play(source, 'piano', samples.piano);
    const {bytes} = save(source, 'piano');
    const target = fixture('sketch');
    const outside = await tapeImport(target, bytes);
    assert.deepEqual(outside.rows, []);
    assert.throws(() => outside.apply(['piano']));
    const options = {...target, id: 'intro'};
    await play(options, 'piano', 'ASQ');
    const plan = await tapeImport(options, bytes);
    assert.ok(plan.rows[0].replaces);
    assert.throws(() => plan.apply(['piano']), /Confirm/);
    assert.throws(() => plan.apply(['visitors'], true));
    await play(options, 'piano', 'AQ');
    assert.throws(() => plan.apply(['piano'], true), /changed/);
    assert.equal(target.book.results('piano', '1').count, 3);
    (await tapeImport(options, bytes)).apply(['piano'], true);
    assert.equal(target.book.results('piano', '1').count, 9);
});

test('Both maze sizes preserve the edited cells and endpoints, without stale robot history', async () => {
    for (const [keys, height] of [['2DW \rPAINT X;R 90;F 2\rRULE RFLB\rQ\r', 9], ['9D Q', 20]]) {
        const src = fixture();
        await play(src, 'solver', keys);
        const {bytes} = save(src, 'solver');
        const dst = fixture();
        const {data} = readDataTape(bytes);
        assert.equal(data[4], height);
        assert.equal(data.length, 12 + height * 32);
        (await tapeImport(dst, bytes)).apply(['solver']);
        const result = dst.book.read('solver', '1');
        const original = src.book.read('solver', '1');
        assert.deepEqual(result['maze%'], original['maze%']);
        assert.equal(result['walkReady%'], 0);
        assert.equal(result['robotRule$'], 'BEST');
        assert.equal(result['walkHistory%'].length, 0);
        for (const edit of [
            b => { b[5] = 0; }, b => { b[9] = 1; }, b => { b[10] = 0; },
            b => { b[10 + (b[5] + b[6] * 256) - 32] = 128; }
        ]) await assert.rejects(tapeImport(dst, replacePayload(bytes, edit)));
    }
});

test('Sketch keeps committed marks, quantizes coordinates and maps a fitting palette exactly', async () => {
    const src = fixture();
    await play(src, 'sketch', 'DUQ');
    const record = src.book.read('sketch', '1');
    const marks = [640, 480, 644, 484, 6, 1, 3, 1, 648, 484, 656, 512, 3, 3, 2, 0];
    record['sketchLines%'] = Array.from({length: 256}, () => marks).flat();
    record['sketchCount%'] = record['sketchStored%'] = 512;
    src.book.write('sketch', '1', record);
    const tape = save(src, 'sketch');
    assert.deepEqual([...readDataTape(tape.bytes).data.slice(4, 11)], [1, 80, 120, 81, 121, 5, 7]);
    const dst = fixture();
    (await tapeImport(dst, tape.bytes)).apply(['sketch']);
    const result = dst.book.read('sketch', '1');
    assert.equal(result['sketchStored%'], 512);
    marks[2] = 648;
    assert.deepEqual(result['sketchLines%'], Array.from({length: 256}, () => marks).flat());
    await assert.rejects(tapeImport(dst, replacePayload(tape.bytes, b => { b[4] = 4; })));
    await assert.rejects(tapeImport(dst, replacePayload(tape.bytes, b => { b[14] = b[12]; })));
    await assert.rejects(tapeImport(dst, replacePayload(tape.bytes, b => { b[9] = 28; })));
    // After undo only the visible marks travel.
    record['sketchCount%'] = 1;
    src.book.write('sketch', '1', record);
    assert.equal(readDataTape(save(src, 'sketch').bytes).data.length, 13);
});

test('Turtle refuses invalid stamp strides and exercises the shared stroke ceiling without clipping', async () => {
    const src = fixture();
    await play(src, 'turtle', samples.turtle);
    const record = src.book.read('turtle', '1');
    for (const key of ['From%', 'To%']) {
        const a = record['turtle' + key];
        record['turtle' + key] = Array.from({length: 255}, () => a).flat();
    }
    record['turtleLines%'] = 510;
    src.book.write('turtle', '1', record);
    const {bytes} = save(src, 'turtle');
    const dst = fixture();
    (await tapeImport(dst, bytes)).apply(['turtle']);
    assert.equal(dst.book.results('turtle', '1').count, 512);
    // Grid stroke starts (1,1) and ends (1,4). Changing x by 1 would
    // turn this into an invalid 1 × 3 stamped line.
    await assert.rejects(tapeImport(dst, replacePayload(bytes, b => { b[40 + 8 + 2] += 2; })));
    for (const key of ['From%', 'To%']) record['turtle' + key].push(record['turtle' + key][0]);
    record['turtleLines%']++;
    src.book.write('turtle', '1', record);
    assert.throws(() => save(src, 'turtle'));
    assert.equal(src.book.results('turtle', '1').count, 513);
});

test('Keyboard keeps scores and daily summaries, excludes older calendar rows and resets only the tape clock', async () => {
    const src = fixture();
    await play(src, 'keyboard', samples.keyboard);
    const scores = src.book.progress.read('keyboard', '1');
    const older = [scores[435] - 40, 4, 1, 99, 3];
    src.data.set('crisp-starter-v1-1-keyboard-days', JSON.stringify([older]));
    assert.equal(src.book.progress.days('1').length, 2);
    const {bytes} = save(src, 'keyboard');
    const tape = replacePayload(bytes, b => b.writeUInt32LE(scores[435] + 1, 4));
    const dst = fixture();
    const plan = await tapeImport(dst, tape);
    assert.match(plan.notice, /clock/);
    plan.apply(['keyboard']);
    assert.deepEqual(dst.book.progress.read('keyboard', '1'), scores);
    assert.equal(dst.book.progress.days('1').length, 1);
    assert.deepEqual(save(dst, 'keyboard').bytes, bytes);
    await assert.rejects(tapeImport(dst, replacePayload(bytes, b => b.writeUInt32LE(0, 4))));
});

test('Pattern and personal best files reject bad recipes, invalid counters and out-of-range flags', async () => {
    for (const [id, edits] of [
        ['patterns', [b => { b[4] = 0; }, b => { b[21] = 2; }, b => b.writeUInt32LE(628318532, 13)]],
        ['dodgems', [b => { b[4] = 2; }, b => { b[5] = 10; }, b => b.writeUInt32LE(100000000, 10)]]
    ]) {
        const src = fixture();
        await play(src, id, samples[id]);
        const {bytes} = save(src, id);
        const target = fixture();
        for (const edit of edits) await assert.rejects(tapeImport(target, replacePayload(bytes, edit)));
        assert.equal(target.data.size, 0);
    }
});

test('Edit a second wall in German BASIC II and reopen the maze in English Wasm', {skip: !elk}, async () => {
    const source = fixture();
    await play(source, 'solver', '2D Q');
    const original = source.book.read('solver', '1')['maze%'];
    assert.equal(original[2] & 2, 2);
    const {data} = readDataTape(save(source, 'solver').bytes);
    const solver = projectEdition((await ports('solver')).find(e => e.language === 'de'));
    const {bytes} = await projectRun(elk, solver, '!L W !S Q', Buffer.from(data));
    const target = fixture();
    (await tapeImport(target, dataTape('maze', bytes))).apply(['solver']);
    await play(target, 'solver', 'NQ');
    original[1] |= 4;
    assert.deepEqual(target.book.read('solver', '1')['maze%'], original);
});
