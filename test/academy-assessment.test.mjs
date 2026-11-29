import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {ACADEMY_GRADER_VERSION, ACADEMY_MAX_SOURCE_CHARS, academyAttemptIsCurrent,
    academyRuntimeIdentity, createAcademyAttempt, gradeAcademyOutput, gradeAcademyPrediction,
    normalizeAcademyAssistance} from '../overlay/scratch-gui/src/lib/academy-assessment.mjs';

const originalPack = JSON.parse(await readFile(new URL('../overlay/scratch-gui/src/lib/academy/pack.json', import.meta.url), 'utf8'));
const setup = (changes = {}) => {
    const pack = structuredClone(originalPack);
    const lesson = pack.lessons[0];
    const activity = lesson.activities.find(item => item.kind === 'code');
    const source = pack.codeAssets.find(asset => asset.id === activity.solutionRef).source;
    const args = {pack, lesson, activity, locale: 'en', source, sourceRevision: 7, requestId: 'run-1', ...changes};
    const attempt = createAcademyAttempt(args);
    return {pack, lesson, activity, source, args, attempt};
};
const completed = attempt => ({status: 'completed', output: attempt.assessment.expected});

test('the actual task snapshot binds source and every assessment identity', () => {
    const {pack, lesson, activity, source, attempt} = setup();
    assert.equal(attempt.packId, pack.id);
    assert.equal(attempt.packVersion, pack.contentVersion);
    assert.equal(attempt.packDigest, pack.packDigest);
    assert.equal(attempt.lessonId, lesson.id);
    assert.equal(attempt.activityId, activity.id);
    assert.equal(attempt.semanticRevision, lesson.semanticRevision);
    assert.equal(attempt.translationVersion, lesson.localeRevisions.en.revision);
    assert.equal(attempt.assessmentVersion, activity.assessment.version);
    assert.equal(attempt.runtimeIdentity, academyRuntimeIdentity(pack));
    assert.equal(attempt.graderVersion, ACADEMY_GRADER_VERSION);
    assert.equal(attempt.source, source);
    assert.equal(attempt.sourceRevision, 7);
    assert.equal(attempt.requestId, 'run-1');
    assert.equal(gradeAcademyOutput(attempt, completed(attempt), attempt).status, 'pass');
});

test('canonical pack content controls grading even when caller objects have copied IDs', () => {
    const {args, activity} = setup();
    const forgedActivity = {...activity, assessment: {...activity.assessment, expected: 'forged\n', version: 999}};
    const forgedLesson = {...args.lesson, semanticRevision: 999, activities: [forgedActivity]};
    const attempt = createAcademyAttempt({...args, lesson: forgedLesson, activity: forgedActivity});
    assert.equal(attempt.assessment.expected, activity.assessment.expected);
    assert.equal(attempt.assessmentVersion, activity.assessment.version);
    assert.equal(attempt.semanticRevision, args.lesson.semanticRevision);
    assert.equal(gradeAcademyOutput(attempt, {status: 'completed', output: 'forged\n'}, attempt).status, 'fail');
});

test('each source, revision, locale, runtime, grader and request change invalidates a pending result', async t => {
    const {attempt} = setup();
    const changes = {
        packId: 'another.pack', packVersion: attempt.packVersion + 1, packDigest: 'f'.repeat(64),
        lessonId: 'another.lesson', activityId: 'another.activity', semanticRevision: attempt.semanticRevision + 1,
        assessmentVersion: attempt.assessmentVersion + 1, locale: 'de', translationVersion: attempt.translationVersion + 1,
        runtimeIdentity: `${attempt.runtimeIdentity}-other`, graderVersion: `${attempt.graderVersion}-other`,
        source: `${attempt.source}\n# edited\n`, sourceRevision: attempt.sourceRevision + 1, requestId: 'run-2'
    };
    for (const [field, value] of Object.entries(changes)) {
        await t.test(field, () => {
            const current = {...attempt, [field]: value};
            assert.equal(academyAttemptIsCurrent(attempt, current), false);
            assert.equal(gradeAcademyOutput(attempt, completed(attempt), current).status, 'stale');
        });
    }
    assert.equal(academyAttemptIsCurrent(attempt, null), false);
});

test('edit followed by reverting identical text still invalidates the pending source revision', () => {
    const {attempt} = setup();
    const afterRevert = {...attempt, source: attempt.source, sourceRevision: attempt.sourceRevision + 2};
    assert.equal(gradeAcademyOutput(attempt, completed(attempt), afterRevert).status, 'stale');
});

test('snapshot and nested assessment/assistance data are immutable and do not freeze the caller', () => {
    const assistance = {hintIds: ['hint-a'], solutionViewed: true};
    const {pack, activity, args, attempt} = setup({assistance});
    assert.ok(Object.isFrozen(attempt));
    assert.ok(Object.isFrozen(attempt.assessment));
    assert.ok(Object.isFrozen(attempt.assistance));
    assert.ok(Object.isFrozen(attempt.assistance.hintIds));
    assert.equal(Object.isFrozen(pack), false);
    assert.equal(Object.isFrozen(assistance), false);
    assistance.hintIds.push('hint-b');
    activity.assessment.expected = 'mutated\n';
    args.source = 'mutated source';
    assert.deepEqual(attempt.assistance.hintIds, ['hint-a']);
    assert.notEqual(attempt.assessment.expected, 'mutated\n');
    assert.notEqual(attempt.source, 'mutated source');
    assert.throws(() => { attempt.assessment.expected = 'tampered'; }, TypeError);
    assert.throws(() => attempt.assistance.hintIds.push('tampered'), TypeError);
});

test('CRLF is normalized but spaces, lone CR and missing or extra newlines remain meaningful', () => {
    const {attempt} = setup();
    const expected = attempt.assessment.expected;
    const grade = output => gradeAcademyOutput(attempt, {status: 'completed', output}, attempt);
    assert.equal(grade(expected.replace(/\n/g, '\r\n')).status, 'pass');
    for (const output of [expected.trimEnd(), `${expected}\n`, ` ${expected}`, expected.replace('\n', ' \n'),
        expected.replace(/\n/g, '\r')]) {
        assert.equal(grade(output).status, 'fail', JSON.stringify(output));
    }
    assert.equal(grade('the program ran\n').status, 'fail', 'completed execution is not evidence of the expected behavior');
});

test('truncation, runtime failures and cancellation cannot pass even with matching output', async t => {
    const {attempt} = setup();
    const cases = [
        [{status: 'completed', output: attempt.assessment.expected, truncated: true}, 'output-limit'],
        [{status: 'output-limit', output: attempt.assessment.expected}, 'output-limit'],
        [{status: 'error', output: attempt.assessment.expected}, 'error'],
        [{status: 'stopped', output: attempt.assessment.expected}, 'cancelled'],
        [{status: 'cancelled', output: attempt.assessment.expected}, 'cancelled'],
        [{status: 'timeout', output: attempt.assessment.expected}, 'timeout'],
        [{status: 'unavailable', output: attempt.assessment.expected}, 'unsupported'],
        [{status: 'unsupported', output: attempt.assessment.expected}, 'unsupported'],
        [{status: 'running', output: attempt.assessment.expected}, 'error'],
        [{status: 'completed'}, 'error'], [null, 'error']
    ];
    for (const [execution, status] of cases) await t.test(JSON.stringify(execution), () => {
        const evidence = gradeAcademyOutput(attempt, execution, attempt);
        assert.equal(evidence.status, status);
        assert.equal(evidence.observed, null);
    });
});

test('attempt creation rejects unbound activities, locales and invalid source/request identities', () => {
    const {args, pack} = setup();
    const invalid = [
        {source: null}, {source: 'x'.repeat(ACADEMY_MAX_SOURCE_CHARS + 1)}, {sourceRevision: 0},
        {sourceRevision: 1.5}, {sourceRevision: Number.MAX_SAFE_INTEGER + 1},
        {requestId: ''}, {requestId: 'x'.repeat(161)}, {requestId: {}}, {requestId: []},
        {requestId: true}, {requestId: -1}, {requestId: Number.NaN}, {requestId: Number.MAX_SAFE_INTEGER + 1}
    ];
    for (const change of invalid) assert.throws(() => createAcademyAttempt({...args, ...change}), /invalid-source-snapshot/);
    assert.equal(createAcademyAttempt({...args, requestId: 0}).requestId, 0);
    assert.throws(() => createAcademyAttempt({...args, locale: 'fr'}), /unsupported-locale/);
    assert.throws(() => createAcademyAttempt({...args, lesson: {...args.lesson, id: 'missing.lesson'}}), /unknown-activity/);
    assert.throws(() => createAcademyAttempt({...args, activity: {...args.activity, id: 'missing.activity'}}), /unknown-activity/);
    const changedPack = structuredClone(pack);
    changedPack.lessons[0].activities.find(item => item.id === args.activity.id).assessment.newlinePolicy = 'trim-all';
    assert.throws(() => createAcademyAttempt({...args, pack: changedPack}), /unsupported-output-policy/);
});

test('prediction evidence remains separate from execution and records assistance honestly', () => {
    const {lesson} = setup();
    const activity = lesson.activities.find(item => item.kind === 'prediction');
    const correct = gradeAcademyPrediction({activity, choiceId: activity.correctChoiceId,
        assistance: {hintIds: ['hint-1', 'hint-1', null], solutionViewed: true, workedOutputRevealed: true}});
    assert.equal(correct.kind, 'prediction');
    assert.equal(correct.status, 'pass');
    assert.equal('attempt' in correct, false);
    assert.equal('runtimeIdentity' in correct, false);
    assert.deepEqual(correct.assistance, {hintIds: ['hint-1'], solutionRevealed: true, workedExampleRevealed: true});
    assert.ok(Object.isFrozen(correct.feedback));
    const incorrect = activity.choices.find(choice => choice.id !== activity.correctChoiceId);
    assert.equal(gradeAcademyPrediction({activity, choiceId: incorrect.id}).status, 'fail');
    assert.throws(() => gradeAcademyPrediction({activity, choiceId: 'missing'}), /unknown-choice/);
    assert.deepEqual(normalizeAcademyAssistance(), {hintIds: [], solutionRevealed: false, workedExampleRevealed: false});
});
