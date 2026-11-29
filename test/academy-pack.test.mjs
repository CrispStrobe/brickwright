import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir, mkdtemp, readFile, rm, symlink, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
import {generateAcademyPack, loadAcademyInputs, PACK_OUTPUTS} from '../scripts/gen-academy-pack.mjs';
import {parseLicenseExpression, safeCurriculumPath, serializeAcademyPack,
    validateAndBuildAcademyPack, validateLicenseSelection} from '../scripts/lib/academy-pack.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const inputs = await loadAcademyInputs(root);
const fresh = () => structuredClone(inputs);
const build = changed => validateAndBuildAcademyPack(changed || fresh());
const sha256 = text => createHash('sha256').update(text).digest('hex');
const comment = text => text.trimEnd().split('\n').map(line => line ? `# ${line}` : '#').join('\n');
const codeActivity = state => state.trial.lessons[0].activities.find(activity => activity.kind === 'code');
const externalSource = state => state.registry.sources.find(source => source.kind === 'external');

test('the real trial generates six original lessons and a separately attributed optional reference', () => {
    const pack = build();
    assert.deepEqual(pack.lessons.map(lesson => lesson.id), [
        'python.intro.programs.output', 'python.intro.programs.expressions', 'python.intro.variables.assignment',
        'python.intro.values.types', 'python.intro.values.precedence', 'python.intro.strings.operations'
    ]);
    const activities = pack.lessons.flatMap(lesson => lesson.activities);
    assert.equal(activities.filter(activity => activity.kind === 'prediction').length, 6);
    assert.equal(activities.filter(activity => activity.kind === 'workedExample').length, 9);
    assert.equal(activities.filter(activity => activity.kind === 'code').length, 12);
    assert.equal(pack.references.length, 1);
    assert.equal(pack.references[0].optional, true);
    assert.equal(pack.codeAssets.length, inputs.trial.codeAssets.length + 1);
    assert.equal(pack.runtime.qualification, inputs.trial.runtime.qualification,
        'rights approval does not upgrade runtime qualification');
    const reference = pack.codeAssets.find(asset => asset.id === pack.references[0].codeAssetId);
    assert.deepEqual(reference.sourceIds, ['python.docs.3.13.0.assignment']);
    assert.equal(reference.expectedStdout, '900\n');
    assert.equal(pack.sources.find(source => source.id === reference.sourceIds[0]).selectedLicenseExpression, '0BSD');
    for (const asset of pack.codeAssets) {
        assert.equal(asset.sha256, sha256(asset.source));
        assert.equal(asset.bytes, Buffer.byteLength(asset.source));
    }
    assert.match(pack.licenseTexts['brickwright-bsd-3-clause'], /Christian Ströbele/);
    assert.match(pack.licenseTexts['python-docs-0bsd'], /ZERO-CLAUSE BSD/);
    assert.match(pack.licenseTexts['cc-by-4.0'], /Attribution 4\.0/);
});

test('generation is deterministic and both tracked GUI outputs are current', async () => {
    const pack = build();
    const expected = serializeAcademyPack(pack);
    assert.equal(serializeAcademyPack(build()), expected);
    const {packDigest, ...payload} = pack;
    assert.equal(packDigest, sha256(serializeAcademyPack(payload)));
    for (const relative of PACK_OUTPUTS) assert.equal(await readFile(path.join(root, relative), 'utf8'), expected);
});

test('the trial cannot relabel its Skulpt execution or claim unverified runtime qualification', () => {
    assert.deepEqual(build().runtime, {id: 'python3-light-skulpt', language: 'python', engine: 'skulpt',
        version: '1.2.0', capabilities: ['stdout'], qualification: 'trial-pending'});
    for (const [field, value] of [['id', 'cpython'], ['language', 'javascript'], ['engine', 'pyodide'],
        ['version', '3.13.0']]) {
        const state = fresh();
        state.trial.runtime[field] = value;
        assert.throws(() => build(state), new RegExp(`unsupported trial runtime\\.${field}`));
        delete state.trial.runtime[field];
        assert.throws(() => build(state), new RegExp(`unsupported trial runtime\\.${field}`));
    }
    for (const qualification of ['qualified', 'browser-verified', 'trial-complete', '', undefined]) {
        const state = fresh();
        state.trial.runtime.qualification = qualification;
        assert.throws(() => build(state), /qualification.*trial-pending/);
    }
});

test('the trial requires exactly one stdout capability and refuses missing, duplicate or unknown claims', () => {
    for (const capabilities of [undefined, [], ['stdout', 'stdout'], ['stdin'], ['stdout', 'filesystem']]) {
        const state = fresh();
        state.trial.runtime.capabilities = capabilities;
        assert.throws(() => build(state), /runtime capabilit/);
    }
});

test('license choices preserve OR permission and every AND obligation', () => {
    assert.deepEqual(validateLicenseSelection('PSF-2.0 OR 0BSD', '0BSD'), ['0BSD']);
    assert.deepEqual(validateLicenseSelection('GPL-3.0-only OR MIT', 'MIT'), ['MIT']);
    assert.deepEqual(validateLicenseSelection('(MIT OR GPL-3.0-only) AND BSD-3-Clause', 'MIT AND BSD-3-Clause'),
        ['BSD-3-Clause', 'MIT']);
    assert.throws(() => validateLicenseSelection('MIT AND GPL-3.0-only', 'MIT'), /upstream branch/);
    assert.throws(() => validateLicenseSelection('MIT AND GPL-3.0-only', 'MIT AND GPL-3.0-only'), /excluded/);
    assert.throws(() => validateLicenseSelection('MIT', '0BSD'), /upstream branch/);
    assert.throws(() => validateLicenseSelection('MIT OR 0BSD', 'MIT OR 0BSD'), /resolve OR/);
    for (const expression of ['MIT-like', 'LicenseRef-permissive', 'MIT WITH unknown', '(MIT', 'MIT OR', 'MIT;0BSD']) {
        assert.throws(() => parseLicenseExpression(expression), /license/);
    }
});

test('referenced candidates fail while an unused candidate is not published', () => {
    const state = fresh();
    externalSource(state).status = 'candidate';
    assert.throws(() => build(state), /not approved/);
    const unused = fresh();
    unused.registry.sources.push({...unused.registry.sources[0], id: 'unused.candidate', status: 'candidate'});
    assert.ok(!build(unused).sources.some(source => source.id === 'unused.candidate'));
});

test('missing provenance and mismatched source kinds fail before publication', () => {
    const missing = fresh();
    delete missing.trial.lessons[0].activities[0].choices[0].sourceIds;
    assert.throws(() => build(missing), /provenance/);
    const unknown = fresh();
    unknown.trial.codeAssets[0].sourceIds = ['unknown.source'];
    assert.throws(() => build(unknown), /unknown source/);
    const incorrect = fresh();
    incorrect.trial.codeAssets[0].sourceIds = ['brickwright.trial.prose.v1'];
    assert.throws(() => build(incorrect), /does not cover code/);
});

test('source evidence, pin identity and exact admitted output cannot silently drift', () => {
    const evidence = fresh();
    evidence.files[externalSource(evidence).evidence[0].path] += 'tampered';
    assert.throws(() => build(evidence), /digest mismatch/);
    const repinned = fresh();
    const source = externalSource(repinned);
    source.sourceUrl = source.sourceUrl.replace(source.revision, 'f'.repeat(40));
    source.revision = 'f'.repeat(40);
    assert.throws(() => build(repinned), /scope receipt disagrees/);
    const changed = fresh();
    changed.files['references/python-docs-assignment.py'] =
        changed.files['references/python-docs-assignment.py'].replace('width = 20', 'width = 30');
    assert.throws(() => build(changed), /approved output digest/);
    const locator = fresh();
    externalSource(locator).upstream.startLine = 1;
    assert.throws(() => build(locator), /scope receipt disagrees/);
});

test('stripped licenses, code notices and external source or change notices fail', () => {
    const notice = fresh();
    notice.files['licenses/BSD-3-Clause.txt'] = notice.files['licenses/BSD-3-Clause.txt'].replace('Christian Ströbele', '');
    assert.throws(() => build(notice), /digest mismatch/);
    const code = fresh();
    const first = code.trial.codeAssets[0];
    code.files[first.path] = code.files[first.path].replace('Redistribution and use in source and binary forms', '');
    assert.throws(() => build(code), /missing complete notice/);
    const source = fresh();
    source.files['references/python-docs-assignment.py'] =
        source.files['references/python-docs-assignment.py'].replace(/^# Source:.*\n/m, '');
    assert.throws(() => build(source), /missing source or change notice/);
    const absent = fresh();
    absent.registry.sources[0].noticeIds = ['absent'];
    assert.throws(() => build(absent), /missing notice/);
});

test('different copyright notices under the same SPDX license retain separate identities', () => {
    const state = fresh();
    // This fixture changes an original source to exercise license composition.
    // It is intentionally outside the separate unchanged-predecessor contract.
    delete state.trial.historyPacks;
    const text = state.files['licenses/BSD-3-Clause.txt'].replace('Christian Ströbele (CrispStrobe)', 'Synthetic test contributor');
    const noticeId = 'synthetic-bsd-notice';
    const sourceId = 'brickwright.synthetic.code.v1';
    state.files['licenses/synthetic.txt'] = text;
    state.registry.licenses.push({id: noticeId, licenseId: 'BSD-3-Clause', path: 'licenses/synthetic.txt',
        sha256: sha256(text), bytes: Buffer.byteLength(text)});
    state.registry.sources.push({...state.registry.sources.find(source => source.id === 'brickwright.trial.code.v1'),
        id: sourceId, title: 'Synthetic test source', noticeIds: [noticeId]});
    const asset = state.trial.codeAssets[0];
    asset.sourceIds.push(sourceId);
    state.files[asset.path] += `\n${comment(text)}\n`;
    const pack = build(state);
    assert.match(pack.licenseTexts[noticeId], /Synthetic test contributor/);
    assert.match(pack.licenseTexts['brickwright-bsd-3-clause'], /Christian Ströbele/);
    assert.notEqual(pack.licenseTexts[noticeId], pack.licenseTexts['brickwright-bsd-3-clause']);
    assert.ok(pack.notices.some(notice => notice.sourceId === sourceId && notice.noticeIds.includes(noticeId)));
});

test('duplicate ids, dangling references, orphan code and recommendation cycles fail', () => {
    const duplicate = fresh();
    duplicate.trial.lessons[1].id = duplicate.trial.lessons[0].id;
    assert.throws(() => build(duplicate), /duplicate id/);
    const dangling = fresh();
    codeActivity(dangling).starterRef = 'missing.code';
    assert.throws(() => build(dangling), /unresolved code reference/);
    const orphan = fresh();
    orphan.trial.codeAssets.push({...orphan.trial.codeAssets[0], id: 'orphan.code', path: 'python-intro/code/orphan.py'});
    orphan.files['python-intro/code/orphan.py'] = orphan.files[orphan.trial.codeAssets[0].path];
    assert.throws(() => build(orphan), /orphan code/);
    const cycle = fresh();
    cycle.trial.lessons[0].recommendedLessons = [cycle.trial.lessons[1].id];
    cycle.trial.lessons[1].recommendedLessons = [cycle.trial.lessons[0].id];
    assert.throws(() => build(cycle), /cycle/);
});

test('missing locale content and stale translations fail without inventing review completion', () => {
    const missing = fresh();
    delete codeActivity(missing).hints[0].text.de;
    assert.throws(() => build(missing), /de.*nonempty/);
    const stale = fresh();
    stale.trial.lessons[0].localeRevisions.de.sourceRevision += 1;
    assert.throws(() => build(stale), /stale de/);
    assert.equal(build().lessons[0].localeRevisions.de.review, inputs.trial.lessons[0].localeRevisions.de.review);
});

test('unsupported schemas, activity execution hooks and unsafe paths fail closed', () => {
    for (const unsafe of ['../LICENSE', '/etc/passwd', 'python-intro/../secret', 'https://example.com/code.py',
        'code\\escape.py', 'code//file.py', 'code/./file.py', 'code/%2e%2e/file.py']) {
        assert.throws(() => safeCurriculumPath(unsafe), /unsafe path/);
    }
    const traversal = fresh();
    traversal.trial.codeAssets[0].path = '../escape.py';
    assert.throws(() => build(traversal), /unsafe path/);
    const schema = fresh();
    schema.trial.schemaVersion = 2;
    assert.throws(() => build(schema), /schema version/);
    const hook = fresh();
    codeActivity(hook).callback = 'alert(1)';
    assert.throws(() => build(hook), /unsupported field callback/);
    const kind = fresh();
    codeActivity(kind).kind = 'javascript-callback';
    assert.throws(() => build(kind), /unsupported activity kind/);
});

const temporaryRoot = async callback => {
    const parent = path.join(root, 'test-results');
    await mkdir(parent, {recursive: true});
    const directory = await mkdtemp(path.join(parent, 'academy-pack-'));
    try {
        const write = async (relative, content) => {
            const target = path.join(directory, 'curriculum', relative);
            await mkdir(path.dirname(target), {recursive: true});
            await writeFile(target, content);
        };
        await write('python-intro/trial.json', JSON.stringify(inputs.trial));
        await write('source-registry.json', JSON.stringify(inputs.registry));
        for (const [relative, content] of Object.entries(inputs.files)) await write(relative, content);
        await callback(directory);
    } finally { await rm(directory, {recursive: true, force: true}); }
};

test('the filesystem reader refuses symlinks and malformed UTF-8 without following or repairing them', async () => {
    await temporaryRoot(async directory => {
        const relative = inputs.trial.codeAssets[0].path;
        const target = path.join(directory, 'curriculum', relative);
        await rm(target);
        await symlink(path.join(root, 'LICENSE'), target);
        await assert.rejects(loadAcademyInputs(directory), /symlink refused/);
        await rm(target);
        await writeFile(target, Buffer.from([0xff, 0xfe, 0xff]));
        await assert.rejects(loadAcademyInputs(directory), /encoded data was not valid/);
    });
});

test('--check detects stale mirrored output and does not repair it', async () => {
    await temporaryRoot(async directory => {
        await generateAcademyPack({rootDir: directory});
        await generateAcademyPack({rootDir: directory, check: true});
        const mirror = path.join(directory, PACK_OUTPUTS[1]);
        await writeFile(mirror, 'stale\n');
        await assert.rejects(generateAcademyPack({rootDir: directory, check: true}), /is stale/);
        assert.equal(await readFile(mirror, 'utf8'), 'stale\n');
    });
});
