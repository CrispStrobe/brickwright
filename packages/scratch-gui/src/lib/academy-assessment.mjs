// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors
// Local practice evidence, not a security boundary or a claim of mastery.
export const ACADEMY_GRADER_VERSION = 'academy-stdout-v1';
export const ACADEMY_MAX_SOURCE_CHARS = 65536;

const clone = value => JSON.parse(JSON.stringify(value));
const freeze = value => {
    if (value && typeof value === 'object') {
        Object.values(value).forEach(freeze);
        Object.freeze(value);
    }
    return value;
};
export const normalizeAcademyAssistance = (value = {}) => ({
    hintIds: [...new Set(Array.isArray(value.hintIds) ? value.hintIds.filter(id => typeof id === 'string') : [])],
    solutionRevealed: Boolean(value.solutionRevealed || value.solutionViewed),
    workedExampleRevealed: Boolean(value.workedExampleRevealed || value.workedOutputRevealed)
});

export const academyRuntimeIdentity = pack => {
    const runtime = pack.runtime || {};
    return `${runtime.id || runtime.language}/${runtime.engine || 'unknown'}@${runtime.version || 'unqualified'}`;
};

export function createAcademyAttempt ({pack, lesson, activity, locale, source, sourceRevision, requestId,
    assistance = {}}) {
    const canonicalLesson = pack?.lessons?.find(item => item.id === lesson?.id);
    const canonicalActivity = canonicalLesson?.activities.find(item => item.id === activity?.id);
    if (!canonicalActivity) throw new Error('unknown-activity');
    // Caller objects identify the selection; only the admitted pack defines
    // its assessment. A copied object cannot replace the expected answer.
    lesson = canonicalLesson;
    activity = canonicalActivity;
    if (activity.kind !== 'code' || activity.assessment?.kind !== 'stdout') {
        throw new Error('unsupported-assessment');
    }
    if (!/^[0-9a-f]{64}$/.test(pack.packDigest)) throw new Error('invalid-pack-identity');
    if (!pack.locales.includes(locale) || !lesson.localeRevisions?.[locale]) throw new Error('unsupported-locale');
    if (typeof source !== 'string' || source.length > ACADEMY_MAX_SOURCE_CHARS ||
        !Number.isSafeInteger(sourceRevision) || sourceRevision < 1 ||
        !((typeof requestId === 'string' && requestId.length > 0 && requestId.length <= 160) ||
            (Number.isSafeInteger(requestId) && requestId >= 0))) {
        throw new Error('invalid-source-snapshot');
    }
    if (activity.assessment.newlinePolicy !== 'normalize-crlf' || typeof activity.assessment.expected !== 'string') {
        throw new Error('unsupported-output-policy');
    }
    return freeze({
        kind: 'stdout',
        packId: pack.id,
        packVersion: pack.contentVersion,
        packDigest: pack.packDigest,
        lessonId: lesson.id,
        activityId: activity.id,
        semanticRevision: lesson.semanticRevision,
        assessmentVersion: activity.assessment.version,
        locale,
        translationVersion: lesson.localeRevisions[locale].revision,
        runtimeIdentity: academyRuntimeIdentity(pack),
        graderVersion: ACADEMY_GRADER_VERSION,
        source,
        sourceRevision,
        requestId,
        assessment: clone(activity.assessment),
        assistance: normalizeAcademyAssistance(assistance)
    });
}

const IDENTITY = ['packId', 'packVersion', 'packDigest', 'lessonId', 'activityId', 'semanticRevision', 'assessmentVersion',
    'locale', 'translationVersion', 'runtimeIdentity', 'graderVersion', 'source', 'sourceRevision', 'requestId'];
export const academyAttemptIsCurrent = (attempt, current) => Boolean(current &&
    IDENTITY.every(key => current[key] === attempt[key]));

export function gradeAcademyOutput (attempt, execution, current) {
    const evidence = (status, reason, observed = null) => ({
        kind: 'stdout', status, reason, expected: attempt.assessment.expected, observed,
        attempt, assistance: attempt.assistance
    });
    if (!academyAttemptIsCurrent(attempt, current)) return evidence('stale', 'source-or-activity-changed');
    if (!execution || typeof execution.status !== 'string') return evidence('error', 'missing-execution-result');
    if (execution.truncated || execution.status === 'output-limit') return evidence('output-limit', 'truncated-output');
    const refused = {stopped: 'cancelled', cancelled: 'cancelled', timeout: 'timeout', unavailable: 'unsupported',
        unsupported: 'unsupported', error: 'error'};
    if (Object.hasOwn(refused, execution.status)) return evidence(refused[execution.status], execution.status);
    if (execution.status !== 'completed' || typeof execution.output !== 'string') {
        return evidence('error', 'unsupported-execution-result');
    }
    const normalize = text => text.replace(/\r\n/g, '\n');
    const observed = normalize(execution.output);
    return evidence(observed === normalize(attempt.assessment.expected) ? 'pass' : 'fail', 'stdout-only', observed);
}

export function gradeAcademyPrediction ({activity, choiceId, assistance = {}}) {
    if (activity?.kind !== 'prediction') throw new Error('unsupported-prediction');
    const choice = activity.choices.find(item => item.id === choiceId);
    if (!choice) throw new Error('unknown-choice');
    return freeze({kind: 'prediction', status: choiceId === activity.correctChoiceId ? 'pass' : 'fail',
        choiceId, correctChoiceId: activity.correctChoiceId, feedback: clone(choice.feedback),
        assistance: normalizeAcademyAssistance(assistance)});
}
