import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {academyAttribution, academyDisplaySource, exportAcademySource} from '../overlay/scratch-gui/src/lib/academy-export.mjs';

const originalPack = JSON.parse(await readFile(new URL('../overlay/scratch-gui/src/lib/academy/pack.json', import.meta.url), 'utf8'));
const fresh = () => structuredClone(originalPack);
const activityFor = pack => pack.lessons[0].activities.find(activity => activity.kind === 'code');
const uncomment = text => text.split('\n').filter(line => line.startsWith('#')).map(line => line.replace(/^# ?/, '')).join('\n');

test('export restores the complete original-code notice after learner deletion of all comments', () => {
    const pack = fresh();
    const activity = activityFor(pack);
    const asset = pack.codeAssets.find(item => item.id === activity.starterRef);
    const source = asset.source.split('\n').filter(line => !line.startsWith('#')).join('\n');
    assert.ok(!source.includes('BSD 3-Clause License'));
    const exported = exportAcademySource(pack, activity, source);
    assert.equal(exported.filename, `${activity.id}.py`);
    assert.ok(exported.text.startsWith(source));
    assert.ok(uncomment(exported.text).includes(pack.licenseTexts['brickwright-bsd-3-clause'].trimEnd()));
    assert.ok(exported.text.includes(`sha256: ${asset.sha256}`));
    assert.ok(exported.text.includes(pack.packDigest));
    assert.ok(exported.text.includes('learner contributions retain their own authorship'));
    assert.ok(!exported.text.includes('Creative Commons Attribution 4.0'), 'prose license is not imposed on code export');
});

test('source bytes remain the prefix, including shebang, encoding line and future import positions', () => {
    const pack = fresh();
    const source = '#!/usr/bin/env python3\n# -*- coding: utf-8 -*-\nfrom __future__ import annotations\nprint("Grüße")';
    const exported = exportAcademySource(pack, activityFor(pack), source);
    assert.equal(exported.text.slice(0, source.length), source);
    assert.equal(exported.text.split('\n')[0], '#!/usr/bin/env python3');
    assert.equal(exported.text.split('\n')[1], '# -*- coding: utf-8 -*-');
    assert.equal(exported.text.split('\n')[2], 'from __future__ import annotations');
    assert.ok(exported.text.slice(source.length).split('\n').every(line => line === '' || line.startsWith('#')),
        'export adds only newline separators and Python comments');
    const withCRLF = 'print("one")\r\nprint("two")\r\n';
    assert.ok(exportAcademySource(pack, activityFor(pack), withCRLF).text.startsWith(withCRLF));
});

test('the optional reference keeps its exact 0BSD origin, scope and adaptations without importing prose terms', () => {
    const pack = fresh();
    const reference = pack.references[0];
    const asset = pack.codeAssets.find(item => item.id === reference.codeAssetId);
    const stripped = asset.source.split('\n').filter(line => !line.startsWith('#')).join('\n');
    const exported = exportAcademySource(pack, reference, stripped);
    assert.ok(exported.text.startsWith(stripped));
    assert.ok(uncomment(exported.text).includes(pack.licenseTexts['python-docs-0bsd'].trimEnd()));
    assert.match(exported.text, /Selected license: 0BSD/);
    assert.match(exported.text, /60403a5409ff2c3f3b07dd2ca91a7a3e096839c7/);
    assert.ok(exported.text.includes(asset.modifications));
    assert.match(exported.text, /excludes surrounding prose/);
    assert.ok(!exported.text.includes('BSD-3-Clause'));
    assert.ok(!exported.text.includes('Creative Commons Attribution 4.0'));
    assert.ok(!exported.text.includes('PSF LICENSE AGREEMENT'), 'only the selected 0BSD notice is included');
    const edited = 'print("my experiment")\n';
    assert.ok(exportAcademySource(pack, reference, edited).text.startsWith(edited), 'learner edits retain source ancestry');
});

test('code exports refuse missing pack identity, source scope and notice references', async t => {
    const mutations = {
        'missing pack digest': pack => { delete pack.packDigest; },
        'invalid pack digest': pack => { pack.packDigest = 'not-a-digest'; },
        'missing code asset': pack => { pack.codeAssets = []; },
        'missing asset provenance': pack => { pack.codeAssets.find(asset => asset.id === activityFor(pack).starterRef).sourceIds = []; },
        'unknown asset source': pack => { pack.codeAssets.find(asset => asset.id === activityFor(pack).starterRef).sourceIds = ['missing']; },
        'candidate source': pack => { pack.sources.find(source => source.id === 'brickwright.trial.code.v1').status = 'candidate'; },
        'wrong source kind': pack => { pack.sources.find(source => source.id === 'brickwright.trial.code.v1').allowedKinds = ['prose']; },
        'missing source notices': pack => { pack.sources.find(source => source.id === 'brickwright.trial.code.v1').noticeIds = []; },
        'missing notice text': pack => { delete pack.licenseTexts['brickwright-bsd-3-clause']; },
        'empty notice text': pack => { pack.licenseTexts['brickwright-bsd-3-clause'] = '   '; }
    };
    for (const [name, mutate] of Object.entries(mutations)) await t.test(name, () => {
        const pack = fresh();
        const activity = activityFor(pack);
        mutate(pack);
        assert.throws(() => exportAcademySource(pack, activity, 'print("draft")\n'), /missing-export-provenance/);
    });
});

test('attribution exports carry all full local notices and return an independent snapshot', () => {
    const pack = fresh();
    const attribution = academyAttribution(pack);
    assert.equal(attribution.packId, pack.id);
    assert.equal(attribution.packDigest, pack.packDigest);
    assert.equal(attribution.contentVersion, pack.contentVersion);
    assert.deepEqual(attribution.sources, pack.sources);
    assert.deepEqual(attribution.notices, pack.notices);
    assert.deepEqual(attribution.licenseTexts, pack.licenseTexts);
    attribution.sources[0].title = 'modified export';
    attribution.licenseTexts['cc-by-4.0'] = 'modified export';
    assert.notEqual(pack.sources[0].title, 'modified export');
    assert.notEqual(pack.licenseTexts['cc-by-4.0'], 'modified export');
});

test('attribution exports fail closed when a declared notice is absent or disagrees with its source', () => {
    for (const mutate of [
        pack => { pack.licenseTexts = {}; },
        pack => { pack.notices = []; },
        pack => { pack.sources = []; },
        pack => { pack.notices[0].noticeIds = ['missing']; },
        pack => { pack.notices[0].sourceId = 'missing.source'; }
    ]) {
        const pack = fresh();
        mutate(pack);
        assert.throws(() => academyAttribution(pack), /missing-export-provenance/);
    }
});

test('invalid source, filenames or activities without code provenance cannot be exported', () => {
    const pack = fresh();
    const activity = activityFor(pack);
    assert.throws(() => exportAcademySource(pack, activity, null), /invalid-export-source/);
    assert.throws(() => exportAcademySource(pack, activity, 'x'.repeat(512 * 1024 + 1)), /invalid-export-source/);
    assert.throws(() => exportAcademySource(pack, {...activity, id: '../escape'}, ''), /invalid-export-source/);
    assert.throws(() => exportAcademySource(pack, {id: 'missing.activity'}, ''), /missing-export-provenance/);
});

test('an editor draft too large for assessment still has an attributed code recovery download', () => {
    const pack = fresh();
    const source = '# oversized practice draft\n' + '# x\n'.repeat(20000);
    assert.ok(source.length > 65536);
    const result = exportAcademySource(pack, activityFor(pack), source);
    assert.ok(result.text.startsWith(source));
    assert.ok(result.text.includes('Redistribution and use in source and binary forms'));
});

test('Academy starter source displays the program with its original code comments', () => {
    const pack = fresh();
    const asset = pack.codeAssets.find(item => item.id === 'python.intro.code.output.predict');
    assert.equal(academyDisplaySource(pack, asset), 'print("Ada")\nprint("Milo")\n');
    const starter = pack.codeAssets.find(item => item.source.includes('Write your program below.'));
    assert.match(academyDisplaySource(pack, starter), /^# Write your program below\./);
});

test('Academy display cleans an old draft while preserving learner edits around the footer', () => {
    const pack = fresh();
    const asset = pack.codeAssets.find(item => item.id === 'python.intro.code.output.predict');
    const oldDraft = asset.source.replace('print("Ada")', '# My edit\nprint("Hello")') + '# My final comment\n';
    assert.equal(academyDisplaySource(pack, asset, oldDraft),
        '# My edit\nprint("Hello")\nprint("Milo")\n# My final comment\n');
    const custom = '# SPDX-License-Identifier: BSD-3-Clause\n# My own header\nprint("Hello")\n';
    assert.equal(academyDisplaySource(pack, asset, custom), custom);
});

test('Academy reference displays compact code and its export still carries upstream attribution', () => {
    const pack = fresh();
    const asset = pack.codeAssets.find(item => item.id === 'python.docs.assignment');
    const source = academyDisplaySource(pack, asset);
    assert.equal(source, 'width = 20\nheight = 5 * 9\nprint(width * height)\n');
    const {text} = exportAcademySource(pack, {id: 'reference.assignment', codeAssetId: asset.id}, source);
    assert.ok(text.startsWith(source));
    assert.match(text, /Source: https:\/\/github\.com\/python\/cpython/);
    assert.match(text, /ZERO-CLAUSE BSD LICENSE/);
    assert.match(text, /Removed interactive prompts/);
});
