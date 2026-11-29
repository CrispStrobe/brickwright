// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {ACADEMY_RECOVERY_MAX_BYTES, parseAcademyRecovery, prepareAcademyRecoveryImport}
    from '../overlay/scratch-gui/src/lib/academy-recovery.mjs';
import {createAcademyAttempt, gradeAcademyOutput, gradeAcademyPrediction, academyRuntimeIdentity}
    from '../overlay/scratch-gui/src/lib/academy-assessment.mjs';
import {academyAttribution} from '../overlay/scratch-gui/src/lib/academy-export.mjs';
import {loadAcademyProgress, exportAcademyProgress, saveAcademyProgress, ACADEMY_ATTEMPTS_RETAINED}
    from '../overlay/scratch-gui/src/lib/academy-progress.mjs';

const pack = JSON.parse(readFileSync(new URL('../overlay/scratch-gui/src/lib/academy/pack.json', import.meta.url)));
const lesson = pack.lessons[0];
const activity = lesson.activities.find(item => item.kind === 'code');
const second = pack.lessons[1].activities.find(item => item.kind === 'code');
const prediction = lesson.activities.find(item => item.kind === 'prediction');
const clone = value => JSON.parse(JSON.stringify(value));
const fresh = () => loadAcademyProgress({getItem: () => null}, pack).record;
const draft = (source, selectedLesson = lesson, locale = 'en') => ({source, sourceRevision: 8, locale,
    semanticRevision: selectedLesson.semanticRevision, translationVersion: selectedLesson.localeRevisions[locale].revision});
const stdout = (requestId = 'check-1', assistance = {}) => {
    const attempt = createAcademyAttempt({pack, lesson, activity, locale: 'en', source: 'print("Ada")\nprint("Lina")\n',
        sourceRevision: 8, requestId, assistance});
    return gradeAcademyOutput(attempt, {status: 'completed', output: activity.assessment.expected}, attempt);
};
const predicted = () => ({...gradeAcademyPrediction({activity: prediction, choiceId: prediction.correctChoiceId}),
    packId: pack.id, packVersion: pack.contentVersion, packDigest: pack.packDigest,
    lessonId: lesson.id, activityId: prediction.id, semanticRevision: lesson.semanticRevision,
    locale: 'de', translationVersion: lesson.localeRevisions.de.revision,
    source: pack.codeAssets.find(asset => asset.id === prediction.exampleRef).source, sourceRevision: 2,
    graderVersion: 'academy-prediction-v1', requestId: 'prediction-1', runtimeIdentity: academyRuntimeIdentity(pack)});
const archive = (record = fresh()) => ({...clone(record), provenance: academyAttribution(pack)});
const parse = record => parseAcademyRecovery(JSON.stringify(archive(record)), pack);
const changeArchive = mutation => {
    const record = archive({...fresh(), drafts: {[activity.id]: draft('print("saved")\n')},
        attempts: {[activity.id]: [stdout()], [prediction.id]: [predicted()]},
        assistance: {[activity.id]: {hintIds: [activity.hints[0].id], solutionRevealed: true}},
        selection: {lessonId: lesson.id, activityId: activity.id}});
    mutation(record);
    return JSON.stringify(record);
};

test('recovery export parses exact drafts, prediction/output history, attribution and selection without mutation', () => {
    const record = {...fresh(), revision: 37, drafts: {[activity.id]: draft('print("saved")\n')},
        attempts: {[activity.id]: [stdout()], [prediction.id]: [predicted()]},
        assistance: {[activity.id]: {hintIds: [activity.hints[0].id], solutionRevealed: true}},
        historyOmitted: {[activity.id]: 5}, selection: {lessonId: lesson.id, activityId: activity.id}};
    const before = clone(record);
    const parsed = parseAcademyRecovery(exportAcademyProgress(record, pack), pack);
    assert.deepEqual(parsed.record, archive(record));
    assert.deepEqual(parsed.summary, {draftCount: 1, conflictActivityIds: [], importedHistoryCount: 2,
        omittedHistoryCount: 0, reportedOmittedHistoryCount: 5, transientDraftCount: 0, selection: record.selection});
    assert.deepEqual(record, before);
    parsed.record.drafts[activity.id].source = 'changed parsed copy';
    assert.equal(record.drafts[activity.id].source, before.drafts[activity.id].source);
});

test('admission rejects incompatible archives and unknown metadata without changing the current record', () => {
    const cases = [
        [record => { record.schemaVersion = 2; }, 'recovery-version'],
        [record => { record.schemaVersion = 0; }, 'recovery-version'],
        [record => { record.packId = 'foreign.pack'; }, 'recovery-pack'],
        [record => { record.provenance.packDigest = '0'.repeat(64); }, 'recovery-pack'],
        [record => { record.provenance.contentVersion++; }, 'recovery-pack'],
        [record => { delete record.provenance; }, 'recovery-invalid'],
        [record => { record.provenance.licenseTexts[Object.keys(record.provenance.licenseTexts)[0]] = 'changed grant'; },
            'recovery-provenance'],
        [record => { record.provenance.sources[0].sourceUrl = 'https://invalid.example/changed'; }, 'recovery-provenance'],
        [record => { record.extra = true; }, 'recovery-invalid'],
        [record => { record.drafts['python.unknown'] = draft('unknown'); }, 'recovery-unknown-activity'],
        [record => { record.selection.lessonId = pack.lessons[1].id; }, 'recovery-unknown-activity'],
        [record => { record.drafts[activity.id].locale = 'fr'; }, 'recovery-invalid'],
        [record => { record.drafts[activity.id].semanticRevision++; }, 'recovery-invalid'],
        [record => { record.drafts[activity.id].translationVersion++; }, 'recovery-invalid'],
        [record => { record.drafts[activity.id].sourceRevision = 0; }, 'recovery-invalid'],
        [record => { record.drafts[activity.id].sourceRevision = Number.MAX_SAFE_INTEGER + 1; }, 'recovery-invalid'],
        [record => { record.drafts[prediction.id] = draft('cannot replace readonly source'); }, 'recovery-invalid'],
        [record => { record.assistance[activity.id].hintIds = ['foreign-hint']; }, 'recovery-invalid'],
        [record => { record.assistance[activity.id].solutionRevealed = 'yes'; }, 'recovery-invalid'],
        [record => { record.historyOmitted[activity.id] = -1; }, 'recovery-invalid'],
        [record => { record.historyOmitted[activity.id] = Number.MAX_SAFE_INTEGER;
            record.historyOmitted[second.id] = 1; }, 'recovery-invalid'],
        [record => { record.attempts[activity.id][0].attempt.assessment.expected = 'forged'; }, 'recovery-invalid'],
        [record => { record.attempts[activity.id][0].attempt.runtimeIdentity = 'other-runtime'; }, 'recovery-invalid'],
        [record => { record.attempts[activity.id][0].attempt.activityId = second.id; }, 'recovery-invalid'],
        [record => { record.attempts[prediction.id][0].feedback.en = 'forged'; }, 'recovery-invalid'],
        [record => { record.attempts[activity.id] = Array(31).fill(stdout()); }, 'recovery-invalid']
    ];
    for (const [mutation, error] of cases) {
        const current = fresh();
        const before = clone(current);
        assert.throws(() => parseAcademyRecovery(changeArchive(mutation), pack), new RegExp('^Error: ' + error + '$'));
        assert.deepEqual(current, before);
    }
    for (const text of ['{', 'null', '[]', 'true', '{"schemaVersion":"1"}']) {
        assert.throws(() => parseAcademyRecovery(text, pack), /recovery-invalid/);
    }
});

test('file text, UTF-8 bytes, source and structure depth have independent admission limits', () => {
    assert.throws(() => parseAcademyRecovery(' '.repeat(ACADEMY_RECOVERY_MAX_BYTES + 1), pack), /recovery-too-large/);
    const multibyte = '\u00e9'.repeat(ACADEMY_RECOVERY_MAX_BYTES / 2 + 1);
    assert.ok(multibyte.length < ACADEMY_RECOVERY_MAX_BYTES);
    assert.throws(() => parseAcademyRecovery(multibyte, pack), /recovery-too-large/);
    assert.throws(() => parseAcademyRecovery(changeArchive(record => {
        record.drafts[activity.id].source = 'x'.repeat(512 * 1024 + 1);
    }), pack), /recovery-too-large/);
    assert.throws(() => parseAcademyRecovery(changeArchive(record => {
        let nested = {};
        for (let index = 0; index < 40; index++) nested = {nested};
        record.attempts[activity.id][0].attempt.assessment = nested;
    }), pack), /recovery-invalid/);
});

test('preview replaces only named drafts, identifies conflicts and retains live storage revision and absent local work', () => {
    const current = {...fresh(), revision: 11,
        drafts: {[activity.id]: draft('local conflict'), [second.id]: draft('keep other local', pack.lessons[1])},
        historyOmitted: {[second.id]: 4}};
    const incoming = {...fresh(), revision: 8888, drafts: {[activity.id]: draft('restored source')},
        selection: {lessonId: lesson.id, activityId: activity.id}, historyOmitted: {[activity.id]: 7}};
    const currentBefore = clone(current);
    const parsed = parse(incoming);
    const parsedBefore = clone(parsed);
    const prepared = prepareAcademyRecoveryImport(current, parsed, pack);
    assert.equal(prepared.record.revision, 11);
    assert.equal(prepared.record.drafts[activity.id].source, 'restored source');
    assert.equal(prepared.record.drafts[activity.id].sourceRevision, 1);
    assert.deepEqual(prepared.record.drafts[second.id], current.drafts[second.id]);
    assert.deepEqual(prepared.record.historyOmitted, current.historyOmitted);
    assert.deepEqual(prepared.summary.conflictActivityIds, [activity.id]);
    assert.equal(prepared.summary.reportedOmittedHistoryCount, 7);
    assert.deepEqual(prepared.record.selection, incoming.selection);
    assert.deepEqual(current, currentBefore);
    assert.deepEqual(parsed, parsedBefore);
    assert.equal(Object.hasOwn(prepared.record, 'provenance'), false, 'input metadata never becomes live pack authority');
});

test('imported source revision normalizes safely and same-source drafts do not count as conflicts', () => {
    const current = {...fresh(), drafts: {[activity.id]: draft('same source')}};
    const incoming = {...fresh(), drafts: {[activity.id]: {...draft('same source'), sourceRevision: Number.MAX_SAFE_INTEGER}}};
    const prepared = prepareAcademyRecoveryImport(current, parse(incoming), pack);
    assert.equal(prepared.record.drafts[activity.id].sourceRevision, 1);
    assert.deepEqual(prepared.summary.conflictActivityIds, []);
});

test('imported pass claims remain unverified history and assistance cannot be reduced', () => {
    const known = stdout('local-check', {hintIds: [activity.hints[1].id], solutionRevealed: true});
    const imported = stdout('imported-check', {hintIds: [activity.hints[0].id]});
    const current = {...fresh(), attempts: {[activity.id]: [known]},
        assistance: {[activity.id]: {hintIds: [activity.hints[1].id], solutionRevealed: true}}};
    const incoming = {...fresh(), attempts: {[activity.id]: [imported], [prediction.id]: [predicted()]},
        assistance: {[activity.id]: {hintIds: [], solutionRevealed: false}}};
    const prepared = prepareAcademyRecoveryImport(current, parse(incoming), pack);
    assert.deepEqual(prepared.record.attempts[activity.id][0], known);
    const recovered = prepared.record.attempts[activity.id][1];
    assert.equal(recovered.kind, 'imported');
    assert.equal(recovered.status, 'unverified');
    assert.equal(recovered.reportedEvidence.status, 'pass');
    assert.deepEqual(recovered.reportedEvidence, imported);
    assert.equal(prepared.record.attempts[prediction.id][0].status, 'unverified');
    assert.deepEqual(prepared.record.assistance[activity.id].hintIds, [activity.hints[1].id, activity.hints[0].id]);
    assert.equal(prepared.record.assistance[activity.id].solutionRevealed, true);
    assert.equal(prepared.summary.importedHistoryCount, 2);
    assert.equal(Object.hasOwn(prepared.record, 'result'), false);
});

test('repeated import deduplicates original and imported evidence and export round trips without wrapper nesting', () => {
    const original = stdout('same-check');
    const incoming = {...fresh(), attempts: {[activity.id]: [original]}};
    const first = prepareAcademyRecoveryImport(fresh(), parse(incoming), pack);
    const secondImport = prepareAcademyRecoveryImport(first.record, parse(incoming), pack);
    assert.deepEqual(secondImport.record, first.record);
    assert.equal(secondImport.summary.importedHistoryCount, 0);
    const exported = parseAcademyRecovery(exportAcademyProgress(first.record, pack), pack);
    const thirdImport = prepareAcademyRecoveryImport(first.record, exported, pack);
    assert.deepEqual(thirdImport.record, first.record);
    assert.equal(thirdImport.record.attempts[activity.id][0].reportedEvidence.kind, 'stdout');
    const local = {...fresh(), attempts: {[activity.id]: [original]}};
    assert.equal(prepareAcademyRecoveryImport(local, parse(incoming), pack).record.attempts[activity.id].length, 1);
    assert.throws(() => parseAcademyRecovery(changeArchive(record => {
        const wrapped = first.record.attempts[activity.id][0];
        record.attempts[activity.id] = [{...wrapped, reportedEvidence: wrapped}];
    }), pack), /recovery-invalid/);
});

test('full local history has priority and preview reports excluded records without repeated omission inflation', () => {
    const local = Array.from({length: ACADEMY_ATTEMPTS_RETAINED - 1}, (_, index) => stdout('local-' + index));
    const current = {...fresh(), attempts: {[activity.id]: local}, historyOmitted: {[activity.id]: 3}};
    const incoming = {...fresh(), attempts: {[activity.id]: [stdout('incoming-1'), stdout('incoming-2')]},
        historyOmitted: {[activity.id]: 9}};
    const first = prepareAcademyRecoveryImport(current, parse(incoming), pack);
    assert.deepEqual(first.record.attempts[activity.id].slice(0, local.length), local);
    assert.equal(first.record.attempts[activity.id].length, 30);
    assert.equal(first.summary.importedHistoryCount, 1);
    assert.equal(first.summary.omittedHistoryCount, 1);
    assert.equal(first.summary.reportedOmittedHistoryCount, 9);
    assert.deepEqual(first.record.historyOmitted, current.historyOmitted);
    const again = prepareAcademyRecoveryImport(first.record, parse(incoming), pack);
    assert.deepEqual(again.record, first.record);
    assert.equal(again.summary.importedHistoryCount, 0);
    assert.equal(again.summary.omittedHistoryCount, 1);
});

test('oversized recovery drafts stay transient, preserve other transient work and export exactly', async () => {
    const source = '# recovered\n' + 'x'.repeat(70000);
    const localTransient = {[second.id]: draft('y'.repeat(80000), pack.lessons[1])};
    const incoming = {...fresh(), drafts: {[activity.id]: draft(source)}};
    const first = prepareAcademyRecoveryImport(fresh(), parse(incoming), pack, {transientDrafts: localTransient});
    assert.deepEqual(first.record.drafts, {});
    assert.equal(first.transientDrafts[activity.id].source, source);
    assert.equal(first.transientDrafts[second.id].source, localTransient[second.id].source);
    assert.equal(first.summary.transientDraftCount, 2);
    const download = exportAcademyProgress({...first.record, drafts: first.transientDrafts}, pack);
    assert.equal(parseAcademyRecovery(download, pack).record.drafts[activity.id].source, source);
    assert.equal(localTransient[second.id].sourceRevision, 8);
    const smaller = prepareAcademyRecoveryImport(first.record,
        parse({...fresh(), drafts: {[activity.id]: draft('fits again')}}), pack, {transientDrafts: first.transientDrafts});
    assert.equal(smaller.record.drafts[activity.id].source, 'fits again');
    assert.equal(Object.hasOwn(smaller.transientDrafts, activity.id), false);
    assert.deepEqual(smaller.summary.conflictActivityIds, [activity.id]);
    const storage = {getItem: () => null, setItem: () => { throw new Error('denied'); }};
    const failed = await saveAcademyProgress(storage, smaller.record, {locks: {request: async (_key, run) => run()}});
    assert.equal(failed.ok, false);
    assert.equal(smaller.transientDrafts[second.id].source, localTransient[second.id].source);
});

test('prepared input is revalidated so callers cannot mutate an accepted archive into grading authority', () => {
    const parsed = parse({...fresh(), attempts: {[activity.id]: [stdout()]}});
    parsed.record.attempts[activity.id][0].attempt.assessment.expected = 'changed after preview';
    assert.throws(() => prepareAcademyRecoveryImport(fresh(), parsed, pack), /recovery-invalid/);
    const current = {...fresh(), revision: 14};
    const imported = parse({...fresh(), revision: 0});
    assert.equal(prepareAcademyRecoveryImport(current, imported, pack).record.revision, 14);
});

test('a merged recovery export must remain within the file limit before any local mutation', () => {
    const original = fresh();
    const incoming = fresh();
    const largeSource = '\u00e9'.repeat(65536);
    const selected = pack.lessons.flatMap(owner => owner.activities.filter(item => item.kind === 'code')
        .map(item => ({lesson: owner, activity: item})));
    for (let group = 0; group < 5; group++) {
        const owner = selected[group];
        const record = group < 3 ? original : incoming;
        record.attempts[owner.activity.id] = Array.from({length: 30}, (_, index) => {
            const attempt = createAcademyAttempt({...owner, pack, locale: 'en', source: largeSource,
                sourceRevision: 1, requestId: 'large-' + group + '-' + index});
            return gradeAcademyOutput(attempt, {status: 'completed', output: owner.activity.assessment.expected}, attempt);
        });
    }
    const before = JSON.stringify(original);
    const recovery = parse(incoming);
    assert.throws(() => prepareAcademyRecoveryImport(original, recovery, pack), /recovery-too-large/);
    assert.equal(JSON.stringify(original), before);
});

test('loader-admitted incompatible local history or assistance refuses the complete merge without changing local work', () => {
    const mutations = [
        record => { record.assistance[activity.id] = {hintIds: ['no-longer-a-known-hint']}; },
        record => { record.attempts[activity.id] = [clone(stdout('older-content'))];
            record.attempts[activity.id][0].attempt.semanticRevision++; },
        record => { record.attempts[activity.id] = [{status: 'pass'}]; },
        record => { record.unrecognizedLocalField = true; }
    ];
    for (const mutate of mutations) {
        const current = {...fresh(), revision: 3, drafts: {[activity.id]: draft('keep current source')}};
        mutate(current);
        const original = JSON.stringify(current);
        const storage = {getItem: () => original};
        const loaded = loadAcademyProgress(storage, pack);
        assert.equal(loaded.writable, true, 'the existing local loader accepts this record');
        const incoming = parse({...fresh(), drafts: {[second.id]: draft('valid imported source', pack.lessons[1])}});
        assert.throws(() => prepareAcademyRecoveryImport(loaded.record, incoming, pack), /recovery-local-incompatible/);
        assert.equal(JSON.stringify(loaded.record), original);
        assert.equal(storage.getItem(), original);
    }
});
