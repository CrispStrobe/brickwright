// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {capacityTape, cpcCapacityTape} from './helpers/electron-capacity.mjs';
import {invalidTail} from './helpers/electron-capacity-edits.mjs';
import {fixture} from './helpers/electron-learner.mjs';
import {editOnStage, fullPracticeArchive} from './helpers/electron-capacity-stage.mjs';
import {exportPreview, importPreview} from '../overlay/scratch-gui/src/lib/bw-basic/electron-archive.js';
import {tapeExport, tapeImport, tapeProjects} from '../overlay/scratch-gui/src/lib/bw-basic/electron-tape.js';
import {dataTape, readDataTape} from '../overlay/scratch-gui/src/lib/bw-basic/uef.js';
import {ports} from '../scripts/probe-electron-basic-ii.mjs';
import {projectEdition} from '../scripts/lib/electron-basic-ii-projects.mjs';
import {fileKeys, projectRun} from '../scripts/probe-electron-projects.mjs';

const elk = process.env.ELKJS;

for (const id of tapeProjects) {
    test(id + ' at capacity · live Z80 → German compact Wasm → fresh learner', async () => {
        await editOnStage(id, await capacityTape(id), ['z80', 'wasm']);
    });

    test(id + ' at capacity · English and German BASIC II ROM resave the entire file', {skip: !elk}, async () => {
        const bytes = await cpcCapacityTape(id);
        const {name, data} = readDataTape(bytes);
        const editions = await ports(id);
        let recorded = Buffer.from(data);
        for (const language of ['en', 'de']) {
            const program = projectEdition(editions.find(e => e.language === language));
            assert.equal(program.dataName, name);
            const result = await projectRun(elk, program, fileKeys(id, true), recorded);
            recorded = result.bytes;
            assert.deepEqual(dataTape(name.toLowerCase(), recorded), bytes);
        }
    });
}

test('The BASIC II ROM rejects a nonterminating full-capacity SKETCH within its finite allowance',
    {skip: !elk}, async () => {
        const {data} = readDataTape(await cpcCapacityTape('sketch'));
        assert.equal(data.length, 3079);
        const edition = {id: 'sketch', language: 'en', name: 'Nonterminating SKETCH control',
            dataName: 'SKETCH', lines: ['10 GOTO 10']};
        await assert.rejects(projectRun(elk, edition, '', data), /^Error: No prompt after RUN /);
    });

test('KEYBOARD rolls 730 days forward once, resumes on the same day and transfers the latest 28 on tape', async () => {
    const id = 'keyboard';
    let archive = await fullPracticeArchive();
    const {days, scores} = JSON.parse(archive).records[0].value;
    for (const hits of [1, 2]) {
        const target = fixture();
        const context = () => target.context('1', id);
        importPreview(context(), archive).apply([id]);
        assert.equal(exportPreview(context()).encode([id]), archive);
        if (hits === 1) await target.z80(id, '1xa\t');
        else await target.play(id, '1a\tQ', {language: 'de'});

        const progress = target.reload().progress;
        const updated = progress.days('1');
        assert.deepEqual(updated[0].slice(0, 3), [days[0][0] + 1, hits, 1]);
        assert.deepEqual(updated.slice(1), days.slice(0, 729));
        assert.deepEqual(progress.read(id, '1').slice(1, 3), [scores[1] + hits, scores[2] + 1]);

        const tape = tapeExport(exportPreview(context()), id);
        const recipient = fixture();
        (await tapeImport(recipient.context('3', id), tape.bytes)).apply([id]);
        assert.deepEqual(recipient.reload().progress.days('3'), updated.slice(0, 28));
        assert.deepEqual(recipient.reload().progress.read(id, '3'), progress.read(id, '1'));
        archive = exportPreview(context()).encode([id]);
    }
});

test('A bad last field on a full tape fails before replacing any learner work', async () => {
    const target = fixture();
    for (const id of tapeProjects) {
        const context = target.context('1', id);
        const bytes = await capacityTape(id);
        (await tapeImport(context, bytes)).apply([id]);
        const before = new Map(target.data);
        await assert.rejects(tapeImport(context, invalidTail(bytes)), /Invalid|Unsupported/, id);
        assert.deepEqual(target.data, before);
    }
});
