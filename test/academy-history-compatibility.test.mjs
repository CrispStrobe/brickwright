// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir, mkdtemp, readFile, rm, symlink, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
import {loadAcademyInputs} from '../scripts/gen-academy-pack.mjs';
import {serializeAcademyPack, validateAndBuildAcademyPack} from '../scripts/lib/academy-pack.mjs';
import {academyAttemptIsCurrent, academyRuntimeIdentity, createAcademyAttempt, gradeAcademyOutput,
    gradeAcademyPrediction} from '../overlay/scratch-gui/src/lib/academy-assessment.mjs';
import {exportAcademyProgress, loadAcademyProgress} from '../overlay/scratch-gui/src/lib/academy-progress.mjs';
import {parseAcademyRecovery, prepareAcademyRecoveryImport}
    from '../overlay/scratch-gui/src/lib/academy-recovery.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const inputs = await loadAcademyInputs(root);
const clone = value => structuredClone(value);
const fresh = () => clone(inputs);
const build = state => validateAndBuildAcademyPack(state || fresh());
const sha256 = text => createHash('sha256').update(text).digest('hex');
const descriptor = inputs.trial.historyPacks[0];
const previous = JSON.parse(inputs.files[descriptor.path]);
const lesson = previous.lessons[0];
const activity = lesson.activities.find(item => item.kind === 'code');
const prediction = lesson.activities.find(item => item.kind === 'prediction');
const pack = build();
const empty = (currentPack = pack) => loadAcademyProgress({getItem: () => null}, currentPack).record;
const stdout = (requestId, currentPack = previous, selectedLesson = lesson, selectedActivity = activity) => {
    const attempt = createAcademyAttempt({pack: currentPack, lesson: selectedLesson, activity: selectedActivity,
        locale: 'en', source: 'print("Ada")\nprint("Lina")\n', sourceRevision: 7, requestId,
        assistance: {hintIds: [selectedActivity.hints[0].id], solutionRevealed: true}});
    return gradeAcademyOutput(attempt, {status: 'completed', output: selectedActivity.assessment.expected}, attempt);
};
const predicted = () => ({...gradeAcademyPrediction({activity: prediction, choiceId: prediction.correctChoiceId}),
    packId: previous.id, packVersion: previous.contentVersion, packDigest: previous.packDigest,
    lessonId: lesson.id, activityId: prediction.id, semanticRevision: lesson.semanticRevision,
    locale: 'de', translationVersion: lesson.localeRevisions.de.revision,
    source: previous.codeAssets.find(asset => asset.id === prediction.exampleRef).source, sourceRevision: 2,
    graderVersion: 'academy-prediction-v1', requestId: 'old-prediction', runtimeIdentity: academyRuntimeIdentity(previous)});
const oldRecord = () => ({...empty(previous), revision: 19,
    attempts: {[activity.id]: [stdout('old-live'), {kind: 'imported', status: 'unverified',
        packId: previous.id, packDigest: previous.packDigest, reportedEvidence: stdout('old-imported')}],
    [prediction.id]: [predicted()]},
    assistance: {[activity.id]: {hintIds: [activity.hints[0].id], solutionRevealed: true}}});
const replaceSnapshot = (state, snapshot, reseal = true) => {
    const record = state.trial.historyPacks[0];
    if (reseal) {
        const {packDigest, ...payload} = snapshot;
        snapshot.packDigest = sha256(serializeAcademyPack(payload));
    }
    const text = serializeAcademyPack(snapshot);
    state.files[record.path] = text;
    Object.assign(record, {sha256: sha256(text), bytes: Buffer.byteLength(text)});
    return snapshot;
};

test('only explicitly pinned predecessor identities are published for unchanged lessons', () => {
    assert.equal(previous.packDigest, '4ba23bd2c1122b2c7b2a6d6e4fb2f0c448be7c97c5affb3cc52d069838aacbaf');
    assert.deepEqual(pack.compatibleHistory, [{packId: previous.id, packVersion: previous.contentVersion,
        packDigest: previous.packDigest, lessonIds: previous.lessons.map(item => item.id)}]);
    assert.equal(Object.hasOwn(pack, 'historyPacks'), false);
    assert.equal(serializeAcademyPack(pack).includes(descriptor.path), false);
    const {packDigest, ...payload} = pack;
    assert.equal(packDigest, sha256(serializeAcademyPack(payload)), 'the seal is part of the current pack digest');
    const unsealed = fresh();
    delete unsealed.trial.historyPacks;
    assert.equal(Object.hasOwn(build(unsealed), 'compatibleHistory'), false);
});

test('history admission checks file bytes, canonical payload, supported schema and exact runtime', () => {
    const changes = [
        [state => { state.files[descriptor.path] += '\n'; }, /history pack: digest mismatch/],
        [state => { state.trial.historyPacks[0].bytes++; }, /history pack: byte length mismatch/],
        [state => { state.trial.historyPacks[0].sha256 = '0'.repeat(64); }, /history pack: digest mismatch/],
        [state => { state.trial.historyPacks[0].extra = true; }, /unsupported field extra/],
        [state => replaceSnapshot(state, {...clone(previous), packDigest: '0'.repeat(64)}, false), /canonical digest mismatch/],
        [state => replaceSnapshot(state, {...clone(previous), schemaVersion: 2}), /unsupported history pack schema/],
        [state => replaceSnapshot(state, {...clone(previous), extra: true}), /unsupported field extra/],
        [state => replaceSnapshot(state, {...clone(previous), id: 'foreign.pack'}), /older version of the same pack/],
        [state => replaceSnapshot(state, {...clone(previous), contentVersion: 0}), /contentVersion must be positive/],
        [state => replaceSnapshot(state, {...clone(previous), contentVersion: state.trial.contentVersion}),
            /older version of the same pack/],
        [state => replaceSnapshot(state, {...clone(previous), runtime: {...previous.runtime, version: 'other'}}),
            /runtime or locales changed/],
        [state => replaceSnapshot(state, {...clone(previous), locales: ['de', 'en']}), /runtime or locales changed/]
    ];
    for (const [mutate, expected] of changes) {
        const state = fresh();
        mutate(state);
        assert.throws(() => build(state), expected);
    }
});

test('history admission refuses changed lessons, translations, assessments and referenced source records', () => {
    for (const mutate of [
        old => { old.lessons[0].intro.en += ' changed'; },
        old => { old.lessons[0].localeRevisions.de.revision++; },
        old => { old.lessons[0].activities.find(item => item.kind === 'code').assessment.expected += '!'; },
        old => { old.lessons.push({...clone(old.lessons[0]), id: 'python.removed.lesson'}); },
        old => { old.codeAssets = old.codeAssets.filter(item => item.id !== activity.starterRef); },
        old => {
            const asset = old.codeAssets.find(item => item.id === activity.solutionRef);
            asset.source += '# different old program\n';
            asset.sha256 = sha256(asset.source);
            asset.bytes = Buffer.byteLength(asset.source);
        }
    ]) {
        const state = fresh();
        const old = clone(previous);
        mutate(old);
        replaceSnapshot(state, old);
        assert.throws(() => build(state), /history (lesson|code asset) changed or (removed|missing)/);
    }
    const changedLesson = fresh();
    changedLesson.trial.lessons[0].title.en += ' changed';
    assert.throws(() => build(changedLesson), /history lesson changed or removed/);
    const changedSource = fresh();
    const asset = changedSource.trial.codeAssets.find(item => item.id === activity.solutionRef);
    changedSource.files[asset.path] += '# different current program\n';
    assert.throws(() => build(changedSource), /history code asset changed or missing/);
});

test('duplicate predecessor declarations and undeclared transitive ancestry are not admitted', () => {
    const duplicate = fresh();
    duplicate.trial.historyPacks.push(clone(duplicate.trial.historyPacks[0]));
    assert.throws(() => build(duplicate), /history pack paths contains duplicate/);
    duplicate.trial.historyPacks[1].path = 'python-intro/history/duplicate.json';
    duplicate.files[duplicate.trial.historyPacks[1].path] = duplicate.files[descriptor.path];
    assert.throws(() => build(duplicate), /history pack versions contains duplicate/);
    const state = fresh();
    state.trial.contentVersion = 3;
    const old = replaceSnapshot(state, {...clone(previous), contentVersion: 2, compatibleHistory: [{
        packId: previous.id, packVersion: 1, packDigest: previous.packDigest,
        lessonIds: previous.lessons.map(item => item.id)}]});
    const directOnly = build(state);
    assert.deepEqual(directOnly.compatibleHistory, [{packId: old.id, packVersion: 2, packDigest: old.packDigest,
        lessonIds: old.lessons.map(item => item.id)}]);
    assert.throws(() => parseAcademyRecovery(exportAcademyProgress(oldRecord(), directOnly), directOnly),
        /recovery-invalid/, 'an ancestor mentioned inside a snapshot is not an explicit admission');
});

test('live old stdout, prediction and imported history export and merge without losing their original identity', () => {
    const original = oldRecord();
    const before = clone(original);
    const loaded = loadAcademyProgress({getItem: () => JSON.stringify(original)}, pack);
    assert.equal(loaded.writable, true);
    assert.deepEqual(loaded.record, original);
    const parsed = parseAcademyRecovery(exportAcademyProgress(loaded.record, pack), pack);
    assert.deepEqual(parsed.record.attempts, original.attempts);
    const currentEmpty = parseAcademyRecovery(exportAcademyProgress(empty(), pack), pack);
    const merged = prepareAcademyRecoveryImport(loaded.record, currentEmpty, pack);
    assert.deepEqual(merged.record.attempts, original.attempts);
    assert.deepEqual(merged.record.assistance, original.assistance);
    assert.equal(merged.record.revision, 19);
    assert.deepEqual(parseAcademyRecovery(exportAcademyProgress(merged.record, pack), pack).record.attempts,
        original.attempts, 'the final complete merged record still satisfies the export/import contract');
    const imported = prepareAcademyRecoveryImport(empty(), parsed, pack);
    assert.equal(imported.summary.importedHistoryCount, 3);
    const wrapped = imported.record.attempts[activity.id][0];
    assert.equal(wrapped.status, 'unverified');
    assert.deepEqual(wrapped.reportedEvidence, original.attempts[activity.id][0]);
    assert.deepEqual(imported.record.attempts[activity.id][1].reportedEvidence,
        original.attempts[activity.id][1].reportedEvidence, 'an older imported wrapper remains flat');
    assert.equal(imported.record.attempts[prediction.id][0].status, 'unverified');
    assert.deepEqual(imported.record.attempts[prediction.id][0].reportedEvidence, original.attempts[prediction.id][0]);
    assert.equal(imported.record.assistance[activity.id].solutionRevealed, true);
    assert.equal(academyAttemptIsCurrent(wrapped.reportedEvidence.attempt, stdout('old-live', pack).attempt), false);
    assert.deepEqual(original, before);
    const reimported = prepareAcademyRecoveryImport(imported.record,
        parseAcademyRecovery(exportAcademyProgress(imported.record, pack), pack), pack);
    assert.deepEqual(reimported.record, imported.record);
    assert.equal(reimported.summary.importedHistoryCount, 0);
});

test('old backup envelopes, unsealed identities and changed evidence still fail closed', () => {
    assert.throws(() => parseAcademyRecovery(exportAcademyProgress(oldRecord(), previous), pack), /recovery-pack/);
    const unsealed = {...pack};
    delete unsealed.compatibleHistory;
    assert.throws(() => parseAcademyRecovery(exportAcademyProgress(oldRecord(), unsealed), unsealed), /recovery-invalid/);
    const changes = [
        record => { record.attempts[activity.id][0].attempt.packVersion = pack.contentVersion; },
        record => { record.attempts[activity.id][0].attempt.packDigest = '0'.repeat(64); },
        record => { record.attempts[activity.id][0].attempt.packId = 'foreign.pack'; },
        record => { record.attempts[activity.id][0].attempt.runtimeIdentity = 'other/runtime'; },
        record => { record.attempts[activity.id][0].attempt.semanticRevision++; },
        record => { record.attempts[activity.id][0].attempt.translationVersion++; },
        record => { record.attempts[activity.id][0].attempt.assessmentVersion++; },
        record => { record.attempts[activity.id][0].attempt.graderVersion = 'unreviewed-grader'; },
        record => { record.attempts[activity.id][1].packDigest = '0'.repeat(64); },
        record => { record.attempts[prediction.id][0].packVersion++; },
        record => { record.attempts[prediction.id][0].feedback.de += ' forged'; }
    ];
    for (const mutate of changes) {
        const record = clone(oldRecord());
        mutate(record);
        assert.throws(() => parseAcademyRecovery(exportAcademyProgress(record, pack), pack), /recovery-invalid/);
    }
});

test('an appended lesson cannot borrow a predecessor identity even with an otherwise identical assessment', () => {
    const state = fresh();
    const addedActivity = {...clone(activity), id: 'python.synthetic.appended.code'};
    const addedLesson = {...clone(lesson), id: 'python.synthetic.appended', supportCards: [], activities: [addedActivity]};
    state.trial.lessons.push(addedLesson);
    const extended = build(state);
    const record = empty(extended);
    const evidence = clone(stdout('new-check', extended, addedLesson, addedActivity));
    Object.assign(evidence.attempt, {packVersion: previous.contentVersion, packDigest: previous.packDigest});
    record.attempts[addedActivity.id] = [evidence];
    assert.throws(() => parseAcademyRecovery(exportAcademyProgress(record, extended), extended), /recovery-invalid/);
    const currentEvidence = stdout('new-check', extended, addedLesson, addedActivity);
    record.attempts[addedActivity.id] = [{kind: 'imported', status: 'unverified', packId: extended.id,
        packDigest: previous.packDigest, reportedEvidence: currentEvidence}];
    assert.throws(() => parseAcademyRecovery(exportAcademyProgress(record, extended), extended), /recovery-invalid/);
});

test('the same local path, UTF-8 and size guards apply to history snapshot files', async () => {
    const parent = path.join(root, 'test-results');
    await mkdir(parent, {recursive: true});
    const directory = await mkdtemp(path.join(parent, 'academy-history-'));
    const write = async (relative, content) => {
        const target = path.join(directory, 'curriculum', relative);
        await mkdir(path.dirname(target), {recursive: true});
        await writeFile(target, content);
    };
    try {
        await write('python-intro/trial.json', JSON.stringify(inputs.trial));
        await write('source-registry.json', JSON.stringify(inputs.registry));
        for (const [relative, content] of Object.entries(inputs.files)) await write(relative, content);
        assert.equal((await loadAcademyInputs(directory)).files[descriptor.path], inputs.files[descriptor.path]);
        const target = path.join(directory, 'curriculum', descriptor.path);
        await writeFile(target, Buffer.from([0xff, 0xfe, 0xff]));
        await assert.rejects(loadAcademyInputs(directory), /encoded data was not valid/);
        await writeFile(target, 'x'.repeat(262145));
        await assert.rejects(loadAcademyInputs(directory), /file too large/);
        await rm(target);
        await symlink(path.join(root, 'LICENSE'), target);
        await assert.rejects(loadAcademyInputs(directory), /symlink refused/);
        const unsafe = clone(inputs.trial);
        unsafe.historyPacks[0].path = '../outside.json';
        await write('python-intro/trial.json', JSON.stringify(unsafe));
        await assert.rejects(loadAcademyInputs(directory), /unsafe path/);
    } finally {
        await rm(directory, {recursive: true, force: true});
    }
    assert.equal(await readFile(path.join(root, 'curriculum', descriptor.path), 'utf8'), inputs.files[descriptor.path]);
});
