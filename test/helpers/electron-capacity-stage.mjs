// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {capacityTape} from './electron-capacity.mjs';
import {capacityEdit} from './electron-capacity-edits.mjs';
import {fixture} from './electron-learner.mjs';
import {exportPreview} from '../../overlay/scratch-gui/src/lib/bw-basic/electron-archive.js';
import {tapeExport, tapeImport} from '../../overlay/scratch-gui/src/lib/bw-basic/electron-tape.js';

async function receive (id, bytes) {
    const target = fixture();
    const context = () => target.context('1', id);
    const plan = await tapeImport(context(), bytes);
    assert.equal(target.data.size, 0);
    plan.apply([id]);
    const save = () => tapeExport(exportPreview(context()), id).bytes;
    assert.deepEqual(save(), bytes);
    return {...target, save};
}

// Each stop uses a new book and BASIC instance. Load the last tape in
// another fresh book to verify the final recipient can reopen the result.
export async function editOnStage (id, bytes, engines) {
    for (const engine of engines) {
        const target = await receive(id, bytes);
        const {keys, verify} = capacityEdit(id, bytes);
        if (engine === 'z80') await target.z80(id, keys);
        else if (engine === 'wasm') await target.play(id, keys + (id === 'turtle' ? 'Q\r' : 'Q'), {language: 'de'});
        else assert.fail('Unknown learner engine ' + engine);
        bytes = target.save();
        verify(bytes);
    }
    await receive(id, bytes);
    return bytes;
}

// Start with the same 28 days as the cassette and add the 702 older
// summaries that can travel only through the modern learner archive.
export async function fullPracticeArchive () {
    const id = 'keyboard';
    const source = await receive(id, await capacityTape(id));
    const archive = JSON.parse(exportPreview(source.context()).encode([id]));
    const {days} = archive.records[0].value;
    assert.equal(days.length, 28);
    for (let i = 28; i < 730; i++) days.push([days[0][0] - i, 1 + i % 20, i % 3, 20 + i, 0]);
    return JSON.stringify(archive);
}
