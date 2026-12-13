// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {test} from 'node:test';
import {exportGame, loadSb3, zipExport} from '../overlay/scratch-gui/src/lib/sb3-creator-game-export.js';
import {recordStandaloneGameSource, standaloneGameIssues} from '../overlay/scratch-gui/src/lib/standalone-game-source.js';

const project = {
    targets: [{
        name: 'Stage', isStage: true, variables: {}, lists: {}, broadcasts: {}, blocks: {},
        costumes: [], sounds: [], currentCostume: 0
    }],
    monitors: [], extensions: [], meta: {}
};
const snapshot = async (target, members) => {
    const archive = await loadSb3(await zipExport(members));
    const result = await exportGame(archive, {target});
    assert.ok(result.ok);
    await recordStandaloneGameSource(archive, result.files);
    return JSON.parse(result.files['export-report.json']);
};
const sha = value => createHash('sha256').update(value).digest('hex');

test('web and Python bind the same Blocks graph and byte-exact archive entries after saving and reopening', async () => {
    const members = {'project.json': JSON.stringify(project), 'library.svg': Buffer.from('<svg/>'),
        'binary.wav': Uint8Array.of(0, 130, 255)};
    const web = await snapshot('web', members);
    const py = await snapshot('pygame', Object.fromEntries(Object.entries(members).reverse()));
    assert.deepEqual(web.input, py.input);
    assert.deepEqual(web.input, {
        schema: 'brickwright-game-source-v1', kind: 'blocks', projectSha256: sha(members['project.json']),
        entries: [
            {path: 'binary.wav', bytes: 3, sha256: sha(members['binary.wav'])},
            {path: 'library.svg', bytes: 6, sha256: sha(members['library.svg'])}
        ]
    });
    const assetEdit = await snapshot('web', {...members, 'binary.wav': Uint8Array.of(0, 130, 254)});
    assert.equal(assetEdit.input.projectSha256, web.input.projectSha256);
    assert.notEqual(assetEdit.input.entries[0].sha256, web.input.entries[0].sha256);
    const blockEdit = structuredClone(project);
    blockEdit.targets[0].blocks.flag = {opcode: 'event_whenflagclicked', topLevel: true, parent: null, next: null};
    const edited = await snapshot('web', {...members, 'project.json': JSON.stringify(blockEdit)});
    assert.notEqual(edited.input.projectSha256, web.input.projectSha256);
    assert.deepEqual(edited.input.entries, web.input.entries);
});

test('export refusals name the missing sound and the authored unsupported block', async () => {
    const input = structuredClone(project);
    const stage = input.targets[0];
    stage.sounds.push({name: 'Click', md5ext: 'click.wav', assetId: 'click', dataFormat: 'wav'});
    stage.blocks.flag = {opcode: 'event_whenflagclicked', topLevel: true, parent: null, next: 'custom'};
    stage.blocks.custom = {opcode: 'unsupported_example', topLevel: false, parent: 'flag', next: null};
    const result = await exportGame({project: input, files: {}});
    assert.equal(result.ok, false);
    assert.deepEqual(result.files, {});
    assert.deepEqual(standaloneGameIssues(result), [
        'Stage · asset · missing sound asset click.wav',
        'Stage · unsupported_example · custom'
    ]);
});
