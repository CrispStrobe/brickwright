// SPDX-License-Identifier: BSD-3-Clause
// Synthetic classroom work at the shared cassette limits. Vary the data
// across blocks so stale prefixes, reversed pages and lost tails are visible.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {capacityEdit} from './electron-capacity-edits.mjs';
import {fixture} from './electron-learner.mjs';
import {exportPreview} from '../../overlay/scratch-gui/src/lib/bw-basic/electron-archive.js';
import {tapeExport, tapeImport} from '../../overlay/scratch-gui/src/lib/bw-basic/electron-tape.js';
import {readDataTape} from '../../overlay/scratch-gui/src/lib/bw-basic/uef.js';

const sizes = {piano: 201, sketch: 3079, solver: 652, patterns: 32, turtle: 2090, keyboard: 2338, dodgems: 16};
const series = (length, value) => Array.from({length}, (_, i) => value(i));

function practice () {
    const day = Date.UTC(2026, 11, 9) / 86400000;
    return [480, 21840, 960, 834000, 98, 210, 0, 0,
        ...series(80, i => [100 + i, 2 + i % 12, 1000 + i, i % 13]).flat(),
        ...series(80, i => (day + i - 20) * 10 + 1 + i % 6),
        ...series(9, i => [1000 + i, 10 + i, 42000 + i]).flat(),
        ...series(28, i => [day - i, 140 + i, 2 + i, 11000 + i, 3 + i % 5]).flat(),
        1, 3, 7, 14, 30, 60, 20];
}

async function record (src, id) {
    switch (id) {
    case 'piano': {
        const notes = series(96, i => [1, 2, 4][i % 3] * 256 + (3 + i % 5) * 16 + (i % 14));
        notes[95] = 4 * 256 + 8 * 16 + 2;
        return {'pianoTempo%': 230, 'pianoOctave%': 7, 'pianoWide%': -1, 'pianoLength%': 1,
            'pianoTotal%': 96, 'pianoScore%': notes};
    }
    case 'sketch': {
        const lines = series(512, i => {
            const x = 96 + i % 32 * 32;
            const y = 200 + Math.floor(i / 32) * 32;
            return [x, y, x + 16, y + 16, [1, 2, 7][i % 3], i % 3, i % 4, i === 511 ? 2 : 0];
        }).flat();
        return {'sketchCount%': 512, 'sketchStored%': 512, 'sketchCleared%': 0,
            'sketchX%': 1104, 'sketchY%': 696, 'sketchPen%': -1, 'sketchColour%': 1,
            'sketchMirror%': 0, 'sketchBrush%': 0, 'sketchStep%': 16, 'sketchLines%': lines};
    }
    case 'solver': {
        await src.play(id, '9Q');
        const maze = src.read(id);
        // Keep the large Tunnels board, remove one wall to mark it as edited.
        maze['maze%'][2] ^= 2;
        return maze;
    }
    case 'patterns':
        await src.play(id, '99S98Q');
        return src.read(id);
    case 'turtle': {
        await src.play(id, 'F 8\rGRID\rPAINT X; F 2\rQ\r');
        const pages = src.read(id);
        for (const stem of ['turtle', 'other']) {
            const grid = stem === 'turtle';
            pages[stem + 'Lines%'] = 256;
            const point = i => grid ? 1 + i % 29 + 2048 * (1 + Math.floor(i / 29)) :
                32 + 8 * (i % 128) + 2048 * (224 + 4 * Math.floor(i / 128));
            pages[stem + 'From%'] = series(256, i => point(i) + ((1 + i % 3) << 21));
            pages[stem + 'To%'] = series(256, i => point(i) + (grid ? 1 + ((65 + i % 26) << 21) : 8));
        }
        return pages;
    }
    case 'dodgems':
        return {'rings%': -1, 'speed%': 9, 'best%': 99999999, 'otherBest%': 98765432};
    default: throw Error('No capacity fixture for ' + id);
    }
}

export async function capacityTape (id) {
    const src = fixture();
    const context = src.context('1', id);
    if (id === 'keyboard') context.book.progress.write(id, '1', practice());
    else context.book.write(id, '1', await record(src, id));
    const {bytes} = tapeExport(exportPreview(context), id);
    assert.equal(readDataTape(bytes).data.length, sizes[id]);
    const copy = fixture().context('3', id);
    (await tapeImport(copy, bytes)).apply([id]);
    assert.deepEqual(tapeExport(exportPreview(copy), id).bytes, bytes);
    return bytes;
}

// Replay the files emitted by the two CPCs when supplied. Independent CI
// jobs can reproduce the identical post-edit bytes without booting a CPC.
export async function cpcCapacityTape (id) {
    let bytes = await capacityTape(id);
    for (const language of ['en', 'de']) {
        const {expected, verify} = capacityEdit(id, bytes);
        if (process.env.CPC_CAPACITY_DIR) {
            const file = readDataTape(expected).name.toLowerCase() + '.uef';
            bytes = new Uint8Array(await readFile(join(process.env.CPC_CAPACITY_DIR, language, file)));
            verify(bytes);
        } else bytes = expected;
    }
    return bytes;
}
