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

test('authored Stage Pseudocode is reproducible and takes named media from the saved project', async () => {
    const {buildPseudocodeGameSource} = await import('../overlay/scratch-gui/src/lib/pseudocode-game-source.js');
    const liveProject = structuredClone(project);
    const stage = liveProject.targets[0];
    stage.blocks.other = {opcode: 'unsupported_example', topLevel: true};
    stage.costumes.push({name: 'Moon', md5ext: 'moon.svg', assetId: 'moon', dataFormat: 'svg'});
    stage.sounds.push({name: 'Chime', md5ext: 'chime.wav', assetId: 'chime', dataFormat: 'wav'});
    const live = {project: liveProject, files: {'moon.svg': Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="64" height="48"/>'),
        'chime.wav': Uint8Array.of(0, 130, 255)}};
    const code = [
        'BACKDROP "Moon"', 'BACKDROP Dawn #f9cc93', 'SOUND "Chime"', 'STAGE:', '  WHEN flag clicked:',
        '    say "Direct source"', '    switch backdrop to "Moon"', '    play sound "Chime"', ''
    ].join('\r\n');
    const authored = {code, revision: 12, runtime: null};
    const results = [];
    for (const target of ['web', 'pygame']) {
        const archive = await buildPseudocodeGameSource(code, live);
        assert.deepEqual(archive.project.targets[0].costumes.map(costume => costume.name), ['Moon', 'Dawn']);
        assert.deepEqual(archive.project.targets[0].sounds.map(sound => sound.name), ['Chime']);
        assert.deepEqual(archive.files['chime.wav'], live.files['chime.wav']);
        assert.deepEqual(archive.files['moon.svg'], live.files['moon.svg']);
        const lines = Object.entries(archive.project.targets[0].blocks)
            .map(([id, block]) => [block.opcode, archive.blockLines[id]]);
        assert.ok(lines.some(([opcode, line]) => opcode === 'looks_say' && line === 6));
        const game = await exportGame(archive, {target});
        assert.ok(game.ok, JSON.stringify(game.reasons));
        await recordStandaloneGameSource(archive, game.files, authored);
        assert.match(game.files[target === 'web' ? 'game.js' : 'game.py'], /Direct source/);
        const receipt = JSON.parse(game.files['export-report.json']).input;
        assert.equal(receipt.kind, 'pseudocode');
        assert.equal(receipt.authored.sha256, sha(code));
        assert.equal(receipt.authored.revision, authored.revision);
        assert.equal(new TextDecoder().decode(game.files[receipt.authored.path]), code);
        results.push(receipt);
    }
    assert.deepEqual(results[0], results[1]);
    assert.ok(liveProject.targets[0].blocks.other, 'The saved Blocks graph is never modified.');
    const explicit = await buildPseudocodeGameSource(
        code.replace('BACKDROP "Moon"', 'BACKDROP "Moon" #003399').replace('SOUND "Chime"', 'SOUND "Chime" 660'), live);
    assert.notEqual(explicit.project.targets[0].costumes[0].md5ext, 'moon.svg');
    assert.notEqual(explicit.project.targets[0].sounds[0].md5ext, 'chime.wav');
});

test('direct Pseudocode export refuses unreadable code, hardware source and missing live media', async () => {
    const {buildPseudocodeGameSource} = await import('../overlay/scratch-gui/src/lib/pseudocode-game-source.js');
    const live = {project: structuredClone(project), files: {}};
    await assert.rejects(() => buildPseudocodeGameSource('STAGE:\n  WHEN flag clicked:\n    unknown directive', live),
        error => error.lines?.[0]?.line === 3);
    await assert.rejects(() => buildPseudocodeGameSource('DEVICE MICROBIT\nWHEN flag clicked:\n  say "Hello"', live),
        /requires Scratch Stage/);
    live.project.targets[0].sounds.push({name: 'Chime', md5ext: 'chime.wav'});
    await assert.rejects(() => buildPseudocodeGameSource('STAGE:\n  WHEN flag clicked:\n    say "Hello"', live),
        /Stage · missing sound “Chime”/);
});

test('cold Pseudocode game export keeps named vector art in both packages', async () => {
    const {buildPseudocodeGameSource} = await import('../overlay/scratch-gui/src/lib/pseudocode-game-source.js');
    const code = [
        'STAGE:', '  BACKDROP intro art skyline-swoop/intro', '  WHEN flag clicked:', '    say "Ready"'
    ].join('\n');
    const archive = await buildPseudocodeGameSource(code, {project: structuredClone(project), files: {}});
    const backdrop = archive.project.targets[0].costumes.find(costume => costume.name === 'intro');
    assert.ok(backdrop);
    const art = archive.files[backdrop.md5ext];
    assert.match(new TextDecoder().decode(art), /SKYLINE SWOOP/);
    for (const target of ['web', 'pygame']) {
        const exported = await exportGame(archive, {target});
        assert.ok(exported.ok, JSON.stringify(exported.reasons));
        assert.ok(Object.values(exported.files).some(file => file instanceof Uint8Array &&
            Buffer.from(file).equals(Buffer.from(art))), `${target} did not retain the backdrop bytes`);
    }
});

test('direct Pseudocode export registers authored artwork and preserves its SVG bytes in both packages', async () => {
    // The caller imports no registering door and never calls registerVectorArt.
    // Reading the artwork data only supplies independent expected asset bytes.
    const {buildPseudocodeGameSource} = await import('../overlay/scratch-gui/src/lib/pseudocode-game-source.js');
    const {getVectorArt} = await import('../overlay/scratch-gui/src/lib/sb3-creator-vector-art.js');
    const code = [
        'STAGE:', '  BACKDROP intro art skyline-swoop/intro', '  WHEN flag clicked:', '    switch backdrop to intro',
        'SPRITE Bird:', '  SHAPE art skyline-swoop/bird', '  COSTUME charged art skyline-swoop/bird-charged',
        '  WHEN flag clicked:', '    switch costume to charged', '    show', ''
    ].join('\n');
    const archive = await buildPseudocodeGameSource(code, {project: structuredClone(project), files: {}});
    const stage = archive.project.targets.find(target => target.isStage);
    const bird = archive.project.targets.find(target => target.name === 'Bird');
    const expected = [
        [stage.costumes.find(costume => costume.name === 'intro'), 'skyline-swoop/intro'],
        [bird.costumes[0], 'skyline-swoop/bird'],
        [bird.costumes.find(costume => costume.name === 'charged'), 'skyline-swoop/bird-charged']
    ];
    const decode = bytes => new TextDecoder().decode(bytes);
    for (const [costume, name] of expected) {
        assert.ok(costume, `${name}: missing authored costume`);
        assert.equal(decode(archive.files[costume.md5ext]), getVectorArt(name), `${name}: changed source SVG`);
    }
    for (const target of ['web', 'pygame']) {
        const game = await exportGame(archive, {target});
        assert.ok(game.ok, JSON.stringify(game.reasons));
        for (const [costume, name] of expected) {
            assert.equal(decode(game.files[`assets/${costume.md5ext}`]), getVectorArt(name), `${target}: ${name}`);
        }
    }
});
